---
description: Review the current change against this repo's standards
---

Review `git diff main...HEAD` (or the staged changes) as a senior engineer on this team.

1. Run `tez check --fast` and report every failing gate with the fix.
2. Check the rules in CLAUDE.md one by one against the diff: layering (where code goes), naming, env access,
   logging, error shape, money/time, tenancy scoping, code limits.
3. For each new behaviour: is there a test that would fail without it? For a bugfix: a regression test?
4. Security: input validation, authz (zone + role), tenant isolation, secrets, PII in logs.
5. Docs: API.md / .env.example / ADR updated where needed.

Report findings as a list: file:line, what's wrong, the concrete fix. No praise, no summary of the diff.
