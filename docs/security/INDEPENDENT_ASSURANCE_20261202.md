# Independent assurance and recovery — 2 December 2026

## Evidence collected against production (read-only)
- 205 SECURITY DEFINER functions callable by authenticated users, including 24 also callable by anon; all 205 configure search_path. This is inventory evidence, not per-function authorization certification.
- Synthetic non-staff identity: six sensitive RPCs rejected access (student 360, contact export, push targets, landlord reservations, student activity and Visual Studio save); five staff/cross-user predicates returned false.
- Real account-pair database simulation: profiles, applications, documents and accommodation reservations returned all expected own rows and zero rows owned by the other tested account. The identities and record contents were not exported. This is a scoped read-only RLS test, not a full end-to-end authentication test.
- Fifteen private buckets checked as anon: zero storage object rows visible. Owner-document test: expected own files visible, zero other-owner files, zero staff WhatsApp media. No downloads or file modifications performed.
- Active Vercel public-domain firewall v4: API/sitemap request budget 240 per 60 seconds per IP; denies secret-file and legacy CMS paths. Generic, RCE, SQLi and XSS managed rules are log-only, not blocking. No firewall change was made without traffic-impact evidence.
- Vercel Security Review findings endpoint returned HTTP 404; findings could not be independently retrieved.
- Repeat the SQL evidence checks using LIVE_ROLE_ISOLATION_AUDIT.sql with a privileged operator session. Do not expose database operator credentials to GitHub Actions.

## New independent CI jobs
The Independent security assurance workflow runs on pull requests, main, manual dispatch and weekly. It does not receive Supabase service keys, real users' credentials, database backups or production payment secrets.

| Job | Scope | Gate |
| --- | --- | --- |
| history-secrets | Gitleaks, reachable Git history, redacted output, digest-pinned image | Findings fail job; rotate actual leaked credentials, review false positives individually |
| static-analysis | Semgrep local security rules, digest-pinned image, offline | Findings fail job; review source and actual data flow |
| supply-chain | Trivy high/critical findings in npm lockfile; advisory database downloaded separately, scan offline | Findings or scanner failure fail job |
| isolated-recovery | PostgreSQL synthetic dump/restore, data hash, owner policy, unique request key | Data mismatch or failed restored constraint fails job |
| passive-web | ZAP baseline against local static production artifact on an internal Docker network | Findings/warnings remain visible and non-zero scan exits fail job |

The Trivy, ZAP, PostgreSQL and Node fixture image versions/tags are recorded; CI logs the resolved digests. They are not yet all immutable digest-pinned. Scanner coverage is intentionally bounded: six local Semgrep rules are not an exhaustive OWASP analysis; ZAP static baseline is not an authenticated penetration test; synthetic restore does not establish the real production RPO/RTO. Do not silence findings merely to obtain a green check. Required branch rules must be configured by the repository administrator where supported.

## Accessibility
Khanyisa primary controls have 44px targets, a visible textarea keyboard focus outline, and Escape/close restores focus to the tools button. Chromium and WebKit smoke tests assert these behaviors and check input foreground/background differ. This is not a WCAG conformance audit.

## Remaining acceptance gates
1. Review all independent scanner results, including credential history and actual false positives; fix and retest. Pin remaining tool image digests after validating registry provenance.
2. Complete review of each privileged RPC, all role/department/MFA combinations and signed URL download/upload tests using separate authenticated test accounts. No blanket privilege revocation.
3. Restore an authorized encrypted production backup to a separate approved environment including storage and authentication; reconcile records, measure actual RPO/RTO, and securely destroy the temporary copy. Never overwrite production.
4. Conduct an independent authenticated penetration test and load/concurrency/failure tests against an isolated non-production deployment; verify alert escalation and staged rollback. The local passive fixture does not provide this evidence.
5. Confirm hosted Auth configuration and real OAuth/recovery/OTP, production headers and firewall behavior, dependency/credential rotation, branch protection, and full CSP rollout after compatibility review.
6. Validate POPIA retention/deletion and third-party processing with the responsible Information Officer, including actual user rights and incident notification. Legal compliance is not a scanner result.
7. Complete iOS native build, Apple review metadata, consent and permission flows, IPv6/device testing, and submission in the authorized Apple developer account.
8. Complete broader accessibility and performance testing across authenticated workflows, plus address validation for travel calculations.

No destructive production recovery test, external attack scan, payment transaction, live data change, billing upgrade or security certification was performed.
