import test from "node:test";
import assert from "node:assert/strict";
import { detectFace, eyeRegions } from "../../src/web/face.mjs";
import { calibrationTargets,validationTargets,fitGaze,estimateGaze,pupilFeature,validationSummary,calibrationCoverage } from "../../src/web/gaze.mjs";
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
