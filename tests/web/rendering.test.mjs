import assert from "node:assert/strict";
import test from "node:test";
import { screenPoint,radiusBound,createRenderer } from "../../src/web/rendering/wireframe.mjs";
import { generateHypercube } from "../../src/web/geometry/hypercube.mjs";
import { project } from "../../src/web/geometry/projection.mjs";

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
