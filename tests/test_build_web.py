"""Negative and reproducibility tests for the Web candidate builder."""
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_web import APP_FILES, build, manifest, verify


class WebPackageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "source"
        for name in APP_FILES:
            path = self.source / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(f"fixture: {name}", encoding="utf-8")
        self.output = self.root / "output"

    def test_build_is_reproducible(self):
        first = build(self.source, self.output)
        second = build(self.source, self.root / "second")
        self.assertEqual(first, second)
        self.assertEqual(first, verify(self.source, self.output))

    def test_unexpected_source_file_fails(self):
        (self.source / "private.txt").write_text("synthetic", encoding="utf-8")
        with self.assertRaises(ValueError):
            build(self.source, self.output)
        self.assertFalse(self.output.exists())

    def test_missing_source_file_fails(self):
        (self.source / "main.mjs").unlink()
        with self.assertRaises(ValueError):
            manifest(self.source)

    def test_symlink_fails(self):
        target = self.source / "style.css"
        target.unlink()
        target.symlink_to(self.source / "index.html")
        with self.assertRaises(ValueError):
            manifest(self.source)

    def test_modified_output_fails(self):
        build(self.source, self.output)
        (self.output / "index.html").write_text("changed", encoding="utf-8")
        with self.assertRaises(ValueError):
            verify(self.source, self.output)

    def test_extra_output_fails(self):
        build(self.source, self.output)
        (self.output / "extra.js").write_text("synthetic", encoding="utf-8")
        with self.assertRaises(ValueError):
            verify(self.source, self.output)

    def test_existing_destination_is_preserved(self):
        self.output.mkdir()
        marker = self.output / "keep.txt"
        marker.write_text("keep", encoding="utf-8")
        with self.assertRaises(ValueError):
            build(self.source, self.output)
        self.assertEqual("keep", marker.read_text(encoding="utf-8"))
