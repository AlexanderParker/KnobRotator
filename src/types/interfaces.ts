/**
 * Configuration options for KnobRotator
 */
export interface KnobRotatorOptions {
  /** CSS classes to apply to the knob element */
  classes?: string[];

  /** Number of frames in the knob sprite image */
  frameCount?: number;

  /** Width of each frame in pixels */
  frameWidth?: number;

  /** Height of each frame in pixels */
  frameHeight?: number;

  /** Minimum value for the knob */
  minimumValue?: number;

  /** Maximum value for the knob */
  maximumValue?: number;

  /** Whether to enable detent (snap to center) */
  detent?: boolean;

  /** Value to snap to when detent is enabled */
  detentValue?: number;

  /** Range around detent value that triggers snapping */
  detentThreshold?: number;

  /** Whether to use discrete steps instead of continuous values */
  discreteSteps?: boolean;

  /** Number of discrete steps (only used when discreteSteps is true) */
  stepCount?: number;

  /** Whether dragging vertically changes the value (vs horizontally) */
  dragVertical?: boolean;

  /** Whether to invert the direction of value change */
  invertDirection?: boolean;

  /** Multiplier for drag sensitivity */
  dragMultiplier?: number;

  /** Whether to hide the original input element */
  hideInput?: boolean;

  /** Animation duration for value changes in milliseconds */
  animationDuration?: number;

  /** Animation easing function */
  animationEasing?: string;

  /** Whether to enable touch/mobile support */
  touchEnabled?: boolean;

  /** Whether to enable keyboard navigation */
  keyboardEnabled?: boolean;

  /** Step size for keyboard navigation */
  keyboardStep?: number;

  /** ARIA label for accessibility */
  ariaLabel?: string;

  /** Callback function called when value changes */
  onChange?: (value: number, knob: KnobRotatorInstance) => void;

  /** Callback function called when dragging starts */
  onDragStart?: (knob: KnobRotatorInstance) => void;

  /** Callback function called during dragging */
  onDrag?: (value: number, knob: KnobRotatorInstance) => void;

  /** Callback function called when dragging ends */
  onDragEnd?: (knob: KnobRotatorInstance) => void;

  /** Callback function called when entering detent */
  onEnterDetent?: (knob: KnobRotatorInstance) => void;

  /** Callback function called when leaving detent */
  onLeaveDetent?: (knob: KnobRotatorInstance) => void;

  /** Callback function called when reaching minimum value */
  onMinValue?: (knob: KnobRotatorInstance) => void;

  /** Callback function called when reaching maximum value */
  onMaxValue?: (knob: KnobRotatorInstance) => void;
}

/**
 * Internal data structure for knob state
 */
export interface KnobRotatorData {
  /** Current calculated value */
  calculatedValue: number;

  /** Current frame index */
  currentFrame: number;

  /** Whether the knob data needs updating */
  dirtyData: boolean;

  /** Size of the value range */
  rangeSize: number;

  /** Offset to make range start at 0 */
  rangeOffset: number;

  /** Step increment for discrete steps */
  stepIncrement?: number;

  /** Whether currently dragging */
  isDragging: boolean;

  /** Last mouse/touch position */
  lastPosition: { x: number; y: number };

  /** Start position of current drag */
  dragStartPosition: { x: number; y: number };

  /** Start value of current drag */
  dragStartValue: number;

  /** Animation request ID */
  animationId?: number;

  /** Whether currently in detent */
  inDetent: boolean;
}

/**
 * Event data passed to event handlers
 */
export interface KnobRotatorEvent {
  /** Type of event */
  type: string;

  /** Current value */
  value: number;

  /** Previous value */
  previousValue: number;

  /** Current frame */
  frame: number;

  /** Previous frame */
  previousFrame: number;

  /** KnobRotator instance */
  knob: KnobRotatorInstance;

  /** Original DOM event (if applicable) */
  originalEvent?: Event;
}

/**
 * Position information for touch/mouse events
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Displacement information for drag calculations
 */
export interface Displacement {
  horizontal: number;
  vertical: number;
}

/**
 * Main KnobRotator instance interface
 */
export interface KnobRotatorInstance {
  /** Get current value */
  getValue(): number;

  /** Set value */
  setValue(value: number, animate?: boolean): void;

  /** Get current options */
  getOptions(): Readonly<KnobRotatorOptions>;

  /** Update options */
  setOptions(options: Partial<KnobRotatorOptions>): void;

  /** Enable the knob */
  enable(): void;

  /** Disable the knob */
  disable(): void;

  /** Check if knob is enabled */
  isEnabled(): boolean;

  /** Destroy the knob and clean up */
  destroy(): void;

  /** Refresh/redraw the knob */
  refresh(): void;

  /** Get the DOM element */
  getElement(): HTMLElement;

  /** Get the container element */
  getContainer(): HTMLElement;

  /** Add event listener */
  on(event: string, handler: (event: KnobRotatorEvent) => void): void;

  /** Remove event listener */
  off(event: string, handler?: (event: KnobRotatorEvent) => void): void;

  /** Trigger event */
  trigger(event: string, data?: Partial<KnobRotatorEvent>): void;
}

/**
 * Global drag state for managing multiple knobs
 */
export interface GlobalDragState {
  /** Whether any knob is currently being dragged */
  isDragging: boolean;

  /** Currently dragged knob instance */
  currentKnob?: KnobRotatorInstance;

  /** Last recorded position */
  lastPosition: Position;

  /** Start position of drag */
  startPosition: Position;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  /** Whether validation passed */
  isValid: boolean;

  /** Error message if validation failed */
  error?: string;
}

/**
 * Animation state interface
 */
export interface AnimationState {
  /** Start value */
  startValue: number;

  /** Target value */
  targetValue: number;

  /** Start time */
  startTime: number;

  /** Duration in milliseconds */
  duration: number;

  /** Easing function */
  easing: (t: number) => number;

  /** Animation request ID */
  requestId?: number;
}

/**
 * Theme configuration interface
 */
export interface KnobTheme {
  /** Base CSS class */
  baseClass: string;

  /** Hover state class */
  hoverClass: string;

  /** Dragging state class */
  draggingClass: string;

  /** Disabled state class */
  disabledClass: string;

  /** Focus state class */
  focusClass: string;
}
