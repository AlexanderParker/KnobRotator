/**
 * Core KnobRotator class implementation
 */

import { KnobRotatorOptions, KnobRotatorInstance, KnobRotatorData, KnobRotatorEvent, Position, Displacement, ValidationResult } from "../types/interfaces";
import { DEFAULT_OPTIONS, CSS_CLASSES, EVENTS, KEYBOARD_KEYS, POINTER_CONFIG } from "../types/constants";
import { validateOptions, validateValue, validateElement } from "../utils/validation";
import { clamp, mapRange, calculateDetentValue, calculateStepValue, valueToFrame } from "../utils/math";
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
  blurElement,
} from "../utils/dom";
import { EventEmitter, createKnobEvent, normalizeWheelDelta, preventContextMenu, preventSelection } from "../utils/events";
import { AnimationManager, getEasingFunction } from "../utils/animation";
import {
  setAriaAttributes,
  updateAriaValue,
  formatValueWithUnits,
  handleKnobKeyboard,
  announceToScreenReader,
  createKnobDescription,
} from "../utils/accessibility";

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
    startPosition: { x: 0, y: 0 },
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
    this.element.setAttribute("data-knob-rotator-initialized", "true");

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
    this.element.removeAttribute("disabled");
    removeClass(this.container, CSS_CLASSES.DISABLED);
    setAriaAttributes(this.knobElement, { "aria-disabled": "false" });
  }

  /**
   * Disables the knob
   */
  disable(): void {
    if (!this.isEnabled) return;

    this.isEnabled = false;
    this.element.setAttribute("disabled", "disabled");
    addClass(this.container, CSS_CLASSES.DISABLED);
    setAriaAttributes(this.knobElement, { "aria-disabled": "true" });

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
    this.element.removeAttribute("data-knob-rotator-initialized");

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
      ...data,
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
      inDetent: false,
    };
  }

  /**
   * Creates the DOM structure
   */
  private createDOMStructure(): void {
    // Create container
    this.container = createElement("div", {
      class: [CSS_CLASSES.CONTAINER, ...this.options.classes!].join(" "),
    });

    // Create knob element
    this.knobElement = createElement("div", {
      class: CSS_CLASSES.KNOB,
      tabindex: "0",
    });

    // Setup container styles
    setCSSProperties(this.container, {
      "knob-frame-width": `${this.options.frameWidth}px`,
      "knob-frame-height": `${this.options.frameHeight}px`,
      "knob-frame-count": this.options.frameCount!.toString(),
    });

    // Setup knob styles
    this.knobElement.style.width = `${this.options.frameWidth}px`;
    this.knobElement.style.height = `${this.options.frameHeight}px`;
    this.knobElement.style.cursor = this.options.dragVertical ? "ns-resize" : "ew-resize";

    // Add knob to container
    this.container.appendChild(this.knobElement);

    // Hide original input if requested
    if (this.options.hideInput) {
      this.element.style.display = "none";
    }

    // Insert container after original element
    this.element.parentNode?.insertBefore(this.container, this.element.nextSibling);
  }

  /**
   * Sets up event listeners
   */
  private setupEventListeners(): void {
    // Mouse events
    addEventListener(this.knobElement, "mousedown", this.handleMouseDown);
    addEventListener(document, "mousemove", this.handleMouseMove);
    addEventListener(document, "mouseup", this.handleMouseUp);

    // Touch events
    if (this.options.touchEnabled) {
      addEventListener(this.knobElement, "touchstart", this.handleTouchStart, { passive: false });
      addEventListener(document, "touchmove", this.handleTouchMove, { passive: false });
      addEventListener(document, "touchend", this.handleTouchEnd, { passive: false });
    }

    // Keyboard events
    if (this.options.keyboardEnabled) {
      addEventListener(this.knobElement, "keydown", this.handleKeyDown);
    }

    // Wheel events
    addEventListener(this.knobElement, "wheel", this.handleWheel, { passive: false });

    // Focus events
    addEventListener(this.knobElement, "focus", this.handleFocus);
    addEventListener(this.knobElement, "blur", this.handleBlur);

    // Hover events
    addEventListener(this.knobElement, "mouseenter", this.handleMouseEnter);
    addEventListener(this.knobElement, "mouseleave", this.handleMouseLeave);

    // Input change events
    addEventListener(this.element, "change", this.handleInputChange);

    // Context menu prevention
    this.preventContextMenuCleanup = preventContextMenu(this.knobElement);
  }

  /**
   * Sets up accessibility features
   */
  private setupAccessibility(): void {
    // Set ARIA attributes
    setAriaAttributes(this.knobElement, {
      role: "slider",
      "aria-label": this.options.ariaLabel || "Rotary Control",
      "aria-orientation": this.options.dragVertical ? "vertical" : "horizontal",
      "aria-disabled": "false",
      tabindex: "0",
    });

    // Create description if needed
    if (this.options.ariaLabel) {
      const descId = `knob-desc-${Math.random().toString(36).substr(2, 9)}`;
      this.descriptionElement = createKnobDescription(descId, `Use arrow keys to adjust. Page Up/Down for larger steps. Home/End for min/max values.`);
      document.body.appendChild(this.descriptionElement);
      setAriaAttributes(this.knobElement, { "aria-describedby": descId });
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
      actualValue = calculateStepValue(actualValue, this.options.minimumValue!, this.options.maximumValue!, this.options.stepCount!);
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
    this.data.currentFrame = valueToFrame(actualValue, this.options.minimumValue!, this.options.maximumValue!, this.options.frameCount!);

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
        previousValue,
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
        previousFrame,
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
      "knob-value": this.data.calculatedValue.toString(),
      "knob-frame": this.data.currentFrame.toString(),
      "knob-progress": ((this.data.calculatedValue - this.options.minimumValue!) / (this.options.maximumValue! - this.options.minimumValue!)).toString(),
    });
  }

  /**
   * Animates to a target value
   */
  private animateToValue(targetValue: number): void {
    const startValue = this.data.calculatedValue;
    const easingFunction = getEasingFunction(this.options.animationEasing!);

    this.animationManager.animate(
      "value",
      startValue,
      targetValue,
      this.options.animationDuration!,
      easingFunction,
      (currentValue: number) => {
        this.updateValue(currentValue, true);
      },
      () => {
        // Animation complete
        this.updateValue(targetValue, true);
      }
    );
  }

  /**
   * Handles mouse down events
   */
  private handleMouseDown = (event: MouseEvent): void => {
    if (!this.isEnabled || event.button !== POINTER_CONFIG.MOUSE_BUTTON_PRIMARY) {
      return;
    }

    event.preventDefault();
    this.startDrag(getEventPosition(event));
  };

  /**
   * Handles mouse move events
   */
  private handleMouseMove = (event: MouseEvent): void => {
    if (KnobRotator.globalDragState.currentKnob === this) {
      event.preventDefault();
      this.updateDrag(getEventPosition(event));
    }
  };

  /**
   * Handles mouse up events
   */
  private handleMouseUp = (event: MouseEvent): void => {
    if (KnobRotator.globalDragState.currentKnob === this) {
      event.preventDefault();
      this.stopDrag();
    }
  };

  /**
   * Handles touch start events
   */
  private handleTouchStart = (event: TouchEvent): void => {
    if (!this.isEnabled || event.touches.length !== 1) {
      return;
    }

    event.preventDefault();
    this.startDrag(getEventPosition(event));
  };

  /**
   * Handles touch move events
   */
  private handleTouchMove = (event: TouchEvent): void => {
    if (KnobRotator.globalDragState.currentKnob === this && event.touches.length === 1) {
      event.preventDefault();
      this.updateDrag(getEventPosition(event));
    }
  };

  /**
   * Handles touch end events
   */
  private handleTouchEnd = (event: TouchEvent): void => {
    if (KnobRotator.globalDragState.currentKnob === this) {
      event.preventDefault();
      this.stopDrag();
    }
  };

  /**
   * Starts a drag operation
   */
  private startDrag(position: Position): void {
    if (KnobRotator.globalDragState.isDragging) {
      return;
    }

    // Update global drag state
    KnobRotator.globalDragState.isDragging = true;
    KnobRotator.globalDragState.currentKnob = this;
    KnobRotator.globalDragState.startPosition = position;
    KnobRotator.globalDragState.lastPosition = position;

    // Update local state
    this.data.isDragging = true;
    this.data.dragStartPosition = position;
    this.data.dragStartValue = this.data.calculatedValue;
    this.data.lastPosition = position;

    // Add dragging class
    addClass(this.container, CSS_CLASSES.DRAGGING);

    // Prevent text selection
    this.preventSelectionCleanup = preventSelection();

    // Focus the knob
    focusElement(this.knobElement);

    // Trigger drag start event
    this.trigger(EVENTS.DRAG_START);
  }

  /**
   * Updates a drag operation
   */
  private updateDrag(position: Position): void {
    if (!this.data.isDragging) {
      return;
    }

    const displacement: Displacement = {
      horizontal: position.x - this.data.lastPosition.x,
      vertical: position.y - this.data.lastPosition.y,
    };

    // Calculate change based on drag direction
    let change = this.options.dragVertical ? -displacement.vertical : displacement.horizontal;

    // Apply drag multiplier
    change *= this.options.dragMultiplier!;

    // Apply inversion if needed
    if (this.options.invertDirection) {
      change = -change;
    }

    // Calculate new value
    const newValue = this.data.calculatedValue + change;

    // Update position tracking
    this.data.lastPosition = position;
    KnobRotator.globalDragState.lastPosition = position;

    // Update value
    this.updateValue(newValue, true);

    // Trigger drag event
    this.trigger(EVENTS.DRAG, {
      value: this.data.calculatedValue,
    });
  }

  /**
   * Stops a drag operation
   */
  private stopDrag(): void {
    if (!this.data.isDragging) {
      return;
    }

    // Update global drag state
    KnobRotator.globalDragState.isDragging = false;
    KnobRotator.globalDragState.currentKnob = null;

    // Update local state
    this.data.isDragging = false;

    // Remove dragging class
    removeClass(this.container, CSS_CLASSES.DRAGGING);

    // Restore text selection
    if (this.preventSelectionCleanup) {
      this.preventSelectionCleanup();
      this.preventSelectionCleanup = undefined;
    }

    // Trigger drag end event
    this.trigger(EVENTS.DRAG_END);
  }

  /**
   * Handles keyboard events
   */
  private handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.isEnabled) {
      return;
    }

    const handled = handleKnobKeyboard(
      event,
      this.data.calculatedValue,
      this.options.minimumValue!,
      this.options.maximumValue!,
      this.options.keyboardStep!,
      this.options.keyboardStep! * 10,
      (newValue: number) => {
        this.setValue(newValue, true);

        // Announce to screen readers
        announceToScreenReader(`Value: ${formatValueWithUnits(newValue)}`, "assertive");
      }
    );

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /**
   * Handles wheel events
   */
  private handleWheel = (event: WheelEvent): void => {
    if (!this.isEnabled) {
      return;
    }

    event.preventDefault();

    const delta = normalizeWheelDelta(event);
    const step = this.options.keyboardStep!;
    const change = delta > 0 ? -step : step;
    const newValue = this.data.calculatedValue + change;

    this.setValue(newValue, true);
  };

  /**
   * Handles focus events
   */
  private handleFocus = (event: FocusEvent): void => {
    addClass(this.container, CSS_CLASSES.FOCUS);
  };

  /**
   * Handles blur events
   */
  private handleBlur = (event: FocusEvent): void => {
    removeClass(this.container, CSS_CLASSES.FOCUS);
  };

  /**
   * Handles mouse enter events
   */
  private handleMouseEnter = (event: MouseEvent): void => {
    if (!this.data.isDragging) {
      addClass(this.container, CSS_CLASSES.HOVER);
    }
  };

  /**
   * Handles mouse leave events
   */
  private handleMouseLeave = (event: MouseEvent): void => {
    removeClass(this.container, CSS_CLASSES.HOVER);
  };

  /**
   * Handles input change events
   */
  private handleInputChange = (event: Event): void => {
    const newValue = this.getCurrentInputValue();
    if (newValue !== this.data.calculatedValue) {
      this.updateValue(newValue, false);
    }
  };

  /**
   * Updates DOM based on option changes
   */
  private updateDOMFromOptions(oldOptions: KnobRotatorOptions): void {
    // Update classes
    if (this.options.classes !== oldOptions.classes) {
      // Remove old classes
      if (oldOptions.classes) {
        removeClass(this.container, ...oldOptions.classes);
      }
      // Add new classes
      if (this.options.classes) {
        addClass(this.container, ...this.options.classes);
      }
    }

    // Update frame dimensions
    if (this.options.frameWidth !== oldOptions.frameWidth || this.options.frameHeight !== oldOptions.frameHeight) {
      this.knobElement.style.width = `${this.options.frameWidth}px`;
      this.knobElement.style.height = `${this.options.frameHeight}px`;

      setCSSProperties(this.container, {
        "knob-frame-width": `${this.options.frameWidth}px`,
        "knob-frame-height": `${this.options.frameHeight}px`,
      });
    }

    // Update frame count
    if (this.options.frameCount !== oldOptions.frameCount) {
      setCSSProperties(this.container, {
        "knob-frame-count": this.options.frameCount!.toString(),
      });
    }

    // Update cursor
    if (this.options.dragVertical !== oldOptions.dragVertical) {
      this.knobElement.style.cursor = this.options.dragVertical ? "ns-resize" : "ew-resize";
    }

    // Update input visibility
    if (this.options.hideInput !== oldOptions.hideInput) {
      this.element.style.display = this.options.hideInput ? "none" : "";
    }

    // Recalculate data if range changed
    if (
      this.options.minimumValue !== oldOptions.minimumValue ||
      this.options.maximumValue !== oldOptions.maximumValue ||
      this.options.stepCount !== oldOptions.stepCount
    ) {
      this.data.rangeSize = this.options.maximumValue! - this.options.minimumValue!;
      this.data.rangeOffset = -this.options.minimumValue!;
      this.data.stepIncrement = this.options.discreteSteps ? this.data.rangeSize / (this.options.stepCount! - 1) : 0;
    }
  }

  /**
   * Calls option callbacks
   */
  private callOptionCallback(eventType: string, eventData: KnobRotatorEvent): void {
    try {
      switch (eventType) {
        case EVENTS.CHANGE:
          this.options.onChange?.(eventData.value, this);
          break;
        case EVENTS.DRAG_START:
          this.options.onDragStart?.(this);
          break;
        case EVENTS.DRAG:
          this.options.onDrag?.(eventData.value, this);
          break;
        case EVENTS.DRAG_END:
          this.options.onDragEnd?.(this);
          break;
        case EVENTS.ENTER_DETENT:
          this.options.onEnterDetent?.(this);
          break;
        case EVENTS.LEAVE_DETENT:
          this.options.onLeaveDetent?.(this);
          break;
        case EVENTS.MIN_VALUE:
          this.options.onMinValue?.(this);
          break;
        case EVENTS.MAX_VALUE:
          this.options.onMaxValue?.(this);
          break;
      }
    } catch (error) {
      console.error(`Error in ${eventType} callback:`, error);
    }
  }

  /**
   * Cleans up event listeners
   */
  private cleanupEventListeners(): void {
    // Remove all event listeners
    removeEventListener(this.knobElement, "mousedown", this.handleMouseDown);
    removeEventListener(document, "mousemove", this.handleMouseMove);
    removeEventListener(document, "mouseup", this.handleMouseUp);
    removeEventListener(this.knobElement, "touchstart", this.handleTouchStart);
    removeEventListener(document, "touchmove", this.handleTouchMove);
    removeEventListener(document, "touchend", this.handleTouchEnd);
    removeEventListener(this.knobElement, "keydown", this.handleKeyDown);
    removeEventListener(this.knobElement, "wheel", this.handleWheel);
    removeEventListener(this.knobElement, "focus", this.handleFocus);
    removeEventListener(this.knobElement, "blur", this.handleBlur);
    removeEventListener(this.knobElement, "mouseenter", this.handleMouseEnter);
    removeEventListener(this.knobElement, "mouseleave", this.handleMouseLeave);
    removeEventListener(this.element, "change", this.handleInputChange);

    // Clean up prevention functions
    if (this.preventContextMenuCleanup) {
      this.preventContextMenuCleanup();
      this.preventContextMenuCleanup = undefined;
    }

    if (this.preventSelectionCleanup) {
      this.preventSelectionCleanup();
      this.preventSelectionCleanup = undefined;
    }
  }

  /**
   * Cleans up DOM elements
   */
  private cleanupDOM(): void {
    // Remove description element
    if (this.descriptionElement && this.descriptionElement.parentNode) {
      this.descriptionElement.parentNode.removeChild(this.descriptionElement);
    }

    // Remove container
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    // Restore original element
    if (this.options.hideInput) {
      this.element.style.display = "";
    }
  }
}
