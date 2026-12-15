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
    return [{face,p,depth:midpoint[2],light,facing}];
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
  function draw(cube,rotations,options){
    if(cachedCube!==cube){cachedCube=cube;faces=null;cells=null;cellIndex=null;selected=null;selectedFaces=null;}
    const rect=canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height);
    const dpr=Math.min(window.devicePixelRatio||1,2,4096/width,4096/height);
    const pw=Math.max(1,Math.round(width*dpr)),ph=Math.max(1,Math.round(height*dpr));
    if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
    ctx.setTransform(pw/width,0,0,ph/height,0,0);ctx.fillStyle="#10151d";ctx.fillRect(0,0,width,height);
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
      for(const {face,p,depth,light,facing} of ordered){
        // Fixed depth reference prevents brightness pumping during rotation.
        const near=Math.max(0,Math.min(1,0.5+depth/(2*scale*bound)));
        const tone=0.25+0.32*light+0.16*near+0.18*facing;
        const color=(options.colors&&face.axes[0]<cube.dimension)?facePalette[face.axes[0]]:neutralFace;
        ctx.fillStyle="rgb("+color.map(c=>Math.round(c*tone)).join(",")+")";
        const opacity=cellMode?0.32+0.12*near:(cube.dimension===5?0.09:0.14)+0.09*near;
        ctx.globalAlpha=opacity*(0.78+0.22*facing);
        ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();ctx.fill();
      }
    }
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
          const [x,y]=points[i];ctx.fillRect(x-size/2,y-size/2,size,size);
        }
      }
      ctx.globalAlpha=1;
    }
  }
  return {draw};
}
