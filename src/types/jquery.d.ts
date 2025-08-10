/**
 * jQuery plugin type definitions for KnobRotator
 */

import { KnobRotatorOptions, KnobRotatorInstance } from "./interfaces";

declare global {
  interface JQuery {
    /**
     * Initialize KnobRotator on jQuery elements
     */
    knobRotator(options?: KnobRotatorOptions): JQuery;

    /**
     * Call KnobRotator methods
     */
    knobRotator(method: "getValue"): number;
    knobRotator(method: "setValue", value: number, animate?: boolean): JQuery;
    knobRotator(method: "getOptions"): Readonly<KnobRotatorOptions>;
    knobRotator(method: "setOptions", options: Partial<KnobRotatorOptions>): JQuery;
    knobRotator(method: "enable"): JQuery;
    knobRotator(method: "disable"): JQuery;
    knobRotator(method: "isEnabled"): boolean;
    knobRotator(method: "destroy"): JQuery;
    knobRotator(method: "refresh"): JQuery;
    knobRotator(method: "getInstance"): KnobRotatorInstance | undefined;

    /**
     * Generic method call
     */
    knobRotator(method: string, ...args: any[]): any;
  }
}

/**
 * jQuery plugin interface
 */
export interface JQueryKnobRotatorPlugin {
  (options?: KnobRotatorOptions): JQuery;
  (method: string, ...args: any[]): any;
}
