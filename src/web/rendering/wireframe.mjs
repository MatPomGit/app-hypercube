import { createGeometryRenderer } from "./webgl.mjs";
import { createBloom } from "./bloom.mjs";
import { defaultProjectionDistance, project } from "../geometry/projection.mjs";
import { rotatePoints } from "../geometry/rotation.mjs";
import { explorerCells, squareFaces, basePrismFaces } from "../geometry/hypercube.mjs";

export const axisNames=["X","Y","Z","W","V","U","T","S","R","Q"];
const palette=["#7dd3fc","#c4b5fd","#5eead4","#fbbf24","#f9a8d4","#a3e635","#fb923c","#93c5fd","#e9d5ff","#fca5a5"];
const radians=d=>d*Math.PI/180;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const facePalette=palette.map(rgb),neutralFace=rgb("#b9c9de");
function camera(yaw,pitch,scale,width,height){
  const a=radians(yaw),b=radians(pitch),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  return ([x,y,z])=>{const u=ca*x+sa*z,w=-sa*x+ca*z,v=cb*y-sb*w;return [width/2+scale*u,height/2-scale*v,scale*(sb*y+cb*w)];};
}
export function screenPoint(xyz,yaw,pitch,scale,width,height){return camera(yaw,pitch,scale,width,height)(xyz).slice(0,2);}
export function radiusBound(n,mode){
  if(mode==="orthographic"||n<=3)return Math.sqrt(n);
  const d=defaultProjectionDistance(n);return Math.sqrt(n/(1-(n-3)*n/(d*d)));
}
/** Painter order and approximate facing of projected faces relative to a center. */
export function faceOrder(faces,points,center=null){
  return faces.flatMap(face=>{
    const p=face.vertices.map(i=>points[i]),a=p[1].map((v,i)=>v-p[0][i]),b=p.at(-1).map((v,i)=>v-p[0][i]);
    const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=Math.hypot(...normal);
    if(norm<1e-8||Math.abs(normal[2])<1e-8)return [];

    const midpoint=p[0].map((_,i)=>p.reduce((sum,v)=>sum+v[i],0)/p.length);
    const side=Math.sign(normal[2]);
    const light=Math.max(0,side*(-0.36*normal[0]-0.48*normal[1]+0.8*normal[2])/norm);
    let facing=0;
    if(center){
      // Orient the normal away from the projected center, independent of vertex winding.
      // Fade to neutral when projection does not give a clear outward direction.
      const radial=midpoint.map((value,i)=>value-center[i]);
      const alignment=normal.reduce((sum,value,i)=>sum+value*radial[i],0)/(norm*Math.max(1e-8,Math.hypot(...radial)));
      facing=normal[2]/norm*Math.max(-1,Math.min(1,alignment/0.15));
    }
    const nz=Math.abs(normal[2])/norm;
    const specular=Math.pow(Math.max(0,side*(-.19*normal[0]-.25*normal[1]+.95*normal[2])/norm),24);
    const fresnel=.04+.96*Math.pow(1-nz,5);
    return [{face,p,depth:midpoint[2],light,facing,specular,fresnel}];
  }).sort((a,b)=>a.depth-b.depth);
}
/** Occlusion in the projected image using interpolated depth, not face-average depth. */
export function coveredVertices(points,ordered,indices,depthEpsilon=1e-6){
  const covered=new Uint8Array(points.length);
  for(let f=ordered.length-1;f>=0;f--){
    const {face,p}=ordered[f],a=p[0],incident=new Set(face.vertices);
    const xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const triangles=[];
    for(let i=1;i<p.length-1;i++){
      const b=p[i].map((x,j)=>x-a[j]),c=p[i+1].map((x,j)=>x-a[j]);
      const det=b[0]*c[1]-b[1]*c[0];
      if(Math.abs(det)>1e-8)triangles.push({b,c,det});
    }
    for(const i of indices){
      const [x,y,z]=points[i];
      if(covered[i]||x<left-1e-6||x>right+1e-6||y<top-1e-6||y>bottom+1e-6||incident.has(i))continue;
      const dx=x-a[0],dy=y-a[1];
      for(const {b,c,det} of triangles){
        const u=(dx*c[1]-dy*c[0])/det,v=(b[0]*dy-b[1]*dx)/det;
        if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7&&a[2]+u*b[2]+v*c[2]>z+depthEpsilon){
          covered[i]=1;break;
        }
      }
    }
  }
  return covered;
}
/** Software depth buffer for projected 3D geometry. Larger z is nearer. */
export class DepthSurface {
  constructor(width,height,pixels=new Uint8ClampedArray(width*height*4)){
    this.width=width;this.height=height;this.pixels=pixels;
    this.depth=new Float32Array(width*height);
    this.owner=new Int32Array(width*height);
    this.clear();
  }
  clear(){this.depth.fill(-Infinity);this.owner.fill(-1);this.pixels.fill(0);}
  paint(index,z,color,bias=0,owner=-1,incidents=null){
    // Only the edge or vertex's own face may receive a stroke-depth bias.
    const tolerance=incidents?.has(this.owner[index])?bias:1e-4;
    if(z+tolerance<this.depth[index])return;
    if(z>=this.depth[index]){this.depth[index]=z;this.owner[index]=owner;}
    const k=4*index;
    this.pixels[k]=color[0];this.pixels[k+1]=color[1];this.pixels[k+2]=color[2];this.pixels[k+3]=255;
  }
  triangle(a,b,c,color,owner=-1){
    const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
    const det=ux*vy-uy*vx;
    if(Math.abs(det)<1e-8)return;
    const top=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5));
    const bottom=Math.min(this.height-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
    const du=vy/det,dv=-uy/det,uz=b[2]-a[2],vz=c[2]-a[2],dz=du*uz+dv*vz;
    const boundaries=[[a,b],[b,c],[c,a]].filter(([p,q])=>p[1]!==q[1]).map(([p,q])=>({
      low:Math.min(p[1],q[1]),high:Math.max(p[1],q[1]),x:p[0],y:p[1],
      slope:(q[0]-p[0])/(q[1]-p[1])
    }));
    for(let y=top;y<=bottom;y++){
      const row=y+.5;
      let min=Infinity,max=-Infinity;
      for(const edge of boundaries){
        if(row<edge.low||row>edge.high)continue;
        const x=edge.x+(row-edge.y)*edge.slope;
        if(x<min)min=x;if(x>max)max=x;
      }
      const left=Math.max(0,Math.ceil(min-.5-1e-7)),right=Math.min(this.width-1,Math.floor(max-.5+1e-7));
      const dx=left+.5-a[0],dy=row-a[1];
      let z=a[2]+((dx*vy-dy*vx)/det)*uz+((ux*dy-uy*dx)/det)*vz;
      for(let x=left,index=y*this.width+left;x<=right;x++,index++,z+=dz)
        this.paint(index,z,color,0,owner);
    }
  }
  segment(a,b,color,radius,bias,incidents=null){
    const dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
    if(length2<1e-12){this.point(a[2]>=b[2]?a:b,color,radius,bias,incidents);return;}
    // Scan along the dominant axis; only test pixels close to the segment.
    const horizontal=Math.abs(dx)>=Math.abs(dy),major=horizontal?0:1,minor=1-major;
    const majorSize=horizontal?this.width:this.height,minorSize=horizontal?this.height:this.width;
    const start=Math.max(0,Math.ceil(Math.min(a[major],b[major])-radius-.5));
    const end=Math.min(majorSize-1,Math.floor(Math.max(a[major],b[major])+radius-.5));
    for(let m=start;m<=end;m++){
      const t=Math.max(0,Math.min(1,(m+.5-a[major])/(b[major]-a[major])));
      const mid=a[minor]+t*(b[minor]-a[minor]),reach=radius*Math.SQRT2;
      const lo=Math.max(0,Math.ceil(mid-reach-.5)),hi=Math.min(minorSize-1,Math.floor(mid+reach-.5));
      for(let n=lo;n<=hi;n++){
        const x=horizontal?m:n,y=horizontal?n:m;
        const s=Math.max(0,Math.min(1,((x+.5-a[0])*dx+(y+.5-a[1])*dy)/length2));
        if((x+.5-a[0]-s*dx)**2+(y+.5-a[1]-s*dy)**2<=radius*radius)
          this.paint(y*this.width+x,a[2]+s*(b[2]-a[2]),color,bias,-1,incidents);
      }
    }
  }
  point([x,y,z],color,radius,bias,incidents=null){
    for(let iy=Math.max(0,Math.ceil(y-radius-.5));iy<=Math.min(this.height-1,Math.floor(y+radius-.5));iy++)
      for(let ix=Math.max(0,Math.ceil(x-radius-.5));ix<=Math.min(this.width-1,Math.floor(x+radius-.5));ix++)
        if((ix+.5-x)**2+(iy+.5-y)**2<=radius*radius)this.paint(iy*this.width+ix,z,color,bias,-1,incidents);
  }
}

function segment(path,a,b){path.moveTo(a[0],a[1]);path.lineTo(b[0],b[1]);}
function reference(ctx,toScreen,n,bound){
  const extent=Math.max(1,bound)*0.85;
  ctx.lineWidth=1;ctx.strokeStyle="#334155";ctx.globalAlpha=0.65;ctx.beginPath();
  for(let i=-4;i<=4;i++){const t=i*extent/4;segment(ctx,toScreen([t,-extent,0]),toScreen([t,extent,0]));segment(ctx,toScreen([-extent,t,0]),toScreen([extent,t,0]));}
  ctx.stroke();ctx.globalAlpha=0.9;ctx.font="12px system-ui";
  for(let i=0;i<Math.min(n,3);i++){const a=[0,0,0],b=[0,0,0];a[i]=-extent;b[i]=extent;const end=toScreen(b);ctx.strokeStyle=palette[i];ctx.fillStyle=palette[i];ctx.beginPath();segment(ctx,toScreen(a),end);ctx.stroke();ctx.fillText(axisNames[i],end[0]+4,end[1]-4);}
  ctx.globalAlpha=1;
}
export function createRenderer(canvas){
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)throw new Error("Canvas 2D is unavailable in this browser.");
  let cachedCube=null,faces=null,cells=null,cellIndex=null,selected=null,selectedFaces=null;
  let rasterCanvas=null,rasterContext=null,surface=null,image=null;
  function depthDraw(cube,points,ordered,chosen,options,width,height,pw,ph,scale,bound){
    // Bound the work on high-DPI displays while retaining a per-pixel depth test.
    const resolution=Math.min(1,Math.sqrt(1000000/(pw*ph)));
    const rw=Math.max(1,Math.round(pw*resolution)),rh=Math.max(1,Math.round(ph*resolution));
    if(!rasterCanvas){rasterCanvas=canvas.ownerDocument.createElement("canvas");rasterContext=rasterCanvas.getContext("2d");}
    if(!rasterContext)throw new Error("Depth canvas is unavailable.");
    if(!surface||surface.width!==rw||surface.height!==rh){
      rasterCanvas.width=rw;rasterCanvas.height=rh;
      image=rasterContext.createImageData(rw,rh);
      surface=new DepthSurface(rw,rh,image.data);
    }else surface.clear();
    const sx=rw/width,sy=rh/height,pixelScale=Math.min(sx,sy);
    const projected=points.map(([x,y,z])=>[x*sx,y*sy,z]);
    const incidence=points.map(()=>new Set());
    // The full depth test resolves intersecting faces regardless of painter order.
    for(let i=ordered.length-1;i>=0;i--){
      const {face,depth,light,facing,specular,fresnel}=ordered[i];
      const near=Math.max(0,Math.min(1,.5+depth/(2*scale*bound)));
      const tone=.30+.42*light+.16*near+.06*facing+.10*specular+.06*fresnel;
      const base=options.colors&&face.axes[0]<cube.dimension?facePalette[face.axes[0]]:neutralFace;
      const color=base.map(c=>Math.min(255,Math.round(c*tone))),ids=face.vertices;
      for(const id of ids)incidence[id].add(i);
      for(let j=1;j<ids.length-1;j++)surface.triangle(projected[ids[0]],projected[ids[j]],projected[ids[j+1]],color,i);
    }
    const edgeColor=rgb("#cbd5e1"),mutedColor=rgb("#64748b"),pointColor=rgb("#e5eaf0");
    const lineRadius=Math.max(.65,(cube.dimension<=6?.7:.375)*pixelScale);
    // Small screen-depth bias keeps coplanar edge strokes visible over their faces.
    const bias=.5/pixelScale;
    for(const [a,b,edgeAxis] of cube.edges){
      const outside=chosen&&!(chosen.has(a)&&chosen.has(b));
      if(outside&&options.isolateCell)continue;
      const axis=options.colors?(edgeAxis??Math.log2(a^b)):0;
      const color=outside?mutedColor:options.colors&&axis<cube.dimension?facePalette[axis]:edgeColor;
      const incidents=new Set([...incidence[a]].filter(i=>incidence[b].has(i)));
      surface.segment(projected[a],projected[b],color,lineRadius,bias,incidents);
    }
    if(options.points){
      const indices=chosen??points.keys(),radius=Math.max(.65,(cube.dimension<=6?1.5:.75)*pixelScale);
      for(const i of indices)surface.point(projected[i],pointColor,radius,bias,incidence[i]);
    }
    rasterContext.putImageData(image,0,0);
    ctx.drawImage(rasterCanvas,0,0,width,height);
  }
  let gpu=null;
  try{gpu=createGeometryRenderer(canvas.ownerDocument);}catch{/* Canvas fallback */}
  function gpuDraw(cube,points,ordered,chosen,options,width,height,pw,ph,range){
    if(!gpu)return false;
    const faces=[],edges=[],vertices=[];
    const push=(out,p,c,a,n=[0,0,1])=>out.push(...p,...c.map(v=>v/255),a,...n);
    for(const {face,p,depth,facing} of ordered){
      const a=p[1].map((v,i)=>v-p[0][i]),b=p.at(-1).map((v,i)=>v-p[0][i]);
      const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const c=options.colors&&face.axes[0]<cube.dimension?facePalette[face.axes[0]]:neutralFace;
      const near=Math.max(0,Math.min(1,.5+depth/(2*range)));
      const alpha=options.occlusion!==false?1:(chosen? .36+.14*near:(cube.dimension===5?.09:.16)+.10*near)*(.78+.22*facing);
      for(let j=1;j<p.length-1;j++)for(const q of [p[0],p[j],p[j+1]])push(faces,q,c,alpha,n);
    }
    for(const [a,b,edgeAxis] of cube.edges){
      const outside=chosen&&!(chosen.has(a)&&chosen.has(b));if(outside&&options.isolateCell)continue;
      const axis=edgeAxis??Math.log2(a^b),c=outside?rgb("#aab8c7"):options.colors&&axis<cube.dimension?facePalette[axis]:rgb("#cbd5e1");
      for(const i of [a,b])push(edges,points[i],c,outside?.20:cube.dimension<=6?.85:.36);
    }
    if(options.points)for(const i of chosen??points.keys())push(vertices,points[i],rgb("#e5eaf0"),1);
    try{const result=gpu.draw({width,height,pw,ph,range,faces,edges,points:vertices,occlusion:options.occlusion!==false&&ordered.length>0,pointSize:cube.dimension<=6?3:1.5});if(!result)return false;ctx.drawImage(result,0,0,width,height);return true;}catch{gpu=null;return false;}
  }
  function draw(cube,rotations,options){
    if(cachedCube!==cube){cachedCube=cube;faces=null;cells=null;cellIndex=null;selected=null;selectedFaces=null;}
    const rect=canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height);
    const dpr=Math.min(window.devicePixelRatio||1,2,4096/width,4096/height);
    const pw=Math.max(1,Math.round(width*dpr)),ph=Math.max(1,Math.round(height*dpr));
    if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
    ctx.setTransform(pw/width,0,0,ph/height,0,0);ctx.fillStyle="#10151d";ctx.fillRect(0,0,width,height);
    ctx.lineJoin="round";ctx.lineCap="round";ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    const bound=radiusBound(cube.dimension,options.mode),scale=Math.min(width,height)*0.43*options.zoom/bound;
    const toScreen=camera(options.yaw,options.pitch,scale,width,height);
    const points=rotatePoints(cube.vertices,rotations,cube.dimension).map(p=>toScreen(project(p,options.mode)));
    if(points.some(p=>!p.every(Number.isFinite)))throw new RangeError("Invalid screen coordinates");
    if(options.grid)reference(ctx,toScreen,cube.dimension,bound);
    const shaded=options.view==="shaded"&&(cube.dimension<=5||options.section);
    const cellMode=options.view==="cell"&&cube.shape!=="ball";
    if(cellMode){
      cells??=explorerCells(cube.dimension,cube.shape??"cube");
      const index=options.cell??0,cell=cells[index];
      if(!cell)throw new RangeError("Invalid cell selection");
      if(index!==cellIndex){
        cellIndex=index;selected=new Set(cell.vertices);
        selectedFaces=cube.shape?basePrismFaces(3,cube.shape).map(f=>({
          axes:[f.axes[0]===2?cell.axis:cube.dimension],
          vertices:f.vertices.map(v=>cell.vertices[v])
        })): (faces??=squareFaces(cube.dimension)).filter(f=>f.vertices.every(v=>selected.has(v)));
      }
    }
    const chosen=cellMode?selected:null;
    let ordered=[];
    if(shaded||cellMode){
      const visible=cellMode?selectedFaces:(faces??=cube.faces??(cube.shape?basePrismFaces(cube.dimension,cube.shape):squareFaces(cube.dimension)));
      const center=chosen?[0,1,2].map(axis=>
        [...selected].reduce((sum,id)=>sum+points[id][axis],0)/selected.size):toScreen([0,0,0]);
      ordered=faceOrder(visible,points,center);
      if(gpuDraw(cube,points,ordered,chosen,options,width,height,pw,ph,scale*bound))return;
      if(options.occlusion!==false&&ordered.length){
        depthDraw(cube,points,ordered,chosen,options,width,height,pw,ph,scale,bound);
        return;
      }
      for(const {face,p,depth,light,facing,specular,fresnel} of ordered){
        // Fixed depth reference prevents brightness pumping during rotation.
        const near=Math.max(0,Math.min(1,0.5+depth/(2*scale*bound)));
        const tone=.30+.42*light+.16*near+.06*facing+.10*specular+.06*fresnel;
        const color=(options.colors&&face.axes[0]<cube.dimension)?facePalette[face.axes[0]]:neutralFace;
        ctx.fillStyle="rgb("+color.map(c=>Math.min(255,Math.round(c*tone))).join(",")+")";
        const opacity=cellMode?0.36+0.14*near:(cube.dimension===5?0.09:0.16)+0.10*near;
        ctx.globalAlpha=opacity*(0.78+0.22*facing);
        ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();ctx.fill();
      }
    }
    if(!shaded&&!cellMode&&gpuDraw(cube,points,ordered,chosen,options,width,height,pw,ph,scale*bound))return;
    ctx.lineWidth=cube.dimension<=6?1.4:0.75;
    const paths=Array.from({length:options.colors?cube.dimension+(cube.shape?1:0):1},()=>new Path2D()),muted=new Path2D();
    for(const [a,b,edgeAxis] of cube.edges){
      const outside=chosen&&!(chosen.has(a)&&chosen.has(b));
      if(outside&&options.isolateCell)continue;
      const axis=options.colors?(edgeAxis??Math.log2(a^b)):0;
      segment(outside?muted:paths[axis],points[a],points[b]);
    }
    if(chosen&&!options.isolateCell){ctx.globalAlpha=0.20;ctx.strokeStyle="#aab8c7";ctx.stroke(muted);}
    ctx.globalAlpha=cube.dimension<=6?0.85:0.36;
    paths.forEach((p,axis)=>{ctx.strokeStyle=options.colors&&axis<cube.dimension?palette[axis]:"#cbd5e1";ctx.stroke(p);});ctx.globalAlpha=1;
    if(options.points){
      const indices=chosen?[...chosen]:Array.from(points.keys());
      const covered=ordered.length?coveredVertices(points,ordered,indices,Math.max(1e-6,scale*1e-5)):null;
      const size=cube.dimension<=6?3:1.5;
      for(const hidden of (covered?[true,false]:[false])){
        ctx.fillStyle=hidden?"#778599":"#e5eaf0";
        ctx.globalAlpha=hidden?0.68:1;
        for(const i of indices){
          if(Boolean(covered?.[i])!==hidden)continue;
          const [x,y]=points[i];ctx.beginPath();ctx.arc(x,y,size/2,0,2*Math.PI);ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
  }
  let bloom=null;
  try{bloom=createBloom(canvas.ownerDocument);}catch{/* Canvas 2D fallback */}
  return {draw(cube,rotations,options){
    draw(cube,rotations,options);
    if(!bloom)return;
    try{const result=bloom.draw(canvas);if(result){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="lighter";ctx.drawImage(result,0,0,canvas.width,canvas.height);ctx.restore();}}catch{bloom=null;}
  }};
}
