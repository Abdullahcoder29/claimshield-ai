import Link from "next/link";

export const metadata = {
  title: "Privacy & Data Handling | ClaimShield AI",
  description: "How the ClaimShield AI MVP handles account and uploaded-document information."
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 text-slate-800">
      <article className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-900">← Back to ClaimShield AI</Link>
        <p className="mt-8 text-xs font-semibold tracking-widest text-slate-500">MVP TRANSPARENCY NOTICE</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Privacy & data handling</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">This page describes the current application behaviour. It is a transparency notice, not a complete privacy policy or legal advice. The operator must add its legal identity, contact details, lawful-processing basis, applicable jurisdiction and retention commitments before inviting public use.</p>

        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold">1. Account information</h2>
          <p className="leading-7">Sign-in and account creation are provided through Supabase authentication. Your email address and authentication-related account data are handled by that service under its own terms and privacy documentation.</p>
        </section>
        <section className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold">2. Uploaded documents</h2>
          <p className="leading-7">The current application sends selected PDF, DOCX or TXT files to its analysis endpoints for text extraction and screening. The application code processes document contents in request memory and does not intentionally save uploaded files as user documents or create a document history.</p>
          <p className="leading-7">This does not guarantee that no technical data is processed or retained by hosting, security or infrastructure providers. Their logging and operational practices are governed by their own settings and terms. A full infrastructure and privacy review is still required.</p>
        </section>
        <section className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold">3. What the MVP does not provide</h2>
          <ul className="list-disc space-y-2 pl-6 leading-7">
            <li>No in-app document library, document-history feature or user-facing document deletion control.</li>
            <li>No OCR for scanned PDFs.</li>
            <li>No promise of end-to-end encryption or independently audited security.</li>
            <li>No guarantee that hosting or authentication providers retain no operational metadata.</li>
          </ul>
        </section>
        <section className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold">4. Please avoid sensitive uploads</h2>
          <p className="leading-7">Until a complete privacy policy, retention schedule, provider review and security assessment are published, do not upload identity documents, bank or payment credentials, medical records, passwords, or confidential third-party information. Remove unnecessary personal details before using the screening tools.</p>
        </section>
        <section className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold">5. Screening results</h2>
          <p className="leading-7">The app uses deterministic text matching. Its coverage indicator, detected references and suggested questions are not legal-strength scores, proof, legal advice or predictions of an outcome. Verify all results against original records and applicable terms.</p>
        </section>
        <section className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold">6. Before public launch</h2>
          <p className="leading-7">The operator must complete a jurisdiction-specific privacy review, publish a contact channel and full policy, define retention and deletion procedures, review provider settings, and independently assess security and abuse protections.</p>
        </section>
        <p className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500">Last updated: 2 January 2027 · ClaimShield AI MVP</p>
      </article>
    </main>
  );
}
