/**
 * Test setup configuration for Jest
 */

// Mock requestAnimationFrame and cancelAnimationFrame
global.requestAnimationFrame = (callback: FrameRequestCallback): number => {
  return setTimeout(callback, 16);
};

global.cancelAnimationFrame = (id: number): void => {
  clearTimeout(id);
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    // Mock implementation
  }

  observe(): void {
    // Mock implementation
  }

  unobserve(): void {
    // Mock implementation
  }

  disconnect(): void {
    // Mock implementation
  }
};

// Mock CSS.supports
if (!global.CSS) {
  global.CSS = {
    supports: (property: string, value?: string): boolean => {
      // Mock basic support for CSS custom properties
      if (property === "--test" && value === "value") {
        return true;
      }
      return false;
    },
  } as any;
}

// Mock touch events
Object.defineProperty(window, "ontouchstart", {
  value: undefined,
  writable: true,
});

Object.defineProperty(navigator, "maxTouchPoints", {
  value: 0,
  writable: true,
});

// Mock pointer events
Object.defineProperty(window, "onpointerdown", {
  value: undefined,
  writable: true,
});

// Add custom matchers for testing
expect.extend({
  toBeWithinRange(received: number, min: number, max: number) {
    const pass = received >= min && received <= max;
    if (pass) {
      return {
        message: () => `expected ${received} not to be within range ${min} - ${max}`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be within range ${min} - ${max}`,
        pass: false,
      };
    }
  },
});

// Extend Jest matchers
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeWithinRange(min: number, max: number): R;
    }
  }
}
