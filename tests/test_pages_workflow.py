"""Regression checks for publication configuration (not live settings)."""
from pathlib import Path
import re
import unittest
import yaml

ROOT = Path(__file__).resolve().parents[1]

class PagesWorkflowTests(unittest.TestCase):
    def test_manual_only_and_least_privilege(self):
        workflow = yaml.load((ROOT / ".github/workflows/pages.yml").read_text(), Loader=yaml.BaseLoader)
        self.assertEqual(set(workflow["on"]), {"workflow_dispatch"})
        self.assertEqual(workflow["on"]["workflow_dispatch"], {})
        self.assertEqual(workflow["permissions"], {})
        self.assertNotIn("pages", workflow["jobs"]["prepare"]["permissions"])
        deploy = workflow["jobs"]["deploy"]
        prepare = workflow["jobs"]["prepare"]
        for job in (prepare, deploy):
            self.assertIn("github.ref == 'refs/heads/main'", job["if"])
            self.assertIn("github.actor == github.repository_owner", job["if"])
            self.assertIn("github.triggering_actor == github.repository_owner", job["if"])
        self.assertEqual(deploy["needs"], "prepare")
        verify = next(s for s in prepare["steps"] if s.get("id") == "verify")
        self.assertIn("select-run", verify["run"])
        self.assertIn("pages_preflight.py candidate", verify["run"])
        self.assertIn("GITHUB_OUTPUT", verify["run"])
        self.assertEqual(prepare["outputs"]["digest"], "${{ steps.verify.outputs.digest }}")
        check = next(s for s in deploy["steps"] if s.get("name") == "Verify current source and archive")
        self.assertIn("branches/main", check["run"])
        self.assertIn("sha256sum", check["run"])
        self.assertEqual(check["env"]["DIGEST"], "${{ needs.prepare.outputs.digest }}")
        self.assertTrue(any("gh attestation verify" in s.get("run", "") for s in deploy["steps"]))
        self.assertEqual(deploy["environment"]["name"], "github-pages")
        self.assertEqual(deploy["permissions"]["pages"], "write")
        for job in workflow["jobs"].values():
            for step in job["steps"]:
                if "uses" in step:
                    self.assertRegex(step["uses"], r"@[a-f0-9]{40}$")

    def test_single_publication_workflow(self):
        self.assertFalse((ROOT / ".github/workflows/pages-initial.yml").exists())
        for path in (ROOT / ".github/workflows").glob("*.yml"):
            if path.name != "pages.yml":
                self.assertNotIn("actions/deploy-pages@", path.read_text())

    def test_no_administrative_publication_requirements(self):
        source = (ROOT / ".github/workflows/pages.yml").read_text()
        for obsolete in ("rules/branches/", "/rulesets/", "/environments/",
                         "pages_preflight.py gates", "GATE_UNENFORCED", "required_reviewers"):
            self.assertNotIn(obsolete, source)
        self.assertFalse((ROOT / "config/main-ruleset-plan.json").exists())
        self.assertIn("github.repository_owner", source)
        self.assertIn("pages_preflight.py candidate", source)
        self.assertIn("gh attestation verify", source)
