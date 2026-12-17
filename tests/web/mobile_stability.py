"""Mobile browser emulation and sustained desktop animation against build/site."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
import argparse
import json
import hashlib
import shutil
import statistics
import tempfile
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]

def check(condition, message):
    if not condition:
        raise AssertionError(message)

def until(predicate, message, timeout=5):
    # Poll from the test process; Playwright wait_for_function uses eval,
    # which the production CSP intentionally forbids.
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if predicate():
            return
        time.sleep(0.05)
    raise AssertionError(message)

def ready(page):
    until(lambda: page.locator("#status").inner_text() == "Ready", "initial rendering")

def test_mobile(browser, kind, url):
    context = browser.new_context(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True, device_scale_factor=2)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.locator("#status").wait_for()
    ready(page)
    check(page.locator("#scene").get_attribute("aria-label"), "canvas name")
    check(page.locator("#play").get_attribute("aria-pressed") == "true", "autoplay")
    check(not page.locator("#grid").is_checked(), "grid hidden by default")
    check(page.locator("#planes input:checked").evaluate_all("nodes => nodes.map(n => n.parentElement.textContent)") == ["XY", "XZ", "XW"], "default planes")
    for width in (320, 390):
        page.set_viewport_size({"width": width, "height": 844})
        check(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "layout overflow")
    if kind == "chromium":
        page.evaluate("scrollTo(0,0)")
        bounds = page.locator("#scene").bounding_box()
        x = bounds['x'] + bounds['width'] * 0.3
        y = bounds['y'] + bounds['height'] * 0.5
        cdp = context.new_cdp_session(page)
        yaw = page.locator("#yaw").input_value()
        cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for dx in (20, 40, 60):
            cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':x+dx,'y':y}]})
        cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        until(lambda: page.locator('#yaw').input_value() != yaw, 'touch drag orbit')
        page.evaluate("scrollTo(0,0)")
        scene_before = page.locator("#scene").bounding_box()
        bounds = page.locator("aside").bounding_box()
        x = bounds["x"] + bounds["width"] * 0.5
        y = bounds["y"] + bounds["height"] * 0.7
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x":x, "y":y}]})
        for dy in (30, 60, 100, 150):
            cdp.send("Input.dispatchTouchEvent", {"type":"touchMove", "touchPoints":[{"x":x,"y":y-dy}]})
            time.sleep(0.04)
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
        until(lambda: page.locator("aside").evaluate("e => e.scrollTop") > 10, "vertical controls scroll")
        check(page.evaluate("scrollY") == 0 and page.locator("#scene").bounding_box() == scene_before, "fixed scene during touch scroll")
        cdp.detach()
    page.locator("#dimension").select_option("8")
    check("1024 edges" in page.locator("#counts").inner_text(), "8D topology")
    check(page.locator("#play").get_attribute("aria-pressed") == "true", "dimension preserves playback")
    page.locator("#reset").tap()
    check(page.locator("#play").get_attribute("aria-pressed") == "true", "reset autoplay")
    until(lambda: page.locator('#angle').input_value() != '25', 'animation did not advance')
    page.locator("#play").tap()
    page.locator("#scene").focus()
    page.keyboard.press("ArrowRight")
    check(page.locator("#yaw").input_value() == "40", "keyboard orbit")
    for control in ("shape", "dimension"):
        page.keyboard.press("Tab")
        check(page.locator(f"#{control}").evaluate("(e) => e === document.activeElement"), f"tab order: {control}")
    for control in ("shape", "scene"):
        page.keyboard.press("Shift+Tab")
        check(page.locator(f"#{control}").evaluate("(e) => e === document.activeElement"), f"reverse tab order: {control}")
    for name in ("LICENSE.txt", "NOTICE.txt"):
        link = page.locator(f'a[href="./{name}"]')
        check(link.count() == 1, "missing license link")
        response = page.request.get(url + name)
        check(response.ok and response.body() == (ROOT / "build/site" / name).read_bytes(), "license download")
    check(not errors, errors)
    check(page.evaluate("getComputedStyle(document.querySelector('canvas')).touchAction.includes('pan-y')"), "touch scroll")
    print(f"PASS: {kind} {browser.version} mobile emulation (touch controls, width, keyboard)")
    context.close()

def test_rendering_paths(browser, url):
    for fallback in (False, True):
        page = browser.new_page(viewport={"width": 800, "height": 700})
        page.add_init_script("""(() => {
            const original = HTMLCanvasElement.prototype.getContext;
            window.renderProbe = {draws: 0, renderer: null};
            const draw = WebGL2RenderingContext.prototype.drawArrays;
            WebGL2RenderingContext.prototype.drawArrays = function(...args) {
                window.renderProbe.draws++;
                return draw.apply(this, args);
            };
            HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
                if (kind === 'webgl2' && FALLBACK) return null;
                const context = original.call(this, kind, ...args);
                if (kind === 'webgl2' && context) {
                    const ext = context.getExtension('WEBGL_debug_renderer_info');
                    window.renderProbe.renderer = context.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : context.RENDERER);
                }
                return context;
            };
        })()""".replace("FALLBACK", str(fallback).lower()))
        try:
            page.goto(url)
            ready(page)
            if not fallback:
                until(lambda: page.evaluate("window.renderProbe.draws > 0"), "WebGL draw missing")
            for dimension in ("2", "3", "4", "5", "6", "7", "8"):
                page.locator("#dimension").select_option(dimension)
                ready(page)
                check(page.locator("#scene").evaluate("""c => {
                    const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                    for(let i=4;i<d.length;i+=4)
                        if(d[i]!==d[0] || d[i+1]!==d[1] || d[i+2]!==d[2]) return true;
                    return false;
                }"""), f"blank scene: {dimension}D")
            print(json.dumps(page.evaluate("window.renderProbe")))
            if fallback:
                check(page.evaluate("window.renderProbe.draws === 0"), "unexpected GPU draw")
            print(f"PASS: rendering path fallback={fallback}, dimensions 2-8")
        finally:
            page.close()

def test_multisample_path(browser, url):
    page = browser.new_page(viewport={"width": 800, "height": 700})
    try:
        page.goto(url)
        ready(page)
        result = page.evaluate("""async () => {
            const {createGeometryRenderer}=await import('./rendering/webgl.mjs');
            const original=WebGL2RenderingContext.prototype.getParameter;
            const proto=WebGL2RenderingContext.prototype;
            const resolve=proto.blitFramebuffer;
            let resolves=0;
            proto.getParameter=function(p){
                if(p===37446)return 'Hardware path test';
                return original.call(this,p);
            };
            proto.blitFramebuffer=function(...args){resolves++;return resolve.apply(this,args);};
            try {
                const renderer=createGeometryRenderer(document);
                const image=renderer.draw({width:640,height:480,pw:640,ph:480,range:1,
                    faces:[],edges:[10,10,0,1,1,1,1,0,0,1,630,470,0,1,1,1,1,0,0,1],
                    points:[],occlusion:true,pointSize:3});
                return {width:image?.width,height:image?.height,resolves};
            } finally {proto.getParameter=original;proto.blitFramebuffer=resolve;}
        }""")
        check(result["width"] == 640 and result["height"] == 480, "native resolution path")
        check(result["resolves"] > 0, "MSAA resolve missing")
        print(json.dumps(result))
    finally:
        page.close()

def stability(browser, url):
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    ready(page)
    # Exercise the actual shaded renderer at both dimensions, not only 8D wireframe.
    for dimension in ("4", "5"):
        page.locator("#dimension").select_option(dimension)
        check(page.locator("#view-mode").input_value() == "shaded", "shaded mode")
        page.locator("#planes input").evaluate_all("(nodes) => { nodes.forEach(n => n.checked=true); nodes[0].dispatchEvent(new Event('change', {bubbles:true})); }")
        bounds = page.locator("#scene").bounding_box()
        check(bounds["height"] >= 0.70 * 900 and bounds["y"] + bounds["height"] <= 900, "desktop scene fit")
        if page.locator("#play").get_attribute("aria-pressed") == "false":
            page.locator("#play").click()
        metrics = page.evaluate("""() => new Promise(resolve => {
            const times=[]; let first=null, previous=null;
            const angle=()=>document.querySelector('#angle').value;
            const canvas=document.querySelector('#scene');
            const start=angle(), image=canvas.toDataURL();
            function tick(t) {
                if(first===null) first=t;
                if(previous!==null) times.push(t-previous);
                previous=t;
                if(t-first>=3000) resolve({times, advanced:angle()!==start,
                    changed:canvas.toDataURL()!==image,
                    ready:document.querySelector('#status').textContent==='Ready'});
                else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        })""")
        page.locator("#play").click()
        times = sorted(metrics["times"])
        check(times and metrics["advanced"] and metrics["changed"] and metrics["ready"], "shaded animation stalled")
        p95 = times[int(0.95 * (len(times)-1))]
        print(json.dumps({"dimension":dimension,"shaded":True,"frames":len(times),"p95_ms":p95}))
        check(p95 <= 50, f"{dimension}D shaded p95 {p95} ms")
    def configure_8d():
        page.locator("#reset").click()
        page.locator("#play").click()  # Explicitly pause for the reference measurement.
        page.locator("#dimension").select_option("8")
        page.locator("#shape").select_option("circle")
        check("6144 edges" in page.locator("#counts").inner_text(), "8D round-base topology")
        page.locator("#planes input").evaluate_all("(nodes) => { nodes.forEach(n => n.checked=true); nodes[0].dispatchEvent(new Event('change', {bubbles:true})); }")
        check(page.locator("#planes input:checked").count() == 28, "all 28 rotation planes")
        check(page.locator("#angle").input_value() == "25", "initial angle")
        check(page.locator("#play").get_attribute("aria-pressed") == "false", "paused reference state")
        ready(page)

    cdp = page.context.new_cdp_session(page)
    configure_8d()
    cdp.send("HeapProfiler.collectGarbage")
    heap_before = cdp.send("Runtime.getHeapUsage")["usedSize"]
    page.locator("#play").click()
    result = page.evaluate("""() => new Promise(resolve => {
        const times=[], samples=[]; let first=null, previous=null, next=0;
        function tick(t) {
            if(first===null) first=t;
            if(previous!==null) times.push(t-previous);
            previous=t;
            if(t-first>=next) {
                const c=document.querySelector('#scene');
                samples.push({elapsed:t-first, angle:document.querySelector('#angle').value,
                    playing:document.querySelector('#play').getAttribute('aria-pressed'),
                    status:document.querySelector('#status').textContent, image:c.toDataURL()});
                next+=5000;
            }
            if(t-first>=60000) resolve({times,samples}); else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    })""")
    page.locator("#play").click()
    frames, samples = result["times"], result["samples"]
    check(len(frames) > 0 and len(samples) >= 13, "insufficient animation samples")
    check(all(s["playing"] == "true" and s["status"] == "Ready" for s in samples), "animation stopped")
    check(all(a["angle"] != b["angle"] and a["image"] != b["image"]
              for a,b in zip(samples,samples[1:])), "angle or rendered canvas stalled")
    for sample in samples:
        sample["image_sha256"] = hashlib.sha256(sample.pop("image").encode()).hexdigest()
    p95 = sorted(frames)[int(0.95 * (len(frames)-1))]
    print(json.dumps({"duration_s":60, "frames":len(frames), "median_ms":statistics.median(frames),
                      "p95_ms":p95, "heap_before_bytes":heap_before, "samples":samples}))
    check(p95 <= 50, f"8D p95 {p95} ms")
    for _ in range(20):
        configure_8d()
        page.locator("#play").click()
        until(lambda: page.locator('#angle').input_value() != '25', 'animation did not advance')
        check(page.locator("#play").get_attribute("aria-pressed") == "true", "cycle playback")
        page.locator("#reset").click()
        check(page.locator("#dimension").input_value() == "4", "reset dimension")
        check(page.locator("#play").get_attribute("aria-pressed") == "true", "reset autoplay")
    configure_8d()
    cdp.send("HeapProfiler.collectGarbage")
    heap_after = cdp.send("Runtime.getHeapUsage")["usedSize"]
    print(json.dumps({"heap_after_bytes":heap_after,"delta_bytes":heap_after-heap_before,"cycles":20,"reference":"paused 8D,28 planes,25 degrees"}))
    check(heap_after - heap_before <= 8 * 1024**2, 'retained JS heap grew > 8 MiB')
    check(not errors, errors)
    page.close()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=('chromium', 'webkit'), required=True)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(ROOT / "build/site", Path(tmp) / "app-hypercube")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=tmp))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        url = f"http://127.0.0.1:{server.server_port}/app-hypercube/"
        try:
            with sync_playwright() as p:
                for kind in (args.browser,):
                    # Playwright Chromium defaults to disabled sandbox; require it explicitly.
                    options = {"channel": "chrome", "chromium_sandbox": True} if kind == "chromium" else {}
                    browser = getattr(p, kind).launch(**options)
                    try:
                        test_mobile(browser, kind, url)
                        if kind == "chromium":
                            test_rendering_paths(browser, url)
                            test_multisample_path(browser, url)
                            stability(browser, url)
                            page = browser.new_page()
                            page.route("**/main.mjs", lambda route: route.abort())
                            page.goto(url)
                            until(lambda: page.locator('#status').get_attribute('data-error') == 'true', 'missing initialization error')
                            check(page.locator("aside").evaluate("(el) => el.inert"), "failed start controls")
                            page.close()
                            page = browser.new_page()
                            page.add_init_script("HTMLCanvasElement.prototype.getContext = () => null")
                            page.goto(url)
                            until(lambda: page.locator('#status').get_attribute('data-error') == 'true', 'missing initialization error')
                            check(page.locator("aside").evaluate("(el) => el.inert"), "missing Canvas controls")
                            page.close()
                    finally:
                        browser.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__ == "__main__":
    main()
