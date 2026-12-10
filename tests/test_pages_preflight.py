"""Synthetic API fixtures test the actual deployment preflight, not live settings."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from pages_preflight import CHECKS, WORKFLOW, select_run, verify_archive, verify_gates, verify_run

SHA = "a" * 40
REPO = "MatPomGit/app-hypercube"


class PreflightTests(unittest.TestCase):
    def setUp(self):
        self.run = dict(id=42, head_sha=SHA, head_branch="main", event="push",
                        status="completed", conclusion="success", path=WORKFLOW,
                        head_repository={"full_name": REPO})
        self.jobs = [dict(name=name, head_sha=SHA, run_id=42, conclusion="success") for name in CHECKS]
        self.branch = {"protected": True, "commit": {"sha": SHA}}
        self.rules = [
            {"type": "deletion"}, {"type": "non_fast_forward"},
            {"type": "pull_request", "parameters": {
                "required_approving_review_count": 1, "dismiss_stale_reviews_on_push": True,
                "require_last_push_approval": True, "required_review_thread_resolution": True}},
            {"type": "required_status_checks", "parameters": {
                "strict_required_status_checks_policy": True,
                "required_status_checks": [{"context": n} for n in CHECKS]}}]
        for rule in self.rules:
            rule["ruleset_id"] = 1
        self.rulesets = [{"id": 1, "enforcement": "active", "bypass_actors": []}]
        self.env = {"can_admins_bypass": False, "protection_rules": [
            {"type": "required_reviewers", "reviewers": [
                {"type": "User", "reviewer": {"login": "MatPomGit"}}]}]}

    def test_select_latest_exact_main(self):
        older = dict(self.run, id=41, created_at="2026-12-09T10:00:00Z")
        latest = dict(self.run, id=42, created_at="2026-12-09T11:00:00Z")
        unrelated = [dict(latest, id=99, head_sha="b"*40),
                     dict(latest, id=100, event="pull_request"),
                     dict(latest, id=101, head_repository={"full_name": "other/repo"})]
        self.assertEqual(select_run([older, latest, *unrelated], REPO, SHA), "42")
        for status, conclusion in [("in_progress", None), ("completed", "failure")]:
            with self.assertRaisesRegex(ValueError, "Newest quality run"):
                select_run([older, dict(latest, status=status, conclusion=conclusion)], REPO, SHA)
        with self.assertRaisesRegex(ValueError, "No quality run"):
            select_run(unrelated, REPO, SHA)

    def test_run_identity_and_checks(self):
        verify_run(self.run, self.jobs, REPO, SHA, "42")
        for key, value in [("id", 43), ("head_sha", "b"*40), ("event", "pull_request"),
                           ("head_branch", "other"), ("conclusion", "failure"), ("path", "other.yml"),
                           ("head_repository", {"full_name": "other/repo"})]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                verify_run(dict(self.run, **{key: value}), self.jobs, REPO, SHA, "42")
        with self.assertRaises(ValueError):
            verify_run(self.run, self.jobs[:1], REPO, SHA, "42")
        with self.assertRaises(ValueError):
            verify_run(self.run, [dict(j, conclusion="failure") for j in self.jobs], REPO, SHA, "42")

    def test_archive_mismatch(self):
        with tempfile.TemporaryDirectory() as tmp:
            a, b = Path(tmp)/"candidate", Path(tmp)/"build"
            digest = hashlib.sha256(b"archive").hexdigest()
            for p in (a, b):
                p.mkdir()
                (p/"pages.tar").write_bytes(b"archive")
                (p/"pages-evidence.json").write_text(json.dumps({"source_sha": SHA, "tar_sha256": digest}))
            verify_archive(a, b, SHA, digest)
            for sha, h in [("b"*40, digest), (SHA, "f"*64)]:
                with self.assertRaises(ValueError):
                    verify_archive(a, b, sha, h)
            (a/"pages.tar").write_bytes(b"tampered")
            with self.assertRaises(ValueError):
                verify_archive(a, b, SHA, digest)

    def test_gates_and_bypass(self):
        def verify(branch=None, rules=None, sets=None, env=None):
            verify_gates(self.branch if branch is None else branch,
                         self.rules if rules is None else rules,
                         self.rulesets if sets is None else sets,
                         self.env if env is None else env, SHA, "MatPomGit")
        verify()
        for kwargs in [
            {"branch": dict(self.branch, protected=False)},
            {"rules": []},
            {"rules": self.rules[:-1]},
            {"rules": self.rules[:2]+self.rules[3:]},
            {"sets": []},
            {"sets": [dict(self.rulesets[0], bypass_actors=[{"actor_id": 5}])]},
            {"sets": [dict(self.rulesets[0], enforcement="disabled")]},
            {"env": dict(self.env, can_admins_bypass=True)},
            {"env": dict(self.env, protection_rules=[])}]:
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                verify(**kwargs)
        env = deepcopy(self.env)
        env["protection_rules"][0]["reviewers"][0]["reviewer"]["login"] = "other"
        with self.assertRaises(ValueError):
            verify(env=env)
