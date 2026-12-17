import { initGaze } from "./gaze.mjs";
import { MAX_DIMENSION, explorerCells, generateHypercube, generateBasePrism, generateBall, shapeName } from "./geometry/hypercube.mjs";
import { rotationPlanes } from "./geometry/rotation.mjs";
import { createRenderer, axisNames } from "./rendering/wireframe.mjs";

const byId = id => document.getElementById(id);
const ui = Object.fromEntries(["scene","dimension","shape","projection","planes","angle","angle-value",
  "speed","play","reset","yaw","pitch","zoom","colors","points","counts","status","view-mode","occlusion","grid","cell","cell-label","cell-field","cell-isolate","cell-isolate-field","legend","view-description"].map(id=>[id,byId(id)]));
const cache=new Map(), sections=new Map();
let cells=[];
const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
const wrap = x => ((x+180)%360+360)%360-180;
let cube, renderer, angle = 25, playing = false, frame = 0, last = null, drag = null;

function status(message, error=false) {
  if (ui.status.textContent !== message) ui.status.textContent = message;
  if (ui.status.dataset.error !== String(error)) ui.status.dataset.error = String(error);
}
function stop() {
  playing = false; last = null;
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  ui.play.textContent = "Play"; ui.play.setAttribute("aria-pressed","false");
}
function selectDimension(n,preserveCell=false) {
  const shape=ui.shape.value,key=shape+":"+n;
  if(!cache.has(key))cache.set(key,shape==="cube"?generateHypercube(n):shape==="ball"?generateBall(n):generateBasePrism(n,shape));
  cube=cache.get(key);
  ui["view-mode"].replaceChildren();
  const modes=[["wireframe","Wireframe"]];
  const shaded=n<=5&&(shape!=="ball"||n<=3);
  if(shaded)modes.push(["shaded","Shaded faces"]);
  cells=explorerCells(n,shape);
  if(cells.length)modes.push(["cell",shape==="ball"?"Section explorer":"Cell explorer"]);
  for(const [value,name] of modes){const o=document.createElement("option");o.value=value;o.textContent=name;ui["view-mode"].append(o);}
  ui["view-mode"].value=preserveCell&&cells.length?"cell":shaded?"shaded":"wireframe";
  ui.cell.replaceChildren();
  for(const [i,{fixed,axis,axes}] of cells.entries()){
    const option=document.createElement("option");option.value=String(i);
    const constraints=fixed?.map(({axis,sign})=>axisNames[axis]+" = "+(sign===1?"+1":"−1")).join(", ");
    option.textContent=axes?axes.map(i=>axisNames[i]).join(", "):axis===undefined?constraints:"XY"+axisNames[axis]+" · "+constraints;
    ui.cell.append(option);
  }
  ui.legend.replaceChildren();
  for(let i=0;i<n;i++){const item=document.createElement("span");item.className="axis axis-"+i;item.textContent=axisNames[i];ui.legend.append(item);}
  if(shape!=="cube"){
    const base=document.createElement("span");base.textContent=shape==="circle"?"Circle edges":shape==="ball"?"Boundary mesh":"Triangle edges";ui.legend.append(base);
  }
  ui.planes.replaceChildren();
  for (const [index,[i,j]] of rotationPlanes(n).entries()) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox"; box.dataset.i = String(i); box.dataset.j = String(j);
    box.checked = n === 5 ? index < 6 : i === 0 && j <= 3;
    label.append(box, axisNames[i]+axisNames[j]); ui.planes.append(label);
  }
  ui.counts.textContent = n+"D · "+shapeName(n,shape)+" · "+cube.vertices.length+" vertices · "+cube.edges.length+" edges";
}
function render() {
  if (!renderer || !cube) return;
  const rotations = Array.from(ui.planes.querySelectorAll("input:checked"),box => ({
    i:Number(box.dataset.i),j:Number(box.dataset.j),angle:angle*Math.PI/180
  }));
  const view=ui["view-mode"].value;
  ui["cell-field"].hidden=view!=="cell";
  const section=view==="cell"&&cube.shape==="ball";
  const occlusion=ui.occlusion.getAttribute("aria-pressed")==="true";
  ui.occlusion.disabled=view==="wireframe";
  const occlusionLabel="Occlusion: "+(occlusion?"on":"off");
  if(ui.occlusion.textContent!==occlusionLabel)ui.occlusion.textContent=occlusionLabel;
  ui["cell-isolate-field"].hidden=view!=="cell"||section;
  const label=section?"Central section (free axes)":"Cell (fixed original coordinates)";
  if(ui["cell-label"].textContent!==label)ui["cell-label"].textContent=label;
  const description=cube.dimension+"D geometry → "+(cube.dimension===2?"2D embedding":"3D projection")+" → 2D screen. "+(view==="shaded"?(occlusion?"Opaque surfaces hide geometry behind them.":"Transparent surfaces show geometry behind them."):section?"Central 3D section of the ball.":view==="cell"?"Selected 3D cell.":cube.shape==="ball"?"Sampled coordinate circles on the boundary.":"Edge structure.");
  if(ui["view-description"].textContent!==description)ui["view-description"].textContent=description;
  ui.legend.hidden=!ui.colors.checked;
  ui.angle.value = String(Math.round(angle));
  ui["angle-value"].value = Math.round(angle)+"°";
  try {
    let model=cube;
    if(section){
      const index=Number(ui.cell.value),key=cube.dimension+":"+index;
      if(!sections.has(key))sections.set(key,generateBall(cube.dimension,cells[index].axes));
      model=sections.get(key);
    }
    renderer.draw(model,rotations,{
      mode:ui.projection.value,yaw:Number(ui.yaw.value),pitch:Number(ui.pitch.value),
      zoom:Number(ui.zoom.value),colors:ui.colors.checked,points:ui.points.checked,view:section?"shaded":view,section,occlusion,grid:ui.grid.checked,cell:Number(ui.cell.value),isolateCell:ui["cell-isolate"].checked
    });
    status("Ready");
  } catch (error) {
    stop(); status(error instanceof Error ? error.message : "Rendering failed",true);
  }
}
function tick(time) {
  frame = 0;
  if (!playing) return;
  if (last !== null) angle = (angle+Math.min((time-last)/1000,0.1)*Number(ui.speed.value))%360;
  last = time;
  render();
  if (playing) frame = requestAnimationFrame(tick);
}
function play() {
  if (!renderer || playing) return;
  playing=true; last=null;
  ui.play.textContent="Pause"; ui.play.setAttribute("aria-pressed","true");
  frame=requestAnimationFrame(tick);
}
function reset() {
  stop(); angle=25;
  ui.dimension.value="4"; ui.shape.value="cube"; ui.projection.value="perspective"; ui.speed.value="30";
  ui.yaw.value="35"; ui.pitch.value="-20"; ui.zoom.value="1";
  ui.occlusion.setAttribute("aria-pressed","false"); ui.colors.checked=true; ui.points.checked=true; ui.grid.checked=false; ui["cell-isolate"].checked=false;
  selectDimension(4); render();
  if (ui.status.dataset.error !== "true") play();
}
for(let n=2;n<=MAX_DIMENSION;n++){
  const option=document.createElement("option");option.value=String(n);option.textContent=n+"D";
  ui.dimension.append(option);
}
ui.dimension.addEventListener("change",()=>{angle=25;last=null;selectDimension(Number(ui.dimension.value),ui["view-mode"].value==="cell");render()});
ui.shape.addEventListener("change",()=>{selectDimension(Number(ui.dimension.value));render()});
ui.planes.addEventListener("change",render);
ui.angle.addEventListener("input",()=>{stop();angle=Number(ui.angle.value);render()});
for(const id of ["projection","yaw","pitch","zoom","colors","points","view-mode","grid","cell","cell-isolate"])ui[id].addEventListener("input",render);
ui.occlusion.addEventListener("click",()=>{ui.occlusion.setAttribute("aria-pressed",String(ui.occlusion.getAttribute("aria-pressed")!=="true"));render();});
ui.play.addEventListener("click",()=>playing?stop():play());
ui.reset.addEventListener("click",reset);
function orbit(dx,dy) {
  ui.yaw.value=String(Math.round(wrap(Number(ui.yaw.value)+dx)));
  ui.pitch.value=String(Math.round(clamp(Number(ui.pitch.value)+dy,-89,89)));render();
}
function zoomBy(delta){
  ui.zoom.value=String(clamp(Number(ui.zoom.value)+delta,0.5,3));render();
}
ui.scene.addEventListener("pointerdown",e=>{
  if(e.button!==0 || drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};ui.scene.setPointerCapture(e.pointerId);
});
ui.scene.addEventListener("pointermove",e=>{
  if(!drag||drag.id!==e.pointerId)return;
  orbit((e.clientX-drag.x)*0.5,(e.clientY-drag.y)*0.5);
  drag.x=e.clientX;drag.y=e.clientY;
});
for(const name of ["pointerup","pointercancel","lostpointercapture"])ui.scene.addEventListener(name,e=>{
  if(drag?.id===e.pointerId)drag=null;
});
ui.scene.addEventListener("wheel",e=>{if(document.activeElement!==ui.scene)return;e.preventDefault();zoomBy(e.deltaY<0?0.1:-0.1)},{passive:false});
ui.scene.addEventListener("keydown",e=>{
  const moves={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};
  if(Object.hasOwn(moves,e.key)){e.preventDefault();orbit(...moves[e.key]);}
  else if(["+","=","-"].includes(e.key)){e.preventDefault();zoomBy(e.key==="-"?-0.1:0.1);}
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
try {
  renderer=createRenderer(ui.scene);
  reset();
  document.querySelector("aside").inert=false;
  initGaze();
  if(typeof ResizeObserver==="function")new ResizeObserver(render).observe(ui.scene);
  else window.addEventListener("resize",render);
} catch(error) {
  stop(); ui.play.disabled=true; ui.reset.disabled=true;
  document.querySelector("aside").inert=true;
  status(error instanceof Error ? error.message : "Canvas unavailable",true);
}
