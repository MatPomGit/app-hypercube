/** Pure n-dimensional geometry. Coordinates remain in Float64. */
export type Edge = readonly [number, number];
export interface Hypercube {
  readonly dimension: number;
  readonly vertices: readonly Float64Array[];
  readonly edges: readonly Edge[];
}

export function assertDimension(n: number): void {
  if (!Number.isInteger(n) || n < 2 || n > 10) {
    throw new RangeError("Dimension must be an integer from 2 to 10");
  }
}

export function assertPoint(point: ArrayLike<number>): void {
  assertDimension(point.length);
  for (let i = 0; i < point.length; i++) {
    if (!Number.isFinite(point[i])) throw new RangeError("Non-finite coordinate");
  }
}

export function generateHypercube(dimension: number): Hypercube {
  assertDimension(dimension);
  const count = 2 ** dimension;
  const vertices: Float64Array[] = [];
  const edges: Edge[] = [];
  for (let index = 0; index < count; index++) {
    const point = new Float64Array(dimension);
    for (let axis = 0; axis < dimension; axis++) {
      const bit = 1 << axis;
      point[axis] = index & bit ? 1 : -1;
      if (!(index & bit)) edges.push([index, index | bit]);
    }
    vertices.push(point);
  }
  return { dimension, vertices, edges };
}
