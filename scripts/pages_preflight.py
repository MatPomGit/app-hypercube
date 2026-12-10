"""Fail-closed, offline-testable publication checks shared by Pages workflow."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

CHECKS = {"Validate scaffold and security", "Mobile WebKit compatibility"}
WORKFLOW = ".github/workflows/quality.yml"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def select_run(runs, repo, sha):
    """Select the newest exact-main push run, never fall back to an older green run."""
    require(bool(re.fullmatch(r"[a-f0-9]{40}", sha)), "Invalid source SHA")
    matching = [r for r in runs if r.get("head_sha") == sha
                and r.get("head_branch") == "main" and r.get("event") == "push"
                and r.get("path") == WORKFLOW
                and r.get("head_repository", {}).get("full_name") == repo]
    require(bool(matching), "No quality run for current main; wait for its CI")
    run = max(matching, key=lambda r: (r.get("created_at", ""), r["id"]))
    require(run.get("status") == "completed" and run.get("conclusion") == "success",
            "Newest quality run for current main is not successful")
    require(type(run["id"]) is int and run["id"] > 0, "Invalid quality run ID")
    return str(run["id"])


def verify_run(run, jobs, repo, sha, run_id):
    require(bool(re.fullmatch(r"[a-f0-9]{40}", sha)), "Invalid source SHA")
    require(bool(re.fullmatch(r"[0-9]+", run_id)), "Invalid quality run ID")
    expected = {"id": int(run_id), "head_sha": sha, "head_branch": "main",
                "event": "push", "status": "completed", "conclusion": "success",
                "path": WORKFLOW}
    require(all(run.get(k) == v for k, v in expected.items()), "Wrong or unsuccessful quality run")
    require(run.get("head_repository", {}).get("full_name") == repo, "Wrong repository")
    for name in CHECKS:
        matched = [j for j in jobs if j.get("name") == name]
        require(len(matched) == 1 and matched[0].get("head_sha") == sha
                and matched[0].get("run_id") == int(run_id)
                and matched[0].get("conclusion") == "success", f"Missing successful check: {name}")


def verify_archive(candidate, rebuilt, sha, digest):
    require(bool(re.fullmatch(r"[a-f0-9]{64}", digest)), "Invalid archive digest")
    for name in ("pages.tar", "pages-evidence.json"):
        a, b = candidate / name, rebuilt / name
        require(a.is_file() and b.is_file() and not a.is_symlink() and not b.is_symlink(),
                "Missing or symlinked candidate file")
        require(a.read_bytes() == b.read_bytes(), f"Candidate mismatch: {name}")
    data = (candidate / "pages.tar").read_bytes()
    require(hashlib.sha256(data).hexdigest() == digest, "Wrong archive digest")
    evidence = json.loads((candidate / "pages-evidence.json").read_text())
    require(evidence.get("source_sha") == sha and evidence.get("tar_sha256") == digest,
            "Wrong evidence identity")


def verify_gates(branch, rules, rulesets, environment, sha, owner):
    require(branch.get("protected") is True and branch.get("commit", {}).get("sha") == sha,
            "Main unprotected or changed")
    by_type = {}
    for rule in rules:
        by_type.setdefault(rule["type"], []).append(rule.get("parameters", {}))
    require({"deletion", "non_fast_forward"} <= set(by_type), "Missing branch protections")
    require(any(p.get("required_approving_review_count", 0) >= 1
                and p.get("dismiss_stale_reviews_on_push") is True
                and p.get("require_last_push_approval") is True
                and p.get("required_review_thread_resolution") is True
                for p in by_type.get("pull_request", [])), "Missing independent review gate")
    require(any(p.get("strict_required_status_checks_policy") is True
                and CHECKS <= {c.get("context") for c in p.get("required_status_checks", [])}
                for p in by_type.get("required_status_checks", [])), "Missing required checks")
    ids = {rule.get("ruleset_id") for rule in rules}
    require(None not in ids and bool(ids), "Ruleset provenance unavailable")
    require(ids == {r.get("id") for r in rulesets}, "Ruleset details incomplete")
    require(all(r.get("enforcement") == "active" and r.get("bypass_actors") == []
                for r in rulesets), "Inactive ruleset or bypass")
    require(environment.get("can_admins_bypass") is False, "Environment admin bypass not disabled")
    require(any(p.get("type") == "required_reviewers"
                and any(x.get("type") == "User" and x.get("reviewer", {}).get("login", "").lower() == owner.lower()
                        for x in p.get("reviewers", []))
                for p in environment.get("protection_rules", [])), "Owner reviewer missing")


def read(path):
    return json.loads(Path(path).read_text())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("select-run", "candidate", "gates"))
    parser.add_argument("--sha", required=True)
    parser.add_argument("--repo", required=True)
    parser.add_argument("--run-id")
    parser.add_argument("--digest")
    parser.add_argument("--evidence-dir", type=Path, required=True)
    parser.add_argument("--candidate", type=Path)
    parser.add_argument("--rebuilt", type=Path, default=Path("build"))
    args = parser.parse_args()
    d = args.evidence_dir
    try:
        if args.mode == "select-run":
            print(select_run(read(d / "runs.json")["workflow_runs"], args.repo, args.sha))
            return
        if args.mode == "candidate":
            require(subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip() == args.sha,
                    "Checkout SHA differs")
            verify_run(read(d / "quality.json"), read(d / "jobs.json")["jobs"],
                       args.repo, args.sha, args.run_id or "")
            verify_archive(args.candidate, args.rebuilt, args.sha, args.digest or "")
        else:
            verify_gates(read(d / "branch.json"), read(d / "rules.json"),
                         read(d / "rulesets.json"), read(d / "environment.json"),
                         args.sha, args.repo.split("/")[0])
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, f"FAIL: Pages preflight: {error}\n")
    print(f"PASS: Pages preflight {args.mode} {args.sha}")


if __name__ == "__main__":
    main()
