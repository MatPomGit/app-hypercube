// Isolated integration candidate; not included in the public Pages package.
// Dynamic imports preserve the classic worker importScripts API.
const runtime = () => Promise.all([import("./vendor/vision_bundle.mjs"), import("./gaze-worker.mjs")]);
let irisFeatures;

let detector;
let lastTimestamp = -1;
let queue = Promise.resolve();
async function handle({id, bitmap, timestamp}){
  try {
    if (!detector) {
      const [{FaceLandmarker, FilesetResolver}, features] = await runtime();
      irisFeatures = features.irisFeatures;
      // The imported fallback module installs its own handler; restore this worker's dispatcher.
      self.onmessage = dispatch;
      const files = await FilesetResolver.forVisionTasks(new URL("./vendor/wasm/", self.location.href).href);
      detector = await FaceLandmarker.createFromOptions(files, {
        baseOptions: {modelAssetPath: new URL("./vendor/face_landmarker.task", self.location.href).href, delegate:"CPU"},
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
function dispatch({data}) {queue = queue.then(()=>handle(data));}
self.onmessage = dispatch;
