# SPECTRA 0.6.0 distribution

The npm package is `@guimiran/spectra`. The proposed PyPI distribution is
`spectra-sdd`. Both install the `spectra` command and require Node.js
18 or newer. The Python package additionally requires Python 3.9 or newer.
It bundles the same CLI and does not fetch npm packages at runtime.

## Verify before release

```sh
npm run verify
npm pack --dry-run --ignore-scripts
python -m build
```

In separate disposable environments, install the npm tarball and wheel,
then exercise `spectra --version`, `spectra init` and the same existing project
through `spectra status` and `spectra validate`. Avoid installing both
globally on the same PATH because both provide the same command name.

## Publish and install

For future tags, the Release workflow creates the GitHub release and stages
unpublished npm versions. A maintainer approves the staged version with 2FA in
[npm Staged Packages](https://www.npmjs.com/settings/guimiran/staged-packages).
The workflow skips staging if that exact version is already public. To check
or stage an existing tag, run Release manually from the default branch and
enter the tag.
After npm is public, **finalize** publishes the validated `spectra-sdd` wheel
and sdist to PyPI through OIDC Trusted Publishing. See the
[publishing guide](publishing.md) for the one-time publisher setup.
After publication, verify both registries and use either:

```sh
npm install -g @guimiran/spectra@0.6.0
python -m pip install spectra-sdd==0.6.0
```

See the [compatibility notes](../../CHANGELOG.md) before upgrading automation
that parses CLI text.
