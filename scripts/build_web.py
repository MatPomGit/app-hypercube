"""Build and verify a strictly allowlisted, byte-identical static Web candidate.

This is not a Pages deployment or an extension of the MkDocs publication policy.
"""
from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
APP_FILES = frozenset((
    "index.html", "style.css", "bootstrap.mjs", "main.mjs", "gaze.mjs", "gaze-worker.mjs", "face.mjs", "geometry/hypercube.mjs",
    "geometry/rotation.mjs", "geometry/projection.mjs", "rendering/wireframe.mjs", "rendering/bloom.mjs", "rendering/webgl.mjs",
))
APP_DIRS = frozenset(("geometry", "rendering"))


def manifest(directory: Path) -> dict[str, str]:
    if directory.is_symlink() or not directory.is_dir():
        raise ValueError(f"Missing or symlinked package root: {directory}")
    result = {}
    for path in sorted(directory.rglob("*")):
        name = path.relative_to(directory).as_posix()
        if path.is_symlink():
            raise ValueError(f"Symlink is forbidden: {name}")
        if path.is_dir() and name in APP_DIRS:
            continue
        if not path.is_file() or name not in APP_FILES:
            raise ValueError(f"Unexpected package entry: {name}")
        result[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    if set(result) != APP_FILES:
        raise ValueError(f"Missing package files: {sorted(APP_FILES - set(result))}")
    return result


def verify(source: Path, destination: Path) -> dict[str, str]:
    expected = manifest(source)
    actual = manifest(destination)
    if actual != expected:
        raise ValueError("Static package bytes differ from source")
    return actual


def build(source: Path, destination: Path) -> dict[str, str]:
    manifest(source)
    if destination.exists() or destination.is_symlink():
        raise ValueError(f"Destination must not exist: {destination}")
    if destination.resolve().is_relative_to(source.resolve()):
        raise ValueError("Destination must be outside source")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="web-stage-", dir=destination.parent) as tmp:
        stage = Path(tmp) / "package"
        for name in sorted(APP_FILES):
            target = stage / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source / name, target)
        result = verify(source, stage)
        stage.rename(destination)
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify existing candidate")
    args = parser.parse_args()
    source = ROOT / "src/web"
    destination = ROOT / "build/web"
    try:
        # Keep the canonical output within the checkout, never a symlink.
        if (ROOT / "build").is_symlink():
            raise ValueError("Symlinked build directory")
        result = verify(source, destination) if args.check else build(source, destination)
    except (OSError, ValueError) as error:
        parser.exit(1, f"FAIL: {error}\n")
    for name, digest in sorted(result.items()):
        print(f"{digest}  {name}")
    print(f"PASS: static Web candidate ({len(result)} files; no deployment)")


if __name__ == "__main__":
    main()
