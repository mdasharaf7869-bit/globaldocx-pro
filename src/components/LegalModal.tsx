import type { ReactNode } from 'react';
import { DISCLAIMER_TEXT, BRAND } from '../config/brand';
import { useApp } from '../context/AppContext';
import type { LegalTab } from '../context/AppContext';
import Modal from './Modal';
import { VerifiedBadge } from './GuidePanel';

const TABS: { id: LegalTab; label: string }[] = [
  { id: 'disclaimer', label: 'Legal Disclaimer' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms & Refund Policy' },
];

const H = ({ children }: { children: ReactNode }) => <h3 className="mb-1 mt-5 text-sm font-bold text-navy">{children}</h3>;

export default function LegalModal() {
  const { legalTab, openLegal, country, settings } = useApp();
  if (!legalTab) return null;
  const contact = settings.supportEmail ? (
    <a className="font-semibold text-brand underline" href={`mailto:${settings.supportEmail}`}>
      {settings.supportEmail}
    </a>
  ) : (
    'the contact details published on this website'
  );
  const operator = settings.businessName || BRAND.name;
  const extra = settings.countryNotes[country.code];

  const countryBox = (title: string, body: ReactNode) => (
    <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-bold text-navy">
        <span className="text-xl">{country.flag}</span> {title} — {country.name}
        <VerifiedBadge code={country.code} />
      </p>
      <div className="space-y-2 text-[13px] leading-relaxed text-slate-700">{body}</div>
    </div>
  );

  return (
    <Modal open onClose={() => openLegal(null)} title="Legal information" size="lg">
      <div role="tablist" className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={legalTab === t.id}
            onClick={() => openLegal(t.id)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${legalTab === t.id ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand/50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="text-[13.5px] leading-relaxed text-slate-700">
        {legalTab === 'disclaimer' && (
          <>
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 font-medium text-amber-950">{DISCLAIMER_TEXT}</p>
            <H>What this means</H>
            <ul className="list-disc space-y-1 pl-5">
              <li>No lawyer–client relationship is created by using {BRAND.name}, and nothing here is legal, tax or financial advice.</li>
              <li>Templates are general drafting aids. They may not suit your facts, and laws change. You are responsible for checking every clause before you sign.</li>
              <li>Some documents must be notarized, witnessed, stamped, registered or translated to be valid. Check the requirements for your country and state.</li>
              <li>For high-value, contested, family, property or cross-border matters, consult a qualified local lawyer.</li>
            </ul>
            {countryBox(
              'Compliance notes',
              <>
                <p>
                  <strong>Governing law used in drafts:</strong> {country.law}. <strong>Courts:</strong> {country.court}.
                </p>
                <p>
                  <strong>Stamp duty &amp; notarization:</strong> {country.stampNote}
                </p>
                <p>
                  <strong>Code of conduct:</strong> use documents only for lawful purposes, never to deceive, forge, impersonate or defraud, and make sure every signer acts voluntarily with full understanding of the terms. Where you need a {country.terms.lawyer}, engage one licensed in {country.name}.
                </p>
                {extra && <p className="rounded bg-amber-100 p-2 text-amber-900">Update: {extra}</p>}
              </>
            )}
          </>
        )}

        {legalTab === 'privacy' && (
          <>
            <p>
              This policy explains how {operator} (“we”) handles information when you use this website. Effective {new Date().getFullYear()}.
            </p>
            <H>1. Your documents stay on your device</H>
            <p>
              Everything you type into a form or edit in a preview is stored only in your browser’s local storage so you do not lose work after a refresh. We do not upload your document text to our servers and we cannot read it. Clearing your browser data or pressing “Reset Document” removes it.
            </p>
            <H>2. What is stored in your browser</H>
            <ul className="list-disc space-y-1 pl-5">
              <li>Your selected country and drafts of documents and invoices.</li>
              <li>A record that you unlocked a paid template (so you can download it again).</li>
              <li>Optional uploads, such as an invoice logo, which are kept locally.</li>
            </ul>
            <H>3. Payments</H>
            <p>
              Paid templates are paid through PayPal. PayPal collects and processes your payment details under its own privacy policy; we never see or store your card number. We keep only the PayPal order reference in your browser to unlock the template.
            </p>
            <H>4. Cookies, analytics and hosting</H>
            <p>
              We do not use advertising or tracking cookies. When PayPal checkout loads, PayPal may set its own cookies. Our hosting provider may keep standard server logs (such as IP address and browser type) for security and reliability.
            </p>
            <H>5. Children</H>
            <p>This service is intended for adults and for students acting with a parent or guardian’s help. Do not enter personal data of a child unless you are their parent or legal guardian.</p>
            <H>6. Contact</H>
            <p>Questions or requests about your data: {contact}.</p>
            {countryBox('Data privacy', <p>{country.privacyNote}</p>)}
          </>
        )}

        {legalTab === 'terms' && (
          <>
            <p>
              These terms govern your use of {BRAND.name}, operated by {operator}. By using the site or downloading a document you agree to them.
            </p>
            <H>1. The service</H>
            <p>{BRAND.name} is self-help document automation software. It fills templates with the details you type and lets you edit, print and download the result as a PDF. It is not a law firm and does not provide legal advice (see the Legal Disclaimer).</p>
            <H>2. Acceptable use</H>
            <ul className="list-disc space-y-1 pl-5">
              <li>Use the service only for lawful purposes and only with information you are entitled to use.</li>
              <li>Do not use it to forge, falsify, impersonate or mislead any person or authority.</li>
              <li>Do not copy, resell or redistribute our template wording as a competing template library. A downloaded document may be used freely for your own personal or business purposes.</li>
            </ul>
            <H>3. Pricing and payment</H>
            <p>
              Prices are shown in your selected country’s currency using indicative exchange rates. Where PayPal cannot charge in that currency, the amount is charged in US dollars and your bank or PayPal converts it. A purchase unlocks that one template, on the browser where it was bought, for unlimited downloads of your own documents.
            </p>
            <H>4. No guarantee</H>
            <p>Templates are provided “as is”. We do not guarantee that a document is valid, enforceable or accepted by any court, authority, bank or embassy. To the extent the law allows, our liability is limited to the price you paid, and nothing in these terms limits rights you have by law that cannot be excluded.</p>
            <H>5. Disputes</H>
            <p>These terms are governed by the law that applies to the site operator, without affecting any mandatory consumer rights you have in {country.name}.</p>
            {countryBox('Refund policy', <p>{country.refundNote}</p>)}
            {countryBox(
              'Code of conduct',
              <p>
                When using documents in {country.name}, follow {country.law}. Obtain independent advice from a {country.terms.lawyer} where the matter is significant, and complete any stamping, notarization or registration your local rules require.
              </p>
            )}
            <p className="mt-4 text-xs text-slate-500">Questions about a charge or refund: {contact}.</p>
          </>
        )}
      </div>
    </Modal>
  );
}
