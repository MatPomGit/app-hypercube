"""Browser integration smoke test; no camera or personal data."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("runtime", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    directory = args.runtime.parent / "mediapipe-browser-test"
    directory.mkdir()
    shutil.copytree(args.runtime, directory / "vendor")
    shutil.copyfile(root / "scripts/mediapipe-worker.mjs", directory / "worker.mjs")
    shutil.copyfile(root / "src/web/face.mjs", directory / "face.mjs")
    shutil.copyfile(root / "tests/web/astronaut.png", directory / "astronaut.png")
    (directory / "index.html").write_text("<!doctype html><title>Worker test</title>")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(directory)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome")
            page = browser.new_page()
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            result = page.evaluate("""async () => {
                const worker = new Worker('./worker.mjs');
                function request(data, transfer=[]) {
                    return new Promise((resolve,reject)=>{
                        const timer=setTimeout(()=>reject(new Error('Worker timeout')),60000);
                        worker.onmessage=e=>{clearTimeout(timer);resolve(e.data);};
                        worker.onerror=e=>{clearTimeout(timer);reject(new Error(e.message));};
                        worker.postMessage(data,transfer);
                    });
                }
                try {
                    const start=performance.now();
                    const ready=await request({id:0});
                    if(ready.type!=='ready') throw new Error(JSON.stringify(ready));
                    const initMs=performance.now()-start;
                    const times=[];
                    for(let i=1;i<=5;i++){
                        const canvas=new OffscreenCanvas(320,240);
                        const ctx=canvas.getContext('2d');
                        if(!ctx) throw new Error('Cannot initialize synthetic frame');
                        ctx.fillStyle='#808080';
                        ctx.fillRect(0,0,320,240);
                        const bitmap=canvas.transferToImageBitmap();
                        const t=performance.now();
                        const response=await request({id:i,bitmap,timestamp:i*100},[bitmap]);
                        if(response.type!=='result'||response.features!==null) throw new Error(JSON.stringify(response));
                        times.push(performance.now()-t);
                    }
                    const image=new Image();
                    image.src='./astronaut.png';
                    await image.decode();
                    const canvas=new OffscreenCanvas(320,240);
                    const ctx=canvas.getContext('2d');
                    ctx.drawImage(image,115,28,230,173,0,0,320,240);
                    const positiveTimes=[];
                    let positiveFeatures;
                    for(let i=6;i<36;i++){
                        ctx.drawImage(image,115,28,230,173,0,0,320,240);
                        const bitmap=canvas.transferToImageBitmap();
                        const t=performance.now();
                        const response=await request({id:i,bitmap,timestamp:i*100},[bitmap]);
                        positiveTimes.push(performance.now()-t);
                        if(response.type!=='result'||!Array.isArray(response.features)||response.features.length!==2||!response.features.every(eye=>Array.isArray(eye)&&eye.length===2&&eye.every(Number.isFinite)))throw new Error('Positive face fixture: '+JSON.stringify(response));
                        positiveFeatures=response.features;
                    }
                    const sorted=positiveTimes.slice(1).sort((a,b)=>a-b);
                    return {initMs,frameRoundTripMs:times,positiveTimes,positiveMedianMs:sorted[14],positiveP95Ms:sorted[Math.ceil(sorted.length*0.95)-1],positiveFeatures};
                } finally {worker.terminate();}
            }""")
            print(result)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
