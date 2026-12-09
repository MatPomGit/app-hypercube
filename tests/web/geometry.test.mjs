import assert from "node:assert/strict";
import test from "node:test";
import { generateHypercube } from "../../src/web/geometry/hypercube.mjs";
import { rotate, rotationPlanes } from "../../src/web/geometry/rotation.mjs";
import { project, defaultProjectionDistance } from "../../src/web/geometry/projection.mjs";

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const nearPoint = (a, b) => {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) near(a[i], b[i]);
};
const length = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

for (let n = 2; n <= 10; n++) {
  test(`G01: ${n}D topology`, () => {
    const { vertices, edges, dimension } = generateHypercube(n);
    assert.equal(dimension, n);
    assert.equal(vertices.length, 2 ** n);
    assert.equal(edges.length, n * 2 ** (n - 1));
    assert.equal(new Set(vertices.map(v => v.join(","))).size, vertices.length);
    const degrees = new Array(vertices.length).fill(0);
    const unique = new Set();
    for (const [a, b] of edges) {
      assert.ok(a >= 0 && b < vertices.length && a < b);
      assert.equal(vertices[a].filter((v, i) => v !== vertices[b][i]).length, 1);
      near(length(vertices[a], vertices[b]), 2);
      degrees[a]++; degrees[b]++;
      unique.add(`${a}:${b}`);
    }
    assert.equal(unique.size, edges.length);
    assert.ok(degrees.every(d => d === n));
    for (const [i, v] of vertices.entries()) {
      for (let j = 0; j < n; j++) assert.equal(v[j], i & (1 << j) ? 1 : -1);
    }
  });
  test(`G02: ${n}D rotation invariants`, () => {
    const { vertices, edges } = generateHypercube(n);
    const planes = rotationPlanes(n);
    assert.equal(planes.length, n * (n - 1) / 2);
    const rotations = planes.map(([i, j], k) => ({ i, j, angle: (k + 1) * 0.173 }));
    const inverse = [...rotations].reverse().map(r => ({ ...r, angle: -r.angle }));
    const rotated = vertices.map(v => rotate(v, rotations));
    for (const [i, v] of rotated.entries()) {
      near(Math.hypot(...v), Math.sqrt(n));
      nearPoint(rotate(v, inverse), vertices[i]);
    }
    for (const [a, b] of edges) near(length(rotated[a], rotated[b]), 2);
    const basis = Array.from({ length: n }, (_, j) =>
      rotate(Array.from({ length: n }, (_, i) => Number(i === j)), rotations));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      near(basis[i].reduce((sum, v, k) => sum + v * basis[j][k], 0), Number(i === j));
    }
  });
  test(`P01: ${n}D default projection under rotations`, () => {
    const { vertices } = generateHypercube(n);
    const planes = rotationPlanes(n);
    for (const angle of [0, Math.PI / 6, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      const rotations = planes.map(([i, j]) => ({ i, j, angle }));
      for (const vertex of vertices) {
        const point = rotate(vertex, rotations);
        for (const mode of ["orthographic", "perspective"]) {
          const xyz = project(point, mode);
          assert.equal(xyz.length, 3);
          assert.ok(xyz.every(Number.isFinite));
        }
      }
    }
    assert.ok(defaultProjectionDistance(n) > 0);
  });
}
test("G02: signed quarter turns, noncommutativity and immutable input", () => {
  const p = new Float64Array([1, 0, 0]);
  const xy = { i: 0, j: 1, angle: Math.PI / 2 };
  const yz = { i: 1, j: 2, angle: Math.PI / 2 };
  nearPoint(rotate(p, []), [1, 0, 0]);
  nearPoint(rotate(p, [xy]), [0, 1, 0]);
  nearPoint(rotate(p, [{ ...xy, angle: Math.PI }]), [-1, 0, 0]);
  nearPoint(rotate(p, [xy, yz]), [0, 0, 1]);
  nearPoint(rotate(p, [yz, xy]), [0, 1, 0]);
  nearPoint(p, [1, 0, 0]);
});
test("P01: exact reference projections", () => {
  nearPoint(project([1, -1], "orthographic"), [1, -1, 0]);
  nearPoint(project([1, -1, 2], "perspective"), [1, -1, 2]);
  nearPoint(project([1, 2, 3, 1], "perspective", 3), [1.5, 3, 4.5]);
  nearPoint(project([1, 2, 3, 1, 1], "perspective", 3), [3, 6, 9]);
  nearPoint(project([1, 2, 3, 4, 5], "orthographic"), [1, 2, 3]);
});
test("G02/P01: invalid input and singular projection fail explicitly", () => {
  for (const n of [1, 11, 2.5, NaN, Infinity]) assert.throws(() => generateHypercube(n), RangeError);
  for (const r of [{ i: 0, j: 0, angle: 1 }, { i: -1, j: 1, angle: 1 },
    { i: 0, j: 2, angle: 1 }, { i: 0, j: 1, angle: NaN }]) {
    assert.throws(() => rotate([1, 2], [r]), RangeError);
  }
  assert.throws(() => rotate([1, Infinity], []), RangeError);
  assert.throws(() => project([1, NaN], "orthographic"), RangeError);
  assert.throws(() => project([1, 2, 3], "bad"), RangeError);
  for (const d of [0, -1, Infinity, NaN]) assert.throws(() => project([1, 2, 3, 1], "perspective", d), RangeError);
  for (const w of [3, 4, 3 - 1e-13]) assert.throws(() => project([1, 2, 3, w], "perspective", 3), RangeError);
});
