/**
 * Accessibility utilities for KnobRotator
 */

import { KEYBOARD_KEYS } from "../types/constants";

/**
 * ARIA attributes for knob elements
 */
export interface AriaAttributes {
  "aria-label"?: string;
  "aria-valuemin"?: string;
  "aria-valuemax"?: string;
  "aria-valuenow"?: string;
  "aria-valuetext"?: string;
  "aria-orientation"?: "horizontal" | "vertical";
  "aria-disabled"?: string;
  "aria-readonly"?: string;
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  role?: string;
  tabindex?: string;
}

/**
 * Sets ARIA attributes on an element
 */
export function setAriaAttributes(element: HTMLElement, attributes: AriaAttributes): void {
  Object.entries(attributes).forEach(([key, value]) => {
    if (value !== undefined) {
      element.setAttribute(key, value);
    } else {
      element.removeAttribute(key);
    }
  });
}

/**
 * Updates ARIA value attributes for a knob
 */
export function updateAriaValue(element: HTMLElement, value: number, min: number, max: number, valueText?: string): void {
  const attributes: AriaAttributes = {
    "aria-valuenow": value.toString(),
    "aria-valuemin": min.toString(),
    "aria-valuemax": max.toString(),
  };

  if (valueText) {
    attributes["aria-valuetext"] = valueText;
  }

  setAriaAttributes(element, attributes);
}

/**
 * Formats a value as percentage for screen readers
 */
export function formatValueAsPercentage(value: number, min: number, max: number): string {
  const percentage = Math.round(((value - min) / (max - min)) * 100);
  return `${percentage}%`;
}

/**
 * Formats a value with units for screen readers
 */
export function formatValueWithUnits(value: number, units?: string, decimals = 0): string {
  const formattedValue = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();
  return units ? `${formattedValue} ${units}` : formattedValue;
}

/**
 * Creates a screen reader announcement
 */
export function announceToScreenReader(message: string, priority: "polite" | "assertive" = "polite"): void {
  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", priority);
  announcer.setAttribute("aria-atomic", "true");
  announcer.style.position = "absolute";
  announcer.style.left = "-10000px";
  announcer.style.width = "1px";
  announcer.style.height = "1px";
  announcer.style.overflow = "hidden";

  document.body.appendChild(announcer);

  // Use timeout to ensure screen reader picks up the change
  setTimeout(() => {
    announcer.textContent = message;

    // Remove after announcement
    setTimeout(() => {
      if (announcer.parentNode) {
        announcer.parentNode.removeChild(announcer);
      }
    }, 1000);
  }, 100);
}

/**
 * Checks if an element is focusable
 */
export function isFocusable(element: HTMLElement): boolean {
  if (element.tabIndex < 0) return false;
  if (element.hasAttribute("disabled")) return false;
  if (element.getAttribute("aria-disabled") === "true") return false;

  const tagName = element.tagName.toLowerCase();
  const focusableTags = ["input", "button", "select", "textarea", "a"];

  if (focusableTags.includes(tagName)) {
    return true;
  }

  return element.tabIndex >= 0;
}

/**
 * Gets the next focusable element in the document
 */
export function getNextFocusableElement(current: HTMLElement, reverse = false): HTMLElement | null {
  const focusableElements = Array.from(document.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((el) =>
    isFocusable(el as HTMLElement)
  ) as HTMLElement[];

  const currentIndex = focusableElements.indexOf(current);
  if (currentIndex === -1) return null;

  const nextIndex = reverse ? currentIndex - 1 : currentIndex + 1;

  if (nextIndex < 0) {
    return focusableElements[focusableElements.length - 1];
  } else if (nextIndex >= focusableElements.length) {
    return focusableElements[0];
  }

  return focusableElements[nextIndex];
}

/**
 * Handles keyboard navigation for knobs
 */
export function handleKnobKeyboard(
  event: KeyboardEvent,
  currentValue: number,
  min: number,
  max: number,
  step: number,
  largeStep?: number,
  onValueChange?: (value: number) => void
): boolean {
  const { key } = event;
  let newValue = currentValue;
  let handled = false;

  // Calculate step sizes
  const normalStep = step;
  const bigStep = largeStep || (max - min) / 10;

  switch (key) {
    case KEYBOARD_KEYS.ARROW_UP:
    case KEYBOARD_KEYS.ARROW_RIGHT:
      newValue = Math.min(max, currentValue + normalStep);
      handled = true;
      break;

    case KEYBOARD_KEYS.ARROW_DOWN:
    case KEYBOARD_KEYS.ARROW_LEFT:
      newValue = Math.max(min, currentValue - normalStep);
      handled = true;
      break;

    case KEYBOARD_KEYS.PAGE_UP:
      newValue = Math.min(max, currentValue + bigStep);
      handled = true;
      break;

    case KEYBOARD_KEYS.PAGE_DOWN:
      newValue = Math.max(min, currentValue - bigStep);
      handled = true;
      break;

    case KEYBOARD_KEYS.HOME:
      newValue = min;
      handled = true;
      break;

    case KEYBOARD_KEYS.END:
      newValue = max;
      handled = true;
      break;
  }

  if (handled && onValueChange && newValue !== currentValue) {
    event.preventDefault();
    event.stopPropagation();
    onValueChange(newValue);
  }

  return handled;
}

/**
 * Creates a focus trap for modal-like behavior
 */
export class FocusTrap {
  private container: HTMLElement;
  private focusableElements: HTMLElement[] = [];
  private firstFocusableElement: HTMLElement | null = null;
  private lastFocusableElement: HTMLElement | null = null;
  private previousActiveElement: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.updateFocusableElements();
  }

  /**
   * Updates the list of focusable elements
   */
  private updateFocusableElements(): void {
    this.focusableElements = Array.from(this.container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(
      (el) => isFocusable(el as HTMLElement)
    ) as HTMLElement[];

    this.firstFocusableElement = this.focusableElements[0] || null;
    this.lastFocusableElement = this.focusableElements[this.focusableElements.length - 1] || null;
  }

  /**
   * Activates the focus trap
   */
  activate(): void {
    this.previousActiveElement = document.activeElement as HTMLElement;
    this.updateFocusableElements();

    if (this.firstFocusableElement) {
      this.firstFocusableElement.focus();
    }

    document.addEventListener("keydown", this.handleKeyDown);
  }

  /**
   * Deactivates the focus trap
   */
  deactivate(): void {
    document.removeEventListener("keydown", this.handleKeyDown);

    if (this.previousActiveElement) {
      this.previousActiveElement.focus();
    }
  }

  /**
   * Handles keydown events for focus trapping
   */
  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Tab") return;

    if (this.focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    if (event.shiftKey) {
      // Shift + Tab
      if (document.activeElement === this.firstFocusableElement) {
        event.preventDefault();
        this.lastFocusableElement?.focus();
      }
    } else {
      // Tab
      if (document.activeElement === this.lastFocusableElement) {
        event.preventDefault();
        this.firstFocusableElement?.focus();
      }
    }
  };
}

/**
 * Checks if the user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return false;
}

/**
 * Checks if the user is using a screen reader
 */
export function isUsingScreenReader(): boolean {
  // Check for common screen reader indicators
  return !!((navigator as any).userAgent?.match(/NVDA|JAWS|ORCA|VoiceOver|TalkBack/) || window.speechSynthesis || (navigator as any).tts);
}

/**
 * Creates a description element for a knob
 */
export function createKnobDescription(id: string, description: string): HTMLElement {
  const descElement = document.createElement("div");
  descElement.id = id;
  descElement.className = "knob-rotator__description";
  descElement.style.position = "absolute";
  descElement.style.left = "-10000px";
  descElement.style.width = "1px";
  descElement.style.height = "1px";
  descElement.style.overflow = "hidden";
  descElement.textContent = description;

  return descElement;
}

/**
 * Ensures proper heading hierarchy
 */
export function validateHeadingHierarchy(container: HTMLElement): void {
  const headings = Array.from(container.querySelectorAll("h1, h2, h3, h4, h5, h6"));

  if (headings.length === 0) return;

  let lastLevel = 0;

  headings.forEach((heading, index) => {
    const level = parseInt(heading.tagName.substring(1), 10);

    if (index === 0) {
      lastLevel = level;
      return;
    }

    if (level > lastLevel + 1) {
      console.warn(
        `Heading hierarchy warning: ${heading.tagName} follows ${headings[index - 1].tagName}. ` +
          "Consider using sequential heading levels for better accessibility."
      );
    }

    lastLevel = level;
  });
}
