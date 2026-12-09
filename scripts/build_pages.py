"""Build the allowlisted Explorer Pages package; never deploy."""
from __future__ import annotations
import argparse
import hashlib
import io
from html.parser import HTMLParser
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
import tarfile
import tempfile

from build_web import APP_FILES, manifest
from validate_pages import BANNED, _RenderedSecurity, check_pages

ROOT = Path(__file__).resolve().parents[1]
LEGAL = {"LICENSE.txt": "LICENSE", "NOTICE.txt": "NOTICE"}
NETWORK = re.compile(r"\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|eval|Function)\s*\(")
IMPORT = re.compile(r"""(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]""")

CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'"

class ExplorerMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.resources = []
        self.policies = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        for key in ("src", "href"):
            if key in values:
                self.resources.append((tag, key, values[key]))
        if tag == "meta" and values.get("http-equiv", "").lower() == "content-security-policy":
            self.policies.append(values.get("content"))

def public_bytes(root: Path) -> dict[str, bytes]:
    if check_pages(root):
        raise ValueError("Editorial Pages source failed validation")
    policy = json.loads((root / "config/pages-policy.json").read_text())
    if policy.get("explorer_profile") != {
        "output_dir": "build/site", "source_dir": "src/web",
        "files": sorted(APP_FILES), "legal_files": LEGAL,
    }:
        raise ValueError("Unexpected Explorer publication profile")
    source = root / "src/web"
    if (root / "src").is_symlink():
        raise ValueError("Symlinked source ancestor")
    manifest(source)
    result = {}
    modules = {(source / p).resolve() for p in APP_FILES if p.endswith(".mjs")}
    for name in sorted(APP_FILES):
        value = (source / name).read_text(encoding="utf-8")
        if any(pattern.search(value) for pattern in BANNED):
            raise ValueError(f"Forbidden public content: {name}")
        if re.search(r"(?i)file://|https?://|/\.github/|\.\./docs/", value):
            raise ValueError(f"Unapproved reference: {name}")
        if name.endswith('.css') and re.search(r'(?i)@import|url\\s*\\(', value):
            raise ValueError('Unapproved CSS resource')
        if name.endswith(".mjs"):
            if NETWORK.search(value) or re.search(r'''\bimport\s*\(\s*[^'"\s]''', value):
                raise ValueError(f"Unapproved network or dynamic code API: {name}")
            for specifier in IMPORT.findall(value):
                if not specifier.startswith(("./", "../")):
                    raise ValueError(f"Nonrelative module: {specifier}")
                if (source / PurePosixPath(name).parent / specifier).resolve() not in modules:
                    raise ValueError(f"Unapproved module: {specifier}")
        if name == "index.html":
            security = _RenderedSecurity(name, {"bootstrap.mjs"})
            security.feed(value)
            security.close()
            markup = ExplorerMarkup()
            markup.feed(value)
            markup.close()
            expected = {("script", "src", "./bootstrap.mjs"), ("link", "href", "./style.css"),
                        ("a", "href", "./LICENSE.txt"), ("a", "href", "./NOTICE.txt")}
            if security.errors or set(markup.resources) != expected or markup.policies != [CSP]:
                raise ValueError("Invalid Explorer HTML security policy")
            version = json.loads((root / "config/component.json").read_text())["version"]
            if f"Version {version} ·" not in value:
                raise ValueError("Public version differs from manifest")
        result[name] = (source / name).read_bytes()
    for name, path in LEGAL.items():
        legal = root / path
        if not legal.is_file() or legal.is_symlink():
            raise ValueError(f"Missing or symlinked legal file: {path}")
        result[name] = legal.read_bytes()
    return result

def archive(files: dict[str, bytes]) -> bytes:
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        dirs = {str(PurePosixPath(name).parent) for name in files} | {"."}
        for name in sorted(dirs):
            info = tarfile.TarInfo(name)
            info.type = tarfile.DIRTYPE
            info.mode = 0o755
            tar.addfile(info)
        for name, data in sorted(files.items()):
            info = tarfile.TarInfo("./" + name)
            info.size = len(data)
            info.mode = 0o644
            tar.addfile(info, io.BytesIO(data))
    return stream.getvalue()

def verify(root: Path, destination: Path) -> dict[str, bytes]:
    files = public_bytes(root)
    if destination.is_symlink() or not destination.is_dir():
        raise ValueError("Missing or symlinked output")
    actual = {}
    dirs = {str(PurePosixPath(name).parent) for name in files} - {"."}
    for path in destination.rglob("*"):
        name = path.relative_to(destination).as_posix()
        if path.is_symlink():
            raise ValueError(f"Symlink in output: {name}")
        if path.is_dir() and name in dirs:
            continue
        if not path.is_file() or name not in files:
            raise ValueError(f"Unexpected output: {name}")
        actual[name] = path.read_bytes()
    if actual != files:
        raise ValueError("Output differs from approved source")
    return files

def build(root: Path, destination: Path) -> dict[str, bytes]:
    files = public_bytes(root)
    if destination.exists() or destination.is_symlink() or destination.parent.is_symlink():
        raise ValueError("Output already exists or has a symlinked parent")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as temp:
        stage = Path(temp) / "site"
        stage.mkdir()
        for name, data in files.items():
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        verify(root, stage)
        stage.rename(destination)
    return files

def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--sha", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"[a-f0-9]{40}", args.sha):
        parser.error("Expected full commit SHA")
    if subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip() != args.sha:
        parser.error("Source revision mismatch")
    output = ROOT / "build/site"
    tar_path = ROOT / "build/pages.tar"
    evidence = ROOT / "build/pages-evidence.json"
    try:
        if (ROOT / "build").is_symlink():
            raise ValueError("Symlinked build root")
        files = verify(ROOT, output) if args.check else build(ROOT, output)
        data = archive(files)
        report = {"source_sha": args.sha, "tar_sha256": digest(data),
                  "files": {name: digest(value) for name, value in sorted(files.items())}}
        text = json.dumps(report, indent=2, sort_keys=True) + "\n"
        if args.check:
            if tar_path.is_symlink() or evidence.is_symlink() or tar_path.read_bytes() != data or evidence.read_text() != text:
                raise ValueError("Archive or evidence differs")
        else:
            with tar_path.open("xb") as stream:
                stream.write(data)
            with evidence.open("x", encoding="utf-8") as stream:
                stream.write(text)
        print(f"PASS: Pages candidate {args.sha} {report['tar_sha256']} ({len(files)} files)")
    except (OSError, ValueError) as error:
        parser.exit(1, f"FAIL: {error}\n")

if __name__ == "__main__":
    main()
