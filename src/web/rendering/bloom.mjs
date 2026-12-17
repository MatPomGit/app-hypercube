// Optional GPU postprocessing; geometry remains in the existing renderer.
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;gl_Position=vec4(p*2.0-1.0,0.0,1.0);
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D scene;
uniform vec2 pixel;
vec3 bright(vec2 p){
 vec3 c=texture(scene,p).rgb;
 return c*smoothstep(0.35,0.85,max(c.r,max(c.g,c.b)));
}
void main(){
 vec3 base=texture(scene,uv).rgb;
 vec3 glow=vec3(0.0);
 float total=0.0;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 d=vec2(float(x),float(y));
  float w=exp(-dot(d,d)/2.0);
  glow+=bright(uv+d*pixel*3.0)*w;total+=w;
 }
 color=vec4(0.20*glow/total,1.0);
}`;
export function createBloom(document){
 const target=document.createElement("canvas");
 const gl=target.getContext("webgl2",{alpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error("Bloom shader compilation failed");}
  return s;
 }
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Bloom program link failed");
 const texture=gl.createTexture(),vao=gl.createVertexArray();
 const pixel=gl.getUniformLocation(program,"pixel");
 let allocated=false,textureWidth=0,textureHeight=0;
 return {draw(source){
  if(gl.isContextLost())return null;
  const width=Math.max(1,Math.ceil(source.width/2)),height=Math.max(1,Math.ceil(source.height/2));
  if(target.width!==width)target.width=width;
  if(target.height!==height)target.height=height;
  const resized=source.width!==textureWidth||source.height!==textureHeight;
  gl.viewport(0,0,target.width,target.height);
  gl.useProgram(program);gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  if(resized||!allocated){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);allocated=true;textureWidth=source.width;textureHeight=source.height;}
  else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.uniform2f(pixel,1/source.width,1/source.height);
  gl.drawArrays(gl.TRIANGLES,0,3);
  return gl.getError()===gl.NO_ERROR?target:null;
 }};
}
