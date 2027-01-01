# ClaimShield AI

ClaimShield AI is an educational document-screening workspace for organizing consumer-claim material, spotting text references and preparing measured correspondence. It is an MVP, not a law firm, legal service or automated legal decision-maker.

## Run locally

- Node.js 20+
- `npm install`
- `npm run dev`
- Open http://localhost:3000

## Current MVP features

- Responsive legal-fintech dashboard.
- PDF, DOCX and TXT text extraction (4 MB maximum per request on this deployment; PDF limited to 30 pages).
- Basic file-signature and UTF-8 checks, empty-file checks and extracted-text size limits. HTTP security headers are configured; these do not replace authentication, authorization or abuse controls.
- Deterministic text matching for four reference categories: contract/policy, written communication, financial records and delivery/performance.
- Evidence-to-claim comparison checks explicitly labelled, like-for-like fields across up to five documents; differences are review leads, not proof.
- Transparent reference coverage. This is not a legal-strength score, proof of an event, or probability of success.
- Three editable response drafts: review, notice and escalation.
- Excuse Buster: flags common response themes (evidence, coverage period, alleged misuse, timing, refund, third-party responsibility and exclusions) and suggests neutral verification questions and records.
- Counter-argument review checklist remains a limited keyword/topic aid; it does not decide legal merits.
- Export screening results as TXT or use the browser's Print / Save PDF function.

## Privacy and security limitations

A user-facing [Privacy & Data Handling transparency notice](/privacy) is available in the app. It describes current MVP behaviour and limitations; it is not a complete privacy policy and does not replace the controls listed below.

Uploaded files are processed in memory by the analysis route and are not intentionally persisted by this application. This does not replace a security or privacy audit. The MVP does not include authentication, authorization, rate limiting, malware scanning, OCR, secure long-term storage, retention/deletion controls, audit logging, monitoring, or jurisdiction-specific legal review. HTTP security headers and upload limits are only baseline hardening, not a complete production security program. Do not upload sensitive client or identity documents to a public deployment until these controls have been designed, implemented and independently reviewed.

## Important limitations

The analyzer uses deterministic keyword matching, not an AI model. A detected reference does not prove the underlying fact. A missing reference does not prove that evidence does not exist elsewhere. The counter-argument checklist does not assess legal merits. Generated correspondence is a general template and must be checked against the actual facts, contract, deadlines and local law.

## Before production

1. Expand automated unit and integration tests, including malicious and malformed document cases, and keep CI checks passing on pull requests.
2. Add authentication, authorization, abuse protection and rate limiting.
3. Define a privacy policy, lawful processing basis, retention schedule and deletion controls.
4. Add safe document storage only if required, with encryption and strict access controls.
5. Review PDF/DOCX parser security and dependency advisories.
6. Obtain jurisdiction-specific legal review of templates and product claims.
7. Add monitoring, backups, incident response and deployment hardening.
