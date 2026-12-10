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
export function initGaze(){
  const el=id=>document.getElementById(id);
  const video=el("gaze-video"),preview=el("gaze-preview"),overlay=el("gaze-overlay"),scene=el("scene");
  const start=el("gaze-start"),stopButton=el("gaze-stop"),calibrate=el("gaze-calibrate"),clear=el("gaze-clear"),save=el("gaze-export"),mode=el("gaze-view");
  const status=el("gaze-status"),panel=el("gaze-panel");
  const ctx=preview.getContext("2d",{willReadFrequently:true}),out=overlay.getContext("2d");
  const crop=document.createElement("canvas");crop.width=120;crop.height=60;
  const cx=crop.getContext("2d",{willReadFrequently:true});
  if(!ctx||!out||!cx){status.textContent="Camera canvas unavailable";start.disabled=true;return;}
  let stream=null,request=0,timer=0,roi=null,drag=null,model=null,phase="idle",index=0,pointStart=0,observations=[],pairs=[],validation=[],samples=[],latest=null,layout="",calibration=null,lastVideoTime=-1;
  const notify=s=>{if(status.textContent!==s)status.textContent=s;};
  const layoutKey=()=>{const r=scene.getBoundingClientRect();return [r.x,r.y,r.width,r.height,window.devicePixelRatio,window.screenX,window.screenY,screen.width,screen.height].join(",");};
  function resetCalibration(){model=null;phase="idle";index=0;observations=[];pairs=[];validation=[];samples=[];latest=null;calibration=null;save.disabled=true;}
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
    if(stream)for(const track of stream.getTracks())track.stop();
    stream=null;video.srcObject=null;lastVideoTime=-1;roi=null;drag=null;resetCalibration();ctx.clearRect(0,0,preview.width,preview.height);
    start.disabled=false;stopButton.disabled=true;calibrate.disabled=true;clear.disabled=true;panel.hidden=true;overlay.hidden=true;paint();notify(message);
  }
  function frame(){
    if(!stream||video.readyState<2||!video.videoWidth||!video.videoHeight)return;
    if(video.currentTime===lastVideoTime)return;lastVideoTime=video.currentTime;
    const w=320,h=Math.max(1,Math.round(w*video.videoHeight/video.videoWidth));
    if(preview.width!==w)preview.width=w;if(preview.height!==h){preview.height=h;roi=null;resetCalibration();calibrate.disabled=true;}
    ctx.drawImage(video,0,0,w,h);
    if(!roi){paint();return;}
    const sx=video.videoWidth/w,sy=video.videoHeight/h;
    cx.drawImage(video,roi.x*sx,roi.y*sy,roi.w*sx,roi.h*sy,0,0,crop.width,crop.height);
    const feature=pupilFeature(cx.getImageData(0,0,crop.width,crop.height).data,crop.width,crop.height);
    ctx.strokeStyle=feature?"#5eead4":"#fb7185";ctx.lineWidth=2;ctx.strokeRect(roi.x,roi.y,roi.w,roi.h);
    if(feature){ctx.fillStyle="#fbbf24";ctx.beginPath();ctx.arc(roi.x+feature[0]*roi.w,roi.y+feature[1]*roi.h,3,0,Math.PI*2);ctx.fill();}
    const now=performance.now();
    if(phase!=="idle"&&layout!==layoutKey()){resetCalibration();notify("Display moved or resized. Recalibrate.");paint();return;}
    if(phase==="calibration"||phase==="validation"){
      if(now-pointStart>=350&&feature)observations.push(feature);
      if(now-pointStart>=1250){
        if(observations.length<5){observations=[];pointStart=now;notify("Tracking lost. Hold your head still and look at the same target.");paint();return;}
        const mean=[0,1].map(k=>observations.reduce((s,v)=>s+v[k],0)/observations.length);
        const targets=phase==="calibration"?calibrationTargets:validationTargets;
        if(phase==="calibration")pairs.push({feature:mean,target:targets[index]});
        else validation.push({xy:estimateGaze(model,mean),target:targets[index]});
        index++;pointStart=now;observations=[];
        if(index===targets.length){
          if(phase==="calibration"){
            try{model=fitGaze(pairs);phase="validation";index=0;notify("Validation: look at each of four new targets.");}
            catch{resetCalibration();notify("Calibration failed: insufficient pupil movement. Try again.");}
          }else{
            const quality=validationSummary(validation);
            if(quality.valid!==4||quality.rmse>0.18){resetCalibration();notify("Validation failed. Reposition the eye and recalibrate.");}
            else{calibration={pairs:[...pairs],validation:[...validation],quality,model};phase="tracking";save.disabled=false;notify("Experimental gaze active; normalized validation RMSE "+quality.rmse.toFixed(3));}
          }
        }else notify((phase==="calibration"?"Calibration ":"Validation ")+(index+1)+"/"+targets.length);
      }
    }else if(phase==="tracking"){
      latest=feature?estimateGaze(model,feature):null;
      if(samples.length>=9000){phase="idle";latest=null;notify("Sample limit reached. Export or recalibrate.");}
      else samples.push({timestamp_ms:now,xy:latest,status:latest?"estimated":"tracking_lost",dimension:Number(el("dimension").value),rotation_deg:Number(el("angle").value),view:el("view-mode").value});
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
      for(const t of stream.getTracks())t.addEventListener("ended",()=>stop("Camera disconnected"),{once:true});
      panel.hidden=false;overlay.hidden=false;clear.disabled=false;
      timer=setInterval(()=>{try{frame();}catch{stop("Camera processing failed");}},67);
      notify("Drag a tight rectangle around one visible eye. Keep your head still.");
    }catch{if(token===request)stop("Camera unavailable or permission denied.");}
  });
  const point=event=>{const r=preview.getBoundingClientRect();return [Math.max(0,Math.min(preview.width,(event.clientX-r.left)*preview.width/r.width)),Math.max(0,Math.min(preview.height,(event.clientY-r.top)*preview.height/r.height))];};
  preview.addEventListener("pointerdown",event=>{if(!stream||event.button!==0)return;drag=point(event);preview.setPointerCapture(event.pointerId);});
  preview.addEventListener("pointercancel",()=>{drag=null;});
  preview.addEventListener("pointerup",event=>{
    if(!drag||!stream)return;
    const p=point(event),x=Math.floor(Math.min(p[0],drag[0])),y=Math.floor(Math.min(p[1],drag[1])),w=Math.floor(Math.abs(p[0]-drag[0])),h=Math.floor(Math.abs(p[1]-drag[1]));drag=null;
    if(w<20||h<12){notify("Select a larger eye region.");return;}
    roi={x,y,w,h};resetCalibration();calibrate.disabled=false;notify("Eye region selected. Start calibration and follow the targets.");
  });
  calibrate.addEventListener("click",()=>{
    if(!stream||!roi)return;
    resetCalibration();
    if(el("play").getAttribute("aria-pressed")==="true")el("play").click();
    scene.scrollIntoView({block:"start",behavior:"auto"});
    layout=layoutKey();phase="calibration";pointStart=performance.now();notify("Calibration 1/9: look at the dot.");paint();
  });
  clear.addEventListener("click",()=>{resetCalibration();paint();notify("Samples cleared. Recalibrate.");});
  mode.addEventListener("change",paint);
  stopButton.addEventListener("click",()=>stop());
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&(stream||start.disabled))stop("Camera stopped when tab hidden");});
  window.addEventListener("pagehide",()=>stop());
  save.addEventListener("click",()=>{
    if(!calibration)return;
    const data={schema_version:1,estimator:"fixed-roi-dark-component-affine-v1",coordinate_frame:"scene_canvas_normalized",timing_domain:"performance.now_ms",calibration,samples};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=document.createElement("a");
    a.href=url;a.download="explorer-gaze-demo.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
