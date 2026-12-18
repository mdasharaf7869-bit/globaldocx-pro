/** Tokens that are filled automatically from the selected country (usable in any template as {{token}}). */
export const COUNTRY_TOKENS = [
  'country', // country name
  'currency', // ISO currency code, e.g. AED
  'symbol', // currency symbol, e.g. ₹ (falls back to the code)
  'law', // governing-law phrase: "the laws of England and Wales"
  'court', // jurisdiction phrase: "the courts of England and Wales"
  'stamp', // stamp duty / notarization sentence
  'privacy', // privacy law name
  'affidavit', // local term: Affidavit / Statutory Declaration / Sworn Declaration
  'lease', // local term: Lease Agreement / Tenancy Agreement
  'lawyer', // local term: Advocate / Attorney / Solicitor
  'notary', // local term: Notary Public / Notar / Notaire
  'today', // today's date, long format
] as const;

export type CountryToken = (typeof COUNTRY_TOKENS)[number];
