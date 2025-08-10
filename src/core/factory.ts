/**
 * Factory functions for creating KnobRotator instances
 */

import { KnobRotator } from "./KnobRotator";
import { KnobManager } from "./KnobManager";
import { KnobRotatorOptions, KnobRotatorInstance } from "../types/interfaces";
import { validateElement } from "../utils/validation";

/**
 * Creates a single KnobRotator instance
 */
export function createKnob(element: HTMLElement | string, options?: Partial<KnobRotatorOptions>): KnobRotatorInstance {
  // Resolve element
  const resolvedElement = typeof element === "string" ? (document.querySelector(element) as HTMLElement) : element;

  if (!resolvedElement) {
    throw new Error(`Element not found: ${element}`);
  }

  const validation = validateElement(resolvedElement);
  if (!validation.isValid) {
    throw new Error(`Invalid element: ${validation.error}`);
  }

  const manager = KnobManager.getInstance();
  return manager.create(resolvedElement, options);
}

/**
 * Creates multiple KnobRotator instances from a selector
 */
export function createKnobs(selector: string, options?: Partial<KnobRotatorOptions>, root: Document | HTMLElement = document): KnobRotatorInstance[] {
  const elements = Array.from(root.querySelectorAll(selector)) as HTMLElement[];

  if (elements.length === 0) {
    console.warn(`No elements found for selector: ${selector}`);
    return [];
  }

  const manager = KnobManager.getInstance();
  const knobs: KnobRotatorInstance[] = [];

  elements.forEach((element) => {
    try {
      // Skip if already has a knob
      if (manager.has(element)) {
        knobs.push(manager.get(element)!);
        return;
      }

      const knob = manager.create(element, options);
      knobs.push(knob);
    } catch (error) {
      console.error("Failed to create knob for element:", error, element);
    }
  });

  return knobs;
}

/**
 * Gets an existing KnobRotator instance
 */
export function getKnob(element: HTMLElement | string): KnobRotatorInstance | undefined {
  const resolvedElement = typeof element === "string" ? (document.querySelector(element) as HTMLElement) : element;

  if (!resolvedElement) {
    return undefined;
  }

  const manager = KnobManager.getInstance();
  return manager.get(resolvedElement);
}

/**
 * Destroys a KnobRotator instance
 */
export function destroyKnob(element: HTMLElement | string): boolean {
  const resolvedElement = typeof element === "string" ? (document.querySelector(element) as HTMLElement) : element;

  if (!resolvedElement) {
    return false;
  }

  const manager = KnobManager.getInstance();
  return manager.destroy(resolvedElement);
}

/**
 * Auto-initializes knobs based on data attributes
 */
export function autoInit(root: Document | HTMLElement = document): KnobRotatorInstance[] {
  const manager = KnobManager.getInstance();
  return manager.autoInit(root);
}

/**
 * Gets all KnobRotator instances
 */
export function getAllKnobs(): KnobRotatorInstance[] {
  const manager = KnobManager.getInstance();
  return manager.getAll();
}

/**
 * Destroys all KnobRotator instances
 */
export function destroyAll(): void {
  const manager = KnobManager.getInstance();
  manager.destroyAll();
}

/**
 * Creates a knob with predefined presets
 */
export function createKnobWithPreset(
  element: HTMLElement | string,
  preset: "volume" | "pan" | "eq" | "filter" | "tempo" | "custom",
  customOptions?: Partial<KnobRotatorOptions>
): KnobRotatorInstance {
  const presets: Record<string, Partial<KnobRotatorOptions>> = {
    volume: {
      minimumValue: 0,
      maximumValue: 100,
      dragVertical: true,
      detent: false,
      ariaLabel: "Volume Control",
      animationDuration: 150,
    },
    pan: {
      minimumValue: -100,
      maximumValue: 100,
      dragVertical: false,
      detent: true,
      detentValue: 0,
      detentThreshold: 5,
      ariaLabel: "Pan Control",
      animationDuration: 200,
    },
    eq: {
      minimumValue: -12,
      maximumValue: 12,
      dragVertical: true,
      detent: true,
      detentValue: 0,
      detentThreshold: 1,
      ariaLabel: "EQ Control",
      keyboardStep: 0.5,
    },
    filter: {
      minimumValue: 20,
      maximumValue: 20000,
      dragVertical: true,
      detent: false,
      ariaLabel: "Filter Frequency",
      discreteSteps: false,
    },
    tempo: {
      minimumValue: 60,
      maximumValue: 200,
      dragVertical: true,
      detent: false,
      ariaLabel: "Tempo Control",
      discreteSteps: true,
      stepCount: 141,
    },
    custom: {},
  };

  const presetOptions = presets[preset] || {};
  const finalOptions = { ...presetOptions, ...customOptions };

  return createKnob(element, finalOptions);
}

/**
 * Creates a group of linked knobs that share certain behaviors
 */
export class KnobGroup {
  private knobs: Set<KnobRotatorInstance> = new Set();
  private linkValues = false;
  private linkEnabled = false;

  constructor(options?: { linkValues?: boolean; linkEnabled?: boolean }) {
    this.linkValues = options?.linkValues || false;
    this.linkEnabled = options?.linkEnabled || false;
  }

  /**
   * Adds a knob to the group
   */
  add(knob: KnobRotatorInstance): void {
    this.knobs.add(knob);

    if (this.linkValues) {
      knob.on("change", this.handleValueChange);
    }
  }

  /**
   * Removes a knob from the group
   */
  remove(knob: KnobRotatorInstance): void {
    this.knobs.delete(knob);
    knob.off("change", this.handleValueChange);
  }

  /**
   * Gets all knobs in the group
   */
  getAll(): KnobRotatorInstance[] {
    return Array.from(this.knobs);
  }

  /**
   * Sets the same value for all knobs
   */
  setValue(value: number, animate = false): void {
    this.knobs.forEach((knob) => {
      try {
        knob.setValue(value, animate);
      } catch (error) {
        console.warn("Failed to set value for grouped knob:", error);
      }
    });
  }

  /**
   * Sets the same options for all knobs
   */
  setOptions(options: Partial<KnobRotatorOptions>): void {
    this.knobs.forEach((knob) => {
      try {
        knob.setOptions(options);
      } catch (error) {
        console.warn("Failed to set options for grouped knob:", error);
      }
    });
  }

  /**
   * Enables all knobs in the group
   */
  enable(): void {
    this.knobs.forEach((knob) => knob.enable());
  }

  /**
   * Disables all knobs in the group
   */
  disable(): void {
    this.knobs.forEach((knob) => knob.disable());
  }

  /**
   * Destroys all knobs in the group
   */
  destroy(): void {
    this.knobs.forEach((knob) => {
      knob.off("change", this.handleValueChange);
      knob.destroy();
    });
    this.knobs.clear();
  }

  /**
   * Gets the average value of all knobs
   */
  getAverageValue(): number {
    if (this.knobs.size === 0) return 0;

    const sum = Array.from(this.knobs).reduce((total, knob) => total + knob.getValue(), 0);
    return sum / this.knobs.size;
  }

  /**
   * Gets the range of values (min and max)
   */
  getValueRange(): { min: number; max: number } {
    if (this.knobs.size === 0) return { min: 0, max: 0 };

    const values = Array.from(this.knobs).map((knob) => knob.getValue());
    return {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  /**
   * Handles value changes for linked knobs
   */
  private handleValueChange = (event: any): void => {
    if (!this.linkValues) return;

    const sourceKnob = event.knob;
    const newValue = event.value;

    // Update all other knobs to the same value
    this.knobs.forEach((knob) => {
      if (knob !== sourceKnob) {
        try {
          knob.setValue(newValue, false);
        } catch (error) {
          // Ignore errors for knobs that can't accept the value
        }
      }
    });
  };
}

/**
 * Utility function to create a knob group
 */
export function createKnobGroup(
  knobs: KnobRotatorInstance[],
  options?: {
    linkValues?: boolean;
    linkEnabled?: boolean;
  }
): KnobGroup {
  const group = new KnobGroup(options);
  knobs.forEach((knob) => group.add(knob));
  return group;
}
