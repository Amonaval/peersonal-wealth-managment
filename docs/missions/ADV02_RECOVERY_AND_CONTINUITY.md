# ADV02 — Recovery, household and optional continuity

Status: deferred opportunity; evidence and separate approval required. Read [roadmap](../ROADMAP.md) and
[delivery gates](../harness/DELIVERY_HARNESS.md) . No implementation authorization.

## Trigger
Observed backup/device-change or family collaboration makes local-first insufficient; first validate
existing [SEC02](SEC02_ENCRYPTED_BACKUP.md) backup/recovery and user comprehension.
## Future options
Improve backup/restore discoverability and safe device transition first. Family ownership and financial
continuity: existing ownership, legal/economic/tax distinctions and authorized sharing; test
role-specific scopes and no double count. Optional encrypted cloud backup or sync only upon evidence of
user need and separate privacy/security design, threat model, consent, recovery/key-loss, conflict
semantics, retention/deletion/export and vendor review. Optional OAuth only if required, never mandatory
for local product. No inheritance/legal automation or sharing personal records without approval.
## Acceptance
Synthetic export, clean profile restore, identical canonical results and provenance, wrong
password/malformed backup safe failure, undo/replace explicit; authorized only scope. Test
cross-device/conflict/deletion before any sync. Existing [SECURITY](../SECURITY_PRIVACY_COMPLIANCE.md)
and [deployment](../DEPLOYMENT.md) gates remain. No cloud engineering by implication.
