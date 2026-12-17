// Experimental automatic face/eye regions; local processing only.
import { detectFace, eyeRegions } from "./face.mjs";
export const calibrationTargets=Array.from({length:9},(_,i)=>[0.15+0.35*(i%3),0.15+0.35*Math.floor(i/3)]);
export const validationTargets=[[0.325,0.325],[0.675,0.325],[0.675,0.675],[0.325,0.675]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const finitePair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
function solve(a,b){
  const m=a.map((row,i)=>[...row,b[i]]);
  for(let k=0;k<3;k++){
    let p=k;
    for(let i=k+1;i<3;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;
    [m[k],m[p]]=[m[p],m[k]];
    const d=m[k][k];if(Math.abs(d)<1e-8)throw new RangeError("Insufficient calibration variation");
    for(let j=k;j<4;j++)m[k][j]/=d;
    for(let i=0;i<3;i++)if(i!==k){const q=m[i][k];for(let j=k;j<4;j++)m[i][j]-=q*m[k][j];}
  }
  return m.map(row=>row[3]);
}
export function fitGaze(pairs){
  if(pairs.length<9||pairs.some(p=>!finitePair(p.feature)||!finitePair(p.target)))throw new RangeError("Invalid calibration");
  const x=pairs.map(p=>[1,...p.feature]);
  const a=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>x.reduce((s,v)=>s+v[i]*v[j],0)));
  return [0,1].map(k=>solve(a,x[0].map((_,i)=>x.reduce((s,v,j)=>s+v[i]*pairs[j].target[k],0))));
}
export function estimateGaze(model,feature){
  if(!finitePair(feature)||!Array.isArray(model)||model.length!==2||model.some(p=>p.length!==3||!p.every(Number.isFinite)))return null;
  const xy=model.map(p=>dot(p,[1,...feature]));
  return finitePair(xy)?xy:null;
}
// Thresholded connected dark component, not a landmark detector or a confidence score.
export function pupilFeature(rgba,width,height){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<12||height<8||width>160||height>100||rgba.length!==width*height*4)return null;
  const n=width*height,gray=new Uint8Array(n),hist=new Uint32Array(256);
  for(let i=0;i<n;i++){const j=4*i;gray[i]=Math.round(0.299*rgba[j]+0.587*rgba[j+1]+0.114*rgba[j+2]);hist[gray[i]]++;}
  const quantile=q=>{let s=0;for(let i=0;i<256;i++){s+=hist[i];if(s>=q*n)return i;}return 255;};
  // A small pupil may occupy less than 2% of a face-relative eye crop.
  const low=quantile(0.005),mid=quantile(0.5);
  if(mid-low<18)return null;
  const secondary=quantile(0.02);
  const primary=Math.min(Math.max(low+12,Math.min(secondary,low+35)),mid-15);
  const fallback=Math.min(secondary+12,mid-15);
  // A dark border can bias the lower quantile; retry only after no valid component.
  const thresholds=mid-secondary>=18&&fallback>primary?[primary,fallback]:[primary];
  const queue=new Int32Array(n),seen=new Uint8Array(n);
  for(const threshold of thresholds){
    seen.fill(0);
    let best=null,score=-Infinity;
    for(let i=0;i<n;i++){
      if(seen[i]||gray[i]>threshold)continue;
      let tail=1,head=0,sx=0,sy=0,darkSum=0,minX=width,maxX=0,minY=height,maxY=0;
      queue[0]=i;seen[i]=1;
      while(head<tail){
        const k=queue[head++],x=k%width,y=Math.floor(k/width);
        sx+=x;sy+=y;darkSum+=gray[k];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        const neighbors=[x>0?k-1:-1,x<width-1?k+1:-1,y>0?k-width:-1,y<height-1?k+width:-1];
        for(const v of neighbors)if(v>=0&&!seen[v]&&gray[v]<=threshold){seen[v]=1;queue[tail++]=v;}
      }
      const w=maxX-minX+1,h=maxY-minY+1,ratio=w/h;
      if(tail<Math.max(5,n*0.004)||tail>n*0.32||minX===0||minY===0||maxX===width-1||maxY===height-1||ratio<0.45||ratio>2.2||tail/(w*h)<0.4)continue;
      const contrast=mid-darkSum/tail;
      const centerY=sy/tail/(height-1);
      const merit=contrast*Math.sqrt(tail)*(1-0.4*Math.abs(ratio-1))*(1-0.5*Math.abs(centerY-0.5));
      if(merit>score){score=merit;best=[sx/tail/(width-1),sy/tail/(height-1)];}
    }
    if(best)return best;
  }
  return null;
}
export function validationSummary(pairs){
  const errors=pairs.map(p=>finitePair(p.xy)&&finitePair(p.target)?Math.hypot(p.xy[0]-p.target[0],p.xy[1]-p.target[1]):null);
  const valid=errors.filter(x=>x!==null);
  return {count:errors.length,valid:valid.length,rmse:valid.length?Math.sqrt(valid.reduce((s,v)=>s+v*v,0)/valid.length):null};
}
export function medianFeature(observations){
  if(!observations.length||observations.some(p=>!finitePair(p)))return null;
  return [0,1].map(k=>{const values=observations.map(p=>p[k]).sort((a,b)=>a-b),mid=Math.floor(values.length/2);return values.length%2?values[mid]:(values[mid-1]+values[mid])/2;});
}
export function calibrationCoverage(valid,total){
  return Number.isInteger(valid)&&Number.isInteger(total)&&valid>=5&&total>=valid&&valid/total>=0.7;
}
const FRAME_TIMEOUT_MS=500, TARGET_SETTLE_MS=650, TARGET_MS=2000, MAX_ATTEMPTS=3, MAX_SAMPLES=9000;
// Keep a usable monocular mode instead of alternating when the other eye blinks.
export function selectEyeMode(features,previous){
  if(previous==="left"&&features[0]||previous==="right"&&features[1])return previous;
  return features[0]&&features[1]?"both":features[0]?"left":features[1]?"right":null;
}
// Some browsers expose the callback API but never deliver frames for hidden video.
// Once callbacks have arrived, a stalled callback remains a real tracking gap.
export function freshFrame(ready,callbackMode,presented,lastPresented,mediaTime,lastVideoTime,sinceFresh){
  if(!ready)return false;
  if(callbackMode&&presented>0)return presented!==lastPresented;
  if(callbackMode&&lastVideoTime<0&&sinceFresh<FRAME_TIMEOUT_MS)return false;
  return Number.isFinite(mediaTime)&&mediaTime!==lastVideoTime;
}
const PROFILE_KEY="hypercube.gaze.profile.v1";
export function validProfile(p){
  return p?.version===1&&["left","right","both"].includes(p.eye_mode)&&typeof p.layout==="string"&&typeof p.frameSize==="string"&&Array.isArray(p.model)&&p.model.length===2&&p.model.every(row=>Array.isArray(row)&&row.length===3&&row.every(Number.isFinite));
}
function localStorageSafe(){try{return globalThis.localStorage;}catch{return null;}}
export function readProfile(storage){
  try{const p=JSON.parse(storage.getItem(PROFILE_KEY));return validProfile(p)?p:null;}catch{return null;}
}
export function writeProfile(storage,p){
  try{if(p===null)storage.removeItem(PROFILE_KEY);else{if(!validProfile(p))return false;storage.setItem(PROFILE_KEY,JSON.stringify(p));}return true;}catch{return false;}
}
// One in-flight frame, no backlog; caller owns the worker lifecycle.
export function createLandmarkSampler(worker, timeoutMs=500){
  let pending=null,closed=false,sequence=0;
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Landmark canvas unavailable");
  function settle(value){if(!pending)return;const p=pending;pending=null;clearTimeout(p.timer);p.resolve(value);}
  function close(){if(closed)return;closed=true;settle(null);worker.terminate();}
  worker.addEventListener("message",({data})=>{
    if(!pending||data.id!==pending.id)return;
    if(data.type==="result")settle(data.features);
    else if(data.type==="error")close();
  });
  worker.addEventListener("error",close);
  return {close,get busy(){return Boolean(pending);},get closed(){return closed;},
    sample(video,timestamp){
      if(closed||pending||!video.videoWidth||!video.videoHeight)return Promise.resolve(null);
      const id=++sequence;
      return new Promise(resolve=>{
        pending={id,resolve,timer:setTimeout(close,timeoutMs)};
        (async()=>{
          let bitmap;
          try{
            const scale=Math.min(320/video.videoWidth,240/video.videoHeight,1);
            canvas.width=Math.max(1,Math.round(video.videoWidth*scale));
            canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
            ctx.drawImage(video,0,0,canvas.width,canvas.height);
            bitmap=await createImageBitmap(canvas);
            if(closed||pending?.id!==id){bitmap.close();return;}
            worker.postMessage({id,bitmap,timestamp},[bitmap]);
          }catch{bitmap?.close();close();}
        })();
      });
    }
  };
}

export function initGaze({workerFactory=null}={}){
  const el=id=>document.getElementById(id);
  const video=el("gaze-video"),preview=el("gaze-preview"),overlay=el("gaze-overlay"),scene=el("scene");
  const start=el("gaze-start"),stopButton=el("gaze-stop"),calibrate=el("gaze-calibrate"),clear=el("gaze-clear"),save=el("gaze-export"),mode=el("gaze-view");
  const status=el("gaze-status"),panel=el("gaze-panel");
  const ctx=preview.getContext("2d",{willReadFrequently:true}),out=overlay.getContext("2d");
  const crop=document.createElement("canvas");crop.width=120;crop.height=60;
  const cx=crop.getContext("2d",{willReadFrequently:true});
  const scan=document.createElement("canvas");
  const scanCtx=scan.getContext("2d",{willReadFrequently:true});
  if(!ctx||!out||!cx||!scanCtx){status.textContent="Camera canvas unavailable";start.disabled=true;return;}
  let stream=null,request=0,timer=0,face=null,eyeMode=null,lastDetection=-Infinity,lastFaceSeen=-Infinity,readySince=null,pendingAuto=false,resumeAnimation=false,model=null,phase="idle",index=0,pointStart=0,observations=[],slots=0,attempt=1,pairs=[],validation=[],samples=[],latest=null,layout="",calibration=null,lastVideoTime=-1,lastFresh=0,gap=false,frameSize="",endReason=null,frameCallback=null,presented=0,lastPresented=0;
  let profile=null,reusing=false,sampler=null,estimator=workerFactory?"mediapipe-iris-affine-v1":"auto-lbp-face-eye-affine-v2",warmup=0,frameBusy=false;
  const profileStorage=()=>{const storage=localStorageSafe();if(estimator==="auto-lbp-face-eye-affine-v2")return storage;return {getItem:k=>storage?.getItem(k+".mediapipe"),setItem:(k,v)=>storage?.setItem(k+".mediapipe",v),removeItem:k=>storage?.removeItem(k+".mediapipe")};};
  profile=readProfile(profileStorage());
  function storeProfile(p){profile=p;return writeProfile(profileStorage(),p); }
  const notify=s=>{if(status.textContent!==s)status.textContent=s;};
  const layoutKey=()=>{const r=scene.getBoundingClientRect();return [r.x,r.y,r.width,r.height,window.devicePixelRatio,window.screenX,window.screenY,screen.width,screen.height].join(",");};
  function buttons(){
    save.disabled=!calibration;clear.disabled=!stream&&!calibration;
    calibrate.disabled=!stream||!face||!eyeMode||Boolean(calibration)||phase!=="idle";
  }
  function restoreAnimation(){
    if(resumeAnimation&&!document.hidden&&el("play").getAttribute("aria-pressed")==="false")el("play").click();
    resumeAnimation=false;
  }
  function finish(reason){
    reusing=false;
    restoreAnimation();
    if(calibration&&endReason===null)endReason=reason;
    model=null;phase="idle";index=0;observations=[];slots=0;attempt=1;pairs=[];validation=[];latest=null;gap=false;buttons();paint();
  }
  function discard(){finish("cleared");samples=[];calibration=null;endReason=null;buttons();}
  function record(now,xy,status,extra={}){
    if(samples.length>=MAX_SAMPLES){finish("sample_limit");notify("Sample limit reached. Export or clear.");return false;}
    samples.push({timestamp_ms:now,xy,status,dimension:Number(el("dimension").value),rotation_deg:Number(el("angle").value),view:el("view-mode").value,...extra});
    return true;
  }
  function activeStatus(){return "Experimental gaze active; normalized validation RMSE "+calibration.quality.rmse.toFixed(3);}
  function scheduleFrames(token){
    if(typeof video.requestVideoFrameCallback!=="function")return;
    frameCallback=video.requestVideoFrameCallback(()=>{
      if(token!==request||!stream)return;
      presented++;scheduleFrames(token);
    });
  }
  function paint(){
    const w=scene.width,h=scene.height;if(!w||!h)return;
    if(overlay.width!==w)overlay.width=w;if(overlay.height!==h)overlay.height=h;
    out.clearRect(0,0,w,h);
    const target=phase==="calibration"?calibrationTargets[index]:phase==="validation"?validationTargets[index]:null;
    if(target){out.fillStyle="#10151d";out.fillRect(0,0,w,h);out.fillStyle="#f8fafc";out.font=Math.max(14,Math.min(24,w/30))+"px system-ui";out.textAlign="center";out.fillText((phase==="calibration"?"Calibration ":"Validation ")+(index+1)+"/"+(phase==="calibration"?9:4)+" · Follow the dot with your eyes",w/2,Math.max(22,h*0.07),w-12);out.beginPath();out.arc(target[0]*w,target[1]*h,9,0,Math.PI*2);out.fill();out.fillStyle="#dc2626";out.beginPath();out.arc(target[0]*w,target[1]*h,3,0,Math.PI*2);out.fill();return;}
    if(phase!=="tracking")return;
    if(mode.value==="heatmap"){
      const bins=new Uint32Array(20*20);
      for(const {xy} of samples)if(xy&&xy.every(v=>v>=0&&v<=1))bins[Math.min(19,Math.floor(xy[1]*20))*20+Math.min(19,Math.floor(xy[0]*20))]++;
      let peak=1;for(const c of bins)peak=Math.max(peak,c);
      for(let i=0;i<bins.length;i++)if(bins[i]){out.fillStyle="rgba(251,146,60,"+(0.15+0.6*bins[i]/peak)+")";out.fillRect((i%20)*w/20,Math.floor(i/20)*h/20,w/20,h/20);}
    }else if(mode.value==="trail"){
      const trail=samples.slice(-120);out.strokeStyle="#fbbf24";out.lineWidth=2;out.beginPath();let previous=false;
      for(const {xy} of trail){if(!xy||xy.some(v=>v<0||v>1)){previous=false;continue;}if(previous)out.lineTo(xy[0]*w,xy[1]*h);else out.moveTo(xy[0]*w,xy[1]*h);previous=true;}out.stroke();
    }
    if(latest&&latest.every(v=>v>=0&&v<=1)){out.strokeStyle="#fbbf24";out.lineWidth=3;out.beginPath();out.arc(latest[0]*w,latest[1]*h,12,0,Math.PI*2);out.stroke();}
  }
  function stop(message="Camera stopped"){
    request++;sampler?.close();sampler=null;frameBusy=false;clearInterval(timer);timer=0;
    if(frameCallback!==null&&typeof video.cancelVideoFrameCallback==="function")video.cancelVideoFrameCallback(frameCallback);
    frameCallback=null;
    if(stream)for(const track of stream.getTracks())track.stop();
    stream=null;video.srcObject=null;lastVideoTime=-1;lastFresh=0;presented=lastPresented=0;frameSize="";face=null;eyeMode=null;lastDetection=-Infinity,lastFaceSeen=-Infinity;readySince=null;pendingAuto=false;finish(message);
    ctx.clearRect(0,0,preview.width,preview.height);cx.clearRect(0,0,crop.width,crop.height);scanCtx.clearRect(0,0,scan.width,scan.height);preview.hidden=true;
    start.disabled=false;stopButton.disabled=true;panel.hidden=true;overlay.hidden=true;buttons();paint();notify(message+(calibration?". Derived samples retained until Clear or page close.":""));
  }
  function advanceTarget(now,feature,fresh){
    const elapsed=now-pointStart;
    if(fresh&&elapsed>=TARGET_SETTLE_MS&&elapsed<TARGET_MS){slots++;if(feature)observations.push(feature);}
    if(elapsed<TARGET_MS)return;
    const valid=observations.length,total=slots;
    if(!calibrationCoverage(valid,total)){
      if(attempt>=MAX_ATTEMPTS){const retry=reusing;reusing=false;finish("calibration_timeout");if(retry){storeProfile(null);beginCalibration();}else notify("Calibration failed: insufficient fresh valid samples. Try again.");return;}
      attempt++;observations=[];slots=0;pointStart=now;notify("Insufficient tracking coverage. Retry "+attempt+"/"+MAX_ATTEMPTS+" at the same target.");return;
    }
    const mean=medianFeature(observations);
    const targets=phase==="calibration"?calibrationTargets:validationTargets;
    const coverage={valid,total,attempt};
    if(phase==="calibration")pairs.push({feature:mean,target:targets[index],coverage});
    else validation.push({xy:estimateGaze(model,mean),target:targets[index],coverage});
    index++;pointStart=now;observations=[];slots=0;attempt=1;
    if(index===targets.length){
      if(phase==="calibration"){
        try{model=fitGaze(pairs);phase="validation";index=0;notify("Validation: look at each of four new targets.");}
        catch{finish("rank_failure");notify("Calibration failed: insufficient pupil movement. Try again.");}
      }else{
        const quality=validationSummary(validation);
        if(quality.valid!==4||quality.rmse>0.18){const retry=reusing;reusing=false;finish("validation_failure");if(retry){storeProfile(null);beginCalibration();}else notify("Validation failed. Face the camera, keep your head steady and retry.");}
        else{calibration={pairs:[...pairs],validation:[...validation],quality,model,eye_mode:eyeMode};storeProfile({version:1,model,eye_mode:eyeMode,layout,frameSize,estimator});reusing=false;phase="tracking";endReason=null;restoreAnimation();buttons();notify(activeStatus());}
      }
    }else notify((phase==="calibration"?"Calibration ":"Validation ")+(index+1)+"/"+targets.length);
  }
  async function frame(){
    if(!stream)return;
    const now=performance.now();
    if(phase!=="idle"&&layout!==layoutKey()){
      finish("layout_changed");notify("Display moved or resized. Recalibrate after exporting and clearing retained samples.");return;
    }
    const ready=video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0;
    const callbackMode=typeof video.requestVideoFrameCallback==="function";
    const fresh=freshFrame(ready,callbackMode,presented,lastPresented,video.currentTime,lastVideoTime,now-lastFresh);
    let feature=null;
    if(fresh){
      lastFresh=now;lastVideoTime=video.currentTime;lastPresented=presented;
      const size=video.videoWidth+"x"+video.videoHeight;
      if(frameSize&&frameSize!==size){face=null;eyeMode=null;lastDetection=-Infinity,lastFaceSeen=-Infinity;readySince=null;finish("camera_geometry_changed");notify("Camera dimensions changed. Recalibrate.");}
      frameSize=size;
      const scale=Math.min(240/video.videoWidth,240/video.videoHeight);
      const w=Math.max(1,Math.round(video.videoWidth*scale)),h=Math.max(1,Math.round(video.videoHeight*scale));
      if(scan.width!==w)scan.width=w;if(scan.height!==h)scan.height=h;
      if(!sampler&&now-lastDetection>=200){
        lastDetection=now;
        scanCtx.drawImage(video,0,0,w,h);
        const found=detectFace(scanCtx.getImageData(0,0,w,h).data,w,h);
        if(found)lastFaceSeen=now;
        if(found&&face&&Math.hypot(found.x-face.x,found.y-face.y)<face.w*0.25&&Math.abs(found.w-face.w)<face.w*0.3){
          for(const k of ["x","y","w","h"])face[k]+=0.4*(found[k]-face[k]);
        }else if(found||now-lastFaceSeen>=400)face=found;
        buttons();
      }
      preview.hidden=!face;
      if(sampler){
        const token=request, targetStart=pointStart, targetPhase=phase;
        const features=await sampler.sample(video,now);
        if(token!==request||!stream)return;
        if(sampler.closed){stop("Landmark worker unavailable. Restart camera.");return;}
        if(warmup>0){warmup--;return;}
        if(targetStart!==pointStart||targetPhase!==phase)return;
        const eyes=Array.isArray(features)&&features.length===2?features.map(p=>finitePair(p)?p:null):[null,null];
        face=eyes.some(Boolean)?{landmarks:true}:null;
        preview.hidden=!face;
        if(face){ctx.drawImage(video,0,0,preview.width,preview.height);}else ctx.clearRect(0,0,preview.width,preview.height);
        if(phase==="idle"&&!calibration){const next=selectEyeMode(eyes,eyeMode);if(next!==eyeMode)readySince=null;eyeMode=next;buttons();}
        feature=eyeMode==="both"?(eyes.every(Boolean)?eyes[0].map((v,i)=>(v+eyes[1][i])/2):null):eyeMode==="left"?eyes[0]:eyeMode==="right"?eyes[1]:null;
      }
      if(!sampler){
      if(face){
        const sx=video.videoWidth/w,sy=video.videoHeight/h;
        if(preview.width!==240)preview.width=240;if(preview.height!==240)preview.height=240;
        ctx.drawImage(video,face.x*sx,face.y*sy,face.w*sx,face.h*sy,0,0,240,240);
        const regions=eyeRegions(face),features=regions.map(region=>{
          cx.drawImage(video,region.x*sx,region.y*sy,region.w*sx,region.h*sy,0,0,crop.width,crop.height);
          return pupilFeature(cx.getImageData(0,0,crop.width,crop.height).data,crop.width,crop.height);
        });
        if(phase==="idle"&&!calibration){
          const nextMode=selectEyeMode(features,eyeMode);
          if(nextMode!==eyeMode)readySince=null;
          eyeMode=nextMode;buttons();
        }
        feature=eyeMode==="both"?(features.every(Boolean)?features[0].map((v,i)=>(v+features[1][i])/2):null):eyeMode==="left"?features[0]:eyeMode==="right"?features[1]:null;
        regions.forEach((region,i)=>{
          const x=(region.x-face.x)/face.w*240,y=(region.y-face.y)/face.h*240,ew=region.w/face.w*240,eh=region.h/face.h*240;
          ctx.strokeStyle=features[i]?"#5eead4":"#fb7185";ctx.lineWidth=1;ctx.strokeRect(x,y,ew,eh);
          if(features[i]){ctx.fillStyle="#fbbf24";ctx.beginPath();ctx.arc(x+features[i][0]*ew,y+features[i][1]*eh,3,0,Math.PI*2);ctx.fill();}
        });
      }else{
        if(phase==="idle"&&!calibration){eyeMode=null;readySince=null;buttons();}
        ctx.clearRect(0,0,preview.width,preview.height);
      }
      }
    }else if(now-lastFresh>=FRAME_TIMEOUT_MS){
      face=null;lastDetection=-Infinity,lastFaceSeen=-Infinity;preview.hidden=true;
      if(phase==="idle"&&!calibration){eyeMode=null;readySince=null;}ctx.clearRect(0,0,preview.width,preview.height);cx.clearRect(0,0,crop.width,crop.height);scanCtx.clearRect(0,0,scan.width,scan.height);buttons();
    }
    if(phase==="idle"&&pendingAuto){
      if(!fresh||!feature){if(fresh||now-lastFresh>=FRAME_TIMEOUT_MS)readySince=null;}
      else if(readySince===null)readySince=now;
      if(readySince!==null&&fresh&&feature&&now-readySince>=1500)beginCalibration(true);
      else notify(!face?"Looking for one face. Look toward the camera.":!feature?"Face detected. Make your eyes visible and improve lighting.":"Face detected. Look at the upcoming dots and keep your head steady.");
    }
    if(phase==="calibration"||phase==="validation"){
      advanceTarget(now,feature,fresh);
    }else if(phase==="tracking"){
      if(fresh){
        latest=feature?estimateGaze(model,feature):null;gap=false;
        if(record(now,latest,latest?"estimated":"tracking_lost"))notify(latest?activeStatus():"Tracking lost: eye feature unavailable or face not detected.");
      }else if(now-lastFresh>=FRAME_TIMEOUT_MS&&!gap){
        latest=null;gap=true;
        if(record(now,null,"frame_missing",{gap_start_ms:lastFresh}))notify("Tracking lost: no fresh camera frame.");
      }
    }
    paint();
  }
  start.addEventListener("click",async()=>{
    if(!navigator.mediaDevices?.getUserMedia){notify("Camera requires HTTPS and a supported browser.");return;}
    const token=++request;start.disabled=true;stopButton.disabled=false;notify("Requesting camera permission…");
    try{
      const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640},height:{ideal:480}},audio:false});
      if(token!==request){acquired.getTracks().forEach(t=>t.stop());return;}
      stream=acquired;video.srcObject=stream;panel.hidden=false;await video.play();
      if(token!==request)return;
      for(const t of stream.getTracks())t.addEventListener("ended",()=>{if(token===request)stop("Camera disconnected");},{once:true});
      lastFresh=performance.now();scheduleFrames(token);
      panel.hidden=false;overlay.hidden=false;buttons();
      estimator=workerFactory?"mediapipe-iris-affine-v1":"auto-lbp-face-eye-affine-v2";
      profile=readProfile(profileStorage());
      if(workerFactory){sampler=createLandmarkSampler(workerFactory(),5000);warmup=5;face=null;eyeMode=null;}
      timer=setInterval(async()=>{if(frameBusy)return;frameBusy=true;try{await frame();}catch{if(token===request)stop("Camera processing failed");}finally{if(token===request)frameBusy=false;}},67);
      pendingAuto=!calibration;readySince=null;
      notify(calibration?"Camera on. Export or clear retained samples before recalibrating.":"Looking for one face. Calibration starts automatically.");
    }catch{if(token===request)stop("Camera unavailable or permission denied.");}
  });
  function beginCalibration(allowReuse=false){
    if(!stream||!face||!eyeMode||calibration||phase!=="idle")return;
    pendingAuto=false;readySince=null;
    finish("new_calibration");
    resumeAnimation=el("play").getAttribute("aria-pressed")==="true";
    if(resumeAnimation)el("play").click();
    layout=layoutKey();reusing=allowReuse===true&&validProfile(profile)&&profile.layout===layout&&profile.frameSize===frameSize&&profile.eye_mode===eyeMode;
    if(reusing){model=profile.model;phase="validation";}else phase="calibration";
    pointStart=performance.now();buttons();notify(reusing?"Saved profile: follow four validation dots.":"Calibration 1/9: follow the dots with your eyes.");paint();
  }
  calibrate.addEventListener("click",()=>beginCalibration());
  el("gaze-profile-forget")?.addEventListener("click",()=>{storeProfile(null);notify("Saved calibration profile removed.");});
  el("gaze-profile-export")?.addEventListener("click",()=>{if(!profile){notify("No saved profile.");return;}const url=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="hypercube-gaze-profile.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  el("gaze-profile-import")?.addEventListener("change",async e=>{try{const file=e.target.files[0];if(!file||file.size>65536)throw Error();const p=JSON.parse(await file.text());if(!validProfile(p)||(p.estimator??"auto-lbp-face-eye-affine-v2")!==estimator)throw Error();const persisted=storeProfile(p);notify((persisted?"":"Storage unavailable; profile is session-only. ")+"Profile imported. Clear retained samples and restart camera to validate.");}catch{notify("Invalid calibration profile.");}finally{e.target.value="";}});
  clear.addEventListener("click",()=>{discard();pendingAuto=Boolean(stream);readySince=null;paint();notify(stream?"Samples cleared. Automatic calibration or profile validation will start.":"Samples cleared. Camera off.");});
  mode.addEventListener("change",paint);
  stopButton.addEventListener("click",()=>stop());
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&(stream||start.disabled))stop("Camera stopped when tab hidden");});
  window.addEventListener("pagehide",()=>{stop();discard();});
  save.addEventListener("click",()=>{
    if(!calibration)return;
    const data={schema_version:2,estimator,coordinate_frame:"scene_canvas_normalized",timing_domain:"performance.now_ms",calibration,samples,end_reason:endReason};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=document.createElement("a");
    a.href=url;a.download="explorer-gaze-demo.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
