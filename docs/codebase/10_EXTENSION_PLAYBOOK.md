# Extension playbook

1. Read [CODEBASE](../../CODEBASE.md), [AGENTS](../../AGENTS.md), current
   [status](../PROJECT_STATUS.md) and the relevant subsystem guide.
2. Verify the live revision and local work. Reproduce the relevant runtime gates.
3. Add financial logic in pure packages. Keep units, assumptions and missing data explicit.
4. Extend schemas and restore fixtures together. Preserve versions, transactions and provenance.
5. Wire the normal app entry point and verify realistic synthetic workflows.
6. Close in cohesive commits with executed evidence and known limitations.

## Lean closure
Read [consumer-first direction](../CONSUMER_FIRST.md). Demonstrate a user
outcome and reuse existing workflows. Update status and executed evidence;
update CODEBASE/area guides only for affected contracts, catalogue for
financial semantics, roadmap only for priority changes. Other documents only
when affected. Run docs:check and git diff --check. No new financial modules
without explicit reprioritization. Verify normal entry, mobile, keyboard,
privacy and offline as relevant; record unexecuted gates.
