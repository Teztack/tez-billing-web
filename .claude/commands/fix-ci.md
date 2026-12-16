---
description: Make the failing CI gates pass
---

1. Run `tez check --full` (or `tez check --only <gate>` for the failing gate named in CI).
2. For each failing gate, read its output and fix the cause — never lower a threshold, skip a test, add `.skip`,
   or disable a lint rule to get green. If a threshold is genuinely wrong, stop and propose an ADR instead.
3. Re-run the gate until it passes, then `tez check --fast` once more.
4. Summarise: gate → cause → fix.
