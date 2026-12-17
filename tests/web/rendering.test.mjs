import assert from "node:assert/strict";
import test from "node:test";
import { screenPoint,radiusBound,createRenderer,faceOrder,coveredVertices,DepthSurface } from "../../src/web/rendering/wireframe.mjs";
import { cubicCells,generateHypercube,squareFaces } from "../../src/web/geometry/hypercube.mjs";
import { project } from "../../src/web/geometry/projection.mjs";
import { rotatePoints,rotationPlanes } from "../../src/web/geometry/rotation.mjs";

test("camera center, orthogonal yaw and pitch",()=>{
  assert.deepEqual(screenPoint([0,0,0],35,20,10,200,100),[100,50]);
  assert.deepEqual(screenPoint([1,1,1],0,0,10,200,100),[110,40]);
  const [x,y]=screenPoint([0,0,1],90,0,10,200,100);
  assert.ok(Math.abs(x-110)<1e-10 && Math.abs(y-50)<1e-10);
});
test("fixed orientation-independent radius covers unrotated projected cube",()=>{
  for(let n=2;n<=8;n++)for(const mode of ["perspective","orthographic"]){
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

test("Canvas paints brighter front faces and isolates only the 12 selected edges", t=>{
  const fills=[],strokes=[],pointStyles=[];
  const noop=()=>{};
  let arcPath=false;
  const ctx={setTransform:noop,fillRect:noop,beginPath(){arcPath=false;},moveTo:noop,lineTo:noop,closePath:noop,
    arc(x,y,r,start,end){assert.ok(Number.isFinite(x)&&Number.isFinite(y));assert.equal(r,1.5);assert.equal(start,0);assert.equal(end,2*Math.PI);arcPath=true;},
    fill(){if(arcPath)pointStyles.push(this.fillStyle);else fills.push({rgb:Number(this.fillStyle.match(/\d+/)[0]),alpha:this.globalAlpha});},
    stroke(path){strokes.push(path.lines);}};
  const before=Object.fromEntries(["window","Path2D"].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  t.after(()=>{for(const [key,descriptor] of Object.entries(before)){
    if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
  }});
  globalThis.window={devicePixelRatio:1};
  globalThis.Path2D=class {
    lines=0;
    moveTo(){}
    lineTo(){this.lines++;}
  };
  const canvas={getContext:()=>ctx,getBoundingClientRect:()=>({width:800,height:500})};
  const renderer=createRenderer(canvas),cube=generateHypercube(5);
  const cells=cubicCells(5);
  const cell=cells.findIndex(c=>c.fixed.every(f=>f.axis>=3&&f.sign===1));
  assert.ok(cell>=0);
  for(const mode of ["orthographic","perspective"]){
    for(const angle of [0,Math.PI]){
      const rotations=[{i:0,j:2,angle}];
      const options={mode,yaw:0,pitch:0,zoom:1,view:"cell",cell,colors:false,points:true,occlusion:false};
      fills.length=0;strokes.length=0;pointStyles.length=0;
      renderer.draw(cube,rotations,options);
      assert.deepEqual(pointStyles,[...Array(4).fill("#778599"),...Array(4).fill("#e5eaf0")]);
      assert.equal(fills.length,2);
      assert.ok(fills[1].rgb>fills[0].rgb && fills[1].alpha>fills[0].alpha);
      assert.deepEqual(strokes,[68,12]);
      const allFaces=squareFaces(5).filter(f=>f.vertices.every(v=>cells[cell].vertices.includes(v)));
      const points=rotatePoints(cube.vertices,rotations,5).map(p=>project(p,mode));
      const center=[0,0,0];
      assert.equal(faceOrder(allFaces,points,center).at(-1).face.vertices[0]&4,angle===0?4:0);
      strokes.length=0;
      renderer.draw(cube,rotations,{...options,isolateCell:true});
      assert.deepEqual(strokes,[12]);
    }
  }
});

test("vertex occlusion interpolates sloping face depth and skips coplanar or incident points",()=>{
  const points=[[0,0,0],[2,0,2],[2,2,2],[0,2,0],
    [0.25,1,0.5],[1.75,1,1.5],[1,1,1],[2.5,1,0],[1,1,2],[1,1,-1]];
  const faces=[{vertices:[0,1,2,3]}],indices=points.map((_,i)=>i);
  assert.deepEqual([...coveredVertices(points,faceOrder(faces,points),indices)],
    [0,0,0,0,0,1,0,0,0,1]);
  const reversed=[{vertices:[3,2,1,0]}];
  assert.deepEqual([...coveredVertices(points,faceOrder(reversed,points),[5])],
    [0,0,0,0,0,1,0,0,0,0]);
});

test("depth buffer resolves intersecting surfaces independently of draw order",()=>{
  const front=[230,80,40],back=[50,150,210],sample=(s,x,y)=>Array.from(s.pixels.slice(4*(y*s.width+x),4*(y*s.width+x)+4));
  const flat=[[0,0,2],[8,0,2],[0,8,2]],slope=[[0,0,0],[8,0,8],[0,8,0]];
  for(const reversed of [false,true]){
    const s=new DepthSurface(8,8);
    if(reversed){s.triangle(...slope,back);s.triangle(...flat,front);}
    else{s.triangle(...flat,front);s.triangle(...slope,back);}
    assert.deepEqual(sample(s,0,1),[...front,255]);
    assert.deepEqual(sample(s,4,1),[...back,255]);
    assert.deepEqual(sample(s,7,7),[0,0,0,0]);
  }
});

test("opaque faces hide rear edges and vertices but preserve exposed and coplanar portions",()=>{
  const s=new DepthSurface(12,12),face=[100,110,120],edge=[240,250,255],point=[255,100,100];
  const sample=(x,y)=>Array.from(s.pixels.slice(4*(y*s.width+x),4*(y*s.width+x)+4));
  s.triangle([3,3,5],[9,3,5],[9,9,5],face,0);
  s.triangle([3,3,5],[9,9,5],[3,9,5],face,0);
  s.segment([0,5.5,0],[12,5.5,0],edge,.75,.01);
  assert.deepEqual(sample(1,5),[...edge,255]);
  assert.deepEqual(sample(5,5),[...face,255]);
  assert.deepEqual(sample(10,5),[...edge,255]);
  s.segment([3,6.5,5],[9,6.5,5],edge,.75,.01);
  assert.deepEqual(sample(5,6),[...edge,255]);
  s.point([5.5,4.5,0],point,.6,.01);
  assert.deepEqual(sample(5,4),[...face,255]);
  s.segment([3,7.5,4.9],[9,7.5,4.9],edge,.75,.5,new Set([1]));
  assert.deepEqual(sample(5,7),[...face,255],"unrelated rear edge is hidden even within stroke bias");
  s.point([5.5,4.5,4.9],point,.6,.5,new Set([1]));
  assert.deepEqual(sample(5,4),[...face,255],"unrelated rear point is hidden even within stroke bias");
  s.point([5.5,4.5,6],point,.6,.01);
  assert.deepEqual(sample(5,4),[...point,255]);
  s.clear();
  assert.equal(s.depth[5*12+5],-Infinity);
  assert.deepEqual(sample(5,5),[0,0,0,0]);
});

test("edge along the viewing axis uses the nearer endpoint regardless of order",()=>{
  const front=[230,80,40],face=[100,110,120];
  for(const reversed of [false,true]){
    const s=new DepthSurface(8,8);
    s.triangle([0,0,5],[8,0,5],[0,8,5],face);
    const endpoints=[[2.5,2.5,0],[2.5,2.5,10]];
    s.segment(...(reversed?endpoints.reverse():endpoints),front,.75,.01);
    const index=4*(2*8+2);
    assert.deepEqual(Array.from(s.pixels.slice(index,index+4)),[...front,255]);
  }
});
