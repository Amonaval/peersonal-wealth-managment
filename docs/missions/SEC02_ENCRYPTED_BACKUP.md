# SEC02 — Encrypted backup and recovery

## Implementation
Separate binary .swadhan format v1 wraps the complete checksummed JSON backup. Web Crypto PBKDF2-HMAC-SHA-256 (600,000 iterations), AES-256-GCM with independent random salt (16 bytes) and IV (12 bytes), authenticated fixed header, 128-bit tag, bounded 50 MiB plaintext; no persisted passphrase or key. Existing plaintext import/export and DB schema unchanged. Decrypt, validate with standard backup inspector, explicit replace confirmation, stale restore baseline and atomic restore. No password reset. Minor D01E static review fixes: unused import and invalid expense total rejection.

## Format contract
Bytes 0–6 ASCII SWADHAN; byte 7 version 1; bytes 8–23 salt; bytes 24–35 IV; remainder ciphertext and 16-byte GCM tag. Entire header is AAD. KDF parameters fixed by version, not file-controlled. UTF-8 passphrase (not normalized or trimmed), export minimum 12 characters, maximum 1024 encoded bytes. No user name, timestamp or financial metadata in clear header; length is visible.

## Verification
Authored unit cases for randomization, wrong secret, tampering, truncation, unsupported version, size cap, invalid inner backup and restore. Browser family flow tests wrong password, cancel and all-table clean restore/re-export. Full CI and independent cryptographic review pending. No local execution. See [user guide](../USER_GUIDE.md#sec02--encrypted-backup-and-recovery).

## Limitations
Not encrypted IndexedDB or Excel; no password recovery, cloud sync or protection against malicious same-origin code, browser extensions or compromised devices. JS runtime cannot guarantee memory zeroization. KDF latency on physical phones and production compatibility unmeasured. Maintain ordinary backup compatibility.

## Next
D02A high design only, then consolidated Codex verification high. No production release before green gates and synthetic recovery rehearsal.

D02A handoff includes a test-only strict indexed-access correction to the tamper regression. No crypto implementation change.

## December 11 branch review

Node OpenSSL-backed checks independently decrypted a browser export and generated a file for mobile-emulated recovery. The review exercised Unicode and spaces, password clearing, tampering, stale destination state, cancellation and all 18 re-exported tables. The crypto path avoids unnecessary large copies. Timings and device limitations are recorded in the branch review.
[Project verification status](../PROJECT_STATUS.md).
