import { KnobRotatorOptions, ValidationResult } from "../types/interfaces";
import { VALIDATION } from "../types/constants";

/**
 * Validates KnobRotator options
 */
export function validateOptions(options: Partial<KnobRotatorOptions>): ValidationResult {
  try {
    // Check minimum and maximum values
    if (options.minimumValue !== undefined && options.maximumValue !== undefined) {
      if (options.minimumValue >= options.maximumValue) {
        return {
          isValid: false,
          error: "Minimum value must be less than maximum value",
        };
      }
    }

    // Check frame count
    if (options.frameCount !== undefined) {
      if (!Number.isInteger(options.frameCount) || options.frameCount < VALIDATION.MIN_FRAME_COUNT || options.frameCount > VALIDATION.MAX_FRAME_COUNT) {
        return {
          isValid: false,
          error: `Frame count must be an integer between ${VALIDATION.MIN_FRAME_COUNT} and ${VALIDATION.MAX_FRAME_COUNT}`,
        };
      }
    }

    // Check frame dimensions
    if (options.frameWidth !== undefined) {
      if (!Number.isInteger(options.frameWidth) || options.frameWidth < VALIDATION.MIN_FRAME_SIZE || options.frameWidth > VALIDATION.MAX_FRAME_SIZE) {
        return {
          isValid: false,
          error: `Frame width must be an integer between ${VALIDATION.MIN_FRAME_SIZE} and ${VALIDATION.MAX_FRAME_SIZE}`,
        };
      }
    }

    if (options.frameHeight !== undefined) {
      if (!Number.isInteger(options.frameHeight) || options.frameHeight < VALIDATION.MIN_FRAME_SIZE || options.frameHeight > VALIDATION.MAX_FRAME_SIZE) {
        return {
          isValid: false,
          error: `Frame height must be an integer between ${VALIDATION.MIN_FRAME_SIZE} and ${VALIDATION.MAX_FRAME_SIZE}`,
        };
      }
    }

    // Check step count for discrete steps
    if (options.discreteSteps === true && options.stepCount !== undefined) {
      if (!Number.isInteger(options.stepCount) || options.stepCount < VALIDATION.MIN_STEP_COUNT || options.stepCount > VALIDATION.MAX_STEP_COUNT) {
        return {
          isValid: false,
          error: `Step count must be an integer between ${VALIDATION.MIN_STEP_COUNT} and ${VALIDATION.MAX_STEP_COUNT}`,
        };
      }
    }

    // Check drag multiplier
    if (options.dragMultiplier !== undefined) {
      if (
        typeof options.dragMultiplier !== "number" ||
        options.dragMultiplier < VALIDATION.MIN_DRAG_MULTIPLIER ||
        options.dragMultiplier > VALIDATION.MAX_DRAG_MULTIPLIER
      ) {
        return {
          isValid: false,
          error: `Drag multiplier must be a number between ${VALIDATION.MIN_DRAG_MULTIPLIER} and ${VALIDATION.MAX_DRAG_MULTIPLIER}`,
        };
      }
    }

    // Check detent threshold
    if (options.detent === true && options.detentThreshold !== undefined) {
      if (typeof options.detentThreshold !== "number" || options.detentThreshold < 0) {
        return {
          isValid: false,
          error: "Detent threshold must be a non-negative number",
        };
      }
    }

    // Check animation duration
    if (options.animationDuration !== undefined) {
      if (typeof options.animationDuration !== "number" || options.animationDuration < 0) {
        return {
          isValid: false,
          error: "Animation duration must be a non-negative number",
        };
      }
    }

    // Check keyboard step
    if (options.keyboardStep !== undefined) {
      if (typeof options.keyboardStep !== "number" || options.keyboardStep <= 0) {
        return {
          isValid: false,
          error: "Keyboard step must be a positive number",
        };
      }
    }

    // Check classes array
    if (options.classes !== undefined) {
      if (!Array.isArray(options.classes)) {
        return {
          isValid: false,
          error: "Classes must be an array of strings",
        };
      }

      for (const className of options.classes) {
        if (typeof className !== "string" || className.trim() === "") {
          return {
            isValid: false,
            error: "All class names must be non-empty strings",
          };
        }
      }
    }

    return { isValid: true };
  } catch (error) {
    return {
      isValid: false,
      error: `Validation error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}

/**
 * Validates if a value is within the specified range
 */
export function validateValue(value: number, min: number, max: number): ValidationResult {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return {
      isValid: false,
      error: "Value must be a finite number",
    };
  }

  if (value < min || value > max) {
    return {
      isValid: false,
      error: `Value must be between ${min} and ${max}`,
    };
  }

  return { isValid: true };
}

/**
 * Validates if an element is suitable for KnobRotator
 */
export function validateElement(element: Element): ValidationResult {
  if (!(element instanceof HTMLElement)) {
    return {
      isValid: false,
      error: "Element must be an HTMLElement",
    };
  }

  // Check if element is an input
  if (element.tagName.toLowerCase() === "input") {
    const inputElement = element as HTMLInputElement;
    const type = inputElement.type.toLowerCase();

    if (!["text", "number", "range"].includes(type)) {
      return {
        isValid: false,
        error: "Input element must be of type text, number, or range",
      };
    }
  }

  // Check if element is already initialized
  if (element.hasAttribute("data-knob-rotator-initialized")) {
    return {
      isValid: false,
      error: "Element is already initialized as a KnobRotator",
    };
  }

  return { isValid: true };
}

/**
 * Validates easing function
 */
export function validateEasingFunction(easing: string | ((t: number) => number)): ValidationResult {
  if (typeof easing === "string") {
    // Basic validation for CSS easing strings
    const validEasings = ["linear", "ease", "ease-in", "ease-out", "ease-in-out", "cubic-bezier"];

    const isValid = validEasings.some((valid) => easing.startsWith(valid));

    if (!isValid) {
      return {
        isValid: false,
        error: "Invalid easing string",
      };
    }
  } else if (typeof easing === "function") {
    try {
      // Test the function with a few values
      const testValues = [0, 0.5, 1];
      for (const testValue of testValues) {
        const result = easing(testValue);
        if (typeof result !== "number" || !Number.isFinite(result)) {
          return {
            isValid: false,
            error: "Easing function must return finite numbers",
          };
        }
      }
    } catch (error) {
      return {
        isValid: false,
        error: "Easing function threw an error during validation",
      };
    }
  } else {
    return {
      isValid: false,
      error: "Easing must be a string or function",
    };
  }

  return { isValid: true };
}
