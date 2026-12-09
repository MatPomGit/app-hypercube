import { assertDimension, assertPoint } from "./hypercube.mjs";


export function rotationPlanes(dimension) {
  assertDimension(dimension);
  const planes = [];
  for (let i = 0; i < dimension; i++) {
    for (let j = i + 1; j < dimension; j++) planes.push([i, j]);
  }
  return planes;
}

function assertRotation(rotation, dimension) {
  const { i, j, angle } = rotation;
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j >= dimension || i >= j ||
      !Number.isFinite(angle)) {
    throw new RangeError("Invalid rotation plane or angle");
  }
}

function compile(rotations,dimension){
  return rotations.map(r=>{assertRotation(r,dimension);return {i:r.i,j:r.j,c:Math.cos(r.angle),s:Math.sin(r.angle)};});
}
function apply(point,compiled){
  assertPoint(point);
  const result=Float64Array.from(point);
  for(const {i,j,c,s} of compiled){
    const x=result[i],y=result[j];
    result[i]=c*x-s*y;result[j]=s*x+c*y;
    if(!Number.isFinite(result[i])||!Number.isFinite(result[j]))throw new RangeError("Rotation overflow");
  }
  return result;
}
export function rotate(point,rotations){assertPoint(point);return apply(point,compile(rotations,point.length));}
export function rotatePoints(points,rotations,dimension){
  assertDimension(dimension);
  const compiled=compile(rotations,dimension);
  return points.map(p=>{if(p.length!==dimension)throw new RangeError("Inconsistent point dimension");return apply(p,compiled);});
}
