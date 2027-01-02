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
- Optional Review History stores review metadata only (for example file name, coverage, status, extracted-character count and finding count). It does not store uploaded files, extracted document text or draft contents. Users can delete saved history records.
- Free Pilot monthly allowance: up to 3 document reviews and 2 evidence comparisons per signed-in account; the dashboard displays usage and the monthly reset date. Separate short-window API rate limits also apply.
- A [Privacy & Data Handling transparency notice](/privacy) explains current MVP behaviour and limitations.

## Privacy and security status

Supabase authentication protects the workspace and analysis APIs. Cookie-authenticated API mutations check the request origin. Analysis APIs use per-user short-window rate limits and a separate monthly usage allowance. These controls are a baseline and do not constitute a complete security program.

Uploaded files are processed in request memory by the analysis routes and are not intentionally persisted by this application as user documents. Review History is separate: when a user chooses to save a review, the application stores limited metadata in Supabase (file name, coverage, status, extracted character count and finding count). It does not save the uploaded file, extracted text or draft contents in Review History. Users can delete saved review-history records. This does not guarantee that hosting, authentication or infrastructure providers retain no operational metadata.

The MVP does not currently provide malware scanning, OCR, secure long-term document storage, user-facing retention/deletion controls for uploaded files, audit logging, comprehensive monitoring, or independently audited security.

Until a complete privacy policy, retention schedule, provider review and security assessment are published, do not upload identity documents, bank or payment credentials, medical records, passwords, or confidential third-party information. Remove unnecessary personal details before using the screening tools.

## Important limitations

The analyzer uses deterministic keyword matching, not an AI model. A detected reference does not prove the underlying fact. A missing reference does not prove that evidence does not exist elsewhere. The counter-argument checklist does not assess legal merits. Generated correspondence is a general template and must be checked against the actual facts, contract, deadlines and local law.

## Before public launch

1. Expand automated unit and integration tests, including malicious and malformed document cases, and add direct tests for rate-limit and monthly-quota behaviour.
2. Define a complete privacy policy, lawful processing basis, retention schedule and deletion controls for any personal data.
3. Review PDF/DOCX parser security and dependency advisories.
4. Obtain jurisdiction-specific legal review of templates and product claims.
5. Add monitoring, backups, incident response and deployment hardening.
6. Complete a production security and privacy review before inviting broad public use.
