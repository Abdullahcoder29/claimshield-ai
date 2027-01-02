# ClaimShield AI

ClaimShield AI is an educational document-screening workspace for organizing consumer-claim material, spotting text references and preparing measured correspondence. It is an MVP, not a law firm, legal service or automated legal decision-maker.

## Run locally

- Node.js 20+
- `npm install`
- `npm run dev`
- Open http://localhost:3000

## Current MVP features

- Responsive dashboard with Supabase sign-in and sign-up.
- Authenticated workspace pages and API routes; unauthenticated API requests are rejected.
- Cookie-authenticated API mutations include same-origin checks; baseline security headers are applied.
- PDF, DOCX and TXT text extraction (4 MB maximum per request on this deployment; PDF limited to 30 pages).
- Basic file-signature and UTF-8 checks, empty-file checks and extracted-text size limits.
- Deterministic text matching for four reference categories: contract/policy, written communication, financial records and delivery/performance.
- Evidence-to-claim comparison checks explicitly labelled, like-for-like fields across up to five documents; differences are review leads, not proof.
- Transparent reference coverage. This is not a legal-strength score, proof of an event, or probability of success.
- Three editable response drafts: review, notice and escalation.
- Excuse Buster: flags common response themes (evidence, coverage period, alleged misuse, timing, refund, third-party responsibility and exclusions) and suggests neutral verification questions and records.
- Counter-argument review checklist remains a limited keyword/topic aid; it does not decide legal merits.
- Export screening results as TXT or use the browser's Print / Save PDF function.
- A [Privacy & Data Handling transparency notice](/privacy) explains current MVP behaviour and limitations.

## Privacy and security status

Supabase authentication protects the workspace and analysis APIs. The current middleware rejects unauthenticated API requests and checks the origin of cookie-authenticated API mutations. These controls are a baseline and do not constitute a complete security program.

Uploaded files are processed in request memory by the analysis routes and are not intentionally persisted by this application as user documents. The MVP does not include an in-app document library or document-history feature. This does not guarantee that hosting, authentication or infrastructure providers retain no operational metadata.

Per-user API rate limiting is now implemented through a Supabase database function and applied to both analysis APIs: up to 10 analysis requests and 5 comparison requests per authenticated user per 60-second window. The API fails closed with a temporary service error if the rate-limit function is unavailable. These limits are basic abuse controls, not a complete security program. The MVP also does not currently provide malware scanning, OCR, secure long-term document storage, user-facing retention/deletion controls for uploaded files, audit logging, comprehensive monitoring, or independently audited security.

Until a complete privacy policy, retention schedule, provider review and security assessment are published, do not upload identity documents, bank or payment credentials, medical records, passwords, or confidential third-party information. Remove unnecessary personal details before using the screening tools.

## Important limitations

The analyzer uses deterministic keyword matching, not an AI model. A detected reference does not prove the underlying fact. A missing reference does not prove that evidence does not exist elsewhere. The counter-argument checklist does not assess legal merits. Generated correspondence is a general template and must be checked against the actual facts, contract, deadlines and local law.

## Before public launch

1. Expand automated unit and integration tests, including malicious and malformed document cases, and add direct tests for rate-limit behaviour.
2. Define a complete privacy policy, lawful processing basis, retention schedule and deletion controls.
3. Review PDF/DOCX parser security and dependency advisories.
4. Obtain jurisdiction-specific legal review of templates and product claims.
5. Add monitoring, backups, incident response and deployment hardening.
6. Complete a production security and privacy review before inviting broad public use.
