# Security, Privacy and Compliance

**This is an engineering analysis, not legal advice. No regulatory conclusion below is final; a qualified Indian counsel review is a launch gate (section 5).**

## 1. Threat model for the local-first PWA
| Asset | Threat | Mitigation (status) |
|---|---|---|
| Financial data in IndexedDB | Other users of the device; browser extensions; malware | OS/browser-profile controls and balance masking. IndexedDB remains readable to trusted browser-profile code. |
| Backups/exports | Plain-text files copied/shared | Warn in UI ✅; passphrase-encrypted backups implemented; verification pending |
| Supply chain | Malicious dependency | Lockfile, `pnpm` build-script allow-list (only esbuild) ✅; `pnpm audit` in CI. See the [QA02 dependency findings](audits/QA02_ENGINEERING_AUDIT.md). |
| XSS | Script injection reading IndexedDB | React escaping ✅; CSP configured in source (hosted verification pending) ⏳; no third-party scripts ✅; no `dangerouslySetInnerHTML` ✅ |
| Import files | Malicious/malformed xlsx/csv | Schema validation, compressed and expanded workbook size caps, formula cells rejected in importable columns |
| Data loss | Eviction/clear-site-data/corruption | persist() request ✅, backups + nudges ✅, checksummed restore ✅ |
| Cloud (P3) | Cross-tenant access, token theft | Supabase RLS with automated tests per table, short-lived tokens, least-privilege keys, E2EE only with recovery design |

## 2. Privacy principles
Data minimisation; local by default; no analytics or advertising SDKs; no sale of data; no PAN/Aadhaar/bank credentials stored (masked references only, user-chosen, local); export and delete flows for any cloud account; AI features never receive data without explicit per-request consent showing exactly what is sent.

DPDP Act 2023 (to be confirmed by counsel): if/when we process personal data online we would need notice, consent with purpose limitation, data-principal rights (access, correction, erasure, grievance redressal), reasonable security safeguards, breach handling and retention limits. Offline-only mode collects nothing server-side, which should materially reduce obligations, but this needs confirmation.

## 3. Regulatory boundary map (questions for counsel — not conclusions)
| Activity | Why it matters | Current product stance |
|---|---|---|
| Educational content, generic calculators with user-entered inputs | Generally the least regulated category | In scope |
| Analysis of the user's own portfolio (allocation, returns, exposure) | Descriptive analytics on user's data | In scope; no recommendations on specific securities |
| Personalised recommendations (what to buy/sell/hold, which product) | Potentially **SEBI (Investment Advisers) Regulations, 2013** territory; a disclaimer does not by itself settle this | Avoid securities-specific recommendations; rebalancing output is asset-class level and user-parameterised; revisit before launch |
| Ratings, target prices, research reports | Potentially **SEBI (Research Analysts) Regulations, 2014** | Not offered; SWOT-style content only as sourced factual summaries, if at all |
| Distribution / referral / commissions | Distributor/RIA/insurance-intermediary regimes | None; no commissions or product links |
| Transaction execution / order routing | Broker/regulated entity | Not offered |
| Account Aggregator data | RBI NBFC-AA framework: data flows between regulated FIPs and FIUs via licensed AAs, with consent artefacts; accessing it requires being (or partnering with) a regulated FIU / technology service provider arrangement | **Deferred (P3)**; requirements to be established with an AA/TSP partner and counsel; not assumed |
| Insurance / pension guidance | IRDAI / PFRDA conduct boundaries | Educational, versioned rules; no policy recommendations or sales |
| Market data display/redistribution | Exchange/vendor licences | No integration until terms reviewed |

Whether specific features (e.g. fund overlap, thesis journal, "insurance adequacy" indicators, rebalancing suggestions) cross a line depends on facts (how worded, whether personalised, whether paid) and must be reviewed. Disclaimers are used for transparency, **not** as a substitute for this review.

## 4. Product-level controls
- Disclaimers where numbers are shown (illustrative, user-entered inputs, not advice) — present in app footer ✅; calculator pages disclose material model assumptions.
- Insurance adequacy presented as an inputs-driven estimate with assumptions, never a universal rule.
- The reference rule scaffold tracks provenance and effective dates. Current calculator assumptions are user-selected or synthetic.
- No false precision: completeness indicators; unvalued assets excluded and flagged.

## 5. Legal & compliance review required before public launch
1. SEBI IA/RA applicability for each analytic/rebalancing/exposure feature as designed and worded.
2. DPDP compliance design for online mode (notices, consent, retention, grievance officer, processor agreements incl. Supabase region/transfer).
3. Market-data and fund-data licensing.
4. AA/TSP partnership model and obligations (if pursued).
5. Terms of service, privacy policy, disclaimers; marketing-claims review ("no advice", performance claims).
6. Insurance/pension boundary review for the retirement & protection hub.
7. Tax-content accuracy review by a qualified professional.

## 6. Security checklist per release
`pnpm audit`; CSP + security headers; no new third-party scripts; RLS tests (P3); backup/restore test; offline e2e; import fuzz/size tests; secrets scan.

## DEP01 + REL01 deployment boundary
Root [Vercel configuration](../vercel.json) and production preview specify self-only script/connect, frame denial, nosniff, no-referrer and restrictive permissions. Inline styles remain necessary for Mantine/ECharts; this is not a comprehensive XSS proof. Hosted headers, physical device updates, external request audit and rollback must be verified using the [deployment runbook](DEPLOYMENT.md). No server-side financial processing added; ordinary hosting metadata may still exist.

## SEC02 boundary
Optional encrypted exports use AES-256-GCM and PBKDF2 with authenticated versioned header. No password or key is persisted. Ordinary JSON/Excel and live IndexedDB remain unencrypted. The encrypted container is not protection against malicious same-origin code or a compromised device. See [SEC02 mission](missions/SEC02_ENCRYPTED_BACKUP.md) for format and unverified security gates.
