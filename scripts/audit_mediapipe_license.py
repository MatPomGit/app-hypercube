"""Collect license evidence from pinned MediaPipe assets without executing them."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import zipfile
from acquire_mediapipe import EXPECTED_FILES

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path)
    args = parser.parse_args()
    for name in ("package.json", "face_landmarker.task"):
        data = (args.candidate / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != EXPECTED_FILES[name]:
            raise ValueError(f"Digest mismatch: {name}")
    package = json.loads((args.candidate / "package.json").read_text())
    model = (args.candidate / "face_landmarker.task").read_bytes()
    report = {"package": package.get("name"), "version": package.get("version"),
              "declared_license": package.get("license"), "repository": package.get("repository"),
              "model_archive_notices": []}
    if zipfile.is_zipfile(io.BytesIO(model)):
        with zipfile.ZipFile(io.BytesIO(model)) as archive:
            for name in archive.namelist():
                if any(word in name.lower() for word in ("license", "notice", "copyright")):
                    info = archive.getinfo(name)
                    if info.file_size > 1024 * 1024:
                        raise ValueError("Oversized notice")
                    report["model_archive_notices"].append({"name": name, "text": archive.read(name).decode("utf-8", errors="replace")})
    print(json.dumps(report, indent=2))
    print("License evidence only; redistribution rights require review.")

if __name__ == "__main__":
    main()
