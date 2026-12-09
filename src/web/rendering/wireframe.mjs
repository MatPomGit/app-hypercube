import { defaultProjectionDistance, project } from "../geometry/projection.mjs";
import { rotate } from "../geometry/rotation.mjs";

const palette = ["#7dd3fc","#c4b5fd","#5eead4","#fbbf24","#f9a8d4",
  "#a3e635","#fb923c","#93c5fd","#e9d5ff","#fca5a5"];
const radians = degrees => degrees * Math.PI / 180;

/** Orthographic 3D camera; fixed scale across orientations in a dimension. */
export function screenPoint(xyz, yaw, pitch, scale, width, height) {
  const [x,y,z] = xyz;
  const a = radians(yaw), b = radians(pitch);
  const u = Math.cos(a)*x + Math.sin(a)*z;
  const w = -Math.sin(a)*x + Math.cos(a)*z;
  const v = Math.cos(b)*y - Math.sin(b)*w;
  return [width/2 + scale*u, height/2 - scale*v];
}
export function radiusBound(n, mode) {
  if (mode === "orthographic" || n <= 3) return Math.sqrt(n);
  const d = defaultProjectionDistance(n);
  return Math.sqrt(n / (1 - (n-3)*n/(d*d)));
}

/** Renderer owns no experiment state. Canvas backing store is bounded. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  function draw(cube, rotations, options) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2, 4096/width, 4096/height);
    const pixelWidth = Math.max(1, Math.round(width*dpr));
    const pixelHeight = Math.max(1, Math.round(height*dpr));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.setTransform(pixelWidth/width,0,0,pixelHeight/height,0,0);
    ctx.fillStyle = "#10151d";
    ctx.fillRect(0,0,width,height);
    const scale = Math.min(width,height)*0.43*options.zoom/radiusBound(cube.dimension, options.mode);
    const points = cube.vertices.map(point =>
      screenPoint(project(rotate(point, rotations), options.mode), options.yaw, options.pitch, scale,width,height));
    if (points.some(point => !point.every(Number.isFinite))) throw new RangeError("Invalid screen coordinates");
    ctx.lineWidth = cube.dimension <= 6 ? 1.4 : 0.75;
    ctx.globalAlpha = cube.dimension <= 6 ? 0.85 : 0.36;
    // One path per axis rather than one stroke per edge.
    const paths = Array.from({length: options.colors ? cube.dimension : 1}, () => new Path2D());
    for (const [a,b] of cube.edges) {
      const axis = options.colors ? Math.log2(a ^ b) : 0;
      paths[axis].moveTo(...points[a]); paths[axis].lineTo(...points[b]);
    }
    paths.forEach((path,axis) => {
      ctx.strokeStyle = options.colors ? palette[axis] : "#cbd5e1";
      ctx.stroke(path);
    });
    ctx.globalAlpha = 1;
    if (options.points) {
      ctx.fillStyle = "#e5eaf0";
      const size = cube.dimension <= 6 ? 3 : 1.5;
      for (const [x,y] of points) ctx.fillRect(x-size/2,y-size/2,size,size);
    }
  }
  return {draw};
}
