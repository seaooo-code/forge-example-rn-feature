# Contributing

By contributing, you agree to follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
and license your contribution under [Apache-2.0](LICENSE). Check
[SUPPORT.md](SUPPORT.md) before opening an issue, and report vulnerabilities
through [SECURITY.md](SECURITY.md).

Use Node.js 22.11 or newer and install dependencies with `npm ci`. Before
opening a pull request, run:

```sh
npm run typecheck
npm test
npm audit --audit-level=high
```

Keep the dependency and output interfaces in `README.md` backward compatible.
A change to `forge.module.json` must be coordinated with the Common example.
