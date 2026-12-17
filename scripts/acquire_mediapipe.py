"""Acquire candidate assets outside the public tree; never execute downloaded code."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import tarfile
import io
import urllib.request

VERSION = "0.10.21"
REGISTRY = "https://registry.npmjs.org/@mediapipe/tasks-vision"
MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"

def download(url):
    with urllib.request.urlopen(url, timeout=90) as response:
        data = response.read(64 * 1024 * 1024 + 1)
    if len(data) > 64 * 1024 * 1024:
        raise ValueError("Asset exceeds size limit")
    return data

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    metadata = json.loads(download(f"{REGISTRY}/{VERSION}"))
    archive = download(f"{REGISTRY}/-/tasks-vision-{VERSION}.tgz")
    integrity = "sha512-" + base64.b64encode(hashlib.sha512(archive).digest()).decode()
    if integrity != metadata["dist"]["integrity"]:
        raise ValueError("npm integrity mismatch")
    assets = {}
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as package:
        for member in package.getmembers():
            name = member.name
            if name in ("package/vision_bundle.mjs", "package/LICENSE", "package/package.json") or (
                name.startswith("package/wasm/") and name.count("/") == 2 and name.endswith((".js", ".wasm"))
            ):
                if not member.isfile():
                    raise ValueError("Unexpected archive member")
                assets[name.removeprefix("package/")] = package.extractfile(member).read()
    if "vision_bundle.mjs" not in assets or not any(n.endswith(".wasm") for n in assets):
        raise ValueError("Incomplete runtime")
    assets["face_landmarker.task"] = download(MODEL)
    for name, data in assets.items():
        path = args.output / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    inventory = {"version": VERSION, "npm_integrity": integrity, "model_url": MODEL,
                 "files": {name: hashlib.sha256(data).hexdigest() for name, data in sorted(assets.items())}}
    (args.output / "inventory.json").write_text(json.dumps(inventory, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(inventory, indent=2))

if __name__ == "__main__":
    main()
