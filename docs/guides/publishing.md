# Publish @guimiran/spectra

The [Release workflow](../../.github/workflows/release.yml) separates
validation, npm staging, and confirmation of a public release.

## One-time npm setup

In the npm package settings, configure a GitHub Actions trusted publisher for
`GuiMiran/spectra`, workflow filename `release.yml`, with **stage-only**
permission and no environment name. The workflow uses OIDC; it does not use
`NPM_TOKEN`. A package maintainer with 2FA approves staged versions in npm.
See [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/).

## Release a version

1. Merge the reviewed PR that sets the version in `package.json` and adds a
   matching `## [x.y.z]` section to `CHANGELOG.md`. Do not reuse a published
   version or promote an older version to the current channel.
2. In GitHub, open **Actions → Release → Run workflow**, choose `main`,
   enter the version without the leading `v`, and select **validate**.
   This verifies the repository and installs the exact packed tarball in an
   empty directory for a CLI smoke test. It does not write tags or stage npm.
3. Repeat with **stage**. The run validates the selected commit, creates or
   checks its immutable `v` tag, then stages the verified tarball. Versions
   with a prerelease suffix use `next`; stable versions use `latest`.
4. In npm **Staged Packages**, verify the version and review the staged
   tarball against the GitHub run before approval. Approval with 2FA is the
   operation that makes the version public.
5. Run **finalize** from `main` with the same version. It reads the tagged
   commit and checks npm integrity against a fresh build of the tarball
   before creating the GitHub Release with the tagged changelog.

An explicit tag push can also stage, provided the tag points to reviewed
history on `main` and its version matches `package.json`. Tags created by
the workflow do not need to trigger a second workflow.

## Recover a partial release

- Tag exists and staging failed: rerun the failed jobs of the original run
  to retain its exact commit. A tag pointing at another SHA is a hard stop.
- A staged version exists: inspect it in npm. CI cannot inspect or replace
  staged submissions using its stage-only OIDC identity. Do not blindly
  reject or approve a duplicate.
- npm is public but GitHub has no release: run **finalize**. If integrity
  mismatches, investigate the artifact rather than overriding the check.
