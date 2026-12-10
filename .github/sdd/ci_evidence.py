"""Accept only CI results bound to this exact commit, workflow run and attempt.

Usage: ci_evidence.py OWNER/REPO BASE HEAD DIR
DIR holds run.json and jobs.json (GitHub API) and evidence.json (run artifact).
Prints the verified record. The artifact is produced by pull request code, so
identity comes from the API and the artifact must agree with it.
"""
import importlib.util
import json
import pathlib
import subprocess
import sys

spec = importlib.util.spec_from_file_location("check_change", pathlib.Path(__file__).with_name("check_change.py"))
change = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(change)
require = change.require
JOBS = ("Verify Node contracts", "Validate Spectra specs")


def load(folder, name):
    path = pathlib.Path(folder) / name
    require(path.is_file() and path.stat().st_size, "missing " + name)
    try:
        value = json.loads(path.read_text())
    except ValueError:
        value = None
    require(isinstance(value, dict), "malformed " + name)
    return value


def verify(repo, base, head, folder):
    run, jobs, evidence = (load(folder, n + ".json") for n in ("run", "jobs", "evidence"))
    require(run.get("repository", {}).get("full_name") == repo, "run belongs to another repository")
    require(run.get("path") == change.VALIDATE and run.get("event") == "pull_request", "run is from another workflow")
    require(run.get("head_sha") == head, "run belongs to another commit")
    require(run.get("status") == "completed" and run.get("conclusion") == "success", "CI run did not succeed")
    attempt = None
    for name in JOBS:
        job = next((j for j in jobs.get("jobs", []) if j.get("name") == name), {})
        require(job.get("run_id") == run["id"] and job.get("head_sha") == head
                and job.get("conclusion") == "success", "required job did not succeed: " + name)
        # Re-running only failed jobs keeps the successful job's earlier attempt.
        attempt = attempt or job.get("run_attempt")
    require(evidence.get("schemaVersion") == 1, "unknown evidence schema")
    require(evidence.get("headSha") == head, "evidence belongs to another commit")
    # The run tested a merge of (base, head). A run from before a retarget tested another base.
    merge = evidence.get("mergeSha")
    require(isinstance(merge, str) and change.SHA.fullmatch(merge) is not None, "evidence names no tested merge commit")
    found = subprocess.run(["git", "rev-list", "--parents", "-n", "1", merge + "^{commit}"],
                           capture_output=True, check=False)
    parents = found.stdout.decode().split()[1:] if found.returncode == 0 else None
    require(parents == [base, head], "tested merge commit is not a merge of this base and head (stale or foreign evidence)")
    require((str(evidence.get("runId")), str(evidence.get("runAttempt"))) == (str(run["id"]), str(attempt)),
            "evidence belongs to another run or attempt")
    results = evidence.get("results")
    require(isinstance(results, list) and results and all(isinstance(r, dict) for r in results), "evidence has no results")
    failed = [str(r.get("name")) for r in results if r.get("status") not in ("pass", "skip", "todo")]
    require(not failed, "tests failed: " + ", ".join(failed[:5]))
    seen = {}
    for r in results:
        seen.setdefault((r.get("file"), r.get("name")), set()).add(r.get("status"))
    fork = change.git("merge-base", base, head).decode().strip()
    folder_name, _ = change.planning(fork, head, base)
    trace = []
    for row in change.trace_rows(head, folder_name):
        if row["result"] != "CI":
            trace.append({**row, "result": "pending", "reason": row["result"]})
            continue
        for ref in row["tests"]:
            path, _, name = ref.partition("::")
            require(seen.get((path, name)) == {"pass"}, "traced test did not pass in CI: " + ref)
        trace.append({**row, "result": "pass"})
    verdict = "PENDING" if any(row["result"] == "pending" for row in trace) else "PASS"
    return {"schemaVersion": 1, "verdict": verdict, "repository": repo, "headSha": head, "baseSha": base,
            "mergeSha": merge, "change": folder_name, "workflow": run["path"], "runId": run["id"], "runAttempt": attempt,
            "runUrl": run.get("html_url"), "tests": len(results), "trace": trace}


if __name__ == "__main__":
    print(json.dumps(verify(*sys.argv[1:]), indent=2))
