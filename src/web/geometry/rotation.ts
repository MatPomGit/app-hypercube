import { assertDimension, assertPoint } from "./hypercube.ts";

export interface PlaneRotation {
  readonly i: number;
  readonly j: number;
  readonly angle: number;
}

export function rotationPlanes(dimension: number): readonly (readonly [number, number])[] {
  assertDimension(dimension);
  const planes: [number, number][] = [];
  for (let i = 0; i < dimension; i++) {
    for (let j = i + 1; j < dimension; j++) planes.push([i, j]);
  }
  return planes;
}

function assertRotation(rotation: PlaneRotation, dimension: number): void {
  const { i, j, angle } = rotation;
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j >= dimension || i >= j ||
      !Number.isFinite(angle)) {
    throw new RangeError("Invalid rotation plane or angle");
  }
}

/** Apply rotations in array order, returning a new point. */
export function rotate(point: ArrayLike<number>, rotations: readonly PlaneRotation[]): Float64Array {
  assertPoint(point);
  const result = Float64Array.from(point);
  for (const rotation of rotations) {
    assertRotation(rotation, point.length);
    const { i, j, angle } = rotation;
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = result[i], y = result[j];
    result[i] = c * x - s * y;
    result[j] = s * x + c * y;
    if (!Number.isFinite(result[i]) || !Number.isFinite(result[j])) {
      throw new RangeError("Rotation overflow");
    }
  }
  return result;
}
