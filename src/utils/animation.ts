/**
 * Animation utilities for KnobRotator
 */

import { EASING_FUNCTIONS, BROWSER_SUPPORT } from "../types/constants";
import { AnimationState } from "../types/interfaces";

/**
 * Animation manager class for handling smooth value transitions
 */
export class AnimationManager {
  private animations: Map<string, AnimationState> = new Map();

  /**
   * Starts an animation
   */
  animate(
    id: string,
    startValue: number,
    targetValue: number,
    duration: number,
    easingFunction: (t: number) => number,
    onUpdate: (value: number) => void,
    onComplete?: () => void
  ): void {
    // Cancel existing animation with same ID
    this.cancel(id);

    const startTime = performance.now();

    const animationState: AnimationState = {
      startValue,
      targetValue,
      startTime,
      duration,
      easing: easingFunction,
    };

    const animate = (currentTime: number): void => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const easedProgress = easingFunction(progress);
      const currentValue = startValue + (targetValue - startValue) * easedProgress;

      onUpdate(currentValue);

      if (progress < 1) {
        animationState.requestId = requestAnimationFrame(animate);
      } else {
        this.animations.delete(id);
        if (onComplete) {
          onComplete();
        }
      }
    };

    this.animations.set(id, animationState);
    animationState.requestId = requestAnimationFrame(animate);
  }

  /**
   * Cancels an animation
   */
  cancel(id: string): void {
    const animation = this.animations.get(id);
    if (animation && animation.requestId) {
      cancelAnimationFrame(animation.requestId);
      this.animations.delete(id);
    }
  }

  /**
   * Cancels all animations
   */
  cancelAll(): void {
    this.animations.forEach((animation, id) => {
      this.cancel(id);
    });
  }

  /**
   * Checks if an animation is running
   */
  isAnimating(id: string): boolean {
    return this.animations.has(id);
  }

  /**
   * Gets the current value of an animation
   */
  getCurrentValue(id: string): number | null {
    const animation = this.animations.get(id);
    if (!animation) return null;

    const elapsed = performance.now() - animation.startTime;
    const progress = Math.min(elapsed / animation.duration, 1);
    const easedProgress = animation.easing(progress);

    return animation.startValue + (animation.targetValue - animation.startValue) * easedProgress;
  }
}

/**
 * Gets an easing function by name or returns the provided function
 */
export function getEasingFunction(easing: string | ((t: number) => number)): (t: number) => number {
  if (typeof easing === "function") {
    return easing;
  }

  // Handle CSS easing strings
  if (typeof easing === "string") {
    // Check predefined easing functions
    if (easing in EASING_FUNCTIONS) {
      return EASING_FUNCTIONS[easing as keyof typeof EASING_FUNCTIONS];
    }

    // Handle cubic-bezier
    if (easing.startsWith("cubic-bezier(")) {
      return createCubicBezierFunction(easing);
    }

    // Handle steps
    if (easing.startsWith("steps(")) {
      return createStepsFunction(easing);
    }

    // Default CSS easings
    switch (easing) {
      case "ease":
        return createCubicBezierFunction("cubic-bezier(0.25, 0.1, 0.25, 1)");
      case "ease-in":
        return createCubicBezierFunction("cubic-bezier(0.42, 0, 1, 1)");
      case "ease-out":
        return createCubicBezierFunction("cubic-bezier(0, 0, 0.58, 1)");
      case "ease-in-out":
        return createCubicBezierFunction("cubic-bezier(0.42, 0, 0.58, 1)");
    }
  }

  // Fallback to linear
  return EASING_FUNCTIONS.linear;
}

/**
 * Creates a cubic-bezier easing function from a CSS string
 */
function createCubicBezierFunction(bezierString: string): (t: number) => number {
  const match = bezierString.match(/cubic-bezier\(([\d.-]+),\s*([\d.-]+),\s*([\d.-]+),\s*([\d.-]+)\)/);

  if (!match) {
    return EASING_FUNCTIONS.linear;
  }

  const [, x1, y1, x2, y2] = match.map(Number);
  return createCubicBezier(x1, y1, x2, y2);
}

/**
 * Creates a steps easing function from a CSS string
 */
function createStepsFunction(stepsString: string): (t: number) => number {
  const match = stepsString.match(/steps\((\d+)(?:,\s*(start|end))?\)/);

  if (!match) {
    return EASING_FUNCTIONS.linear;
  }

  const steps = parseInt(match[1], 10);
  const direction = match[2] || "end";

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    if (direction === "start") {
      return Math.ceil(t * steps) / steps;
    } else {
      return Math.floor(t * steps) / steps;
    }
  };
}

/**
 * Creates a cubic bezier easing function
 */
function createCubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  // Simple approximation for cubic bezier
  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    // Newton-Raphson method approximation
    let start = 0;
    let end = 1;
    let mid = t;

    for (let i = 0; i < 10; i++) {
      const x = cubicBezierX(mid, x1, x2);
      if (Math.abs(x - t) < 0.001) break;

      if (x < t) {
        start = mid;
      } else {
        end = mid;
      }
      mid = (start + end) / 2;
    }

    return cubicBezierY(mid, y1, y2);
  };
}

/**
 * Calculates X value for cubic bezier
 */
function cubicBezierX(t: number, x1: number, x2: number): number {
  return 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
}

/**
 * Calculates Y value for cubic bezier
 */
function cubicBezierY(t: number, y1: number, y2: number): number {
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
}

/**
 * Creates a spring animation function
 */
export function createSpringAnimation(stiffness = 100, damping = 10, mass = 1): (t: number) => number {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  if (zeta < 1) {
    // Underdamped
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return (t: number): number => {
      return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    };
  } else if (zeta === 1) {
    // Critically damped
    return (t: number): number => {
      return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    };
  } else {
    // Overdamped
    const r1 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
    const r2 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
    const A1 = -r2 / (r1 - r2);
    const A2 = r1 / (r1 - r2);

    return (t: number): number => {
      return 1 - A1 * Math.exp(r1 * t) - A2 * Math.exp(r2 * t);
    };
  }
}

/**
 * Request animation frame with fallback
 */
export const requestAnimationFrame = (() => {
  if (BROWSER_SUPPORT.REQUEST_ANIMATION_FRAME) {
    return window.requestAnimationFrame.bind(window);
  }

  return (callback: FrameRequestCallback): number => {
    return window.setTimeout(callback, 1000 / 60);
  };
})();

/**
 * Cancel animation frame with fallback
 */
export const cancelAnimationFrame = (() => {
  if (BROWSER_SUPPORT.REQUEST_ANIMATION_FRAME) {
    return window.cancelAnimationFrame.bind(window);
  }

  return (id: number): void => {
    window.clearTimeout(id);
  };
})();

/**
 * Creates a frame-based animation scheduler
 */
export class FrameScheduler {
  private callbacks: Set<() => void> = new Set();
  private isRunning = false;
  private animationId: number | null = null;

  /**
   * Adds a callback to be executed on each frame
   */
  add(callback: () => void): void {
    this.callbacks.add(callback);
    this.start();
  }

  /**
   * Removes a callback
   */
  remove(callback: () => void): void {
    this.callbacks.delete(callback);
    if (this.callbacks.size === 0) {
      this.stop();
    }
  }

  /**
   * Starts the scheduler
   */
  private start(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.tick();
  }

  /**
   * Stops the scheduler
   */
  private stop(): void {
    this.isRunning = false;
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * Animation frame tick
   */
  private tick = (): void => {
    if (!this.isRunning) return;

    this.callbacks.forEach((callback) => {
      try {
        callback();
      } catch (error) {
        console.error("Error in frame callback:", error);
      }
    });

    if (this.callbacks.size > 0) {
      this.animationId = requestAnimationFrame(this.tick);
    } else {
      this.stop();
    }
  };

  /**
   * Clears all callbacks and stops the scheduler
   */
  clear(): void {
    this.callbacks.clear();
    this.stop();
  }
}
