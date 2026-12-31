# Forge React Native Feature example

This repository is a public, reproducible React Native Feature module for
[Forge](https://github.com/seaooo-code/forge-server). It uses only packages
from the public npm registry and builds with a standard Docker installation.

The bundle registers the React Native component `ForgeFeatureExample`. Its
Forge artifact requires the `commonApi` capability at level `1` and uses the
runtime version `rn-0.85.3`.

## Dependency interface

Before invoking Metro, the build reads the Common dependency that Forge injects
at this path for each selected platform:

```text
.forge/deps/common/rn-0.85.3/<platform>/common.json
```

The build stops when the dependency is missing, has another runtime version, or
provides a `commonApi` level below `1`. A successful build copies the validated
manifest into the Feature artifact, making the selected Common build visible in
the delivered output. The selected output directory is replaced on every build
so stale platform artifacts cannot leak into a later single-platform build.
`forge.module.json` is the source of truth for the component name, runtime, and
required capabilities.

```text
dist/
  forge.json
  android/
    common.json
    index.android.bundle
  ios/
    common.json
    index.ios.bundle
```

## Build locally

Node.js 22.11 or newer is required. Build the Common example first, then place
its dependency manifest where Forge would inject it. For an iOS-only build:

```sh
git clone https://github.com/seaooo-code/forge-example-rn-common.git ../forge-example-rn-common
(cd ../forge-example-rn-common && npm ci && npm run build -- --platform ios)

npm ci
mkdir -p .forge/deps/common/rn-0.85.3/ios
cp ../forge-example-rn-common/dist/ios/common.json \
  .forge/deps/common/rn-0.85.3/ios/common.json
npm run typecheck
npm test
npm run build -- --platform ios
```

The test suite creates isolated dependency fixtures and does not require a
checkout of the Common repository.

Build the same artifact through Docker after preparing `.forge/deps`:

```sh
docker build \
  --build-arg FORGE_BUILD_ID=local \
  --build-arg FORGE_MODULE_ID=forge-example-rn-feature \
  --build-arg FORGE_PLATFORMS=ios \
  --output type=local,dest=./docker-output \
  .
```

## Configure in Forge

Create a Feature module with these settings:

| Setting | Value |
| --- | --- |
| Repository | `https://github.com/seaooo-code/forge-example-rn-feature.git` |
| Module type | Feature |
| Common module | The published `forge-example-rn-common` module |
| Build method | Docker |
| Dockerfile | `Dockerfile` |
| Build context | `.` |

Publish a Common build for `rn-0.85.3` before building this module. Forge makes
the Common artifact available under `.forge/deps`, and the repository's build
script verifies it before producing the Feature bundle.

## Scope

The example exercises real React Native bundling and Forge's artifact, runtime,
capability, and dependency-injection contracts. Both example bundles are
self-contained: they do not deduplicate React Native modules at the JavaScript
module-loader level. Production hosts that need shared JavaScript modules can
replace the bundling implementation while keeping the Forge artifact interface.

## Related repositories

| Repository | Role |
| --- | --- |
| [forge-server](https://github.com/seaooo-code/forge-server) | API, workers, build and delivery protocol |
| [forge-console](https://github.com/seaooo-code/forge-console) | Web console and public deployment guide |
| [forge-example-rn-common](https://github.com/seaooo-code/forge-example-rn-common) | Common artifact injected into this Feature build |
| [forge-example-rn-client](https://github.com/seaooo-code/forge-example-rn-client) | Android and iOS reference client that runs this Feature |

## License

Apache-2.0. Contributions are covered by [CONTRIBUTING.md](CONTRIBUTING.md),
community behavior by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), support by
[SUPPORT.md](SUPPORT.md), and private vulnerability reports by
[SECURITY.md](SECURITY.md).
