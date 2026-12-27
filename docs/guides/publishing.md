# Publish @guimiran/spectra and spectra-sdd

The [Release workflow](../../.github/workflows/release.yml) separates
validation, npm staging, confirmation of a public npm release, and PyPI
publication. npm uses stage-only Trusted Publishing so a maintainer with 2FA
approves the public npm version. PyPI Trusted Publishing runs only in
**finalize**, after that npm integrity check succeeds.

## One-time npm setup

In the npm package settings for `@guimiran/spectra`, configure a GitHub
Actions trusted publisher with:

- Organization or user: `GuiMiran`
- Repository: `spectra`
- Workflow filename: `release.yml`
- Environment name: leave empty
- Permission: **stage-only** (not publish)

The workflow uses OIDC; it does not use `NPM_TOKEN`. A package maintainer
with 2FA approves staged versions in npm.
See [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/).

## One-time PyPI setup

Create a GitHub Actions environment named `pypi` in `GuiMiran/spectra`.
Restrict its deployment branches to `main`. A required reviewer is
recommended because PyPI publication is immediate.

PyPI already lists `spectra-sdd`. In the project publishing settings at
[https://pypi.org/manage/project/spectra-sdd/settings/publishing/](https://pypi.org/manage/project/spectra-sdd/settings/publishing/),
add a GitHub Actions trusted publisher with:

- Owner: `GuiMiran`
- Repository name: `spectra`
- Workflow name: `release.yml`
- Environment name: `pypi`

The `publish-pypi` job requests `id-token: write` and uses
`pypa/gh-action-pypi-publish`. It does not use a PyPI API token.
PyPI matches the environment claim, so a workflow run that does not use
the `pypi` environment cannot publish.
See [PyPI Trusted Publishers](https://docs.pypi.org/trusted-publishers/).

If the project settings page is unavailable, confirm ownership of
`spectra-sdd` before adding the publisher. Do not create a second project
name.

## Release a version

1. Merge the reviewed PR that sets the version in `package.json` and adds a
   matching `## [x.y.z]` section to `CHANGELOG.md`. `setup.py` reads that
   same version. Do not reuse a published version or promote an older
   version to the current channel.
2. In GitHub, open **Actions → Release → Run workflow**, choose `main`,
   enter the version without the leading `v`, and select **validate**.
   This verifies the repository, installs the exact packed npm tarball in an
   empty directory for a CLI smoke test, and builds the Python wheel and
   sdist. It checks that those distributions contain the APM registry
   snapshot, Agent Farm catalog and `scripts/apm-registry.js`. It does not
   write tags, stage npm, or publish PyPI.
3. Repeat with **stage**. The run validates the selected commit, creates or
   checks its immutable `v` tag, then stages the verified tarball. Versions
   with a prerelease suffix use `next`; stable versions use `latest`.
4. In npm **Staged Packages**, verify the version and review the staged
   tarball against the GitHub run before approval. Approval with 2FA is the
   operation that makes the npm version public.
5. Run **finalize** from `main` with the same version. It reads the tagged
   commit and checks npm integrity against a fresh build of the tarball
   before creating the GitHub Release with the tagged changelog. After that
   confirmation, `publish-pypi` re-checks npm integrity and the Python
   artifact hashes, skips if `spectra-sdd` already has that version, and
   otherwise publishes the validated wheel and sdist through OIDC.

An explicit tag push can also stage, provided the tag points to reviewed
history on `main` and its version matches `package.json`. Tags created by
the workflow do not need to trigger a second workflow. Tag pushes do not
publish PyPI; run **finalize** after npm is public.

## Recover a partial release

- Tag exists and staging failed: rerun the failed jobs of the original run
  to retain its exact commit. A tag pointing at another SHA is a hard stop.
- A staged version exists: inspect it in npm. CI cannot inspect or replace
  staged submissions using its stage-only OIDC identity. Do not blindly
  reject or approve a duplicate.
- npm is public but GitHub has no release: run **finalize**. If integrity
  mismatches, investigate the artifact rather than overriding the check.
- npm and the GitHub Release are public but PyPI is missing the version:
  rerun **finalize**. `publish-pypi` publishes only after the npm integrity
  check.
- PyPI has the version but only the wheel or only the sdist: rerun
  **finalize**. The job uploads the missing distribution and leaves the
  matching file in place.
- PyPI already has both distributions with matching SHA-256 digests: the
  job skips publication. Validate normalizes wheel and sdist timestamps
  from the tagged commit so a later finalize rebuild can be compared.
- PyPI has the version but a filename or hash differs from the tagged
  validate artifacts: stop and investigate. Do not upload a second build
  by hand.
