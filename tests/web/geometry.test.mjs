import assert from "node:assert/strict";
import test from "node:test";
import { cubicCells, generateHypercube, squareFaces, tesseractCells, generateBasePrism, basePrismFaces, shapeName, explorerCells, generateBall } from "../../src/web/geometry/hypercube.mjs";
import { rotate, rotatePoints, rotationPlanes } from "../../src/web/geometry/rotation.mjs";
import { project, defaultProjectionDistance } from "../../src/web/geometry/projection.mjs";

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const nearPoint = (a, b) => {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) near(a[i], b[i]);
};
const length = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

for (let n = 2; n <= 8; n++) {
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
  for (const n of [1, 9, 10, 2.5, NaN, Infinity]) assert.throws(() => generateHypercube(n), RangeError);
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

test("batch rotation preserves scalar contract and input",()=>{
  for(let n=2;n<=8;n++){
    const {vertices}=generateHypercube(n),rotations=rotationPlanes(n).map(([i,j],k)=>({i,j,angle:k*0.19})),original=vertices.map(p=>Array.from(p));
    assert.deepEqual(rotatePoints(vertices,rotations,n),vertices.map(p=>rotate(p,rotations)));
    assert.deepEqual(vertices.map(p=>Array.from(p)),original);
  }
  assert.throws(()=>rotatePoints([[1,2]],[],3),RangeError);
});
for(let n=2;n<=8;n++)test(n+"D square faces",()=>{
  const faces=squareFaces(n),keys=new Set();
  assert.equal(faces.length,n*(n-1)/2*2**(n-2));
  for(const {vertices,axes} of faces){
    assert.equal(new Set(vertices).size,4);assert.ok(vertices.every(v=>v>=0&&v<2**n));
    const key=[...vertices].sort((a,b)=>a-b).join(",");assert.ok(!keys.has(key));keys.add(key);
    for(let i=0;i<4;i++)assert.equal(vertices[i]^vertices[(i+1)%4],1<<axes[i%2]);
  }
});
test("eight cubic cells and shared faces",()=>{
  const cells=tesseractCells(),{edges}=generateHypercube(4),faces=squareFaces(4);
  assert.equal(cells.length,8);
  for(const cell of cells){const v=new Set(cell.vertices);assert.equal(v.size,8);assert.equal(edges.filter(e=>e.every(x=>v.has(x))).length,12);assert.equal(faces.filter(f=>f.vertices.every(x=>v.has(x))).length,6);}
  for(const f of faces)assert.equal(cells.filter(c=>f.vertices.every(v=>c.vertices.includes(v))).length,2);
});

test("5D has 40 distinct cubic faces with two fixed coordinates",()=>{
  const {vertices,edges}=generateHypercube(5),faces=squareFaces(5),cells=cubicCells(5);
  assert.equal(cells.length,40);
  assert.equal(new Set(cells.map(c=>c.vertices.join(","))).size,40);
  assert.deepEqual(cubicCells(6),[]);
  assert.deepEqual(cubicCells(4).map(({fixed:[{axis, sign}]})=>[axis,sign]),
    Array.from({length:8},(_,i)=>[i>>1,i%2?1:-1]));
  for(const {fixed,vertices:indices} of cells){
    const v=new Set(indices);
    assert.equal(fixed.length,2);
    assert.ok(fixed[0].axis<fixed[1].axis);
    assert.equal(v.size,8);
    assert.ok(indices.every(i=>fixed.every(({axis,sign})=>vertices[i][axis]===sign)));
    assert.equal(edges.filter(e=>e.every(i=>v.has(i))).length,12);
    assert.equal(faces.filter(f=>f.vertices.every(i=>v.has(i))).length,6);
  }
  for(const {vertices:quad} of faces)
    assert.equal(cells.filter(c=>quad.every(i=>c.vertices.includes(i))).length,3);
});

test("prisms have correct vertices, edges and faces in 2D–8D",()=>{
  for(const [shape,sides] of [["triangle",3],["circle",24]])for(let n=2;n<=8;n++){
    const k=n-2,layers=2**k,{vertices,edges}=generateBasePrism(n,shape),faces=basePrismFaces(n,shape);
    assert.ok(vertices.every(v=>Math.abs(Math.hypot(v[0],v[1])-1)<1e-12));
    assert.equal(vertices.length,sides*layers);
    assert.equal(new Set(vertices.map(v=>v.join(","))).size,vertices.length);
    assert.equal(edges.length,sides*layers*(1+k/2));
    assert.equal(faces.filter(f=>f.vertices.length===sides).length,layers);
    assert.equal(faces.length,layers+sides*layers*k/2+sides*layers*k*(k-1)/8);
    const key=(a,b)=>a<b?a+":"+b:b+":"+a;
    const edgeSet=new Set(edges.map(([a,b])=>key(a,b)));
    assert.equal(edgeSet.size,edges.length);
    for(const [a,b,axis] of edges){
      assert.ok(axis>=2&&axis<=n);
      const distance=Math.hypot(...vertices[a].map((x,i)=>x-vertices[b][i]));
      assert.ok(Math.abs(distance-(axis===n?2*Math.sin(Math.PI/sides):2))<1e-12);
    }
    for(const {vertices:cycle} of faces){
      assert.equal(new Set(cycle).size,cycle.length);
      assert.ok(cycle.every((v,i)=>edgeSet.has(key(v,cycle[(i+1)%cycle.length]))));
    }
  }
});

test("every supported shape and dimension has an accurate label",()=>{
  assert.deepEqual([2,3,4].map(n=>shapeName(n,"cube")),["Square","Cube","Tesseract"]);
  assert.deepEqual([2,3,4].map(n=>shapeName(n,"triangle")),["Equilateral triangle","Triangular prism","Triangular-base polytope"]);
  assert.deepEqual([2,3,4].map(n=>shapeName(n,"circle")),["Disk","Cylinder","Circular-base solid"]);
  for(let n=5;n<=8;n++){
    assert.deepEqual(["cube","triangle","circle"].map(shape=>shapeName(n,shape)),
      ["Hypercube","Triangular-base polytope","Circular-base solid"]);
  }
  assert.throws(()=>shapeName(9,"cube"),RangeError);
  assert.throws(()=>shapeName(3,"unknown"),RangeError);
});

test("prism cells retain the complete triangular or circular base in 4D–8D",()=>{
  for(const [shape,sides] of [["triangle",3],["circle",24]])for(let n=4;n<=8;n++){
    const parent=generateBasePrism(n,shape),cells=explorerCells(n,shape);
    assert.equal(cells.length,(n-2)*2**(n-3));
    assert.equal(new Set(cells.map(c=>c.vertices.join(","))).size,cells.length);
    for(const {fixed,vertices,axis} of cells){
      assert.equal(new Set(vertices).size,2*sides);
      assert.equal(fixed.length,n-3);
      assert.ok(vertices.every(v=>fixed.every(({axis,sign})=>parent.vertices[v][axis]===sign)));
      assert.equal(new Set(vertices.map(v=>parent.vertices[v][axis])).size,2);
    }
  }
});

test("ball samples have unit radius and sections fix omitted axes at zero",()=>{
  for(let n=2;n<=8;n++){
    const model=generateBall(n),cells=explorerCells(n,"ball");
    assert.ok(model.vertices.length>0&&model.edges.length>0);
    assert.ok(model.vertices.every(p=>p.length===n&&Math.abs(Math.hypot(...p)-1)<1e-12));
    assert.ok(model.edges.every(([a,b])=>a!==b&&model.vertices[a]&&model.vertices[b]));
    assert.equal(cells.length,n<4?0:n*(n-1)*(n-2)/6);
    for(const {axes} of cells){
      const section=generateBall(n,axes);
      assert.ok(section.faces.length>0);
      assert.ok(section.vertices.every(v=>Math.abs(Math.hypot(...v)-1)<1e-12&&v.every((x,i)=>axes.includes(i)||x===0)));
    }
  }
  assert.throws(()=>generateBall(5,[0,0,2]),RangeError);
});
