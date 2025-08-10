/**
 * Default configuration options for KnobRotator
 */
export const DEFAULT_OPTIONS = {
  classes: ["knob-rotator"],
  frameCount: 64,
  frameWidth: 64,
  frameHeight: 64,
  minimumValue: -100,
  maximumValue: 100,
  detent: false,
  detentValue: 0,
  detentThreshold: 10,
  discreteSteps: false,
  stepCount: 2,
  dragVertical: true,
  invertDirection: false,
  dragMultiplier: 1,
  hideInput: false,
  animationDuration: 200,
  animationEasing: "ease-out",
  touchEnabled: true,
  keyboardEnabled: true,
  keyboardStep: 1,
  ariaLabel: "Rotary Control",
} as const;

/**
 * CSS class names used by KnobRotator
 */
export const CSS_CLASSES = {
  BASE: "knob-rotator",
  CONTAINER: "knob-rotator-container",
  INPUT: "knob-rotator-input",
  KNOB: "knob-rotator-knob",
  HOVER: "knob-rotator--hover",
  DRAGGING: "knob-rotator--dragging",
  DISABLED: "knob-rotator--disabled",
  FOCUS: "knob-rotator--focus",
  VERTICAL_CURSOR: "knob-rotator--cursor-vertical",
  HORIZONTAL_CURSOR: "knob-rotator--cursor-horizontal",
} as const;

/**
 * Event names used by KnobRotator
 */
export const EVENTS = {
  CHANGE: "change",
  DRAG_START: "dragstart",
  DRAG: "drag",
  DRAG_END: "dragend",
  ENTER_DETENT: "enterdetent",
  LEAVE_DETENT: "leavedetent",
  MIN_VALUE: "minvalue",
  MAX_VALUE: "maxvalue",
  FRAME_CHANGE: "framechange",
  READY: "ready",
  DESTROY: "destroy",
} as const;

/**
 * Keyboard key codes for navigation
 */
export const KEYBOARD_KEYS = {
  ARROW_UP: "ArrowUp",
  ARROW_DOWN: "ArrowDown",
  ARROW_LEFT: "ArrowLeft",
  ARROW_RIGHT: "ArrowRight",
  HOME: "Home",
  END: "End",
  PAGE_UP: "PageUp",
  PAGE_DOWN: "PageDown",
} as const;

/**
 * Animation easing functions
 */
export const EASING_FUNCTIONS = {
  linear: (t: number): number => t,
  easeInQuad: (t: number): number => t * t,
  easeOutQuad: (t: number): number => t * (2 - t),
  easeInOutQuad: (t: number): number => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInCubic: (t: number): number => t * t * t,
  easeOutCubic: (t: number): number => --t * t * t + 1,
  easeInOutCubic: (t: number): number => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),
} as const;

/**
 * Default theme configuration
 */
export const DEFAULT_THEME = {
  baseClass: CSS_CLASSES.BASE,
  hoverClass: CSS_CLASSES.HOVER,
  draggingClass: CSS_CLASSES.DRAGGING,
  disabledClass: CSS_CLASSES.DISABLED,
  focusClass: CSS_CLASSES.FOCUS,
} as const;

/**
 * Touch/mouse event configuration
 */
export const POINTER_CONFIG = {
  MOUSE_BUTTON_PRIMARY: 0,
  TOUCH_IDENTIFIER: "knob-rotator-touch",
  DRAG_THRESHOLD: 3, // pixels before drag starts
  DOUBLE_TAP_THRESHOLD: 300, // milliseconds
  LONG_PRESS_THRESHOLD: 500, // milliseconds
} as const;

/**
 * Validation constraints
 */
export const VALIDATION = {
  MIN_FRAME_COUNT: 1,
  MAX_FRAME_COUNT: 1000,
  MIN_FRAME_SIZE: 1,
  MAX_FRAME_SIZE: 2000,
  MIN_STEP_COUNT: 2,
  MAX_STEP_COUNT: 1000,
  MIN_DRAG_MULTIPLIER: 0.01,
  MAX_DRAG_MULTIPLIER: 100,
} as const;

/**
 * Browser feature detection results
 */
export const BROWSER_SUPPORT = {
  TOUCH: "ontouchstart" in window || navigator.maxTouchPoints > 0,
  POINTER_EVENTS: "onpointerdown" in window,
  PASSIVE_EVENTS: (() => {
    let supportsPassive = false;
    try {
      const opts = Object.defineProperty({}, "passive", {
        get() {
          supportsPassive = true;
          return true;
        },
      });
      window.addEventListener("testPassive", () => {}, opts);
      window.removeEventListener("testPassive", () => {}, opts);
    } catch (e) {
      // Passive events not supported
    }
    return supportsPassive;
  })(),
  REQUEST_ANIMATION_FRAME: "requestAnimationFrame" in window,
  CSS_CUSTOM_PROPERTIES: CSS.supports && CSS.supports("--test", "value"),
} as const;
