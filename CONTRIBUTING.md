# Contributing

Use Node.js 22.11 or newer and install dependencies with `npm ci`. Before
opening a pull request, run:

```sh
npm run typecheck
npm test
npm audit --audit-level=high
```

Keep the dependency and output interfaces in `README.md` backward compatible.
A change to `forge.module.json` must be coordinated with the Common example.
