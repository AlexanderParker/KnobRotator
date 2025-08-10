/**
 * Event handling utilities for KnobRotator
 */

import { KnobRotatorEvent } from "../types/interfaces";

/**
 * Simple event emitter class
 */
export class EventEmitter {
  private listeners: Map<string, Set<Function>> = new Map();

  /**
   * Add an event listener
   */
  on(event: string, listener: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  /**
   * Remove an event listener
   */
  off(event: string, listener?: Function): void {
    const eventListeners = this.listeners.get(event);
    if (!eventListeners) return;

    if (listener) {
      eventListeners.delete(listener);
      if (eventListeners.size === 0) {
        this.listeners.delete(event);
      }
    } else {
      this.listeners.delete(event);
    }
  }

  /**
   * Add a one-time event listener
   */
  once(event: string, listener: Function): void {
    const onceWrapper = (...args: any[]) => {
      this.off(event, onceWrapper);
      listener(...args);
    };
    this.on(event, onceWrapper);
  }

  /**
   * Emit an event
   */
  emit(event: string, ...args: any[]): void {
    const eventListeners = this.listeners.get(event);
    if (!eventListeners) return;

    // Create a copy to avoid issues if listeners are modified during emission
    const listeners = Array.from(eventListeners);
    listeners.forEach((listener) => {
      try {
        listener(...args);
      } catch (error) {
        console.error(`Error in event listener for '${event}':`, error);
      }
    });
  }

  /**
   * Get the number of listeners for an event
   */
  listenerCount(event: string): number {
    const eventListeners = this.listeners.get(event);
    return eventListeners ? eventListeners.size : 0;
  }

  /**
   * Get all event names that have listeners
   */
  eventNames(): string[] {
    return Array.from(this.listeners.keys());
  }

  /**
   * Remove all listeners
   */
  removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}

/**
 * Creates a custom KnobRotator event
 */
export function createKnobEvent(type: string, data: Partial<KnobRotatorEvent>): KnobRotatorEvent {
  return {
    type,
    value: 0,
    previousValue: 0,
    frame: 0,
    previousFrame: 0,
    knob: null as any, // Will be set by the caller
    ...data,
  };
}

/**
 * Normalizes wheel event delta values across browsers
 */
export function normalizeWheelDelta(event: WheelEvent): number {
  let delta = 0;

  if (event.deltaY) {
    delta = event.deltaY;
  } else if ((event as any).wheelDelta) {
    delta = -(event as any).wheelDelta;
  } else if ((event as any).detail) {
    delta = (event as any).detail;
  }

  // Normalize the delta value
  return delta > 0 ? 1 : delta < 0 ? -1 : 0;
}

/**
 * Gets the primary pointer from a pointer event
 */
export function getPrimaryPointer(event: PointerEvent): PointerEvent {
  return event;
}

/**
 * Gets the primary touch from a touch event
 */
export function getPrimaryTouch(event: TouchEvent): Touch | null {
  if (event.touches.length > 0) {
    return event.touches[0];
  }
  if (event.changedTouches.length > 0) {
    return event.changedTouches[0];
  }
  return null;
}

/**
 * Checks if an event is a primary button click
 */
export function isPrimaryButton(event: MouseEvent | PointerEvent): boolean {
  return event.button === 0;
}

/**
 * Checks if an event has modifier keys pressed
 */
export function hasModifierKeys(event: KeyboardEvent | MouseEvent | PointerEvent): boolean {
  return event.ctrlKey || event.altKey || event.shiftKey || event.metaKey;
}

/**
 * Prevents context menu from appearing
 */
export function preventContextMenu(element: HTMLElement): () => void {
  const handler = (event: Event) => {
    event.preventDefault();
    return false;
  };

  element.addEventListener("contextmenu", handler);

  return () => {
    element.removeEventListener("contextmenu", handler);
  };
}

/**
 * Prevents text selection during drag operations
 */
export function preventSelection(): () => void {
  const originalUserSelect = document.body.style.userSelect;
  const originalWebkitUserSelect = (document.body.style as any).webkitUserSelect;
  const originalMozUserSelect = (document.body.style as any).mozUserSelect;
  const originalMsUserSelect = (document.body.style as any).msUserSelect;

  document.body.style.userSelect = "none";
  (document.body.style as any).webkitUserSelect = "none";
  (document.body.style as any).mozUserSelect = "none";
  (document.body.style as any).msUserSelect = "none";

  return () => {
    document.body.style.userSelect = originalUserSelect;
    (document.body.style as any).webkitUserSelect = originalWebkitUserSelect;
    (document.body.style as any).mozUserSelect = originalMozUserSelect;
    (document.body.style as any).msUserSelect = originalMsUserSelect;
  };
}

/**
 * Creates a passive event listener options object if supported
 */
export function getPassiveEventOptions(): boolean | { passive: boolean } {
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

  return supportsPassive ? { passive: true } : false;
}

/**
 * Checks if the event target is an input element
 */
export function isInputElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName.toLowerCase();
  return ["input", "textarea", "select"].includes(tagName) || target.contentEditable === "true";
}

/**
 * Safely stops event propagation and prevents default
 */
export function stopEvent(event: Event): void {
  try {
    event.stopPropagation();
    event.preventDefault();
  } catch (error) {
    // Some events might not support these methods
    console.warn("Failed to stop event:", error);
  }
}

/**
 * Creates a promise that resolves when a specific event is fired
 */
export function waitForEvent<T extends Event>(target: EventTarget, eventType: string, timeout?: number): Promise<T> {
  return new Promise((resolve, reject) => {
    let timeoutId: number | undefined;

    const handler = (event: Event) => {
      target.removeEventListener(eventType, handler);
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      resolve(event as T);
    };

    target.addEventListener(eventType, handler);

    if (timeout) {
      timeoutId = window.setTimeout(() => {
        target.removeEventListener(eventType, handler);
        reject(new Error(`Timeout waiting for event: ${eventType}`));
      }, timeout);
    }
  });
}

/**
 * Dispatches a custom event on an element
 */
export function dispatchCustomEvent(element: HTMLElement, eventType: string, detail?: any, options?: EventInit): boolean {
  const event = new CustomEvent(eventType, {
    detail,
    bubbles: true,
    cancelable: true,
    ...options,
  });

  return element.dispatchEvent(event);
}

/**
 * Creates a keyboard event handler that filters by key
 */
export function createKeyHandler(
  keys: string | string[],
  handler: (event: KeyboardEvent) => void,
  options?: { preventDefault?: boolean; stopPropagation?: boolean }
): (event: KeyboardEvent) => void {
  const keySet = new Set(Array.isArray(keys) ? keys : [keys]);

  return (event: KeyboardEvent) => {
    if (keySet.has(event.key) || keySet.has(event.code)) {
      if (options?.preventDefault) {
        event.preventDefault();
      }
      if (options?.stopPropagation) {
        event.stopPropagation();
      }
      handler(event);
    }
  };
}
