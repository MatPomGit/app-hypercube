"""Stage pinned runtime assets in a non-public test directory."""
import argparse
import hashlib
from pathlib import Path
import shutil
from acquire_mediapipe import EXPECTED_FILES

def stage(candidate, destination):
    if candidate.is_symlink() or destination.exists() or destination.is_symlink():
        raise ValueError("Invalid staging directory")
    for name, digest in EXPECTED_FILES.items():
        path = candidate / name
        if any(p.is_symlink() for p in (path, *path.parents)) or not path.is_file():
            raise ValueError(f"Invalid asset: {name}")
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Digest mismatch: {name}")
    destination.mkdir(parents=True)
    for name in EXPECTED_FILES:
        if name == "package.json":
            continue
        target = destination / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(candidate / name, target)
        if hashlib.sha256(target.read_bytes()).hexdigest() != EXPECTED_FILES[name]:
            raise ValueError(f"Staged digest mismatch: {name}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    if args.destination.resolve().is_relative_to(root):
        parser.error("Staging must remain outside repository")
    stage(args.candidate, args.destination)
