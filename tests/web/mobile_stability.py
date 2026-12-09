"""Mobile browser emulation and sustained desktop animation against build/site."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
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

def test_mobile(browser, kind, url):
    context = browser.new_context(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True, device_scale_factor=2)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.locator("#status").wait_for()
    page.wait_for_function("document.querySelector('#status').textContent === 'Ready'")
    check(page.locator("#scene").get_attribute("aria-label"), "canvas name")
    for width in (320, 390):
        page.set_viewport_size({"width": width, "height": 844})
        check(page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "layout overflow")
    page.locator("#dimension").select_option("10")
    check("5120 edges" in page.locator("#counts").inner_text(), "10D topology")
    page.locator("#reset").tap()
    page.locator("#play").tap()
    page.wait_for_function("document.querySelector('#angle').value !== '25'")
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
    page.wait_for_function("document.querySelector('#status').textContent === 'Ready'")
    page.locator("#dimension").select_option("10")
    page.locator("#planes input").evaluate_all("(nodes) => nodes.forEach(n => n.checked=true)")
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
                      "p95_ms": p95, "heap_bytes": page.evaluate("performance.memory?.usedJSHeapSize ?? null")}))
    check(p95 <= 50, f"10D p95 {p95} ms")
    check(page.locator("#status").inner_text() == "Ready", "10D runtime failed")
    for _ in range(20):
        page.locator("#play").click()
        page.locator("#reset").click()
    check(not errors, errors)
    page.close()

def main():
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(ROOT / "build/site", Path(tmp) / "app-hypercube")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=tmp))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        url = f"http://127.0.0.1:{server.server_port}/app-hypercube/"
        try:
            with sync_playwright() as p:
                for kind in ("chromium", "webkit"):
                    # Playwright Chromium defaults to disabled sandbox; require it explicitly.
                    options = {"chromium_sandbox": True} if kind == "chromium" else {}
                    browser = getattr(p, kind).launch(**options)
                    try:
                        test_mobile(browser, kind, url)
                        if kind == "chromium":
                            stability(browser, url)
                            page = browser.new_page()
                            page.route("**/main.mjs", lambda route: route.abort())
                            page.goto(url)
                            page.wait_for_function("document.querySelector('#status').dataset.error === 'true'")
                            check(page.locator("aside").evaluate("(el) => el.inert"), "failed start controls")
                            page.close()
                    finally:
                        browser.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__ == "__main__":
    main()
