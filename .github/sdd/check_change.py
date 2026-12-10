"""Validate committed Git objects only. Arguments are trusted base and head SHAs.

CI runs the base branch's copy, so a pull request cannot relax its own rules.
Nothing from the pull request is executed. See docs/guides/sdd-enforcement.md.
"""
import json
import re
import subprocess
import sys

VALIDATE = ".github/workflows/spectra-validate.yml"
EVIDENCE_SOURCE = "spectra-validate.yml"
REQUIREMENT = re.compile(r"(?m)^\s*[-*]\s+\*\*((?:AC|FR|NFR)-?\d+)\*\*:?(.*)$")
TASK = re.compile(r"(?m)^\s*- \[([ xX])\] (T\d+)\b")
TEMPLATE = re.compile(r"\[(FEATURE NAME|NEEDS CLARIFICATION|###-feature-name|DATE|Brief Title)|ACTION REQUIRED:")
# Editing these changes who judges a change, so the author must list them for review.
PROTECTED = re.compile(
    r"^(\.github/|\.claude/|harness/|agents/|skills/|scripts/(verify-repository\.js|sdd-)"
    r"|docs/sdd-change-policy\.md$|SPECTRA-PROMPT\.md$|(.*/)?(AGENTS|CLAUDE|GEMINI)\.md$)")
# Paths a consumer of the package can observe. STRICT ones cannot claim a changelog exemption.
PUBLIC = re.compile(r"^(bin|lib|templates|schemas|layers|skills|agents|python)/|^(SPECTRA-PROMPT\.md|setup\.py|pyproject\.toml)$")
STRICT = re.compile(r"^(bin|schemas|templates)/")
OWNED = ("/.github/", "/.claude/", "/harness/", "/package.json", "/scripts/verify-repository.js",
         "/scripts/sdd-reporter.mjs", "/docs/sdd-change-policy.md", "/specs/", "AGENTS.md", "CLAUDE.md")
# Tripwires per workflow: text that must stay, and text that must not appear.
WORKFLOWS = {
    ".github/workflows/sdd-gate.yml": (
        ["  pull_request_target:\n", "    branches: [main]\n", "edited]", "    name: INV-SDD-001 trusted\n",
         "python3 -I .github/sdd/check_change.py", "python3 -I .github/sdd/ci_evidence.py"],
        r"continue-on-error|\|\| *true|^\s*if:|:\s*write|write-all|^\s*ref:|\b(npm|npx|node)\s|git (checkout|switch)"),
    ".github/workflows/sdd-change.yml": (
        ["  pull_request:\n", "    branches: [main]\n", "edited]", "    name: INV-SDD-001\n",
         'git show "$BASE:', 'python3 -I "$RUNNER_TEMP/check.py" "$BASE" "$HEAD_SHA"'],
        r"continue-on-error|\|\| *true|^\s*if:|:\s*write|write-all"),
    VALIDATE: (
        ["    name: Verify Node contracts\n", "    name: Validate Spectra specs\n", "run: npm run verify\n", "edited]",
         "--test-reporter=./scripts/sdd-reporter.mjs"],
        r"continue-on-error|\|\| *true"),
}
SHA = re.compile(r"[0-9a-f]{40}")
CHECK_NAMES = re.compile(r"INV-SDD-001|Verify Node contracts|Validate Spectra specs")


def git(*args):
    return subprocess.check_output(["git", *args])


def lines(*args):
    return git(*args).decode().split()


def require(ok, reason):
    if not ok:
        raise SystemExit("INV-SDD-001: " + reason)


def is_file(rev, path):
    return bool(re.match(rb"100(644|755) blob ", git("ls-tree", rev, "--", path)))


def text(rev, path):
    return git("show", rev + ":" + path).decode() if is_file(rev, path) else ""


def planning(fork, head, base):
    """Return the change folder after checking history and planning content."""
    commits = lines("rev-list", "--reverse", "--first-parent", head, "^" + fork)
    require(commits, "no change")
    first = commits[0]
    paths = git("diff", "--no-renames", "--name-only", "-z", first + "^1", first).decode().rstrip("\0").split("\0")
    match = re.match(r"^(specs/[0-9]{3,}-[a-z0-9][a-z0-9-]*/)", paths[0])
    require(match, "start with a numbered Spec Kit change")
    folder = match[1]
    require(all(p.startswith(folder) and p.endswith(".md") for p in paths),
            "first commit must contain only change planning Markdown")
    require(not git("ls-tree", fork, "--", folder.rstrip("/")), "use a fresh change")
    built = {first, *lines("rev-list", "--ancestry-path", first + ".." + head)}
    require(set(lines("rev-list", head, "^" + fork, "^" + base)) <= built,
            "some commits are not built on the planning commit")
    for rev in (first, head):
        names = ["spec.md", "plan.md", "tasks.md"] + (["evidence.md"] if rev == head else [])
        for name in names:
            path = folder + name
            require(git("ls-tree", rev, "--", path).startswith(b"100644 blob "), "missing regular " + path)
            body = text(rev, path)
            require(re.search(r"(?m)^(?!\s*#)\s*[^#\s]", body), "empty " + path)
            require(not TEMPLATE.search(body), "leftover template text in " + path)
        declared = REQUIREMENT.findall(text(rev, folder + "spec.md"))
        require(declared, "spec.md declares no requirement (- **AC01**: …)")
        for name, body in declared:
            require(len(body.split()) >= 5, name + " is too short to be tested")
        require(TASK.search(text(rev, folder + "tasks.md")), "tasks.md declares no task (- [ ] T001 …)")
    planned, final = ({r for r, _ in REQUIREMENT.findall(text(v, folder + "spec.md"))} for v in (first, head))
    require(planned <= final, "requirements dropped after planning: " + ", ".join(sorted(planned - final)))
    return folder, first


def trace_rows(rev, folder):
    """Parse the seven-column trace table of evidence.md."""
    rows = []
    for line in text(rev, folder + "evidence.md").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if line.startswith("|") and len(cells) == 7 and re.fullmatch(r"[A-Z]+-?\d+", cells[0]):
            req, inv, task, impl, tests, source, result = cells
            rows.append({
                "requirement": req, "invariant": inv, "task": task, "source": source, "result": result,
                "implementation": re.findall(r"`([^`]+)`", impl),
                "tests": [t.strip().strip("`") for t in tests.split("<br>")],
            })
    return rows


def check_trace(head, first, folder, changed):
    spec, tasks = text(head, folder + "spec.md"), text(head, folder + "tasks.md")
    requirements = {r for r, _ in REQUIREMENT.findall(spec)}
    states = {t: mark != " " for mark, t in TASK.findall(tasks)}
    invariants = {e["id"] for e in json.loads(text(head, "harness/spectra-matrix.json") or '{"entries":[]}')["entries"]}
    for path in ("docs/sdd-change-policy.md", "CONTRIBUTING.md"):
        invariants.update(re.findall(r"\bINV-[A-Z]+-?\d+", text(head, path)))
    rows = trace_rows(head, folder)
    require(rows, "evidence.md has no trace row")
    covered = set()
    for r in rows:
        where = "trace " + r["requirement"] + "/" + r["task"] + ": "
        require(r["requirement"] in requirements, where + "unknown requirement " + r["requirement"])
        require(r["invariant"] in invariants, where + "unknown invariant " + r["invariant"])
        require(r["task"] in states, where + "unknown task " + r["task"])
        for path in r["implementation"]:
            require(path in changed, where + path + " is not part of this change")
            covered.add(path)
        if re.fullmatch(r"PENDING: \S+(\s+\S+){2,}", r["result"]):
            continue
        require(r["result"] == "CI", where + 'result must be CI, or "PENDING: reason"')
        require(r["source"] == EVIDENCE_SOURCE, where + "evidence must be " + EVIDENCE_SOURCE)
        require(states[r["task"]], where + r["task"] + " is not finished in tasks.md")
        require(r["implementation"], where + "names no implementation")
        for ref in r["tests"]:
            path, _, name = ref.partition("::")
            require(path.startswith("test/") and is_file(head, path), where + "missing test " + ref)
            require(name and name in text(head, path), where + "no test named " + ref)
    require(any(r["result"] == "CI" for r in rows), "nothing is verified by CI")
    for name in sorted(requirements - {r["requirement"] for r in rows}):
        require(False, name + " has no trace row")
    plan = text(head, folder + "plan.md") + tasks
    for path in changed:
        own = path.startswith((folder, "test/")) or path == "CHANGELOG.md" or re.match(r"docs/.*\.md$|README[^/]*\.md$", path)
        if path.startswith("docs/sdd-change-policy.md") or not own:
            require(path in covered, path + " is not traced")
            require(path in plan, "plan.md or tasks.md must name " + path)
    early = "".join(text(first, folder + n) for n in ("plan.md", "tasks.md"))
    outside = [p for p in changed if not p.startswith(folder)]
    require(not outside or any(p in early for p in outside), "planning names none of the changed files")


def check_governance(fork, head, folder, changed):
    protected = {p for p, status in changed.items()
                 if PROTECTED.match(p) or (p.startswith("test/") and status == "D")}
    if "package.json" in changed:
        before, after = (json.loads(text(v, "package.json") or "{}").get("scripts") for v in (fork, head))
        if before != after:
            protected.add("package.json")
    section = re.search(r"(?ms)^## Governance changes\n(.*?)(?=^## |\Z)", text(head, folder + "evidence.md"))
    listed = set(re.findall(r"`([^`]+)`", section[1] if section else ""))
    missing = sorted(protected - listed)
    require(not missing, "list under '## Governance changes' in evidence.md: " + ", ".join(missing))
    require(is_file(head, ".github/sdd/check_change.py"), "check_change.py is missing")
    for path, (needed, forbidden) in WORKFLOWS.items():
        body = text(head, path)
        for item in needed:
            require(item in body, path + " must keep: " + item.strip())
        bad = re.search(forbidden, body, re.M)
        require(not bad, path + " must not contain: " + (bad[0].strip() if bad else ""))
    for path in lines("ls-tree", "-r", "--name-only", head, "--", ".github/workflows"):
        require(path in WORKFLOWS or not CHECK_NAMES.search(text(head, path)), path + " reuses a required check name")
    owners = [l.split() for l in text(head, ".github/CODEOWNERS").splitlines() if l.strip() and not l.startswith("#")]
    require(all(len(l) > 1 and l[1].startswith("@") for l in owners), "every CODEOWNERS pattern needs an owner")
    for pattern in OWNED:
        require(any(l[0] == pattern for l in owners), "CODEOWNERS must cover " + pattern)


def sections(body, unique=()):
    found = {}
    for part in re.split(r"(?m)^## ", body)[1:]:
        title, _, content = part.partition("\n")
        name = title.strip().strip("[]").strip()
        require(name not in unique or name not in found,
                "CHANGELOG.md has a duplicate section: " + name)
        found[name] = content
    return found


def entries(section):
    found = [" ".join(e.split()) for e in re.split(r"(?m)^- ", section)[1:]]
    return {entry for entry in found if len(entry.split()) >= 3
            and not re.match(r"(?i)^[*_`\[ ]*(todo|tbd|placeholder|pending)\b", entry)}


def check_changelog(fork, head, folder, changed):
    before, after = text(fork, "CHANGELOG.md"), text(head, "CHANGELOG.md")
    old, new = (json.loads(text(v, "package.json") or "{}").get("version") for v in (fork, head))
    new_sections = sections(after, {"Unreleased", str(new)})
    if old != new:
        require(entries(new_sections.get(str(new), "")),
                "CHANGELOG.md needs a section for " + str(new) + " with substantive release notes")
        return
    public = {p for p in changed if PUBLIC.match(p)}
    if not public:
        return
    added = entries(new_sections.get("Unreleased", "")) - entries(sections(before).get("Unreleased", ""))
    exempt = re.search(r"(?m)^Changelog-Exempt:((?: +\S+){5,}) *$", text(head, folder + "evidence.md"))
    strict = any(STRICT.match(p) for p in public)
    require(added or (exempt and not strict),
            "CHANGELOG.md needs a new Unreleased entry for " + ", ".join(sorted(public)))
    if any(changed[p] == "D" and STRICT.match(p) for p in public):
        require(re.search(r"(?i)remov|migrat|breaking|deprecat", " ".join(added)),
                "CHANGELOG.md must describe the removal or migration")


def check(base, head):
    fork = git("merge-base", base, head).decode().strip()
    folder, first = planning(fork, head, base)
    raw = git("diff", "--no-renames", "--name-status", "-z", fork, head).decode().rstrip("\0").split("\0")
    changed = dict(zip(raw[1::2], raw[0::2]))
    check_governance(fork, head, folder, changed)
    check_trace(head, first, folder, changed)
    check_changelog(fork, head, folder, changed)
    return folder


if __name__ == "__main__":
    print("INV-SDD-001 change check passed:", check(*sys.argv[1:]))
