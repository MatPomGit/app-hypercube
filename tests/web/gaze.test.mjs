import test from "node:test";
import assert from "node:assert/strict";
import { detectFace, eyeRegions } from "../../src/web/face.mjs";
import { calibrationTargets,validationTargets,fitGaze,estimateGaze,pupilFeature,validationSummary,calibrationCoverage,selectEyeMode,freshFrame,medianFeature,validProfile,readProfile,writeProfile } from "../../src/web/gaze.mjs";
test("affine recovery on independent targets and rank failure",()=>{
  const feature=([x,y])=>[(x-0.1)/1.2,(y+0.2)/1.5];
  const model=fitGaze(calibrationTargets.map(target=>({target,feature:feature(target)})));
  const validation=validationTargets.map(target=>({target,xy:estimateGaze(model,feature(target))}));
  assert.ok(validationSummary(validation).rmse<1e-10);
  assert.throws(()=>fitGaze(calibrationTargets.map(target=>({target,feature:[0.5,0.5]}))),RangeError);
  assert.equal(estimateGaze(model,null),null);
  assert.equal(validationSummary([{target:[0,0],xy:null}]).rmse,null);
});
test("dark interior pupil and explicit tracking loss",()=>{
  const w=80,h=40,data=new Uint8ClampedArray(w*h*4).fill(210);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);data[i+3]=255;
    if((x-47)**2+(y-18)**2<=12**2)data[i]=data[i+1]=data[i+2]=20;
  }
  const p=pupilFeature(data,w,h);
  assert.ok(p&&Math.abs(p[0]-47/79)<0.02&&Math.abs(p[1]-18/39)<0.02);
  assert.equal(pupilFeature(new Uint8ClampedArray(w*h*4).fill(80),w,h),null);
  assert.equal(pupilFeature(data,3,3),null);
});
test("validation quality separates loss and estimates",()=>{
  const q=validationSummary([{target:[0,0],xy:[0.3,0.4]},{target:[1,1],xy:null}]);
  assert.deepEqual(q,{count:2,valid:1,rmse:0.5});
});

test("calibration requires minimum count and fresh-slot coverage",()=>{
  assert.equal(calibrationCoverage(5,12),false);
  assert.equal(calibrationCoverage(4,4),false);
  assert.equal(calibrationCoverage(7,10),true);
  assert.equal(calibrationCoverage(0,0),false);
  assert.equal(calibrationCoverage(11,10),false);
});

test("face detector rejects flat frame; eye regions stay within crop",()=>{
  assert.equal(detectFace(new Uint8ClampedArray(240*180*4).fill(127),240,180),null);
  assert.equal(detectFace(new Uint8ClampedArray(4),240,180),null);
  const face={x:20,y:10,w:100,h:100};
  for(const eye of eyeRegions(face))assert.ok(eye.x>=face.x&&eye.y>=face.y&&eye.x+eye.w<=face.x+face.w&&eye.y+eye.h<=face.y+face.h);
});

function pupilFixture(radius,gray,border=false){
  const w=120,h=60,data=new Uint8ClampedArray(w*h*4).fill(210);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x);data[i+3]=255;
    if((x-65)**2+(y-28)**2<=radius**2)data[i]=data[i+1]=data[i+2]=gray;
    if(border&&y===0&&x<40)data[i]=data[i+1]=data[i+2]=0;
  }
  return data;
}
test("small pupil below two percent of the eye crop remains detectable",()=>{
  const p=pupilFeature(pupilFixture(4,25),120,60);
  assert.ok(p&&Math.abs(p[0]-65/119)<0.02&&Math.abs(p[1]-28/59)<0.02);
});
test("dark border does not mask an otherwise detectable pupil",()=>{
  const p=pupilFeature(pupilFixture(8,70,true),120,60);
  assert.ok(p&&Math.abs(p[0]-65/119)<0.02&&Math.abs(p[1]-28/59)<0.02);
  assert.equal(pupilFeature(pupilFixture(0,210,true),120,60),null);
});
test("monocular mode stays stable when the other eye returns",()=>{
  const eye=[0.5,0.5];
  assert.equal(selectEyeMode([eye,eye],null),"both");
  assert.equal(selectEyeMode([eye,null],"both"),"left");
  assert.equal(selectEyeMode([eye,eye],"left"),"left");
  assert.equal(selectEyeMode([null,eye],"left"),"right");
  assert.equal(selectEyeMode([eye,eye],"right"),"right");
  assert.equal(selectEyeMode([null,null],"right"),null);
});
test("callback startup fallback preserves real callback gaps",()=>{
  assert.equal(freshFrame(true,true,0,0,0.1,-1,499),false);
  assert.equal(freshFrame(true,true,0,0,0.1,-1,500),true);
  assert.equal(freshFrame(true,true,0,0,0.2,0.1,67),true);
  assert.equal(freshFrame(true,true,0,0,0.2,0.2,500),false);
  assert.equal(freshFrame(true,true,1,0,0.2,0.2,67),true);
  assert.equal(freshFrame(true,true,1,1,0.3,0.2,500),false);
  assert.equal(freshFrame(true,false,0,0,0.1,-1,0),true);
  assert.equal(freshFrame(false,false,0,0,0.2,0.1,500),false);
});

test("calibration median resists isolated pupil outliers",()=>{
  assert.deepEqual(medianFeature([[0.2,0.4],[0.2,0.4],[0.9,0.9],[0.2,0.4],[0.2,0.4]]),[0.2,0.4]);
  assert.deepEqual(medianFeature([[0,0],[1,1]]),[0.5,0.5]);
  assert.equal(medianFeature([]),null);
  assert.equal(medianFeature([[NaN,0]]),null);
});

test("pupil contrast outweighs a larger low-contrast shadow",()=>{
  const w=120,h=60,data=pupilFixture(6,25);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if((x-25)**2+(y-28)**2<=7**2){const i=4*(y*w+x);data[i]=data[i+1]=data[i+2]=55;}
  }
  const p=pupilFeature(data,w,h);
  assert.ok(p&&Math.abs(p[0]-65/119)<0.02);
});

test("calibration profile validates version, mode and finite affine coefficients",()=>{
  const p={version:1,eye_mode:"both",layout:"screen",frameSize:"640x480",model:[[0,1,0],[0,0,1]]};
  assert.equal(validProfile(p),true);
  for(const invalid of [null,{...p,version:2},{...p,eye_mode:"unknown"},{...p,model:[[0,1,0],[0,0,Infinity]]},{...p,model:[[0,1],[0,0,1]]}])assert.ok(!validProfile(invalid));
});

test("profile survives a new read and can be removed",()=>{
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const p={version:1,eye_mode:"both",layout:"screen",frameSize:"640x480",model:[[0,1,0],[0,0,1]]};
  assert.equal(readProfile(storage),null);
  assert.equal(writeProfile(storage,p),true);
  assert.deepEqual(readProfile(storage),p);
  assert.equal(writeProfile(storage,{version:2}),false);
  assert.deepEqual(readProfile(storage),p);
  assert.equal(writeProfile(storage,null),true);
  assert.equal(readProfile(storage),null);
  assert.equal(readProfile(null),null);
  assert.equal(writeProfile(null,p),false);
  storage.setItem("hypercube.gaze.profile.v1","invalid json");
  assert.equal(readProfile(storage),null);
});
