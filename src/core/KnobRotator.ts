/**
 * Core KnobRotator class implementation
 */

import {
  KnobRotatorOptions,
  KnobRotatorInstance,
  KnobRotatorData,
  KnobRotatorEvent,
  Position,
  Displacement,
  ValidationResult
} from '../types/interfaces';
import {
  DEFAULT_OPTIONS,
  CSS_CLASSES,
  EVENTS,
  KEYBOARD_KEYS,
  POINTER_CONFIG
} from '../types/constants';
import { validateOptions, validateValue, validateElement } from '../utils/validation';
import { clamp, mapRange, calculateDetentValue, calculateStepValue, valueToFrame } from '../utils/math';
import {
  createElement,
  addClass,
  removeClass,
  toggleClass,
  hasClass,
  setCSSProperties,
  getEventPosition,
  getElementCenter,
  addEventListener,
  removeEventListener,
  focusElement,
  blurElement
} from '../utils/dom';
import { EventEmitter, createKnobEvent, normalizeWheelDelta, preventContextMenu, preventSelection } from '../utils/events';
import { AnimationManager, getEasingFunction } from '../utils/animation';
import {
  setAriaAttributes,
  updateAriaValue,
  formatValueWithUnits,
  handleKnobKeyboard,
  announceToScreenReader,
  createKnobDescription
} from '../utils/accessibility';

/**
 * Main KnobRotator class
 */
export class KnobRotator implements KnobRotatorInstance {
  private element: HTMLElement;
  private container: HTMLElement;
  private knobElement: HTMLElement;
  private options: KnobRotatorOptions;
  private data: KnobRotatorData;
  private eventEmitter: EventEmitter;
  private animationManager: AnimationManager;
  private isEnabled = true;
  private isDestroyed = false;
  private preventSelectionCleanup?: () => void;
  private preventContextMenuCleanup?: () => void;
  private descriptionElement?: HTMLElement;

  // Static tracking for global drag state
  private static globalDragState = {
    isDragging: false,
    currentKnob: null as KnobRotator | null,
    lastPosition: { x: 0, y: 0 },
    startPosition: { x: 0, y: 0 }
  };

  constructor(element: HTMLElement, options: Partial<KnobRotatorOptions> = {}) {
    // Validate element
    const elementValidation = validateElement(element);
    if (!elementValidation.isValid) {
      throw new Error(`Invalid element: ${elementValidation.error}`);
    }

    // Validate and merge options
    const optionsValidation = validateOptions(options);
    if (!optionsValidation.isValid) {
      throw new Error(`Invalid options: ${optionsValidation.error}`);
    }

    this.element = element;
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.eventEmitter = new EventEmitter();
    this.animationManager = new AnimationManager();

    // Initialize data
    this.data = this.initializeData();

    // Create DOM structure
    this.createDOMStructure();

    // Setup event listeners
    this.setupEventListeners();

    // Setup accessibility
    this.setupAccessibility();

    // Initial value calculation and rendering
    this.updateValue(this.getCurrentInputValue(), false);

    // Mark as initialized
    this.element.setAttribute('data-knob-rotator-initialized', 'true');

    // Emit ready event
    this.trigger(EVENTS.READY);
  }

  /**
   * Gets the current value
   */
  getValue(): number {
    return this.data.calculatedValue;
  }

  /**
   * Sets the value with optional animation
   */
  setValue(value: number, animate = false): void {
    const validation = validateValue(value, this.options.minimumValue!, this.options.maximumValue!);
    if (!validation.isValid) {
      throw new Error(`Invalid value: ${validation.error}`);
    }

    if (animate && this.options.animationDuration! > 0) {
      this.animateToValue(value);
    } else {
      this.updateValue(value, true);
    }
  }

  /**
   * Gets current options (readonly)
   */
  getOptions(): Readonly<KnobRotatorOptions> {
    return { ...this.options };
  }

  /**
   * Updates options
   */
  setOptions(newOptions: Partial<KnobRotatorOptions>): void {
    const validation = validateOptions(newOptions);
    if (!validation.isValid) {
      throw new Error(`Invalid options: ${validation.error}`);
    }

    const oldOptions = { ...this.options };
    this.options = { ...this.options, ...newOptions };

    // Revalidate current value with new constraints
    if (newOptions.minimumValue !== undefined || newOptions.maximumValue !== undefined) {
      const currentValue = this.getValue();
      const clampedValue = clamp(currentValue, this.options.minimumValue!, this.options.maximumValue!);
      if (clampedValue !== currentValue) {
        this.updateValue(clampedValue, true);
      }
    }

    // Update DOM if necessary
    this.updateDOMFromOptions(oldOptions);

    // Update accessibility
    this.updateAccessibility();
  }

  /**
   * Enables the knob
   */
  enable(): void {
    if (this.isEnabled) return;

    this.isEnabled = true;
    this.element.removeAttribute('disabled');
    removeClass(this.container, CSS_CLASSES.DISABLED);
    setAriaAttributes(this.knobElement, { 'aria-disabled': 'false' });
  }

  /**
   * Disables the knob
   */
  disable(): void {
    if (!this.isEnabled) return;

    this.isEnabled = false;
    this.element.setAttribute('disabled', 'disabled');
    addClass(this.container, CSS_CLASSES.DISABLED);
    setAriaAttributes(this.knobElement, { 'aria-disabled': 'true' });

    // Stop any ongoing drag
    if (KnobRotator.globalDragState.currentKnob === this) {
      this.stopDrag();
    }
  }

  /**
   * Checks if knob is enabled
   */
  isEnabled(): boolean {
    return this.isEnabled && !this.isDestroyed;
  }

  /**
   * Destroys the knob and cleans up
   */
  destroy(): void {
    if (this.isDestroyed) return;

    this.isDestroyed = true;

    // Stop any ongoing drag
    if (KnobRotator.globalDragState.currentKnob === this) {
      this.stopDrag();
    }

    // Cancel animations
    this.animationManager.cancelAll();

    // Clean up event listeners
    this.cleanupEventListeners();

    // Clean up DOM
    this.cleanupDOM();

    // Clear event emitter
    this.eventEmitter.removeAllListeners();

    // Remove initialization marker
    this.element.removeAttribute('data-knob-rotator-initialized');

    // Emit destroy event
    this.trigger(EVENTS.DESTROY);
  }

  /**
   * Refreshes the knob
   */
  refresh(): void {
    if (this.isDestroyed) return;

    this.updateValue(this.data.calculatedValue, false);
    this.updateAccessibility();
  }

  /**
   * Gets the DOM element
   */
  getElement(): HTMLElement {
    return this.element;
  }

  /**
   * Gets the container element
   */
  getContainer(): HTMLElement {
    return this.container;
  }

  /**
   * Adds event listener
   */
  on(event: string, handler: (event: KnobRotatorEvent) => void): void {
    this.eventEmitter.on(event, handler);
  }

  /**
   * Removes event listener
   */
  off(event: string, handler?: (event: KnobRotatorEvent) => void): void {
    this.eventEmitter.off(event, handler);
  }

  /**
   * Triggers an event
   */
  trigger(event: string, data: Partial<KnobRotatorEvent> = {}): void {
    const eventData = createKnobEvent(event, {
      value: this.data.calculatedValue,
      previousValue: this.data.calculatedValue,
      frame: this.data.currentFrame,
      previousFrame: this.data.currentFrame,
      knob: this,
      ...data
    });

    this.eventEmitter.emit(event, eventData);

    // Call option callbacks
    this.callOptionCallback(event, eventData);
  }

  /**
   * Initializes the data structure
   */
  private initializeData(): KnobRotatorData {
    const initialValue = this.getCurrentInputValue();
    const rangeSize = this.options.maximumValue! - this.options.minimumValue!;
    const rangeOffset = -this.options.minimumValue!;

    return {
      calculatedValue: initialValue,
      currentFrame: 0,
      dirtyData: true,
      rangeSize,
      rangeOffset,
      stepIncrement: this.options.discreteSteps ? rangeSize / (this.options.stepCount! - 1) : 0,
      isDragging: false,
      lastPosition: { x: 0, y: 0 },
      dragStartPosition: { x: 0, y: 0 },
      dragStartValue: initialValue,
      inDetent: false
    };
  }

  /**
   * Creates the DOM structure
   */
  private createDOMStructure(): void {
    // Create container
    this.container = createElement('div', {
      class: [CSS_CLASSES.CONTAINER, ...this.options.classes!].join(' ')
    });

    // Create knob element
    this.knobElement = createElement('div', {
      class: CSS_CLASSES.KNOB,
      tabindex: '0'
    });

    // Setup container styles
    setCSSProperties(this.container, {
      'knob-frame-width': `${this.options.frameWidth}px`,
      'knob-frame-height': `${this.options.frameHeight}px`,
      'knob-frame-count': this.options.frameCount!.toString()
    });

    // Setup knob styles
    this.knobElement.style.width = `${this.options.frameWidth}px`;
    this.knobElement.style.height = `${this.options.frameHeight}px`;
    this.knobElement.style.cursor = this.options.dragVertical ? 'ns-resize' : 'ew-resize';

    // Add knob to container
    this.container.appendChild(this.knobElement);

    // Hide original input if requested
    if (this.options.hideInput) {
      this.element.style.display = 'none';
    }

    // Insert container after original element
    this.element.parentNode?.insertBefore(this.container, this.element.nextSibling);
  }

  /**
   * Sets up event listeners
   */
  private setupEventListeners(): void {
    // Mouse events
    addEventListener(this.knobElement, 'mousedown', this.handleMouseDown);
    addEventListener(document, 'mousemove', this.handleMouseMove);
    addEventListener(document, 'mouseup', this.handleMouseUp);

    // Touch events
    if (this.options.touchEnabled) {
      addEventListener(this.knobElement, 'touchstart', this.handleTouchStart, { passive: false });
      addEventListener(document, 'touchmove', this.handleTouchMove, { passive: false });
      addEventListener(document, 'touchend', this.handleTouchEnd, { passive: false });
    }

    // Keyboard events
    if (this.options.keyboardEnabled) {
      addEventListener(this.knobElement, 'keydown', this.handleKeyDown);
    }

    // Wheel events
    addEventListener(this.knobElement, 'wheel', this.handleWheel, { passive: false });

    // Focus events
    addEventListener(this.knobElement, 'focus', this.handleFocus);
    addEventListener(this.knobElement, 'blur', this.handleBlur);

    // Hover events
    addEventListener(this.knobElement, 'mouseenter', this.handleMouseEnter);
    addEventListener(this.knobElement, 'mouseleave', this.handleMouseLeave);

    // Input change events
    addEventListener(this.element, 'change', this.handleInputChange);

    // Context menu prevention
    this.preventContextMenuCleanup = preventContextMenu(this.knobElement);
  }

  /**
   * Sets up accessibility features
   */
  private setupAccessibility(): void {
    // Set ARIA attributes
    setAriaAttributes(this.knobElement, {
      'role': 'slider',
      'aria-label': this.options.ariaLabel || 'Rotary Control',
      'aria-orientation': this.options.dragVertical ? 'vertical' : 'horizontal',
      'aria-disabled': 'false',
      'tabindex': '0'
    });

    // Create description if needed
    if (this.options.ariaLabel) {
      const descId = `knob-desc-${Math.random().toString(36).substr(2, 9)}`;
      this.descriptionElement = createKnobDescription(
        descId,
        `Use arrow keys to adjust. Page Up/Down for larger steps. Home/End for min/max values.`
      );
      document.body.appendChild(this.descriptionElement);
      setAriaAttributes(this.knobElement, { 'aria-describedby': descId });
    }

    this.updateAccessibility();
  }

  /**
   * Updates accessibility attributes
   */
  private updateAccessibility(): void {
    updateAriaValue(
      this.knobElement,
      this.data.calculatedValue,
      this.options.minimumValue!,
      this.options.maximumValue!,
      formatValueWithUnits(this.data.calculatedValue)
    );
  }

  /**
   * Gets current input value
   */
  private getCurrentInputValue(): number {
    const inputElement = this.element as HTMLInputElement;
    const value = parseFloat(inputElement.value) || 0;
    return clamp(value, this.options.minimumValue!, this.options.maximumValue!);
  }

  /**
   * Updates the knob value
   */
  private updateValue(newValue: number, updateInput = true): void {
    const previousValue = this.data.calculatedValue;
    const previousFrame = this.data.currentFrame;

    // Calculate actual value considering detent and steps
    let actualValue = newValue;

    // Apply discrete steps if enabled
    if (this.options.discreteSteps) {
      actualValue = calculateStepValue(
        actualValue,
        this.options.minimumValue!,
        this.options.maximumValue!,
        this.options.stepCount!
      );
    }

    // Apply detent if enabled
    if (this.options.detent) {
      const detentResult = calculateDetentValue(
        actualValue,
        this.options.detentValue!,
        this.options.detentThreshold!,
        this.options.minimumValue!,
        this.options.maximumValue!
      );

      // Trigger detent events
      if (detentResult.inDetent && !this.data.inDetent) {
        this.trigger(EVENTS.ENTER_DETENT);
      } else if (!detentResult.inDetent && this.data.inDetent) {
        this.trigger(EVENTS.LEAVE_DETENT);
      }

      actualValue = detentResult.value;
      this.data.inDetent = detentResult.inDetent;
    }

    // Clamp to range
    actualValue = clamp(actualValue, this.options.minimumValue!, this.options.maximumValue!);

    // Update data
    this.data.calculatedValue = actualValue;
    this.data.currentFrame = valueToFrame(
      actualValue,
      this.options.minimumValue!,
      this.options.maximumValue!,
      this.options.frameCount!
    );

    // Update input value
    if (updateInput) {
      (this.element as HTMLInputElement).value = actualValue.toString();
    }

    // Update visual representation
    this.updateVisualRepresentation();

    // Update accessibility
    this.updateAccessibility();

    // Trigger events
    if (actualValue !== previousValue) {
      this.trigger(EVENTS.CHANGE, {
        value: actualValue,
        previousValue
      });

      // Min/max events
      if (actualValue === this.options.minimumValue) {
        this.trigger(EVENTS.MIN_VALUE);
      } else if (actualValue === this.options.maximumValue) {
        this.trigger(EVENTS.MAX_VALUE);
      }
    }

    if (this.data.currentFrame !== previousFrame) {
      this.trigger(EVENTS.FRAME_CHANGE, {
        frame: this.data.currentFrame,
        previousFrame
      });
    }
  }

  /**
   * Updates the visual representation
   */
  private updateVisualRepresentation(): void {
    const frameOffset = this.data.currentFrame * this.options.frameWidth!;
    this.knobElement.style.backgroundPosition = `-${frameOffset}px 0px`;

    // Update CSS custom properties for advanced styling
    setCSSProperties(this.knobElement, {
      'knob-value': this.data.calculatedValue.toString(),
      'knob-frame': this.data.currentFrame.toString(),
      'knob-progress': ((this.data.calculatedValue - this.options.minimumValue!) / 
                       (this.options.maximumValue! - this.options.minimumValue!)).toString()
    });
  }

  /**
   * Continues in next part due to length...
   */