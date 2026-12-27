# Consulting method tests

These tests hold each consulting method script in
`.specify/references/consulting/skills/*/scripts/` to the figures its worked
example states. They also check the shared helpers in
`.specify/references/consulting/lib/`. Scripts load from the source and run from
the packaged copy in `plugins/eai-gofer/`, so the shipped files are tested too.

The methods and these tests come from the Enterprise AI plugin repository
(`eai-support/eai-plugin-mcp`, `plugin-build/test/`), at commit `70e20dc`. Keep
the method files byte-identical to the plugin. When the plugin changes a method,
copy its folder and its test here.

Differences from the plugin's tests:

- Each file imports `test` from Vitest, not `node:test`.
- `helpers/methods.mjs` points at this repository's paths.
- The three checks that read the plugin's eval cases are left out, because the
  eval cases stay in the plugin.
- `workbook-writer.test.mjs` is the workbook writer check from the plugin's
  `method-standard.test.mjs`. The rest of that file is enforced by
  `scripts/verify-consultant-toolkit.mjs`.
