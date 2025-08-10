/**
 * KnobRotator - A modern rotating knobs plugin
 *
 * Main entry point for the library
 */

// Core classes and functions
export { KnobRotator } from "./core/KnobRotator";
export { KnobManager } from "./core/KnobManager";
export {
  createKnob,
  createKnobs,
  getKnob,
  destroyKnob,
  autoInit,
  getAllKnobs,
  destroyAll,
  createKnobWithPreset,
  KnobGroup,
  createKnobGroup,
} from "./core/factory";

// Types and interfaces
export type {
  KnobRotatorOptions,
  KnobRotatorInstance,
  KnobRotatorData,
  KnobRotatorEvent,
  Position,
  Displacement,
  ValidationResult,
  AnimationState,
  KnobTheme,
  GlobalDragState,
} from "./types/interfaces";

// Constants
export {
  DEFAULT_OPTIONS,
  CSS_CLASSES,
  EVENTS,
  KEYBOARD_KEYS,
  EASING_FUNCTIONS,
  DEFAULT_THEME,
  POINTER_CONFIG,
  VALIDATION,
  BROWSER_SUPPORT,
} from "./types/constants";

// Utility functions
export {
  clamp,
  mapRange,
  distance,
  angleBetweenPoints,
  radiansToDegrees,
  degreesToRadians,
  roundToDecimals,
  approximatelyEqual,
  lerp,
  inverseLerp,
  smoothStep,
  smootherStep,
  snapToStep,
  calculateDetentValue,
  calculateStepValue,
  valueToFrame,
  frameToValue,
} from "./utils/math";

export {
  createElement,
  addClass,
  removeClass,
  toggleClass,
  hasClass,
  setCSSProperties,
  getCSSProperty,
  getEventPosition,
  getElementBounds,
  getElementCenter,
  getRelativePosition,
  isPointInElement,
  preventEvent,
  addEventListener,
  removeEventListener,
  throttle,
  debounce,
  focusElement,
  blurElement,
  isElementVisible,
  supportsTouchEvents,
  supportsPointerEvents,
  getDevicePixelRatio,
} from "./utils/dom";

export {
  EventEmitter,
  createKnobEvent,
  normalizeWheelDelta,
  preventContextMenu,
  preventSelection,
  getPassiveEventOptions,
  isInputElement,
  stopEvent,
  waitForEvent,
  dispatchCustomEvent,
  createKeyHandler,
} from "./utils/events";

export { AnimationManager, getEasingFunction, createSpringAnimation, requestAnimationFrame, cancelAnimationFrame, FrameScheduler } from "./utils/animation";

export {
  setAriaAttributes,
  updateAriaValue,
  formatValueAsPercentage,
  formatValueWithUnits,
  announceToScreenReader,
  isFocusable,
  getNextFocusableElement,
  handleKnobKeyboard,
  FocusTrap,
  prefersReducedMotion,
  isUsingScreenReader,
  createKnobDescription,
} from "./utils/accessibility";

export { validateOptions, validateValue, validateElement, validateEasingFunction } from "./utils/validation";

// jQuery integration
export { registerJQueryPlugin, autoRegisterJQueryPlugin, jQueryUtils } from "./jquery/plugin";

// Global instance for convenience
const globalManager = KnobManager.getInstance();

/**
 * Default export for convenient usage
 */
const KnobRotatorAPI = {
  // Factory functions
  create: createKnob,
  createMultiple: createKnobs,
  get: getKnob,
  destroy: destroyKnob,
  autoInit,
  getAll: getAllKnobs,
  destroyAll,

  // Preset creation
  createWithPreset: createKnobWithPreset,

  // Group functionality
  KnobGroup,
  createGroup: createKnobGroup,

  // Manager access
  manager: globalManager,

  // Core classes
  KnobRotator,
  KnobManager,

  // Constants
  defaults: DEFAULT_OPTIONS,
  events: EVENTS,
  cssClasses: CSS_CLASSES,

  // Utility access
  utils: {
    math: {
      clamp,
      mapRange,
      lerp,
      smoothStep,
    },
    dom: {
      createElement,
      addClass,
      removeClass,
      getEventPosition,
    },
    events: {
      EventEmitter,
      preventEvent,
      stopEvent,
    },
    animation: {
      AnimationManager,
      getEasingFunction,
    },
    accessibility: {
      handleKnobKeyboard,
      announceToScreenReader,
      prefersReducedMotion,
    },
    validation: {
      validateOptions,
      validateValue,
      validateElement,
    },
  },

  // Version information
  version: "1.0.0",
};

export default KnobRotatorAPI;

// Auto-register jQuery plugin if available
import { autoRegisterJQueryPlugin } from "./jquery/plugin";
autoRegisterJQueryPlugin();

// Auto-initialize knobs on DOM ready
if (typeof window !== "undefined") {
  const autoInitOnReady = () => {
    // Check for auto-init attribute on document
    if (document.documentElement.hasAttribute("data-knob-auto-init")) {
      autoInit();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoInitOnReady);
  } else {
    autoInitOnReady();
  }
}

// Global error handling for development
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  window.addEventListener("error", (event) => {
    if (event.error?.stack?.includes("KnobRotator")) {
      console.error("KnobRotator Error:", event.error);
    }
  });
}

// TypeScript module augmentation for global access
declare global {
  interface Window {
    KnobRotator?: typeof KnobRotatorAPI;
  }
}

// Make available globally in browser environments
if (typeof window !== "undefined") {
  window.KnobRotator = KnobRotatorAPI;
}
