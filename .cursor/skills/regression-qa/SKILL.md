---
name: regression-qa
description: >-
  Run Blockout regression quality gates after feature changes. Use when finishing
  a game feature, before opening or updating a PR, when existing behavior may
  have broken, or when the user asks for regression QA, smoke test, or quality
  check. Follows the Project store playbook; never starts pnpm dev.
---

# Blockout 회귀 QA

Canonical playbook (Project store):

`C:\Users\user\AppData\Local\Cursor\AgentStores\cursor_agent_stores\bc-d348c8c2-25c5-4cab-b7ab-8f2d66dc4525\files\workflows\regression-qa.md`

Also linked from that store's `preferences.md`.

## Do

1. Run `pnpm check` (lint + typecheck + test). No `npm`.
2. If check fails, fix before manual smoke.
3. Ask the user to run `pnpm dev` — **do not start the server**.
4. Walk the playbook §3 checklist (audio N/A until shipped).
5. Report auto + manual with Green / Blocked / Deferred.

## Do not

- Start `pnpm dev` / `npm run *`
- Mark work complete while core loop items fail
- Skip updating the playbook when a new user-facing surface ships
