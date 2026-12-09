import io
import json
import tarfile
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_pages import archive, build, public_bytes, verify

class PagesBuildTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name) / "repo"
        shutil.copytree(ROOT, self.root, ignore=shutil.ignore_patterns(".git", ".venv", ".venv-ci", "build", "outputs", "__pycache__"))
        self.output = Path(temp.name) / "site"

    def test_exact_reproducible_package(self):
        files = build(self.root, self.output)
        self.assertEqual(files, verify(self.root, self.output))
        self.assertEqual(archive(files), archive(public_bytes(self.root)))
        self.assertIn("LICENSE.txt", files)
        self.assertIn("NOTICE.txt", files)
        # Prove restoration of the approved archive without accepting untrusted members.
        with tarfile.open(fileobj=io.BytesIO(archive(files))) as tar:
            self.assertTrue(all(m.isfile() or m.isdir() for m in tar.getmembers()))
            restored = self.output.parent / 'restored'
            tar.extractall(restored, filter='data')
        self.assertEqual(files, verify(self.root, restored))

    def test_extra_and_tampered_output(self):
        build(self.root, self.output)
        extra = self.output / "extra.mjs"
        extra.write_text("export {}")
        with self.assertRaises(ValueError):
            verify(self.root, self.output)
        extra.unlink()
        (self.output / "main.mjs").write_text("changed")
        with self.assertRaises(ValueError):
            verify(self.root, self.output)

    def test_public_module_boundary(self):
        path = self.root / "src/web/main.mjs"
        original = path.read_text()
        for suffix in ['\nimport "../private.mjs";', '\n// AGENTS.md', '\nfetch("/secret");']:
            path.write_text(original + suffix)
            with self.assertRaises(ValueError):
                public_bytes(self.root)

    def test_unapproved_html_and_css_resources(self):
        html = self.root / 'src/web/index.html'
        original = html.read_text()
        html.write_text(original.replace('./style.css', './private.css'))
        with self.assertRaises(ValueError):
            public_bytes(self.root)
        html.write_text(original)
        css = self.root / 'src/web/style.css'
        css.write_text(css.read_text() + '\\n@import "private.css";')
        with self.assertRaises(ValueError):
            public_bytes(self.root)

    def test_symlink_and_policy_change(self):
        path = self.root / "src/web/style.css"
        path.unlink()
        path.symlink_to(self.root / "LICENSE")
        with self.assertRaises(ValueError):
            public_bytes(self.root)
        path.unlink()
        shutil.copyfile(ROOT / "src/web/style.css", path)
        policy = self.root / "config/pages-policy.json"
        value = json.loads(policy.read_text())
        value["explorer_profile"]["files"].append("private.txt")
        policy.write_text(json.dumps(value))
        with self.assertRaises(ValueError):
            public_bytes(self.root)
