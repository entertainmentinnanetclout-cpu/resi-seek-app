# System-wide production hardening — 2 December 2026
Scope: ResKonnect React/Vite, Supabase, Vercel, PWA/Android, Khanyisa and AdminOS. Source: 13 user-supplied screenshots (overlapping frames consolidated); existing 78-control register. No social-video fine amount or alleged App Store ban is treated as a legal fact. This is a release register, not a certification.

## Verified baseline (read-only live SQL, 2026-12-02)
- 443 public base tables; 0 with row-level security disabled. This proves enablement, not correct ownership policy.
- 28 storage buckets (13 public media, 15 private); 0 missing declared size or MIME bounds. File byte validation and cross-tenant download tests still required.
- 24 anonymous-executable and 205 authenticated-executable SECURITY DEFINER functions. Review individually; never blanket-revoke intentional public feeds.
- Security Advisor returned five categories, including definer view, extension in public, RLS enabled with no policy and two privileged-function categories. Reconcile each object before closure.
- Existing payment integrity, webhook signature verification, runtime dependency audit, MFA and Vercel firewall regressions are preserved. Actual transaction and role-isolation testing remain required.

## New code in this release
| Control | Implementation | Evidence / remaining work |
| --- | --- | --- |
| SEC-09/32/34/35 | Tracked-source and dist credential scan; block environment files, private keys, service-role JWTs, known secret prefixes and published source maps | CI; complete history scan and rotation receipts remain pending |
| SEC-18/28 | Common same-origin path guard for login and password recovery | Negative unit tests; real OAuth and reset flow UAT pending |
| SEC-24 | Chart CSS restricted to identifiers and color values, no raw HTML | Unit/source regression and browser chart check |
| SEC-34 | Fail closed on malformed/failed dependency audit | CI; no advisory waiver added |
| GOV-04/05/09 | No free-form search strings sent to Meta; consent revoke on opt-out | Browser network/consent regression required |
| SEC-30/31, WEB-05 | Existing external health probe verifies browser headers and logs request latency | Scheduled check after release; sampled latency is not real-user p99 |
| WEB-10 | Preserve distinctive design; do not introduce more generic decorative cards or global theme changes without review | Existing design/mobile checks, visual QA pending |

## Screenshot coverage — security and production architecture
| Source items (deduplicated) | Existing register / implementation | Remaining acceptance |
| --- | --- | --- |
| Next.js middleware header | SEC-32; Vite app, not Next.js | Confirm no Next.js service introduced |
| .git, keys in frontend, secrets, source maps, Polyfill.io, npm checks | SEC-09/32/34/35; release artifact checks | History scanning, dependency provenance, rotate any exposed keys; never add obsolete polyfill CDN |
| Supabase storage, open DB, RLS second account, SQL injection, XSS, file paths | SEC-03–08,21–27 | Independent role-specific tests, malware/byte checks, RPC review |
| Price from browser, race conditions, webhooks, idempotency keys, distributed transactions | SEC-01/02/38/41; existing server-priced payment and replay tests | Concurrent reservations/payment integration; outbox/saga only where multiple durable systems require it |
| Credential stuffing, SMS pumping, weak JWT, rotation, account pre-hijacking, reset poisoning, enumeration, OAuth | SEC-10/15–20/28 | Hosted Auth settings, recovery neutral responses, provider linking, quotas, MFA and real second-account tests |
| Subdomain takeover, DNS, DDoS, CORS, reverse proxy, API gateway, load balancing | SEC-12/29/30/32/33; Vercel/Supabase managed infrastructure | Domain inventory, DNS cleanup, direct API abuse tests; managed platform limits verified separately |
| SSRF, path traversal, prompt injection | SEC-13/26/27/43/44 | Every URL fetch and tool action must authorize outside model text; deny private-network destinations and unsafe redirects; inventory pending |
| Clickjacking, CSP, headers | SEC-30/31; existing frame protection and new live probe | Report-only policy inventory before enforcing full script CSP |
| Timeouts, retries, exponential backoff, circuit breakers, backpressure, DLQ, queues, cron jobs, Pub/Sub | Existing IO/auth scale runbook and AdminOS job workers | Per-workflow bounded retries, jitter, dead-letter recovery and quota/load tests; never retry non-idempotent writes automatically |
| Database migrations, indexes, N+1 queries, pooling, deadlocks, distributed locks | Existing migrations and IO runbook | Slow-query evidence, EXPLAIN, transaction locks, pool saturation and staged migration/rollback verification |
| Feature flags, cache invalidation, horizontal scaling, eventual consistency, leader election, CAP, partitions, clock skew | Visual settings, managed hosting, existing database transactions | Document consistency contracts and test failure modes; do not implement custom consensus algorithms without need |
| Docker, Kubernetes, TCP vs UDP, WebSockets, memory leaks | Managed Vercel/Supabase and existing realtime/PWA | Use supported transport; test subscription cleanup and memory; Docker for isolated tests, Kubernetes only for demonstrated need |
| Backups, restore tested, disaster recovery, canary releases, chaos engineering, p99 | Existing operations register | Restore isolated backup and measure RPO/RTO; non-production fault injection, canary plan, load/latency metrics; no destructive production experiments |
| Permission prompts, proven auth, alerting, security review before commits | Existing Supabase Auth, MFA, GitHub checks, diagnostics | Enforce required checks/branch protection when available; monitor alerts, independent pentest |

## Mobile release and governance
| Source items | State / evidence required |
| --- | --- |
| Android references in iOS listing, screenshots of splash only, placeholder text, hidden features, metadata keywords, copied icon, beta label | Prepare accurate iOS metadata, real screenshots, licensed assets; no hidden reviewer flows. A web beta is not an automatic ban. |
| IPv6, website wrapper, downloads new executable code | Native iOS target/review not verified; test IPv6-only network and meaningful native functionality; do not download code to bypass review. |
| Review prompts, camera reason, tracking prompt, Google-only login, user data to AI | Use Apple review API, purpose strings, equivalent privacy-preserving login where guideline applies, explicit permission before sharing personal data with third-party AI, ATT if applicable. Native tests/configuration pending. |
| Account deletion, report button, contact info, demo login, fake reviews | Existing account deletion request UI, support and evidence-based reviews; verify end-to-end deletion and moderation/report/block for UGC, reviewer credentials and functioning support. |
| No privacy policy, no collection/AI/third-party disclosure, uploads still stored, public buckets | Existing Privacy page and storage separation; verify policy against actual data flows; retention/deletion including orphaned uploads, operator contracts, user rights and lawful retention. |
| Hard to cancel, free trial no reminder, fake testimonials, self-harm response | No fabricated fines or blanket requirements; applicable billing and consumer rules, actual cancellation/refund path, truthful reviews, safety response and escalation for general AI. Never introduce a subscription/trial to satisfy checklist. |
| POPIA incident notification | Runbook below; legal review and responsible-person confirmation pending. |

## UX acceptance (20 interaction tips and 15 visual pitfalls)
- Skeleton loaders, stale-while-revalidate, pre-rendering, image placeholders, balanced headlines, continuous corners and tabular numbers: use existing shared primitives; test layout shifts and contrast, no stale private-data caching.
- Optimistic updates, undo toasts and idempotency keys: only for reversible actions with rollback and server acknowledgement. Never optimistically confirm payments, accreditation or booking.
- Command menu, shortcut hints, one-time-code autofill: check existing command/OTP paths and keyboard accessibility; never auto-expose admin actions.
- View transitions, interruptible animations, swipe dismissal, predictive back, hit slop, safe area insets, safe triangle for nested menus: test mobile gestures, reduced motion, focus return and minimum target size; use only where the interaction exists.
- Avoid indiscriminate purple-blue gradients, gradient text, generic Inter everywhere, introducing badges, glowing halos, frosted glass, icon tiles, repeated feature cards, nested cards, side stripes, invented 10M+ metrics, decorative numbering, pulsing status dots, generic “supercharge” copy and fashionable beige serif styling. Preserve ResKonnect's established identity rather than removing meaningful status indicators or useful visual hierarchy.

## Optional tool decisions
Gitleaks, Semgrep, Trivy, ZAP and OWASP CheatSheetSeries are appropriate for controlled security verification; the new built-in scanner is a limited first gate, not equivalent to all four. Chrome DevTools MCP for controlled browser QA. OpenSpec / task-master for planning if useful. Do not replace Supabase Auth with Better Auth, introduce Drizzle beside existing Supabase SQL, deploy Coolify/Kubernetes beside managed hosting, or add Mem0/Umami/React Bits/tweakcn/Claude-specific actions/squads/usage tools/marketing skills without a specific validated need, licence and provenance review. No unreviewed repo execution.

## Incident and recovery runbook (no live destructive tests)
1. Triage, isolate affected feature, preserve timestamps, access logs and evidence; do not publish secrets or personal data.
2. Assess exposure and scope, revoke/rotate compromised credentials through provider consoles, retain audit evidence, coordinate responsible party and operators.
3. Information Officer assesses POPIA section 22; notify Regulator and affected people as required as soon as reasonably possible. Use official reporting portal and record rationale. Do not promise fixed fines.
4. Restore only into isolated approved environment; validate row counts, storage, RLS, auth and payment consistency; measure recovery-point/time; document evidence.
5. Roll back faulty deployment if safe, review data migrations separately, rerun all gates; staged re-release and incident review.

References: https://developer.apple.com/app-store/review/guidelines/ ; https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/ ; https://asvs.owasp.org/ ; https://inforegulator.org.za/2025/08/19/fact-sheet-handling-of-security-compromises/ .

**Release rule:** All actual security findings remain open until scoped negative tests and deployment evidence exist. This release adds controls but does not establish Apple approval, POPIA certification, complete SAST/DAST, restore success or zero vulnerabilities. No production data privileges or payment behavior modified in this branch.
