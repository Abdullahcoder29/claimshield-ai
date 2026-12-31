# ClaimShield AI

ClaimShield AI is a document-screening workspace for organizing claim-related material and identifying evidence gaps.

## Run locally
- Node.js 20+
- `npm install`
- `npm run dev`
- Open http://localhost:3000

## Features in this MVP
- Responsive legal-fintech dashboard
- PDF, DOCX and TXT text extraction (8 MB maximum)
- Rule-based document review signals and evidence-gap checklist
- Case signal indicator (not a legal strength or win-probability score)
- Three-stage response workspace with editable draft and copy action
- Basic counter-argument category prompts
- Export screening report as a text file

## Limitations and safety
This version uses deterministic text matching, not an AI model. It does not determine whether a claim is legally valid, predict outcomes, or provide legal advice. Scanned PDFs requiring OCR are not supported. Documents are processed in memory; authentication, persistent storage, retention controls, audit logging, rate limiting, malware scanning and production monitoring are not included. Do not upload sensitive client material until security and privacy controls have been independently reviewed.

## Before production
Add automated tests, authentication/authorization, secure storage and deletion controls, privacy terms, jurisdiction-specific legal review, monitoring, abuse protection and a properly secured AI provider integration if required.