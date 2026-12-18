/**
 * Brand settings.
 *
 * To use your own logo: replace /public/logo.png with your file (square PNG with a
 * transparent background works best), or upload one from Admin > Branding.
 */
export const BRAND = {
  name: 'GlobalDocx Pro',
  tagline: 'Automated Global Document Drafting',
  /** Header logo (served from /public). */
  logoSrc: '/logo.png',
  /** Full lockup (mark + wordmark), used on the home hero and in PDFs if ever needed. */
  logoFullSrc: '/logo-full-transparent.png',
  colors: {
    navy: '#0F172A',
    emerald: '#059669',
    paper: '#F8FAFC',
  },
} as const;

export const DISCLAIMER_TEXT =
  'Disclaimer: GlobalDocx Pro is a self-help document automation software, NOT a law firm, and does not provide legal advice or legal representation. Templates are provided for typing and drafting convenience only. Laws vary by country and jurisdiction—always consult a qualified local lawyer/advocate and affix the required stamp duty/notarization before signing.';
