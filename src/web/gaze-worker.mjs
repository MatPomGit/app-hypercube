export {irisFeatures} from "./face.mjs";
// Fail closed: no network requests or inference before dependency approval.
if(typeof WorkerGlobalScope!=="undefined"&&self instanceof WorkerGlobalScope)self.onmessage=({data})=>{
 const {id,bitmap}=data;
 try{self.postMessage({type:"error",id,message:"MediaPipe runtime not installed or approved"});}
 finally{bitmap?.close();}
};
