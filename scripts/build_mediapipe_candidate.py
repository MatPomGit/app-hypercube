"""Assemble a non-public integration candidate; never deploy."""
import argparse
from pathlib import Path
import shutil
from build_web import build
from stage_mediapipe import stage

ROOT = Path(__file__).resolve().parents[1]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    destination = args.destination.resolve()
    if destination.is_relative_to(ROOT):
        parser.error("Integration candidate must remain outside checkout")
    build(ROOT / "src/web", destination)
    stage(args.candidate, destination / "vendor")
    shutil.copyfile(ROOT / "scripts/mediapipe-worker.mjs", destination / "mediapipe-worker.mjs")
    main = destination / "main.mjs"
    source = main.read_text(encoding="utf-8")
    if source.count("initGaze()") != 1:
        raise ValueError("Unexpected gaze entry point")
    main.write_text(source.replace("initGaze()", 'initGaze({workerFactory:()=>new Worker("./mediapipe-worker.mjs")})'), encoding="utf-8")
    index = destination / "index.html"
    source = index.read_text(encoding="utf-8")
    if source.count("connect-src 'none'") != 1:
        raise ValueError("Unexpected candidate CSP")
    index.write_text(source.replace("connect-src 'none'", "connect-src 'self'; worker-src 'self'").replace("script-src 'self'", "script-src 'self' 'wasm-unsafe-eval'"), encoding="utf-8")
    print("PASS: isolated application candidate; not authorized for publication")

if __name__ == "__main__":
    main()
