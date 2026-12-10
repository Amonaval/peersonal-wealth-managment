# Extension playbook

1. Read [CODEBASE](../../CODEBASE.md), [AGENTS](../../AGENTS.md), current
   [status](../PROJECT_STATUS.md) and the relevant subsystem guide.
2. Verify the live revision and local work. Reproduce the relevant runtime gates.
3. Add financial logic in pure packages. Keep units, assumptions and missing data explicit.
4. Extend schemas and restore fixtures together. Preserve versions, transactions and provenance.
5. Wire the normal app entry point and verify realistic synthetic workflows.
6. Close in cohesive commits with executed evidence and known limitations.

## Knowledge-sync closure checklist

- [ ] Review [CODEBASE](../../CODEBASE.md) navigation and affected area guides.
- [ ] Review [architecture](../ARCHITECTURE.md), [domain](../DOMAIN_MODEL.md),
      [calculations](../CALCULATION_CATALOGUE.md) and [decisions](../DECISIONS.md).
- [ ] Review [status](../PROJECT_STATUS.md), [roadmap](../ROADMAP.md) and
      [mission records](../missions).
- [ ] Review [user guide](../USER_GUIDE.md), [release notes](../RELEASE_NOTES.md)
      and [What's New](../../apps/web/src/App.tsx).
- [ ] Review affected tests and [examples](../examples).
- [ ] Run pnpm docs:check and git diff --check. Record executed and deferred gates.

Update affected docs only. Keep historical evidence and rationale. Follow the
[roadmap](../ROADMAP.md) when opening M07 or later.
