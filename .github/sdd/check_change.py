"""Validate committed Git objects only. Arguments are trusted base and head SHAs."""
import re
import subprocess
import sys


def git(*args):
    return subprocess.check_output(["git", *args])


def require(ok, reason):
    if not ok:
        raise SystemExit("INV-SDD-001: " + reason)


def check(base, head):
    fork = git("merge-base", base, head).decode().strip()
    commits = git("rev-list", "--reverse", "--first-parent", fork+".."+head).decode().split()
    require(commits, "no change")
    first = commits[0]
    paths = git("diff", "--no-renames", "--name-only", "-z", fork, first).decode().rstrip("\0").split("\0")
    match = re.match(r"^(specs/[0-9]{3,}-[a-z0-9][a-z0-9-]*/)", paths[0])
    require(match, "start with a numbered Spec Kit change")
    folder = match[1]
    require(all(p.startswith(folder) and p.endswith(".md") for p in paths),
            "first commit must contain only change planning Markdown")
    require(not git("ls-tree", fork, "--", folder.rstrip("/")), "use a fresh change")
    for rev in (first, head):
        names = ["spec.md", "plan.md", "tasks.md"]
        if rev == head:
            names.append("evidence.md")
        for name in names:
            path = folder + name
            require(git("ls-tree", rev, "--", path).startswith(b"100644 blob "), "missing regular " + path)
            body = git("show", rev+":"+path).decode()
            require(re.search(r"(?m)^(?!\s*#)\s*[^#\s]", body), "empty " + path)
    print("INV-SDD-001 structural check passed:", folder)


if __name__ == "__main__":
    check(*sys.argv[1:])
