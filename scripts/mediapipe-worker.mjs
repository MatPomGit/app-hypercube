// Isolated integration candidate; not included in the public Pages package.
import {FaceLandmarker, FilesetResolver} from "./vendor/vision_bundle.mjs";
import {irisFeatures} from "./gaze-worker.mjs";

let detector;
let lastTimestamp = -1;
let queue = Promise.resolve();
async function handle({id, bitmap, timestamp}){
  try {
    if (!detector) {
      const files = await FilesetResolver.forVisionTasks(new URL("./vendor/wasm/", import.meta.url).href);
      detector = await FaceLandmarker.createFromOptions(files, {
        baseOptions: {modelAssetPath: new URL("./vendor/face_landmarker.task", import.meta.url).href, delegate:"CPU"},
        runningMode:"VIDEO", numFaces:1
      });
    }
    if (!bitmap) {
      self.postMessage({id,type:"ready"});
      return;
    }
    if (!Number.isFinite(timestamp) || timestamp <= lastTimestamp) throw new Error("Non-monotonic frame timestamp");
    lastTimestamp = timestamp;
    const result = detector.detectForVideo(bitmap,timestamp);
    self.postMessage({id,type:"result",features:irisFeatures(result.faceLandmarks[0])});
  } catch(error) {
    self.postMessage({id,type:"error",message:String(error)});
  } finally {
    bitmap?.close();
  }
}
self.onmessage = ({data}) => {queue = queue.then(()=>handle(data));};
