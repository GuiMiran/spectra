"""Protected offline verifier and GitHub App check adapter for SDD change 703.

Run only from the publisher's independently pinned deployment. Never execute
this file from code proposed by the pull request being evaluated.
"""
import argparse
import hashlib
import json
import os
import pathlib
import re
import subprocess
import tempfile
import time
import urllib.request

CHECK = "INV-SDD-001 independent"
LIMIT = 128 * 1024
REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
SHA = re.compile(r"[0-9a-f]{40}")
IDENT = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:-]{0,127}")


def need(ok, message):
    if not ok:
        raise ValueError(message)


def pairs(items):
    result = {}
    for key, value in items:
        need(key not in result, "duplicate JSON key")
        result[key] = value
    return result


def decode(raw):
    value = json.loads(raw, object_pairs_hook=pairs, parse_constant=lambda _: need(False, "invalid JSON constant"))
    need(type(value) is dict, "expected a JSON object")
    return value


def read(path, limit=LIMIT):
    p = pathlib.Path(path)
    need(p.is_file(), "not a regular input file")
    with p.open("rb") as f:
        raw = f.read(limit + 1)
    need(bool(raw) and len(raw) <= limit, "empty or oversized input")
    return raw


def match(regex, value):
    return isinstance(value, str) and bool(regex.fullmatch(value))


def load_policy(path):
    raw = read(path)
    p = decode(raw)
    need(set(p) == {"repo", "appId", "verifierRevision", "maxAgeSeconds", "publicKey",
                    "required", "exemptions"}, "unknown or incomplete policy")
    need(match(REPO, p["repo"]) and ".." not in p["repo"] and match(SHA, p["verifierRevision"]),
         "invalid repository or verifier revision")
    need(type(p["appId"]) is int and p["appId"] > 0, "invalid App ID")
    need(type(p["maxAgeSeconds"]) is int and 1 <= p["maxAgeSeconds"] <= 3600, "invalid receipt lifetime")
    key = p["publicKey"]
    # Fixed RFC 8410 SubjectPublicKeyInfo prefix and 32-byte Ed25519 public key.
    # This rejects other key types instead of trusting an algorithm field in the receipt.
    import base64
    marker = re.fullmatch(r"-----BEGIN PUBLIC KEY-----\n([A-Za-z0-9+/=]+)\n-----END PUBLIC KEY-----\n?", key) if isinstance(key, str) else None
    need(marker is not None, "invalid public key")
    der = base64.b64decode(marker[1], validate=True)
    need(len(der) == 44 and der.startswith(bytes.fromhex("302a300506032b6570032100")), "Ed25519 public key required")
    req, exempt = p["required"], p["exemptions"]
    need(type(req) is list and type(exempt) is dict and 0 < len(req) + len(exempt) <= 500, "invalid inventory")
    need(all(match(IDENT, x) for x in req) and len(set(req)) == len(req), "invalid required IDs")
    need(not set(req) & exempt.keys(), "mandatory check cannot be exempt")
    need(all(match(IDENT, x) and type(y) is str and 8 <= len(y.strip()) <= 250
             for x, y in exempt.items()), "invalid exemption")
    return {**p, "digest": hashlib.sha256(raw).hexdigest()}


def context(pr, p, number):
    need(type(number) is int and number > 0 and pr.get("number") == number and pr.get("state") == "open",
         "PR is not the expected open PR")
    base, head = pr["base"], pr["head"]
    need(base["repo"]["full_name"].lower() == p["repo"].lower() and base["ref"] == "main",
         "unexpected target repository or branch")
    need(match(SHA, base["sha"]) and match(SHA, head["sha"]), "invalid live repository revisions")
    # GitHub's test merge of exactly this base and head; None until it exists or when they conflict.
    merge = pr.get("merge_commit_sha")
    if pr.get("mergeable") is False or not match(SHA, merge):
        merge = None
    return (base["sha"], head["sha"], merge)


def verify_signature(raw, sig, key):
    need(len(sig) == 64, "invalid detached signature size")
    with tempfile.TemporaryDirectory(prefix="sdd-receipt-") as tmp:
        d = pathlib.Path(tmp)
        for name, value in (("msg", raw), ("sig", sig), ("pub", key.encode("ascii"))):
            (d / name).write_bytes(value)
        verified = subprocess.run(
            ["openssl", "pkeyutl", "-verify", "-pubin", "-inkey", str(d / "pub"), "-rawin",
             "-in", str(d / "msg"), "-sigfile", str(d / "sig")],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=5, check=False,
        )
        need(verified.returncode == 0, "signature verification failed")


def decide(pr, p, number, receipt, signature, now):
    base, head, merge = context(pr, p, number)
    result = {"repo": p["repo"], "pr": number, "base": base, "head": head, "merge": merge}
    if receipt is None and signature is None:
        return {**result, "verdict": "PENDING", "reason": "No independent receipt"}
    if merge is None:
        return {**result, "verdict": "PENDING", "reason": "GitHub has no test merge for this base and head"}
    try:
        need(receipt is not None and signature is not None, "incomplete signed receipt")
        raw = read(receipt)
        verify_signature(raw, read(signature, 64), p["publicKey"])
        r = decode(raw)
        fields = {"schemaVersion", "repo", "pr", "base", "head", "merge", "verifierRevision", "policyDigest",
                  "issuedAt", "runId", "results"}
        need(set(r) == fields and type(r["schemaVersion"]) is int and r["schemaVersion"] == 2, "unknown receipt schema")
        need(type(r["pr"]) is int and all(r[k] == v for k, v in result.items()), "receipt context differs")
        need(r["verifierRevision"] == p["verifierRevision"] and r["policyDigest"] == p["digest"],
             "receipt not issued under the configured policy")
        need(match(IDENT, r["runId"]) and type(r["issuedAt"]) is int and
             0 <= now - r["issuedAt"] <= p["maxAgeSeconds"], "receipt not current")
        need(type(r["results"]) is list and len(r["results"]) <= 500, "invalid result inventory")
        required, exemptions = set(p["required"]), p["exemptions"]
        expected = required | exemptions.keys()
        seen = {}
        for row in r["results"]:
            need(type(row) is dict and match(IDENT, row.get("id")), "invalid result")
            k, val = row["id"], row.get("verdict")
            need(k in expected and k not in seen, "unexpected or repeated result")
            if val == "EXEMPT":
                need(set(row) == {"id", "verdict", "reason"} and k in exemptions and
                     row["reason"] == exemptions[k], "exemption not authorized")
            else:
                need(set(row) == {"id", "verdict"} and k in required and val in ("PASS", "FAIL"),
                     "unexpected verdict or applicability")
            seen[k] = val
        result.update(runId=r["runId"], receiptSha256=hashlib.sha256(raw).hexdigest())
        if "FAIL" in seen.values():
            return {**result, "verdict": "FAIL", "reason": "An independent requirement failed"}
        if seen.keys() != expected:
            return {**result, "verdict": "PENDING", "reason": "Independent inventory incomplete"}
        if not required:
            return {**result, "verdict": "EXEMPT", "reason": "Policy marks all checks inapplicable"}
        return {**result, "verdict": "PASS", "reason": "Independent inventory verified"}
    except (ValueError, OSError, subprocess.SubprocessError, RecursionError):
        return {**result, "verdict": "FAIL", "reason": "Independent receipt invalid or not verifiable"}


def publish(api, p, number, receipt, signature, now):
    need(type(number) is int and number > 0, "invalid pull request number")
    path = "/repos/" + p["repo"] + f"/pulls/{number}"
    r = decide(api("GET", path), p, number, receipt, signature, now)
    need(context(api("GET", path), p, number) == (r["base"], r["head"], r["merge"]), "PR changed during verification")
    conclusion = {"PASS": "success", "FAIL": "failure", "PENDING": "action_required", "EXEMPT": "action_required"}[r["verdict"]]
    payload = {"name": CHECK, "head_sha": r["head"], "status": "completed", "conclusion": conclusion,
               "external_id": f"703:{number}:{r['base']}:{r['head']}:{r['merge']}:{p['digest']}",
               "output": {"title": "SDD evidence: " + r["verdict"],
                          "summary": r["reason"] + f"\n\nPR #{number}; base `{r['base']}`; head `{r['head']}`; "
                                     f"tested merge `{r['merge']}`."}}
    published = api("POST", "/repos/" + p["repo"] + "/check-runs", payload)
    need(published.get("app", {}).get("id") == p["appId"] and published.get("head_sha") == r["head"] and
         published.get("conclusion") == conclusion and published.get("name") == CHECK and
         type(published.get("id")) is int, "GitHub did not confirm the expected App check")
    return {**r, "checkId": published["id"]}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def github_api(token):
    opener = urllib.request.build_opener(NoRedirect())
    def call(method, path, body=None):
        request = urllib.request.Request("https://api.github.com" + path, method=method,
            headers={"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json",
                     "Content-Type": "application/json", "User-Agent": "spectra-sdd-gate"},
            data=json.dumps(body).encode() if body is not None else None)
        with opener.open(request, timeout=15) as response:
            data = response.read(1024 * 1024 + 1)
        need(len(data) <= 1024 * 1024, "oversized GitHub API reply")
        return decode(data)
    return call


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--policy", required=True, help="Protected controller policy outside the PR checkout")
    parser.add_argument("--pr", required=True, type=int)
    parser.add_argument("--receipt")
    parser.add_argument("--signature")
    parser.add_argument("--publish", action="store_true", help="Explicitly opt in to posting the check")
    args = parser.parse_args()
    try:
        p = load_policy(args.policy)
        token = os.environ.get("SPECTRA_GATE_APP_TOKEN", "")
        need(token and "\n" not in token and "\r" not in token, "GitHub App installation token is missing or invalid")
        api = github_api(token)
        number = args.pr
        need(number > 0, "invalid pull request number")
        rest = (p, number, args.receipt, args.signature, int(time.time()))
        r = publish(api, *rest) if args.publish else decide(api("GET", f"/repos/{p['repo']}/pulls/{number}"), *rest)
        print(json.dumps(r))
        return 0 if r["verdict"] == "PASS" else 1
    except (ValueError, KeyError, TypeError, OSError, RecursionError):
        parser.exit(2, "Trusted gate stopped without confirming a check; verify protected inputs and API access.\n")


if __name__ == "__main__":
    raise SystemExit(main())
