import assert from "node:assert/strict";
import test from "node:test";
import { screenPoint,radiusBound,createRenderer,faceOrder } from "../../src/web/rendering/wireframe.mjs";
import { generateHypercube,squareFaces } from "../../src/web/geometry/hypercube.mjs";
import { project } from "../../src/web/geometry/projection.mjs";
import { rotatePoints,rotationPlanes } from "../../src/web/geometry/rotation.mjs";

test("camera center, orthogonal yaw and pitch",()=>{
  assert.deepEqual(screenPoint([0,0,0],35,20,10,200,100),[100,50]);
  assert.deepEqual(screenPoint([1,1,1],0,0,10,200,100),[110,40]);
  const [x,y]=screenPoint([0,0,1],90,0,10,200,100);
  assert.ok(Math.abs(x-110)<1e-10 && Math.abs(y-50)<1e-10);
});
test("fixed orientation-independent radius covers unrotated projected cube",()=>{
  for(let n=2;n<=10;n++)for(const mode of ["perspective","orthographic"]){
    const bound=radiusBound(n,mode);
    for(const p of generateHypercube(n).vertices)
      assert.ok(Math.hypot(...project(p,mode))<=bound+1e-9);
  }
});

test("missing Canvas context is an explicit failure",()=>{
  assert.throws(()=>createRenderer({getContext:()=>null}),/Canvas 2D is unavailable/);
});

test("painter order is far to near and lighting is winding independent",()=>{
  const points=[[0,0,2],[1,0,2],[1,1,2],[0,1,2],[0,0,-2],[1,0,-2],[1,1,-2],[0,1,-2]];
  const near={vertices:[0,1,2,3]},far={vertices:[4,7,6,5]};
  const ordered=faceOrder([near,far],points);
  assert.deepEqual(ordered.map(f=>f.depth),[-2,2]);
  assert.ok(Math.abs(ordered[0].light-0.8)<1e-12);
  assert.equal(ordered[0].light,ordered[1].light);
  assert.deepEqual(faceOrder([{vertices:[0,1,1,0]}],points),[]);
});

test("4D and 5D rotations retain a safe fit and finite ordered faces",()=>{
  for(const n of [4,5])for(const mode of ["perspective","orthographic"]){
    const cube=generateHypercube(n),faces=squareFaces(n),bound=radiusBound(n,mode);
    for(let degree=0;degree<360;degree+=3){
      const rotations=rotationPlanes(n).map(([i,j])=>({i,j,angle:degree*Math.PI/180}));
      const projected=rotatePoints(cube.vertices,rotations,n).map(p=>project(p,mode));
      for(const point of projected){
        assert.ok(Math.hypot(...point)<=bound+1e-9);
        for(const [w,h] of [[1000,500],[320,450]]){
          const [x,y]=screenPoint(point,degree,35,Math.min(w,h)*0.43/bound,w,h);
          assert.ok(x>=w/2-Math.min(w,h)*0.43-1e-9 && x<=w/2+Math.min(w,h)*0.43+1e-9);
          assert.ok(y>=h/2-Math.min(w,h)*0.43-1e-9 && y<=h/2+Math.min(w,h)*0.43+1e-9);
        }
      }
      const ordered=faceOrder(faces,projected);
      assert.ok(ordered.length>0&&ordered.length<=faces.length);
      ordered.forEach((f,i)=>{
        assert.ok(Number.isFinite(f.depth)&&f.light>=0&&f.light<=1+1e-12);
        if(i)assert.ok(ordered[i-1].depth<=f.depth);
      });
    }
  }
});

test("projected facing distinguishes opposite faces regardless of winding",()=>{
  const slab=z=>[[-1,-1,z],[1,-1,z],[1,1,z],[-1,1,z]];
  const points=[...slab(-1),...slab(1)];
  const faces=[{vertices:[0,1,2,3]},{vertices:[4,5,6,7]}];
  const facing=(fs,ps,center=[0,0,0])=>faceOrder(fs,ps,center).map(f=>f.facing);
  assert.deepEqual(facing(faces,points),[-1,1]);
  assert.deepEqual(facing(faces.map(f=>({vertices:[...f.vertices].reverse()})),points),[-1,1]);
  assert.deepEqual(facing(faces,points,[0,0,1]),[-1,0]);
  const rotated=points.map(([x,y,z])=>[-x,y,-z]);
  assert.equal(faceOrder(faces,rotated,[0,0,0])[0].face,faces[1]);
  assert.deepEqual(facing(faces,rotated),[-1,1]);
});
