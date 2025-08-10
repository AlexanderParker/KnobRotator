/**
 * DOM utility functions for KnobRotator
 */

import { Position } from "../types/interfaces";

/**
 * Creates an HTML element with specified attributes and properties
 */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  attributes?: Record<string, string>,
  properties?: Partial<HTMLElementTagNameMap[K]>
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName);

  if (attributes) {
    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, value);
    });
  }

  if (properties) {
    Object.assign(element, properties);
  }

  return element;
}

/**
 * Adds CSS classes to an element
 */
export function addClass(element: HTMLElement, ...classNames: string[]): void {
  element.classList.add(...classNames.filter((name) => name.trim().length > 0));
}

/**
 * Removes CSS classes from an element
 */
export function removeClass(element: HTMLElement, ...classNames: string[]): void {
  element.classList.remove(...classNames.filter((name) => name.trim().length > 0));
}

/**
 * Toggles CSS classes on an element
 */
export function toggleClass(element: HTMLElement, className: string, force?: boolean): boolean {
  return element.classList.toggle(className, force);
}

/**
 * Checks if an element has a CSS class
 */
export function hasClass(element: HTMLElement, className: string): boolean {
  return element.classList.contains(className);
}

/**
 * Sets CSS custom properties (variables) on an element
 */
export function setCSSProperties(element: HTMLElement, properties: Record<string, string | number>): void {
  Object.entries(properties).forEach(([property, value]) => {
    const cssProperty = property.startsWith("--") ? property : `--${property}`;
    element.style.setProperty(cssProperty, String(value));
  });
}

/**
 * Gets CSS custom property value from an element
 */
export function getCSSProperty(element: HTMLElement, property: string): string {
  const cssProperty = property.startsWith("--") ? property : `--${property}`;
  return getComputedStyle(element).getPropertyValue(cssProperty).trim();
}

/**
 * Gets the position of a mouse or touch event
 */
export function getEventPosition(event: MouseEvent | TouchEvent): Position {
  if ("touches" in event && event.touches.length > 0) {
    const touch = event.touches[0];
    return { x: touch.clientX, y: touch.clientY };
  } else if ("changedTouches" in event && event.changedTouches.length > 0) {
    const touch = event.changedTouches[0];
    return { x: touch.clientX, y: touch.clientY };
  } else {
    const mouseEvent = event as MouseEvent;
    return { x: mouseEvent.clientX, y: mouseEvent.clientY };
  }
}

/**
 * Gets the bounding rectangle of an element
 */
export function getElementBounds(element: HTMLElement): DOMRect {
  return element.getBoundingClientRect();
}

/**
 * Gets the center point of an element
 */
export function getElementCenter(element: HTMLElement): Position {
  const bounds = getElementBounds(element);
  return {
    x: bounds.left + bounds.width / 2,
    y: bounds.top + bounds.height / 2,
  };
}

/**
 * Calculates the relative position within an element
 */
export function getRelativePosition(element: HTMLElement, clientX: number, clientY: number): Position {
  const bounds = getElementBounds(element);
  return {
    x: clientX - bounds.left,
    y: clientY - bounds.top,
  };
}

/**
 * Checks if a point is within an element's bounds
 */
export function isPointInElement(element: HTMLElement, x: number, y: number): boolean {
  const bounds = getElementBounds(element);
  return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
}

/**
 * Prevents default behavior and stops event propagation
 */
export function preventEvent(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
}

/**
 * Adds event listener with optional passive flag
 */
export function addEventListener<K extends keyof HTMLElementEventMap>(
  element: HTMLElement,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
  options?: boolean | AddEventListenerOptions
): void {
  element.addEventListener(type, listener, options);
}

/**
 * Removes event listener
 */
export function removeEventListener<K extends keyof HTMLElementEventMap>(
  element: HTMLElement,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
  options?: boolean | EventListenerOptions
): void {
  element.removeEventListener(type, listener, options);
}

/**
 * Creates a throttled version of a function
 */
export function throttle<T extends (...args: any[]) => void>(func: T, delay: number): (...args: Parameters<T>) => void {
  let timeoutId: number | undefined;
  let lastExecTime = 0;

  return (...args: Parameters<T>) => {
    const currentTime = Date.now();

    if (currentTime - lastExecTime > delay) {
      func(...args);
      lastExecTime = currentTime;
    } else {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = window.setTimeout(() => {
        func(...args);
        lastExecTime = Date.now();
      }, delay - (currentTime - lastExecTime));
    }
  };
}

/**
 * Creates a debounced version of a function
 */
export function debounce<T extends (...args: any[]) => void>(func: T, delay: number): (...args: Parameters<T>) => void {
  let timeoutId: number | undefined;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = window.setTimeout(() => func(...args), delay);
  };
}

/**
 * Safely focuses an element
 */
export function focusElement(element: HTMLElement): void {
  try {
    if (element.focus) {
      element.focus();
    }
  } catch (error) {
    // Focus might fail in some browsers/circumstances
    console.warn("Failed to focus element:", error);
  }
}

/**
 * Safely blurs an element
 */
export function blurElement(element: HTMLElement): void {
  try {
    if (element.blur) {
      element.blur();
    }
  } catch (error) {
    // Blur might fail in some browsers/circumstances
    console.warn("Failed to blur element:", error);
  }
}

/**
 * Checks if an element is visible in the viewport
 */
export function isElementVisible(element: HTMLElement): boolean {
  const bounds = getElementBounds(element);
  return bounds.width > 0 && bounds.height > 0 && bounds.bottom > 0 && bounds.right > 0 && bounds.top < window.innerHeight && bounds.left < window.innerWidth;
}

/**
 * Gets the computed style of an element
 */
export function getComputedStyleProperty(element: HTMLElement, property: string): string {
  return getComputedStyle(element).getPropertyValue(property);
}

/**
 * Sets multiple style properties on an element
 */
export function setStyles(element: HTMLElement, styles: Partial<CSSStyleDeclaration>): void {
  Object.assign(element.style, styles);
}

/**
 * Creates a DocumentFragment from HTML string
 */
export function createDocumentFragment(html: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  return template.content;
}

/**
 * Safely removes an element from the DOM
 */
export function removeElement(element: HTMLElement): void {
  if (element.parentNode) {
    element.parentNode.removeChild(element);
  }
}

/**
 * Gets the scroll position of the window or an element
 */
export function getScrollPosition(element?: HTMLElement): Position {
  if (element) {
    return { x: element.scrollLeft, y: element.scrollTop };
  }
  return {
    x: window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0,
    y: window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0,
  };
}

/**
 * Checks if the current environment supports touch events
 */
export function supportsTouchEvents(): boolean {
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}

/**
 * Checks if the current environment supports pointer events
 */
export function supportsPointerEvents(): boolean {
  return "onpointerdown" in window;
}

/**
 * Gets the device pixel ratio
 */
export function getDevicePixelRatio(): number {
  return window.devicePixelRatio || 1;
}
