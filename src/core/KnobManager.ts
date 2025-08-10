/**
 * Global knob manager for handling multiple knob instances
 */

import { KnobRotator } from "./KnobRotator";
import { KnobRotatorOptions } from "../types/interfaces";

/**
 * Manages multiple KnobRotator instances
 */
export class KnobManager {
  private static instance: KnobManager;
  private knobs: Map<HTMLElement, KnobRotator> = new Map();
  private eventListenersSetup = false;

  private constructor() {
    this.setupGlobalEventListeners();
  }

  /**
   * Gets the singleton instance
   */
  static getInstance(): KnobManager {
    if (!KnobManager.instance) {
      KnobManager.instance = new KnobManager();
    }
    return KnobManager.instance;
  }

  /**
   * Creates a new knob instance
   */
  create(element: HTMLElement, options?: Partial<KnobRotatorOptions>): KnobRotator {
    // Check if element already has a knob
    if (this.knobs.has(element)) {
      throw new Error("Element already has a KnobRotator instance");
    }

    const knob = new KnobRotator(element, options);
    this.knobs.set(element, knob);

    // Listen for destroy event to clean up
    knob.on("destroy", () => {
      this.knobs.delete(element);
    });

    return knob;
  }

  /**
   * Gets a knob instance by element
   */
  get(element: HTMLElement): KnobRotator | undefined {
    return this.knobs.get(element);
  }

  /**
   * Destroys a knob instance
   */
  destroy(element: HTMLElement): boolean {
    const knob = this.knobs.get(element);
    if (knob) {
      knob.destroy();
      return true;
    }
    return false;
  }

  /**
   * Destroys all knob instances
   */
  destroyAll(): void {
    const knobs = Array.from(this.knobs.values());
    knobs.forEach((knob) => knob.destroy());
    this.knobs.clear();
  }

  /**
   * Gets all knob instances
   */
  getAll(): KnobRotator[] {
    return Array.from(this.knobs.values());
  }

  /**
   * Gets all enabled knob instances
   */
  getAllEnabled(): KnobRotator[] {
    return this.getAll().filter((knob) => knob.isEnabled());
  }

  /**
   * Gets the number of knob instances
   */
  getCount(): number {
    return this.knobs.size;
  }

  /**
   * Checks if an element has a knob instance
   */
  has(element: HTMLElement): boolean {
    return this.knobs.has(element);
  }

  /**
   * Enables all knob instances
   */
  enableAll(): void {
    this.knobs.forEach((knob) => knob.enable());
  }

  /**
   * Disables all knob instances
   */
  disableAll(): void {
    this.knobs.forEach((knob) => knob.disable());
  }

  /**
   * Refreshes all knob instances
   */
  refreshAll(): void {
    this.knobs.forEach((knob) => knob.refresh());
  }

  /**
   * Finds knobs by selector
   */
  findBySelector(selector: string, root: Document | HTMLElement = document): KnobRotator[] {
    const elements = Array.from(root.querySelectorAll(selector)) as HTMLElement[];
    return elements.map((element) => this.knobs.get(element)).filter((knob): knob is KnobRotator => knob !== undefined);
  }

  /**
   * Auto-initializes knobs based on data attributes
   */
  autoInit(root: Document | HTMLElement = document): KnobRotator[] {
    const elements = Array.from(root.querySelectorAll("[data-knob-rotator]")) as HTMLElement[];

    const createdKnobs: KnobRotator[] = [];

    elements.forEach((element) => {
      // Skip if already initialized
      if (this.knobs.has(element)) {
        return;
      }

      try {
        // Parse options from data attributes
        const options = this.parseDataAttributes(element);
        const knob = this.create(element, options);
        createdKnobs.push(knob);
      } catch (error) {
        console.error("Failed to auto-initialize knob:", error, element);
      }
    });

    return createdKnobs;
  }

  /**
   * Parses options from data attributes
   */
  private parseDataAttributes(element: HTMLElement): Partial<KnobRotatorOptions> {
    const options: Partial<KnobRotatorOptions> = {};
    const dataset = element.dataset;

    // Helper function to parse boolean values
    const parseBoolean = (value: string | undefined): boolean | undefined => {
      if (value === undefined) return undefined;
      return value === "true" || value === "1";
    };

    // Helper function to parse number values
    const parseNumber = (value: string | undefined): number | undefined => {
      if (value === undefined) return undefined;
      const num = parseFloat(value);
      return isNaN(num) ? undefined : num;
    };

    // Helper function to parse array values
    const parseArray = (value: string | undefined): string[] | undefined => {
      if (value === undefined) return undefined;
      return value
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    };

    // Map data attributes to options
    if (dataset.knobClasses) options.classes = parseArray(dataset.knobClasses);
    if (dataset.knobFrameCount) options.frameCount = parseNumber(dataset.knobFrameCount);
    if (dataset.knobFrameWidth) options.frameWidth = parseNumber(dataset.knobFrameWidth);
    if (dataset.knobFrameHeight) options.frameHeight = parseNumber(dataset.knobFrameHeight);
    if (dataset.knobMin) options.minimumValue = parseNumber(dataset.knobMin);
    if (dataset.knobMax) options.maximumValue = parseNumber(dataset.knobMax);
    if (dataset.knobDetent) options.detent = parseBoolean(dataset.knobDetent);
    if (dataset.knobDetentValue) options.detentValue = parseNumber(dataset.knobDetentValue);
    if (dataset.knobDetentThreshold) options.detentThreshold = parseNumber(dataset.knobDetentThreshold);
    if (dataset.knobDiscreteSteps) options.discreteSteps = parseBoolean(dataset.knobDiscreteSteps);
    if (dataset.knobStepCount) options.stepCount = parseNumber(dataset.knobStepCount);
    if (dataset.knobDragVertical) options.dragVertical = parseBoolean(dataset.knobDragVertical);
    if (dataset.knobInvertDirection) options.invertDirection = parseBoolean(dataset.knobInvertDirection);
    if (dataset.knobDragMultiplier) options.dragMultiplier = parseNumber(dataset.knobDragMultiplier);
    if (dataset.knobHideInput) options.hideInput = parseBoolean(dataset.knobHideInput);
    if (dataset.knobAnimationDuration) options.animationDuration = parseNumber(dataset.knobAnimationDuration);
    if (dataset.knobAnimationEasing) options.animationEasing = dataset.knobAnimationEasing;
    if (dataset.knobTouchEnabled) options.touchEnabled = parseBoolean(dataset.knobTouchEnabled);
    if (dataset.knobKeyboardEnabled) options.keyboardEnabled = parseBoolean(dataset.knobKeyboardEnabled);
    if (dataset.knobKeyboardStep) options.keyboardStep = parseNumber(dataset.knobKeyboardStep);
    if (dataset.knobAriaLabel) options.ariaLabel = dataset.knobAriaLabel;

    return options;
  }

  /**
   * Sets up global event listeners for optimization
   */
  private setupGlobalEventListeners(): void {
    if (this.eventListenersSetup) return;

    // Handle page unload to clean up
    window.addEventListener("beforeunload", () => {
      this.destroyAll();
    });

    // Handle visibility change to pause/resume animations
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        // Pause animations when page is hidden
        this.knobs.forEach((knob) => {
          // Cancel any ongoing animations
          (knob as any).animationManager?.cancelAll();
        });
      }
    });

    this.eventListenersSetup = true;
  }

  /**
   * Gets statistics about all knobs
   */
  getStatistics(): {
    total: number;
    enabled: number;
    disabled: number;
    dragging: number;
  } {
    const knobs = this.getAll();
    const enabled = knobs.filter((knob) => knob.isEnabled());
    const disabled = knobs.filter((knob) => !knob.isEnabled());
    const dragging = knobs.filter((knob) => (knob as any).data?.isDragging);

    return {
      total: knobs.length,
      enabled: enabled.length,
      disabled: disabled.length,
      dragging: dragging.length,
    };
  }

  /**
   * Exports all knob values
   */
  exportValues(): Record<string, number> {
    const values: Record<string, number> = {};

    this.knobs.forEach((knob, element) => {
      const id = element.id || element.getAttribute("name") || `knob-${Math.random().toString(36).substr(2, 9)}`;
      values[id] = knob.getValue();
    });

    return values;
  }

  /**
   * Imports knob values
   */
  importValues(values: Record<string, number>, animate = false): void {
    Object.entries(values).forEach(([id, value]) => {
      // Try to find element by ID first, then by name
      let element = document.getElementById(id);
      if (!element) {
        element = document.querySelector(`[name="${id}"]`) as HTMLElement;
      }

      if (element) {
        const knob = this.knobs.get(element);
        if (knob) {
          try {
            knob.setValue(value, animate);
          } catch (error) {
            console.warn(`Failed to set value for knob ${id}:`, error);
          }
        }
      }
    });
  }

  /**
   * Creates a snapshot of all knob states
   */
  createSnapshot(): {
    timestamp: number;
    values: Record<string, number>;
    options: Record<string, Partial<KnobRotatorOptions>>;
  } {
    const values = this.exportValues();
    const options: Record<string, Partial<KnobRotatorOptions>> = {};

    this.knobs.forEach((knob, element) => {
      const id = element.id || element.getAttribute("name") || `knob-${Math.random().toString(36).substr(2, 9)}`;
      options[id] = knob.getOptions();
    });

    return {
      timestamp: Date.now(),
      values,
      options,
    };
  }

  /**
   * Restores from a snapshot
   */
  restoreSnapshot(
    snapshot: {
      values: Record<string, number>;
      options?: Record<string, Partial<KnobRotatorOptions>>;
    },
    animate = false
  ): void {
    // Restore values
    this.importValues(snapshot.values, animate);

    // Restore options if provided
    if (snapshot.options) {
      Object.entries(snapshot.options).forEach(([id, options]) => {
        let element = document.getElementById(id);
        if (!element) {
          element = document.querySelector(`[name="${id}"]`) as HTMLElement;
        }

        if (element) {
          const knob = this.knobs.get(element);
          if (knob) {
            try {
              knob.setOptions(options);
            } catch (error) {
              console.warn(`Failed to set options for knob ${id}:`, error);
            }
          }
        }
      });
    }
  }
}
