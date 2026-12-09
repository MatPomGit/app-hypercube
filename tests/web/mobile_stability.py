"""Mobile browser emulation and sustained desktop animation against build/site."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
import argparse
import json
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
        cdp.detach()
    page.locator("#dimension").select_option("10")
    check("5120 edges" in page.locator("#counts").inner_text(), "10D topology")
    page.locator("#reset").tap()
    page.locator("#play").tap()
    until(lambda: page.locator('#angle').input_value() != '25', 'animation did not advance')
    page.locator("#play").tap()
    page.locator("#scene").focus()
    page.keyboard.press("ArrowRight")
    check(page.locator("#yaw").input_value() == "40", "keyboard orbit")
    check(not errors, errors)
    check(page.evaluate("getComputedStyle(document.querySelector('canvas')).touchAction.includes('pan-y')"), "touch scroll")
    print(f"PASS: {kind} {browser.version} mobile emulation (touch controls, width, keyboard)")
    context.close()

def stability(browser, url):
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    ready(page)
    page.locator("#dimension").select_option("10")
    page.locator("#planes input").evaluate_all("(nodes) => nodes.forEach(n => n.checked=true)")
    cdp = page.context.new_cdp_session(page)
    cdp.send("HeapProfiler.collectGarbage")
    heap_before = cdp.send("Runtime.getHeapUsage")["usedSize"]
    page.locator("#play").click()
    frames = page.evaluate("""() => new Promise(resolve => {
        const times=[]; let first=null, previous=null;
        function tick(t) {
            if(first===null) first=t;
            if(previous!==null) times.push(t-previous);
            previous=t;
            if(t-first>=60000) resolve(times); else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    })""")
    page.locator("#play").click()
    check(len(frames) > 0, "no animation frames")
    p95 = sorted(frames)[int(0.95 * (len(frames)-1))]
    print(json.dumps({"duration_s": 60, "frames": len(frames), "median_ms": statistics.median(frames),
                      "p95_ms": p95, "heap_before_bytes": heap_before}))
    check(p95 <= 50, f"10D p95 {p95} ms")
    check(page.locator("#status").inner_text() == "Ready", "10D runtime failed")
    for _ in range(20):
        page.locator("#play").click()
        until(lambda: page.locator('#angle').input_value() != '25', 'animation did not advance')
        page.locator("#reset").click()
    cdp.send('HeapProfiler.collectGarbage')
    heap_after = cdp.send('Runtime.getHeapUsage')['usedSize']
    print(json.dumps({'heap_after_bytes': heap_after, 'delta_bytes': heap_after-heap_before}))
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
