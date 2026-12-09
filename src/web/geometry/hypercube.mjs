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
export function tesseractCells(){
  return Array.from({length:8},(_,id)=>{
    const axis=id>>1,sign=id%2?1:-1;
    return {axis,sign,vertices:Array.from({length:16},(_,i)=>i).filter(i=>Boolean(i&(1<<axis))===(sign===1))};
  });
}
