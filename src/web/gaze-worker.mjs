// MediaPipe worker; all assets must be served from the same origin.
let detector=null;
export function irisFeatures(p){
 if(!p||p.length<478)return null;
 const eye=(a,b,t,d,i)=>{const x=p[b].x-p[a].x,y=p[b].y-p[a].y,w=Math.hypot(x,y);if(w<1e-5)return null;const u=x/w,v=y/w,dx=p[i].x-p[a].x,dy=p[i].y-p[a].y;const height=Math.abs((p[d].x-p[t].x)*(-v)+(p[d].y-p[t].y)*u);if(height<w*.08)return null;return [(dx*u+dy*v)/w,((p[i].x-p[t].x)*(-v)+(p[i].y-p[t].y)*u)/height];};
 const left=eye(33,133,159,145,468),right=eye(362,263,386,374,473);
 return [left,right];
}
if(typeof WorkerGlobalScope!=="undefined"&&self instanceof WorkerGlobalScope)self.onmessage=async({data})=>{
 const {type,id,bitmap,timestamp}=data;
 try{
 if(type==="init"){
 const {FaceLandmarker,FilesetResolver}=await import("./vendor/vision_bundle.mjs");
 const files=await FilesetResolver.forVisionTasks(new URL("./vendor/wasm/",import.meta.url).href);
 detector=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL("./vendor/face_landmarker.task",import.meta.url).href,delegate:"CPU"},runningMode:"VIDEO",numFaces:1});
 self.postMessage({type:"ready"});
 }else if(type==="frame"){
 if(!detector)throw Error("Detector not initialized");
 const result=detector.detectForVideo(bitmap,timestamp);
 self.postMessage({type:"result",id,timestamp,features:irisFeatures(result.faceLandmarks[0])});
 }
 }catch(error){self.postMessage({type:"error",id,message:String(error)});}
 finally{bitmap?.close();}
};
