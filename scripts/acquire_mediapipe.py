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
EXPECTED_INTEGRITY = "sha512-TuhKH+credq4zLksGbYrnvJ1aLIWMc5r0UHwzxzql4BHECJwIAoBR61ZrqwGOW6ZmSBIzU1t4VtKj8hbxFaKeA=="
EXPECTED_FILES = {
    "face_landmarker.task": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
    "package.json": "18e96c370b666f1f6b096c96255f19a4750522d207cff5dc721aeb4c4e4da701",
    "vision_bundle.mjs": "40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c",
    "wasm/vision_wasm_internal.js": "4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb",
    "wasm/vision_wasm_internal.wasm": "f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7",
    "wasm/vision_wasm_nosimd_internal.js": "927def7b465c51b86e4b3060f93646aca4e27121f4b8fc0483786e407ea9cf1f",
    "wasm/vision_wasm_nosimd_internal.wasm": "3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4"
}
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
    if integrity != EXPECTED_INTEGRITY or integrity != metadata["dist"]["integrity"]:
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
    actual = {name: hashlib.sha256(data).hexdigest() for name, data in assets.items()}
    if actual != EXPECTED_FILES:
        raise ValueError("Candidate differs from recorded inventory")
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
