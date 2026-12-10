// Experimental fixed-head, manually selected eye ROI. No network or video storage.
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
  const low=quantile(0.04),mid=quantile(0.5);
  if(mid-low<18)return null;
  const threshold=Math.min(low+5,mid-15),seen=new Uint8Array(n),queue=new Int32Array(n);
  let best=null,score=-Infinity;
  for(let i=0;i<n;i++){
    if(seen[i]||gray[i]>threshold)continue;
    let tail=1,head=0,sx=0,sy=0,minX=width,maxX=0,minY=height,maxY=0;
    queue[0]=i;seen[i]=1;
    while(head<tail){
      const k=queue[head++],x=k%width,y=Math.floor(k/width);
      sx+=x;sy+=y;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      const neighbors=[x>0?k-1:-1,x<width-1?k+1:-1,y>0?k-width:-1,y<height-1?k+width:-1];
      for(const v of neighbors)if(v>=0&&!seen[v]&&gray[v]<=threshold){seen[v]=1;queue[tail++]=v;}
    }
    const w=maxX-minX+1,h=maxY-minY+1,ratio=w/h;
    if(tail<Math.max(5,n*0.008)||tail>n*0.32||minX===0||minY===0||maxX===width-1||maxY===height-1||ratio<0.45||ratio>2.2||tail/(w*h)<0.4)continue;
    const merit=tail-Math.abs(ratio-1)*tail*0.4;
    if(merit>score){score=merit;best=[sx/tail/(width-1),sy/tail/(height-1)];}
  }
  return best;
}
export function validationSummary(pairs){
  const errors=pairs.map(p=>finitePair(p.xy)&&finitePair(p.target)?Math.hypot(p.xy[0]-p.target[0],p.xy[1]-p.target[1]):null);
  const valid=errors.filter(x=>x!==null);
  return {count:errors.length,valid:valid.length,rmse:valid.length?Math.sqrt(valid.reduce((s,v)=>s+v*v,0)/valid.length):null};
}
export function calibrationCoverage(valid,total){
  return Number.isInteger(valid)&&Number.isInteger(total)&&valid>=5&&total>=valid&&valid/total>=0.7;
}
const FRAME_TIMEOUT_MS=500, TARGET_SETTLE_MS=350, TARGET_MS=1250, MAX_ATTEMPTS=3, MAX_SAMPLES=9000;
export function initGaze(){
  const el=id=>document.getElementById(id);
  const video=el("gaze-video"),preview=el("gaze-preview"),overlay=el("gaze-overlay"),scene=el("scene");
  const start=el("gaze-start"),stopButton=el("gaze-stop"),calibrate=el("gaze-calibrate"),clear=el("gaze-clear"),save=el("gaze-export"),mode=el("gaze-view");
  const status=el("gaze-status"),panel=el("gaze-panel");
  const ctx=preview.getContext("2d",{willReadFrequently:true}),out=overlay.getContext("2d");
  const crop=document.createElement("canvas");crop.width=120;crop.height=60;
  const cx=crop.getContext("2d",{willReadFrequently:true});
  if(!ctx||!out||!cx){status.textContent="Camera canvas unavailable";start.disabled=true;return;}
  let stream=null,request=0,timer=0,roi=null,drag=null,model=null,phase="idle",index=0,pointStart=0,observations=[],slots=0,attempt=1,pairs=[],validation=[],samples=[],latest=null,layout="",calibration=null,lastVideoTime=-1,lastFresh=0,gap=false,frameSize="",endReason=null,frameCallback=null,presented=0,lastPresented=0;
  const notify=s=>{if(status.textContent!==s)status.textContent=s;};
  const layoutKey=()=>{const r=scene.getBoundingClientRect();return [r.x,r.y,r.width,r.height,window.devicePixelRatio,window.screenX,window.screenY,screen.width,screen.height].join(",");};
  function buttons(){
    save.disabled=!calibration;clear.disabled=!stream&&!calibration;
    calibrate.disabled=!stream||!roi||Boolean(calibration)||phase!=="idle";
  }
  function finish(reason){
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
    if(target){out.fillStyle="#10151d";out.fillRect(0,0,w,h);out.fillStyle="#f8fafc";out.beginPath();out.arc(target[0]*w,target[1]*h,9,0,Math.PI*2);out.fill();out.fillStyle="#dc2626";out.beginPath();out.arc(target[0]*w,target[1]*h,3,0,Math.PI*2);out.fill();return;}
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
    request++;clearInterval(timer);timer=0;
    if(frameCallback!==null&&typeof video.cancelVideoFrameCallback==="function")video.cancelVideoFrameCallback(frameCallback);
    frameCallback=null;
    if(stream)for(const track of stream.getTracks())track.stop();
    stream=null;video.srcObject=null;lastVideoTime=-1;lastFresh=0;presented=lastPresented=0;frameSize="";roi=null;drag=null;finish(message);
    ctx.clearRect(0,0,preview.width,preview.height);cx.clearRect(0,0,crop.width,crop.height);
    start.disabled=false;stopButton.disabled=true;panel.hidden=true;overlay.hidden=true;buttons();paint();notify(message+(calibration?". Derived samples retained until Clear or page close.":""));
  }
  function advanceTarget(now,feature){
    const elapsed=now-pointStart;
    if(elapsed>=TARGET_SETTLE_MS&&elapsed<TARGET_MS){slots++;if(feature)observations.push(feature);}
    if(elapsed<TARGET_MS)return;
    const valid=observations.length,total=slots;
    if(!calibrationCoverage(valid,total)){
      if(attempt>=MAX_ATTEMPTS){finish("calibration_timeout");notify("Calibration failed: insufficient fresh valid samples. Try again.");return;}
      attempt++;observations=[];slots=0;pointStart=now;notify("Insufficient tracking coverage. Retry "+attempt+"/"+MAX_ATTEMPTS+" at the same target.");return;
    }
    const mean=[0,1].map(k=>observations.reduce((s,v)=>s+v[k],0)/valid);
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
        if(quality.valid!==4||quality.rmse>0.18){finish("validation_failure");notify("Validation failed. Reposition the eye and recalibrate.");}
        else{calibration={pairs:[...pairs],validation:[...validation],quality,model};phase="tracking";endReason=null;buttons();notify(activeStatus());}
      }
    }else notify((phase==="calibration"?"Calibration ":"Validation ")+(index+1)+"/"+targets.length);
  }
  function frame(){
    if(!stream)return;
    const now=performance.now();
    if(phase!=="idle"&&layout!==layoutKey()){
      finish("layout_changed");notify("Display moved or resized. Recalibrate after exporting and clearing retained samples.");return;
    }
    const ready=video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0;
    const callbackMode=typeof video.requestVideoFrameCallback==="function";
    const fresh=ready&&(callbackMode?presented!==lastPresented:video.currentTime!==lastVideoTime);
    let feature=null;
    if(fresh){
      lastFresh=now;lastVideoTime=video.currentTime;lastPresented=presented;
      const w=320,h=Math.max(1,Math.round(w*video.videoHeight/video.videoWidth));
      const size=video.videoWidth+"x"+video.videoHeight;
      if(frameSize&&frameSize!==size){roi=null;finish("camera_geometry_changed");notify("Camera dimensions changed. Select the eye again.");}
      frameSize=size;
      if(preview.width!==w)preview.width=w;if(preview.height!==h)preview.height=h;
      ctx.drawImage(video,0,0,w,h);
      if(roi){
        const sx=video.videoWidth/w,sy=video.videoHeight/h;
        cx.drawImage(video,roi.x*sx,roi.y*sy,roi.w*sx,roi.h*sy,0,0,crop.width,crop.height);
        feature=pupilFeature(cx.getImageData(0,0,crop.width,crop.height).data,crop.width,crop.height);
        ctx.strokeStyle=feature?"#5eead4":"#fb7185";ctx.lineWidth=2;ctx.strokeRect(roi.x,roi.y,roi.w,roi.h);
        if(feature){ctx.fillStyle="#fbbf24";ctx.beginPath();ctx.arc(roi.x+feature[0]*roi.w,roi.y+feature[1]*roi.h,3,0,Math.PI*2);ctx.fill();}
      }
    }
    if(phase==="calibration"||phase==="validation"){
      advanceTarget(now,feature);
    }else if(phase==="tracking"){
      if(fresh){
        latest=feature?estimateGaze(model,feature):null;gap=false;
        if(record(now,latest,latest?"estimated":"tracking_lost"))notify(latest?activeStatus():"Tracking lost: eye feature unavailable.");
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
      stream=acquired;video.srcObject=stream;await video.play();
      if(token!==request)return;
      for(const t of stream.getTracks())t.addEventListener("ended",()=>{if(token===request)stop("Camera disconnected");},{once:true});
      lastFresh=performance.now();scheduleFrames(token);
      panel.hidden=false;overlay.hidden=false;buttons();
      timer=setInterval(()=>{try{frame();}catch{stop("Camera processing failed");}},67);
      notify("Drag a tight rectangle around one visible eye. Keep your head still.");
    }catch{if(token===request)stop("Camera unavailable or permission denied.");}
  });
  const point=event=>{const r=preview.getBoundingClientRect();return [Math.max(0,Math.min(preview.width,(event.clientX-r.left)*preview.width/r.width)),Math.max(0,Math.min(preview.height,(event.clientY-r.top)*preview.height/r.height))];};
  preview.addEventListener("pointerdown",event=>{if(!stream||!frameSize||event.button!==0)return;drag=point(event);preview.setPointerCapture(event.pointerId);});
  preview.addEventListener("pointercancel",()=>{drag=null;});
  preview.addEventListener("pointerup",event=>{
    if(!drag||!stream)return;
    const p=point(event),x=Math.floor(Math.min(p[0],drag[0])),y=Math.floor(Math.min(p[1],drag[1])),w=Math.floor(Math.abs(p[0]-drag[0])),h=Math.floor(Math.abs(p[1]-drag[1]));drag=null;
    if(w<20||h<12){notify("Select a larger eye region.");return;}
    roi={x,y,w,h};finish("roi_changed");buttons();notify(calibration?"Eye selected. Export or clear retained samples before recalibrating.":"Eye region selected. Start calibration and follow the targets.");
  });
  calibrate.addEventListener("click",()=>{
    if(!stream||!roi||calibration||phase!=="idle")return;
    finish("new_calibration");
    if(el("play").getAttribute("aria-pressed")==="true")el("play").click();
    scene.scrollIntoView({block:"start",behavior:"auto"});
    layout=layoutKey();phase="calibration";pointStart=performance.now();buttons();notify("Calibration 1/9: look at the dot.");paint();
  });
  clear.addEventListener("click",()=>{discard();paint();notify(stream?"Samples cleared. Recalibrate.":"Samples cleared. Camera off.");});
  mode.addEventListener("change",paint);
  stopButton.addEventListener("click",()=>stop());
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&(stream||start.disabled))stop("Camera stopped when tab hidden");});
  window.addEventListener("pagehide",()=>{stop();discard();});
  save.addEventListener("click",()=>{
    if(!calibration)return;
    const data={schema_version:2,estimator:"fixed-roi-dark-component-affine-v1",coordinate_frame:"scene_canvas_normalized",timing_domain:"performance.now_ms",calibration,samples,end_reason:endReason};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=document.createElement("a");
    a.href=url;a.download="explorer-gaze-demo.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
