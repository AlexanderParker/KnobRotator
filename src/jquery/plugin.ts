/**
 * jQuery plugin integration for KnobRotator
 */

import { KnobRotatorOptions, KnobRotatorInstance } from "../types/interfaces";
import { JQueryKnobRotatorPlugin } from "../types/jquery";
import { createKnob, getKnob, destroyKnob } from "../core/factory";

declare global {
  interface Window {
    jQuery?: JQueryStatic;
    $?: JQueryStatic;
  }
}

/**
 * jQuery plugin implementation
 */
function knobRotatorPlugin(this: JQuery, ...args: any[]): any {
  // Handle method calls
  if (typeof args[0] === "string") {
    const method = args[0];
    const methodArgs = args.slice(1);

    // Handle methods that return values from the first element
    if (["getValue", "getOptions", "isEnabled", "getInstance"].includes(method)) {
      if (this.length === 0) {
        return undefined;
      }

      const element = this[0] as HTMLElement;
      const knob = getKnob(element);

      if (!knob) {
        if (method === "getInstance") {
          return undefined;
        }
        throw new Error(`KnobRotator not found on element for method: ${method}`);
      }

      switch (method) {
        case "getValue":
          return knob.getValue();
        case "getOptions":
          return knob.getOptions();
        case "isEnabled":
          return knob.isEnabled();
        case "getInstance":
          return knob;
        default:
          return undefined;
      }
    }

    // Handle methods that operate on all elements and return jQuery object
    return this.each(function () {
      const element = this as HTMLElement;
      const knob = getKnob(element);

      if (!knob) {
        throw new Error(`KnobRotator not found on element for method: ${method}`);
      }

      switch (method) {
        case "setValue":
          knob.setValue(methodArgs[0], methodArgs[1]);
          break;
        case "setOptions":
          knob.setOptions(methodArgs[0]);
          break;
        case "enable":
          knob.enable();
          break;
        case "disable":
          knob.disable();
          break;
        case "destroy":
          knob.destroy();
          break;
        case "refresh":
          knob.refresh();
          break;
        default:
          // Try to call the method directly on the knob instance
          if (typeof (knob as any)[method] === "function") {
            (knob as any)[method](...methodArgs);
          } else {
            throw new Error(`Unknown method: ${method}`);
          }
      }
    });
  }

  // Handle initialization
  const options = args[0] as Partial<KnobRotatorOptions> | undefined;

  return this.each(function () {
    const element = this as HTMLElement;

    // Skip if already initialized
    if (getKnob(element)) {
      console.warn("KnobRotator already initialized on element:", element);
      return;
    }

    try {
      createKnob(element, options);
    } catch (error) {
      console.error("Failed to initialize KnobRotator:", error, element);
    }
  });
}

/**
 * Registers the jQuery plugin
 */
export function registerJQueryPlugin(): void {
  // Check if jQuery is available
  const $ = window.jQuery || window.$;

  if (!$ || typeof $.fn !== "object") {
    console.warn("jQuery not found. KnobRotator jQuery plugin not registered.");
    return;
  }

  // Check if plugin is already registered
  if ($.fn.knobRotator) {
    console.warn("KnobRotator jQuery plugin already registered.");
    return;
  }

  // Register the plugin
  $.fn.knobRotator = knobRotatorPlugin as JQueryKnobRotatorPlugin;

  // Add static methods to jQuery
  $.knobRotator = {
    /**
     * Creates knobs from a selector
     */
    create: function (selector: string, options?: Partial<KnobRotatorOptions>): JQuery {
      return $(selector).knobRotator(options);
    },

    /**
     * Gets all KnobRotator instances as jQuery objects
     */
    getAll: function (): JQuery {
      const elements = document.querySelectorAll("[data-knob-rotator-initialized]");
      return $(elements);
    },

    /**
     * Destroys all KnobRotator instances
     */
    destroyAll: function (): void {
      $("[data-knob-rotator-initialized]").knobRotator("destroy");
    },

    /**
     * Auto-initializes knobs based on data attributes
     */
    autoInit: function (root?: string | HTMLElement): JQuery {
      const $root = root ? $(root) : $(document);
      return $root.find("[data-knob-rotator]").knobRotator();
    },

    /**
     * Sets default options for all future knob instances
     */
    setDefaults: function (options: Partial<KnobRotatorOptions>): void {
      // This would require modifying the DEFAULT_OPTIONS constant
      console.warn("setDefaults is not yet implemented");
    },

    /**
     * Gets version information
     */
    version: "1.0.0",
  };

  console.info("KnobRotator jQuery plugin registered successfully");
}

/**
 * Auto-register the plugin if jQuery is already available
 */
export function autoRegisterJQueryPlugin(): void {
  if (typeof window !== "undefined") {
    // Register immediately if jQuery is available
    if (window.jQuery || window.$) {
      registerJQueryPlugin();
    } else {
      // Wait for jQuery to be loaded
      const checkForJQuery = () => {
        if (window.jQuery || window.$) {
          registerJQueryPlugin();
        } else {
          setTimeout(checkForJQuery, 50);
        }
      };

      // Start checking after DOM is ready
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", checkForJQuery);
      } else {
        checkForJQuery();
      }
    }
  }
}

/**
 * jQuery plugin utilities
 */
export const jQueryUtils = {
  /**
   * Converts a jQuery object to an array of HTMLElements
   */
  toElementArray: function ($elements: JQuery): HTMLElement[] {
    return Array.from($elements).filter((el): el is HTMLElement => el instanceof HTMLElement);
  },

  /**
   * Gets knob instances from a jQuery object
   */
  getKnobInstances: function ($elements: JQuery): KnobRotatorInstance[] {
    return this.toElementArray($elements)
      .map((element) => getKnob(element))
      .filter((knob): knob is KnobRotatorInstance => knob !== undefined);
  },

  /**
   * Chains multiple method calls
   */
  chainMethods: function (
    $elements: JQuery,
    methods: Array<{
      method: string;
      args?: any[];
    }>
  ): JQuery {
    methods.forEach(({ method, args = [] }) => {
      ($elements as any).knobRotator(method, ...args);
    });
    return $elements;
  },

  /**
   * Bulk operations helper
   */
  bulkOperation: function ($elements: JQuery, operation: (knob: KnobRotatorInstance) => void): JQuery {
    const knobs = this.getKnobInstances($elements);
    knobs.forEach(operation);
    return $elements;
  },
};

// Type augmentation for jQuery static methods
declare global {
  interface JQueryStatic {
    knobRotator?: {
      create(selector: string, options?: Partial<KnobRotatorOptions>): JQuery;
      getAll(): JQuery;
      destroyAll(): void;
      autoInit(root?: string | HTMLElement): JQuery;
      setDefaults(options: Partial<KnobRotatorOptions>): void;
      version: string;
    };
  }
}
