/** Pure n-dimensional geometry. Coordinates remain in Float64. */

export function assertDimension(n) {
  if (!Number.isInteger(n) || n < 2 || n > 10) {
    throw new RangeError("Dimension must be an integer from 2 to 10");
  }
}

export function assertPoint(point) {
  assertDimension(point.length);
  for (let i = 0; i < point.length; i++) {
    if (!Number.isFinite(point[i])) throw new RangeError("Non-finite coordinate");
  }
}

export function generateHypercube(dimension) {
  assertDimension(dimension);
  const count = 2 ** dimension;
  const vertices = [];
  const edges = [];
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

/** Square faces in cyclic vertex order, with exactly two free axes. */
export function squareFaces(n) {
  assertDimension(n);
  const faces=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const a=1<<i,b=1<<j;
    for(let k=0;k<2**n;k++)if(!(k&(a|b)))faces.push({axes:[i,j],vertices:[k,k|a,k|a|b,k|b]});
  }
  return faces;
}
/** Cubic faces in the Explorer's supported dimensions (4D and 5D). */
export function cubicCells(n) {
  assertDimension(n);
  if (n !== 4 && n !== 5) return [];
  const all = Array.from({length:2 ** n}, (_, i) => i), cells = [];
  for (const mask of all) {
    const axes = Array.from({length:n}, (_, i) => i).filter(i => mask & (1 << i));
    if (axes.length !== n - 3) continue;
    for (const signs of all) {
      if ((signs & mask) !== signs) continue;
      const fixed = axes.map(axis => ({axis, sign:signs & (1 << axis) ? 1 : -1}));
      cells.push({fixed, vertices:all.filter(v => (v & mask) === signs)});
    }
  }
  return cells;
}

export function tesseractCells() {
  return cubicCells(4).map(({fixed:[{axis, sign}], vertices}) => ({axis, sign, vertices}));
}

/** Triangular base times one segment per extra dimension. */
export function generateTrianglePrism(dimension) {
  assertDimension(dimension);
  const base=[[0,1],[-Math.sqrt(3)/2,-0.5],[Math.sqrt(3)/2,-0.5]];
  const layers=2**(dimension-2),vertices=[],edges=[];
  for(let k=0;k<layers;k++)for(let j=0;j<3;j++){
    const id=3*k+j;
    vertices.push(Float64Array.from([...base[j],...Array.from({length:dimension-2},
      (_,axis)=>k&(1<<axis)?1:-1)]));
    edges.push([id,3*k+(j+1)%3,dimension]);
    for(let i=0;i<dimension-2;i++){
      const bit=1<<i;
      if(!(k&bit))edges.push([id,3*(k|bit)+j,i+2]);
    }
  }
  return {dimension,vertices,edges,shape:"triangle"};
}

/** Triangular bases, side quads and quads between extrusion axes. */
export function trianglePrismFaces(n) {
  assertDimension(n);
  const faces=[];
  for(let k=0;k<2**(n-2);k++){
    const a=3*k;
    faces.push({axes:[n],vertices:[a,a+1,a+2]});
    for(let i=0;i<n-2;i++){
      if(k&(1<<i))continue;
      const b=3*(k|(1<<i));
      for(let j=0;j<3;j++){
        const next=(j+1)%3;
        faces.push({axes:[i+2],vertices:[a+j,a+next,b+next,b+j]});
      }
      for(let j=i+1;j<n-2;j++){
        if(k&(1<<j))continue;
        const c=3*(k|(1<<j)),d=3*(k|(1<<i)|(1<<j));
        for(let v=0;v<3;v++)faces.push({axes:[i+2,j+2],vertices:[a+v,b+v,d+v,c+v]});
      }
    }
  }
  return faces;
}
