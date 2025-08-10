/**
 * Math utility functions for KnobRotator
 */

/**
 * Clamps a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Maps a value from one range to another
 */
export function mapRange(value: number, fromMin: number, fromMax: number, toMin: number, toMax: number): number {
  const fromRange = fromMax - fromMin;
  const toRange = toMax - toMin;

  if (fromRange === 0) {
    return toMin;
  }

  const ratio = (value - fromMin) / fromRange;
  return toMin + ratio * toRange;
}

/**
 * Calculates the distance between two points
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculates the angle between two points in radians
 */
export function angleBetweenPoints(x1: number, y1: number, x2: number, y2: number): number {
  return Math.atan2(y2 - y1, x2 - x1);
}

/**
 * Converts radians to degrees
 */
export function radiansToDegrees(radians: number): number {
  return radians * (180 / Math.PI);
}

/**
 * Converts degrees to radians
 */
export function degreesToRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Rounds a number to specified decimal places
 */
export function roundToDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Checks if two numbers are approximately equal within a tolerance
 */
export function approximatelyEqual(a: number, b: number, tolerance = 1e-10): boolean {
  return Math.abs(a - b) < tolerance;
}

/**
 * Linear interpolation between two values
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/**
 * Inverse linear interpolation - finds t given start, end, and value
 */
export function inverseLerp(start: number, end: number, value: number): number {
  if (start === end) {
    return 0;
  }
  return (value - start) / (end - start);
}

/**
 * Smooth step function for smooth animations
 */
export function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Smoother step function for even smoother animations
 */
export function smootherStep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Calculates the modulo with proper handling of negative numbers
 */
export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/**
 * Snaps a value to the nearest step
 */
export function snapToStep(value: number, step: number, offset = 0): number {
  if (step === 0) {
    return value;
  }
  return Math.round((value - offset) / step) * step + offset;
}

/**
 * Calculates the greatest common divisor of two numbers
 */
export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);

  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }

  return a;
}

/**
 * Calculates the least common multiple of two numbers
 */
export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

/**
 * Checks if a number is a power of two
 */
export function isPowerOfTwo(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

/**
 * Finds the next power of two greater than or equal to n
 */
export function nextPowerOfTwo(n: number): number {
  if (n <= 1) return 1;
  return Math.pow(2, Math.ceil(Math.log2(n)));
}

/**
 * Calculates a value within a range considering detent snapping
 */
export function calculateDetentValue(
  value: number,
  detentValue: number,
  detentThreshold: number,
  min: number,
  max: number
): { value: number; inDetent: boolean } {
  const clampedValue = clamp(value, min, max);

  // Check if within detent range
  if (Math.abs(clampedValue - detentValue) <= detentThreshold) {
    return {
      value: detentValue,
      inDetent: true,
    };
  }

  return {
    value: clampedValue,
    inDetent: false,
  };
}

/**
 * Calculates discrete step value
 */
export function calculateStepValue(value: number, min: number, max: number, stepCount: number): number {
  if (stepCount <= 1) {
    return min;
  }

  const range = max - min;
  const stepSize = range / (stepCount - 1);
  const normalizedValue = clamp(value, min, max) - min;
  const stepIndex = Math.round(normalizedValue / stepSize);

  return min + stepIndex * stepSize;
}

/**
 * Calculates frame index from value
 */
export function valueToFrame(value: number, min: number, max: number, frameCount: number): number {
  if (frameCount <= 1) {
    return 0;
  }

  const normalizedValue = clamp((value - min) / (max - min), 0, 1);
  return Math.round(normalizedValue * (frameCount - 1));
}

/**
 * Calculates value from frame index
 */
export function frameToValue(frame: number, min: number, max: number, frameCount: number): number {
  if (frameCount <= 1) {
    return min;
  }

  const clampedFrame = clamp(frame, 0, frameCount - 1);
  const normalizedFrame = clampedFrame / (frameCount - 1);
  return min + normalizedFrame * (max - min);
}
