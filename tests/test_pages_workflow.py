"""Regression checks for publication configuration (not live settings)."""
from pathlib import Path
import json
import re
import unittest
import yaml

ROOT = Path(__file__).resolve().parents[1]

class PagesWorkflowTests(unittest.TestCase):
    def test_manual_only_and_least_privilege(self):
        workflow = yaml.load((ROOT / ".github/workflows/pages.yml").read_text(), Loader=yaml.BaseLoader)
        self.assertEqual(set(workflow["on"]), {"workflow_dispatch"})
        self.assertEqual(workflow["on"]["workflow_dispatch"]["inputs"]["publish"]["default"], "false")
        self.assertEqual(workflow["permissions"], {})
        self.assertNotIn("pages", workflow["jobs"]["prepare"]["permissions"])
        deploy = workflow["jobs"]["deploy"]
        self.assertIn("inputs.publish", deploy["if"])
        self.assertEqual(deploy["environment"]["name"], "github-pages")
        self.assertEqual(deploy["permissions"]["pages"], "write")
        for job in workflow["jobs"].values():
            for step in job["steps"]:
                if "uses" in step:
                    self.assertRegex(step["uses"], r"@[a-f0-9]{40}$")

    def test_ruleset_plan_requires_both_checks(self):
        rules = json.loads((ROOT / "config/main-ruleset-plan.json").read_text())
        self.assertEqual(rules["bypass_actors"], [])
        required = next(r["parameters"] for r in rules["rules"] if r["type"] == "required_status_checks")
        self.assertTrue(required["strict_required_status_checks_policy"])
        self.assertEqual({r["context"] for r in required["required_status_checks"]},
                         {"Validate scaffold and security", "Mobile WebKit compatibility"})
