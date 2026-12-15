/** Pure n-dimensional geometry. Coordinates remain in Float64. */

export const MAX_DIMENSION = 8;

export function assertDimension(n) {
  if (!Number.isInteger(n) || n < 2 || n > MAX_DIMENSION) {
    throw new RangeError(`Dimension must be an integer from 2 to ${MAX_DIMENSION}`);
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

const prismBases=Object.freeze({
  triangle:[[0,1],[-Math.sqrt(3)/2,-0.5],[Math.sqrt(3)/2,-0.5]],
  circle:Array.from({length:24},(_,i)=>{
    const angle=Math.PI/2+2*Math.PI*i/24;
    return [Math.cos(angle),Math.sin(angle)];
  })
});
function prismBase(shape){
  if(!Object.hasOwn(prismBases,shape))throw new RangeError("Unknown prism base");
  return prismBases[shape];
}

/** Polygonal base times one segment per extra dimension. */
export function generateBasePrism(dimension,shape) {
  assertDimension(dimension);
  const base=prismBase(shape),sides=base.length;
  const layers=2**(dimension-2),vertices=[],edges=[];
  for(let k=0;k<layers;k++)for(let j=0;j<sides;j++){
    const id=sides*k+j;
    vertices.push(Float64Array.from([...base[j],...Array.from({length:dimension-2},
      (_,axis)=>k&(1<<axis)?1:-1)]));
    edges.push([id,sides*k+(j+1)%sides,dimension]);
    for(let i=0;i<dimension-2;i++){
      const bit=1<<i;
      if(!(k&bit))edges.push([id,sides*(k|bit)+j,i+2]);
    }
  }
  return {dimension,vertices,edges,shape};
}

/** Polygonal bases, side quads and quads between extrusion axes. */
export function basePrismFaces(n,shape) {
  assertDimension(n);
  const faces=[],sides=prismBase(shape).length;
  for(let k=0;k<2**(n-2);k++){
    const a=sides*k;
    faces.push({axes:[n],vertices:Array.from({length:sides},(_,i)=>a+i)});
    for(let i=0;i<n-2;i++){
      if(k&(1<<i))continue;
      const b=sides*(k|(1<<i));
      for(let j=0;j<sides;j++){
        const next=(j+1)%sides;
        faces.push({axes:[i+2],vertices:[a+j,a+next,b+next,b+j]});
      }
      for(let j=i+1;j<n-2;j++){
        if(k&(1<<j))continue;
        const c=sides*(k|(1<<j)),d=sides*(k|(1<<i)|(1<<j));
        for(let v=0;v<sides;v++)faces.push({axes:[i+2,j+2],vertices:[a+v,b+v,d+v,c+v]});
      }
    }
  }
  return faces;
}

/** Conventional labels where available; descriptive labels in higher dimensions. */
export function shapeName(n,shape) {
  assertDimension(n);
  switch(shape){
    case "cube": return ({2:"Square",3:"Cube",4:"Tesseract"})[n] ?? "Hypercube";
    case "triangle": return ({2:"Equilateral triangle",3:"Triangular prism"})[n] ?? "Triangular-base polytope";
    case "circle": return ({2:"Disk",3:"Cylinder"})[n] ?? "Circular-base solid";
    case "ball": return ({2:"Disk",3:"Ball"})[n] ?? "Ball (sampled boundary)";
    default: throw new RangeError("Unknown shape");
  }
}

/** Full-base prism cells and central coordinate sections for balls. */
export function explorerCells(n,shape) {
  assertDimension(n);
  if(shape==="cube")return cubicCells(n);
  if(n<4)return [];
  const cells=[];
  if(shape==="ball"){
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++)cells.push({axes:[i,j,k]});
    return cells;
  }
  const sides=prismBase(shape).length,layers=2**(n-2);
  for(let axis=2;axis<n;axis++){
    const bit=1<<(axis-2);
    for(let layer=0;layer<layers;layer++){
      if(layer&bit)continue;
      const fixed=Array.from({length:n-2},(_,i)=>i+2).filter(i=>i!==axis)
        .map(i=>({axis:i,sign:layer&(1<<(i-2))?1:-1}));
      const vertices=Array.from({length:2*sides},(_,i)=>sides*(i<sides?layer:layer|bit)+i%sides);
      cells.push({axis,fixed,vertices});
    }
  }
  return cells;
}

/** Sample the spherical boundary, not the filled n-ball. */
export function generateBall(n,section=null) {
  assertDimension(n);
  const segments=24;
  if(n===2){
    const disk=generateBasePrism(2,"circle");
    return {...disk,shape:"ball",faces:basePrismFaces(2,"circle")};
  }
  const vertices=[],edges=[],faces=[];
  if(section===null&&n>3){
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const offset=vertices.length;
      for(let k=0;k<segments;k++){
        const a=2*Math.PI*k/segments,p=new Float64Array(n);
        p[i]=Math.cos(a);p[j]=Math.sin(a);vertices.push(p);
        edges.push([offset+k,offset+(k+1)%segments,n]);
      }
    }
  }else{
    const axes=section??[0,1,2],latitudes=8;
    if(axes.length!==3||new Set(axes).size!==3||axes.some(i=>!Number.isInteger(i)||i<0||i>=n))
      throw new RangeError("Invalid ball section axes");
    const add=(x,y,z)=>{
      const p=new Float64Array(n);
      p[axes[0]]=x;p[axes[1]]=y;p[axes[2]]=z;vertices.push(p);
    };
    add(0,0,1);
    for(let row=1;row<latitudes;row++){
      const t=Math.PI*row/latitudes,r=Math.sin(t),z=Math.cos(t);
      for(let j=0;j<segments;j++){
        const a=2*Math.PI*j/segments;add(r*Math.cos(a),r*Math.sin(a),z);
      }
    }
    const south=vertices.length;add(0,0,-1);
    for(let row=0;row<latitudes-1;row++)for(let j=0;j<segments;j++){
      const a=1+row*segments+j,b=1+row*segments+(j+1)%segments;
      edges.push([a,b,n]);
      if(row===0){edges.push([0,a,n]);faces.push({axes:[n],vertices:[0,a,b]});}
      if(row===latitudes-2){edges.push([a,south,n]);faces.push({axes:[n],vertices:[a,south,b]});}
      else{edges.push([a,a+segments,n]);faces.push({axes:[n],vertices:[a,a+segments,b+segments,b]});}
    }
  }
  return {dimension:n,vertices,edges,faces,shape:"ball"};
}
