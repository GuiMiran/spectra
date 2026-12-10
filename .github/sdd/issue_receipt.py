"""Protected issuer of signed INV-SDD-001 receipts (change 703: AC16, AC18, AC19).

Deploy on a protected runner from a clean checkout of the policy's
verifierRevision; never run it from a candidate checkout. It evaluates a fixed
inventory for GitHub's test merge of one pull request and signs the receipt
that .github/sdd/trusted_gate.py verifies. See docs/guides/sdd-commissioning.md.

Inventory:
  MERGE       the test merge commit's parents are exactly (base, head)
  SDD-CHANGE  this pinned check_change.py accepts (base, head); reads Git objects only
  SUITE       exit status of an operator-isolated runner over the test-merge tree

MERGE and SDD-CHANGE never execute candidate code, and a policy must require
both, so candidate tests or reports can never authorize a PASS alone. SUITE is
run only through --suite-cmd, a command the operator isolates (container or
separate account with no access to the key). Without it SUITE is not reported
and the adapter keeps the inventory PENDING. Candidate result files are never read.
"""
import argparse
import importlib.util
import io
import json
import os
import pathlib
import stat
import subprocess
import sys
import tarfile
import tempfile
import time

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("trusted_gate", HERE / "trusted_gate.py")
gate = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gate)
need = gate.need

PROTECTED = ("MERGE", "SDD-CHANGE")
INVENTORY = ("MERGE", "SDD-CHANGE", "SUITE")
SUITE_TIMEOUT = 1800


def run(argv, cwd, **kwargs):
    return subprocess.run(argv, cwd=cwd, capture_output=True, check=False, **kwargs)


def pinned_checkout(policy):
    """Return the verifier checkout root after proving it is the policy's clean revision."""
    top = run(["git", "rev-parse", "--show-toplevel"], HERE)
    need(top.returncode == 0, "the issuer must run from a Git checkout of the verifier revision")
    root = pathlib.Path(top.stdout.decode().strip()).resolve()
    rev = run(["git", "rev-parse", "HEAD"], root).stdout.decode().strip()
    dirty = run(["git", "status", "--porcelain", "--untracked-files=no"], root).stdout.strip()
    need(rev == policy["verifierRevision"] and not dirty, "verifier revision differs from the policy or has local changes")
    return root


def within(path, root):
    try:
        path.relative_to(root)
        return True
    except ValueError:
        return False


def check_key(key, roots):
    path = pathlib.Path(key).resolve()
    need(path.is_file(), "signing key must be a regular file")
    mode = path.stat().st_mode
    need(stat.S_ISREG(mode) and mode & 0o077 == 0, "signing key must be readable only by its owner (mode 0600)")
    need(not any(within(path, root) for root in roots), "signing key must lie outside the verifier and candidate trees")
    return path


def merge_check(repo, base, head, merge):
    found = run(["git", "rev-list", "--parents", "-n", "1", merge + "^{commit}"], repo)
    parents = found.stdout.decode().split()[1:] if found.returncode == 0 else None
    return "PASS" if parents == [base, head] else "FAIL"


def sdd_change(repo, base, head):
    found = run([sys.executable, "-I", str(HERE / "check_change.py"), base, head], repo, timeout=300)
    return "PASS" if found.returncode == 0 else "FAIL"


def suite(repo, merge, command):
    archive = run(["git", "archive", "--format=tar", merge], repo)
    need(archive.returncode == 0, "cannot read the test merge tree")
    with tempfile.TemporaryDirectory(prefix="sdd-suite-") as tree:
        with tarfile.open(fileobj=io.BytesIO(archive.stdout)) as tar:
            tar.extractall(tree, filter="data")
        argv = [part.replace("{tree}", tree) for part in command]
        # Minimal environment: no tokens, key paths or issuer configuration reach the suite.
        env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": tree, "LANG": "C.UTF-8"}
        try:
            found = subprocess.run(argv, cwd=tree, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                                   stderr=subprocess.DEVNULL, timeout=SUITE_TIMEOUT, check=False)
        except subprocess.TimeoutExpired:
            return "FAIL"
        return "PASS" if found.returncode == 0 else "FAIL"


def sign(raw, key):
    with tempfile.TemporaryDirectory(prefix="sdd-sign-") as tmp:
        msg, sig = pathlib.Path(tmp, "msg"), pathlib.Path(tmp, "sig")
        msg.write_bytes(raw)
        done = subprocess.run(["openssl", "pkeyutl", "-sign", "-rawin", "-inkey", str(key), "-in", str(msg), "-out", str(sig)],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10, check=False)
        need(done.returncode == 0 and sig.is_file(), "signing failed")
        signature = sig.read_bytes()
    need(len(signature) == 64, "signing key must be Ed25519")
    return signature


def issue(args):
    policy = gate.load_policy(args.policy)
    required = policy["required"]
    need(set(PROTECTED) <= set(required), "policy must require MERGE and SDD-CHANGE")
    need(set(required) <= set(INVENTORY), "policy requires a check this issuer does not run")
    root = pinned_checkout(policy)
    repo = pathlib.Path(args.repo_dir).resolve()
    key = check_key(args.key, (root, repo))
    command = json.loads(args.suite_cmd) if args.suite_cmd else None
    need(command is None or (type(command) is list and command and all(type(x) is str and x for x in command)),
         "--suite-cmd must be a JSON array of strings")
    pr = gate.decode(gate.read(args.pr_json))
    need(gate.match(gate.IDENT, args.run_id), "invalid run ID")
    number = pr.get("number")
    base, head, merge = gate.context(pr, policy, number)
    need(merge is not None, "GitHub has no test merge for this base and head; nothing issued")
    verdicts = {"MERGE": merge_check(repo, base, head, merge)}
    verdicts["SDD-CHANGE"] = sdd_change(repo, base, head)
    if "SUITE" in required and command is not None:
        verdicts["SUITE"] = suite(repo, merge, command)
    results = [{"id": k, "verdict": verdicts[k]} for k in INVENTORY if k in verdicts and k in required]
    results += [{"id": k, "verdict": "EXEMPT", "reason": v} for k, v in sorted(policy["exemptions"].items())]
    receipt = {"schemaVersion": 2, "repo": policy["repo"], "pr": number, "base": base, "head": head, "merge": merge,
               "verifierRevision": policy["verifierRevision"], "policyDigest": policy["digest"],
               "issuedAt": int(time.time()), "runId": args.run_id, "results": results}
    raw = json.dumps(receipt, sort_keys=True).encode()
    signature = sign(raw, key)
    out = pathlib.Path(args.out)
    out.mkdir(mode=0o700, parents=True, exist_ok=True)
    (out / "receipt.json").write_bytes(raw)
    (out / "receipt.sig").write_bytes(signature)
    return {"pr": number, "base": base, "head": head, "merge": merge, "results": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--policy", required=True, help="Protected controller policy (same file as trusted_gate.py)")
    parser.add_argument("--key", required=True, help="Ed25519 private key, mode 0600, outside both trees")
    parser.add_argument("--repo-dir", required=True, help="Git directory holding the base, head and test merge objects")
    parser.add_argument("--pr-json", required=True, help="Fresh GitHub PR snapshot read by the controller")
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--suite-cmd", help="JSON argv of the isolated suite runner; {tree} is the test-merge tree")
    args = parser.parse_args()
    try:
        print(json.dumps(issue(args)))
        return 0
    except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError, tarfile.TarError, RecursionError) as error:
        parser.exit(2, "Issuer stopped without issuing a receipt: " + str(error) + "\n")


if __name__ == "__main__":
    raise SystemExit(main())
