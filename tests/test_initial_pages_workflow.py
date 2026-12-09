"""The narrowly authorized initial deployment cannot publish changed content."""
from pathlib import Path
import unittest
import yaml

ROOT = Path(__file__).resolve().parents[1]

class InitialPagesTests(unittest.TestCase):
    def test_digest_scoped_workflow(self):
        workflow = yaml.load((ROOT / ".github/workflows/pages-initial.yml").read_text(), Loader=yaml.BaseLoader)
        self.assertEqual(set(workflow["on"]), {"workflow_run"})
        self.assertEqual(workflow["on"]["workflow_run"]["branches"], ["main"])
        self.assertEqual(workflow["permissions"], {})
        self.assertEqual(workflow["env"]["APPROVED_DIGEST"], "68dd7ac08fc1c0ad4078c0df0c5c0b77ce98a4912c8ccd2642948ae669705dec")
        prepare = workflow["jobs"]["prepare"]
        self.assertIn("event == 'push'", prepare["if"])
        self.assertIn("conclusion == 'success'", prepare["if"])
        self.assertIn("head_repository.full_name == github.repository", prepare["if"])
        self.assertNotIn("pages", prepare["permissions"])
        deploy = workflow["jobs"]["deploy"]
        self.assertEqual(deploy["needs"], "prepare")
        self.assertIn("needs.prepare.outputs.publish == 'true'", deploy["if"])
        self.assertEqual(deploy["environment"]["name"], "github-pages")
        self.assertEqual(deploy["permissions"]["pages"], "write")
        for job in workflow["jobs"].values():
            for step in job["steps"]:
                if "uses" in step:
                    self.assertRegex(step["uses"], r"@[a-f0-9]{40}$")
