"""Real browser smoke using loopback, an isolated profile, and an explicit result."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import secrets
import shutil
import subprocess
import tempfile
from threading import Event, Thread
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
# Candidate static app files only; this is not the GitHub Pages publication policy.
APP_FILES = (
    "index.html", "style.css", "main.mjs", "geometry/hypercube.mjs",
    "geometry/rotation.mjs", "geometry/projection.mjs", "rendering/wireframe.mjs",
)

def stage_app(destination):
    source = ROOT / "src/web"
    actual = set()
    for path in source.rglob("*"):
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError(f"Unexpected source entry: {path.relative_to(source)}")
        if path.is_file():
            actual.add(path.relative_to(source).as_posix())
    if actual != set(APP_FILES):
        raise ValueError(f"Static package mismatch: {sorted(actual ^ set(APP_FILES))}")
    for name in APP_FILES:
        target = destination / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, target)

def run_browser(kind):
    names = ("google-chrome-stable", "google-chrome", "chromium", "chromium-browser") if kind == "chromium" else ("firefox",)
    browser = next((p for name in names if (p := shutil.which(name))), None)
    if browser is None:
        print(f"UNAVAILABLE: {kind} executable missing", flush=True)
        return False

    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        stage_app(root / "app-hypercube")
        shutil.copyfile(ROOT / "tests/web/smoke.html", root / "smoke.html")
        profile = root / "browser-profile"
        profile.mkdir()
        done = Event()
        outcome = []
        endpoint = "/result/" + secrets.token_hex(16)

        class Handler(SimpleHTTPRequestHandler):
            extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                              ".mjs": "text/javascript"}

            def do_POST(self):
                if self.path != endpoint or self.headers.get("Origin") != origin:
                    self.send_error(403)
                    return
                try:
                    size = int(self.headers.get("Content-Length", "0"))
                except ValueError:
                    size = 0
                if not 0 < size <= 4096 or done.is_set():
                    self.send_error(400)
                    return
                result = self.rfile.read(size).decode("utf-8", errors="replace")
                outcome.append(result)
                self.send_response(204)
                self.end_headers()
                done.set()

            def do_GET(self):
                path = urlsplit(self.path).path
                if path not in {"/smoke.html", "/app-hypercube/"} and not (
                    path.startswith("/app-hypercube/") and path.removeprefix("/app-hypercube/") in APP_FILES
                ):
                    self.send_error(404)
                    return
                super().do_GET()

        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=tmp))
        origin = f"http://127.0.0.1:{server.server_port}"
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        process = None
        try:
            print(subprocess.check_output([browser, "--version"], text=True, timeout=15).strip(), flush=True)
            url = f"{origin}/smoke.html?result={endpoint}"
            if kind == "chromium":
                args = [browser, "--headless", "--disable-background-networking",
                        "--disable-dev-shm-usage", "--no-first-run",
                        f"--user-data-dir={profile}", "--window-size=1280,900", url]
            else:
                args = [browser, "--headless", "--no-remote", "--profile", str(profile),
                        "--width", "1280", "--height", "900", url]
            # Browser sandbox stays enabled; no privileged host changes.
            with (root / "browser.log").open("w+b") as log:
                process = subprocess.Popen(args, stdout=log, stderr=log)
                for _ in range(100):
                    if done.wait(0.25) or process.poll() is not None:
                        break
                if not outcome:
                    log.seek(0)
                    diagnostic = log.read().decode("utf-8", errors="replace")[-5000:]
                    print(diagnostic, flush=True)
                    print(f"FAIL: {kind} did not report a smoke result", flush=True)
                    return False
                print(f"{kind}: {outcome[0]}", flush=True)
                return outcome[0] == "PASS"
        finally:
            if process is not None and process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait(timeout=5)
            server.shutdown()
            server.server_close()
            thread.join()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "firefox", "all"), default="all")
    args = parser.parse_args()
    kinds = ("chromium", "firefox") if args.browser == "all" else (args.browser,)
    results = [run_browser(kind) for kind in kinds]
    if not all(results):
        raise SystemExit(1)

if __name__ == "__main__":
    main()
