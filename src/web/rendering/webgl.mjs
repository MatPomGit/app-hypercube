// GPU rasterization of projected geometry; transparent faces retain painter order.
export function createGeometryRenderer(document){
 const canvas=document.createElement("canvas");
 const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false});
 if(!gl)return null;
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log||"Geometry shader compilation failed");}return s;};
 const vs=compile(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 position;
 layout(location=1) in vec4 rgba;
 layout(location=2) in vec3 normal;
 uniform vec2 size;
 uniform float depthRange;
 uniform float pointSize;
 out vec4 tint;
 out vec3 n;
 out float near;
 void main(){
 near=clamp(.5+position.z/(2.0*depthRange),0.0,1.0);
 gl_Position=vec4(position.x/size.x*2.0-1.0,1.0-position.y/size.y*2.0,1.0-2.0*near,1.0);
 gl_PointSize=pointSize;tint=rgba;n=normal;
 }`);
 const fs=compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec4 tint;
 in vec3 n;
 in float near;
 uniform int mode;
 out vec4 color;
 void main(){
 if(mode==2 && length(gl_PointCoord-.5)>.5)discard;
 float tone=.48+.52*near;
 if(mode==0){
 vec3 N=normalize(n);if(N.z<0.0)N=-N;
 vec3 L=normalize(vec3(-.36,-.48,.8));
 vec3 H=normalize(L+vec3(0,0,1));
 float diffuse=max(dot(N,L),0.0);
 float spec=pow(max(dot(N,H),0.0),24.0);
 float fresnel=.04+.96*pow(1.0-abs(N.z),5.0);
 tone=.30+.42*diffuse+.16*near+.10*spec+.06*fresnel;
 }
 color=vec4(tint.rgb*tone,tint.a);
 }`);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const log=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(log||"Geometry shader link failed");}
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [i,count,offset] of [[0,3,0],[1,4,12],[2,3,28]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,40,offset);}
 const uniforms=Object.fromEntries(["size","depthRange","pointSize","mode"].map(k=>[k,gl.getUniformLocation(program,k)]));
 const postVS=compile(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.0-1.0,0,1);}`);
 const postFS=compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;out vec4 color;uniform sampler2D scene;uniform vec2 pixel;
 void main(){vec4 base=texture(scene,uv);vec3 glow=vec3(0);float total=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 d=vec2(float(x),float(y));float w=exp(-dot(d,d)/2.);vec3 c=texture(scene,uv+d*pixel*3.).rgb;glow+=c*smoothstep(.35,.85,max(c.r,max(c.g,c.b)))*w;total+=w;}color=vec4(min(base.rgb+.2*glow/total,vec3(1)),max(base.a,max(glow.r,max(glow.g,glow.b))*.2/total));}`);
 const post=gl.createProgram();gl.attachShader(post,postVS);gl.attachShader(post,postFS);gl.linkProgram(post);gl.deleteShader(postVS);gl.deleteShader(postFS);if(!gl.getProgramParameter(post,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(post));
 const fbo=gl.createFramebuffer(),texture=gl.createTexture(),depth=gl.createRenderbuffer(),postVAO=gl.createVertexArray();
 const pixel=gl.getUniformLocation(post,"pixel");let tw=0,th=0;
 const debug=gl.getExtension("WEBGL_debug_renderer_info");
 const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):"";
 const software=/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(renderer);
 let budget=software?120000:Math.min(8294400,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)**2),last=0,average=0,frames=0;
 const msaa=gl.createFramebuffer(),msColor=gl.createRenderbuffer(),msDepth=gl.createRenderbuffer();
 const samples=software?0:Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
 return {draw({width,height,pw,ph,range,faces,edges,points,occlusion,pointSize}){
 if(gl.isContextLost())return null;
 // Bound fragment and compositing work on high-DPI displays. The caller composites synchronously.
 const now=performance.now(),dt=now-last;last=now;
 if(!software&&dt>0&&dt<150){average=average?average*.9+dt*.1:dt;if(++frames%30===0){if(average>24)budget=Math.max(480000,budget*.8);else if(average<18)budget=Math.min(8294400,budget*1.15);}}
 const resolution=Math.min(1,Math.sqrt(budget/(pw*ph)),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)/Math.max(pw,ph));
 pw=Math.max(1,Math.floor(pw*resolution));ph=Math.max(1,Math.floor(ph*resolution));
 if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 if(tw!==pw||th!==ph){gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,pw,ph,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,pw,ph);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;if(samples>1){gl.bindFramebuffer(gl.FRAMEBUFFER,msaa);gl.bindRenderbuffer(gl.RENDERBUFFER,msColor);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,pw,ph);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,msColor);gl.bindRenderbuffer(gl.RENDERBUFFER,msDepth);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,pw,ph);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,msDepth);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;}tw=pw;th=ph;}
 gl.bindFramebuffer(gl.FRAMEBUFFER,samples>1?msaa:fbo);
 gl.viewport(0,0,pw,ph);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.uniform2f(uniforms.size,width,height);gl.uniform1f(uniforms.depthRange,Math.max(range,1e-6));gl.uniform1f(uniforms.pointSize,pointSize*pw/width);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 if(occlusion){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}else gl.disable(gl.DEPTH_TEST);
 const batch=(data,mode,primitive)=>{if(!data.length)return;gl.uniform1i(uniforms.mode,mode);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(primitive,0,data.length/10);};
 if(occlusion){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);}
 batch(faces,0,gl.TRIANGLES);gl.disable(gl.POLYGON_OFFSET_FILL);
 batch(edges,1,gl.LINES);batch(points,2,gl.POINTS);
 if(samples>1){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msaa);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbo);gl.blitFramebuffer(0,0,pw,ph,0,0,pw,ph,gl.COLOR_BUFFER_BIT,gl.NEAREST);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(post);gl.bindVertexArray(postVAO);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform2f(pixel,1/pw,1/ph);gl.drawArrays(gl.TRIANGLES,0,3);
 return gl.getError()===gl.NO_ERROR?canvas:null;
 }};
}
