"""Exercise isolated application with a synthetic camera in Chromium."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import time
from playwright.sync_api import sync_playwright

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("candidate", type=Path)
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(args.candidate)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome", args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
            context = browser.new_context(permissions=["camera"])
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.evaluate("""async () => {
                const g=await import('./gaze.mjs');
                if(g.calibrationTargets.length!==9||g.validationTargets.length!==4)throw Error('Target count');
                const pairs=g.calibrationTargets.map(target=>({target,feature:target.map(v=>v*0.5+0.1)}));
                const model=g.fitGaze(pairs);
                for(const target of g.validationTargets){
                    const xy=g.estimateGaze(model,target.map(v=>v*0.5+0.1));
                    if(Math.hypot(xy[0]-target[0],xy[1]-target[1])>1e-8)throw Error('Calibration regression');
                }
                window.workerCount=0;
                window.workerResults=[];
                const Original=window.Worker;
                window.Worker=class extends Original{
                    constructor(...args){super(...args);window.workerCount++;this.addEventListener('message',({data})=>window.workerResults.push({type:data.type,id:data.id}));}
                };
            }""")
            page.locator("#gaze-start").click()
            deadline = time.monotonic() + 15
            while not page.evaluate("() => window.workerCount === 1 && document.querySelector('#gaze-video').readyState >= 2"):
                if time.monotonic() >= deadline:
                    raise AssertionError("Camera or worker did not initialize")
                page.wait_for_timeout(100)
            deadline = time.monotonic() + 15
            while not page.evaluate("() => window.workerResults.filter(r=>r.type==='result').length >= 6"):
                if time.monotonic() >= deadline:
                    raise AssertionError("Worker did not deliver six inference results")
                page.wait_for_timeout(100)
            assert page.evaluate("() => !window.workerResults.some(r=>r.type==='error')")
            assert page.locator("#gaze-stop").is_enabled(), page.locator("#gaze-status").inner_text()
            page.locator("#gaze-stop").click()
            assert page.locator("#gaze-start").is_enabled()
            assert not errors, errors
            print("PASS: integrated camera lifecycle and affine calibration regression")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
