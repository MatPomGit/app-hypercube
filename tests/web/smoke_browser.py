"""Dependency-free smoke of the real static app in installed Chromium/Chrome."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import tempfile
from threading import Thread

ROOT = Path(__file__).resolve().parents[2]

def main():
    browser = next((p for name in ("chromium", "google-chrome", "chromium-browser")
                    if (p := shutil.which(name))), None)
    if browser is None:
        raise SystemExit("UNAVAILABLE: Chromium/Chrome is required")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        shutil.copytree(ROOT / "src/web", root / "app-hypercube")
        shutil.copyfile(ROOT / "tests/web/smoke.html", root / "smoke.html")
        handler = partial(SimpleHTTPRequestHandler, directory=tmp)
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            print(subprocess.check_output([browser, "--version"], text=True).strip())
            result = subprocess.run(
                [browser, "--headless", "--disable-background-networking",
                 "--disable-dev-shm-usage", "--no-first-run",
                 f"--user-data-dir={root / 'browser-profile'}",
                 "--virtual-time-budget=7000", "--dump-dom",
                 f"http://127.0.0.1:{server.server_port}/smoke.html"],
                text=True, capture_output=True, timeout=40,
            )
            if result.returncode or '<p id="result">PASS</p>' not in result.stdout:
                print(result.stdout[-5000:])
                print(result.stderr[-5000:])
                raise SystemExit("FAIL: browser smoke")
            print("PASS: browser smoke under /app-hypercube/ (real canvas and UI)")
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__ == "__main__":
    main()
