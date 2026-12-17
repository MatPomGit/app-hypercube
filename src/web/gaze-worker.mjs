// Landmark feature extraction; MediaPipe runtime is deferred until its local assets are approved.
export function irisFeatures(p){
 if(!p||p.length<478)return null;
 const eye=(a,b,t,d,i)=>{const x=p[b].x-p[a].x,y=p[b].y-p[a].y,w=Math.hypot(x,y);if(w<1e-5)return null;const u=x/w,v=y/w,dx=p[i].x-p[a].x,dy=p[i].y-p[a].y;const height=Math.abs((p[d].x-p[t].x)*(-v)+(p[d].y-p[t].y)*u);if(height<w*.08)return null;return [(dx*u+dy*v)/w,((p[i].x-p[t].x)*(-v)+(p[i].y-p[t].y)*u)/height];};
 const left=eye(33,133,159,145,468),right=eye(362,263,386,374,473);
 return [left,right];
}
// Fail closed: no network requests or inference before dependency approval.
if(typeof WorkerGlobalScope!=="undefined"&&self instanceof WorkerGlobalScope)self.onmessage=({data})=>{
 const {id,bitmap}=data;
 try{self.postMessage({type:"error",id,message:"MediaPipe runtime not installed or approved"});}
 finally{bitmap?.close();}
};
