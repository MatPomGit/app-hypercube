import { assertDimension, assertPoint } from "./hypercube.ts";

export type ProjectionMode = "orthographic" | "perspective";

/** For a unit hypercube, R²=n. With k=n-3 perspective reductions,
 * d²>kR² guarantees that all intermediate points remain in front of the camera.
 * The maximum reduced radius satisfies 1/R_next² >= 1/R² - 1/d².
 */
export function defaultProjectionDistance(dimension: number): number {
  assertDimension(dimension);
  return Math.sqrt(dimension * Math.max(1, dimension - 2)) + 1;
}

/** Project through successive last-axis perspective cameras or drop extra axes.
 * Throws RangeError for invalid input, points on/behind the camera, or overflow.
 */
export function project(
  point: ArrayLike<number>, mode: ProjectionMode, distance?: number,
): Float64Array {
  assertPoint(point);
  if (mode !== "orthographic" && mode !== "perspective") {
    throw new RangeError("Unknown projection mode");
  }
  const result = Float64Array.from(point);
  if (mode === "perspective") {
    const d = distance ?? defaultProjectionDistance(point.length);
    if (!Number.isFinite(d) || d <= 0) throw new RangeError("Invalid projection distance");
    for (let k = result.length - 1; k >= 3; k--) {
      const denominator = d - result[k];
      if (!Number.isFinite(denominator) || denominator <= d * 1e-12) {
        throw new RangeError("Point on or behind the projection camera");
      }
      const factor = d / denominator;
      for (let i = 0; i < k; i++) {
        result[i] *= factor;
        if (!Number.isFinite(result[i])) throw new RangeError("Projection overflow");
      }
    }
  }
  return new Float64Array([result[0], result[1], result.length >= 3 ? result[2] : 0]);
}
