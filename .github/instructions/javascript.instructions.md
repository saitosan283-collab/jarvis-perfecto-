---
description: 'Guidelines for JavaScript and Node.js code in this repository'
applyTo: '**/*.js, **/*.mjs, **/*.cjs'
---

# JavaScript Guidelines

Adapted from [awesome-copilot's Node.js and JavaScript instructions](https://github.com/github/awesome-copilot/blob/main/instructions/nodejs-javascript-vitest.instructions.md) for this repository's existing runtime and test setup. See `.github/awesome-copilot/README.md` for attribution and license.

## Coding
- Follow the conventions of the file being changed; this repository uses browser JavaScript and Cloudflare Worker modules.
- Prefer built-in browser and Node.js APIs and existing helpers. Do not add dependencies unless the task requires them.
- Use `async`/`await` for asynchronous code, descriptive names, and the simplest maintainable implementation.
- Avoid comments unless they clarify non-obvious behavior. Keep user-facing text in the language already used by the surrounding feature.
- Preserve error visibility; do not silently swallow failures or return success-shaped fallbacks.

## Testing
- Use the repository's existing Node.js built-in test runner (`node:test`), not Vitest or Jest unless the project adopts one explicitly.
- Add focused tests for behavior changes and edge cases. Follow the patterns in `worker.test.mjs`.
- Run the narrowest relevant test command, for example `node --test worker.test.mjs` for Worker API behavior.

## Documentation
- Update directly related documentation when a change alters user-facing behavior or project setup.
