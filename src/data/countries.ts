import type { Country } from './types';

type Region = Country['region'];
type Terms = Country['terms'];

/* ---------- shared "most required documents" presets ---------- */
const DOCS_GLOBAL = ['hr-offer-letter', 'prop-residential-lease', 'hr-nda', 'prop-poa', 'bank-personal-loan', 'fam-prenup'];
const DOCS_EUROPE = ['hr-employment-contract', 'prop-residential-lease', 'hr-nda', 'prop-general-affidavit', 'imm-sponsorship-invitation', 'love-cohabitation'];
const DOCS_GULF = ['gulf-employer-noc', 'gulf-ejari-tenancy', 'gulf-poa', 'gulf-eosb-resignation', 'gulf-remittance-declaration', 'imm-employer-noc'];
const DOCS_APAC = ['hr-offer-letter', 'prop-residential-lease', 'hr-employment-contract', 'prop-general-affidavit', 'bank-promissory-note', 'imm-support-affidavit'];
const DOCS_INDIA = ['prop-residential-lease', 'prop-general-affidavit', 'hr-offer-letter', 'fam-name-change-marriage', 'bank-promissory-note', 'school-bonafide'];
const DOCS_AFRICA = ['prop-residential-lease', 'hr-employment-contract', 'prop-general-affidavit', 'bank-personal-loan', 'inv-partnership-deed', 'imm-sponsorship-invitation'];
const DOCS_LATAM = ['prop-residential-lease', 'prop-poa', 'hr-employment-contract', 'bank-promissory-note', 'prop-sale-agreement', 'imm-employer-noc'];

/* ---------- privacy + refund text builders ---------- */
const euPrivacy = (law: string, extra = '') =>
  `${law}. You have the rights of access, rectification, erasure, restriction, portability and objection, and the right to complain to your national data-protection authority. GlobalDocx Pro does not store the contents of your documents on a server: drafts stay in your own browser.${extra ? ' ' + extra : ''}`;

const generalPrivacy = (law: string, extra = '') =>
  `${law}. Documents you type are kept only in your browser storage and are never uploaded to our servers. You may clear them at any time using “Reset Document” or by clearing your browser data.${extra ? ' ' + extra : ''}`;

const REFUND_EU =
  'Digital content is supplied immediately on download. By requesting the download you agree that delivery starts at once and that your statutory 14-day right of withdrawal for digital content is lost once the PDF has been generated. If a template is defective or could not be delivered, we will refund the price in full.';
const REFUND_UK =
  'Digital content is supplied immediately on download. By requesting the download you agree that delivery starts at once and that your 14-day cancellation right for digital content ends once the PDF has been generated. Your rights under the Consumer Rights Act 2015 (digital content must be as described and of satisfactory quality) are not affected.';
const REFUND_AU =
  'Our templates come with guarantees that cannot be excluded under the Australian Consumer Law. If a template is faulty or not as described, you are entitled to a remedy, including a refund where the failure is major.';
const REFUND_NZ =
  'Our templates come with guarantees under the Consumer Guarantees Act. If a template is faulty or not as described, you may be entitled to a repair, replacement or refund.';
const REFUND_US =
  'Because digital templates are delivered instantly and can be downloaded in full, purchases are generally final once the PDF has been generated. If a template fails to load, is materially defective, or you were charged in error, contact us within 7 days for a full refund.';
const REFUND_IN =
  'Because digital templates are delivered instantly and cannot be returned, purchases are generally final once the PDF has been generated. If a template fails to load, is materially defective, or you were charged twice, contact us within 7 days for a full refund. Your rights under the Consumer Protection Act, 2019 are not affected.';
const REFUND_GULF =
  'Because digital templates are delivered instantly and cannot be returned, purchases are generally final once the PDF has been generated. If a template fails to load, is materially defective, or you were charged in error, contact us within 7 days for a full refund. Your mandatory consumer-protection rights are not affected.';
const REFUND_DEFAULT =
  'Because digital templates are delivered instantly and cannot be returned, purchases are generally final once the PDF has been generated. If a template fails to load, is materially defective, or you were charged in error, contact us within 7 days for a full refund. Mandatory consumer-protection rights in your country are not affected.';

/* ---------- builder ---------- */
interface C {
  code: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  rate: number;
  region: Region;
  law: string;
  court: string;
  privacyLaw: string;
  privacyNote: string;
  stampNote: string;
  refundNote: string;
  terms: Terms;
  topDocs: string[];
}
const mk = (c: C): Country => c;

export const COUNTRIES: Country[] = [
  /* ===================== NORTH AMERICA ===================== */
  mk({
    code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', symbol: '$', rate: 1, region: 'North America',
    law: 'the laws of the State in which the parties reside and applicable federal law of the United States',
    court: 'the competent state or federal courts of that State',
    privacyLaw: 'CCPA/CPRA and applicable state privacy laws',
    privacyNote: generalPrivacy('California residents have rights under the CCPA/CPRA (know, delete, correct, opt out of sale or sharing). Other states, including Virginia, Colorado, Connecticut and Texas, grant similar rights', 'We do not sell personal information.'),
    stampNote: 'Most US states do not charge stamp duty on private contracts. Deeds, powers of attorney and affidavits normally need notarization, and property documents are recorded with the county recorder.',
    refundNote: REFUND_US,
    terms: { affidavit: 'Affidavit', lease: 'Lease Agreement', lawyer: 'Attorney', notary: 'Notary Public' },
    topDocs: DOCS_GLOBAL,
  }),
  mk({
    code: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', symbol: 'C$', rate: 1.38, region: 'North America',
    law: 'the laws of the Province or Territory in which the parties reside and the federal laws of Canada applicable there',
    court: 'the competent courts of that Province or Territory',
    privacyLaw: 'PIPEDA and applicable provincial privacy laws',
    privacyNote: generalPrivacy('Personal information is protected under PIPEDA and provincial laws such as Quebec’s Law 25, Alberta’s PIPA and British Columbia’s PIPA'),
    stampNote: 'Canada has no general stamp duty, but land transfer taxes apply to property in most provinces. Affidavits are sworn before a commissioner for oaths or notary public; Quebec uses notarial deeds for many property matters.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Lease / Residential Tenancy Agreement', lawyer: 'Lawyer', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_GLOBAL,
  }),
  mk({
    code: 'MX', name: 'Mexico', flag: '🇲🇽', currency: 'MXN', symbol: 'MX$', rate: 17.8, region: 'North America',
    law: 'the laws of the United Mexican States',
    court: 'the competent courts of Mexico',
    privacyLaw: 'Federal Law on Protection of Personal Data Held by Private Parties (LFPDPPP)',
    privacyNote: generalPrivacy('Under the LFPDPPP you have ARCO rights: access, rectification, cancellation and opposition'),
    stampNote: 'Property transfers and many powers of attorney must be formalized before a Notario Público. Official use in Mexico may require a Spanish translation.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Declaration (Declaración bajo protesta)', lease: 'Lease Agreement (Contrato de Arrendamiento)', lawyer: 'Lawyer (Abogado)', notary: 'Notario Público' },
    topDocs: DOCS_LATAM,
  }),

  /* ===================== EUROPE & UK ===================== */
  mk({
    code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', symbol: '£', rate: 0.79, region: 'Europe & UK',
    law: 'the laws of England and Wales',
    court: 'the courts of England and Wales',
    privacyLaw: 'UK GDPR and the Data Protection Act 2018',
    privacyNote: euPrivacy('The UK GDPR and the Data Protection Act 2018 apply; the regulator is the Information Commissioner’s Office (ICO)'),
    stampNote: 'Stamp Duty Land Tax applies to property in England and Northern Ireland (LBTT in Scotland, LTT in Wales). Deeds must be signed and witnessed. Scotland and Northern Ireland have their own legal systems; ask a local solicitor if the parties are there.',
    refundNote: REFUND_UK,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Tenancy Agreement', lawyer: 'Solicitor', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of the Federal Republic of Germany',
    court: 'the competent courts of Germany',
    privacyLaw: 'GDPR and the Federal Data Protection Act (BDSG)',
    privacyNote: euPrivacy('The GDPR and the BDSG apply; each federal state has a supervisory authority'),
    stampNote: 'Real-estate sales must be notarized by a Notar and are subject to Grunderwerbsteuer (real estate transfer tax). Private contracts do not need stamping. A German translation may be required for official use.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement (Eidesstattliche Versicherung)', lease: 'Tenancy Agreement (Mietvertrag)', lawyer: 'Lawyer (Rechtsanwalt)', notary: 'Notar' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'FR', name: 'France', flag: '🇫🇷', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of France',
    court: 'the competent courts of France',
    privacyLaw: 'GDPR and the French Data Protection Act (CNIL)',
    privacyNote: euPrivacy('The GDPR and the Loi Informatique et Libertés apply; the regulator is the CNIL'),
    stampNote: 'Property sales require a notarial deed (acte authentique) drawn up by a Notaire, with transfer duties. Leases of residential property follow mandatory formalities. A French version may be needed for official filings.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement (Attestation sur l’honneur)', lease: 'Lease (Bail)', lawyer: 'Lawyer (Avocat)', notary: 'Notaire' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'NL', name: 'Netherlands', flag: '🇳🇱', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of the Netherlands',
    court: 'the competent courts of the Netherlands',
    privacyLaw: 'GDPR (AVG) and the Dutch GDPR Implementation Act (UAVG)',
    privacyNote: euPrivacy('The regulator is the Autoriteit Persoonsgegevens'),
    stampNote: 'Transfers of real estate require a notarial deed before a Notaris, with transfer tax (overdrachtsbelasting). Most private contracts need no stamping.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Tenancy Agreement (Huurovereenkomst)', lawyer: 'Lawyer (Advocaat)', notary: 'Notaris' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'IE', name: 'Ireland', flag: '🇮🇪', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of Ireland',
    court: 'the courts of Ireland',
    privacyLaw: 'GDPR and the Data Protection Act 2018',
    privacyNote: euPrivacy('The regulator is the Data Protection Commission'),
    stampNote: 'Stamp duty applies to property transfers, leases and certain other instruments and is paid through Revenue. Deeds must be signed and witnessed; a solicitor or commissioner for oaths can witness affidavits.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Lease / Tenancy Agreement', lawyer: 'Solicitor', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'ES', name: 'Spain', flag: '🇪🇸', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of Spain',
    court: 'the competent courts of Spain',
    privacyLaw: 'GDPR and Organic Law 3/2018 (LOPDGDD)',
    privacyNote: euPrivacy('The regulator is the Agencia Española de Protección de Datos (AEPD)'),
    stampNote: 'Property deals are formalized by a public deed (escritura pública) before a Notario, with Transfer Tax (ITP) or VAT plus Stamp Duty (AJD). A Spanish version may be required for official use.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Declaration (Declaración Jurada)', lease: 'Lease Agreement (Contrato de Arrendamiento)', lawyer: 'Lawyer (Abogado)', notary: 'Notario' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'IT', name: 'Italy', flag: '🇮🇹', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of Italy',
    court: 'the competent courts of Italy',
    privacyLaw: 'GDPR and the Italian Personal Data Protection Code',
    privacyNote: euPrivacy('The regulator is the Garante per la protezione dei dati personali'),
    stampNote: 'Leases must be registered with the Revenue Agency and registration tax and stamp duty (imposta di bollo) may apply. Property sales require a notarial deed before a Notaio.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Declaration (Dichiarazione Sostitutiva / Atto Notorio)', lease: 'Lease Agreement (Contratto di Locazione)', lawyer: 'Lawyer (Avvocato)', notary: 'Notaio' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'CH', name: 'Switzerland', flag: '🇨🇭', currency: 'CHF', symbol: 'CHF', rate: 0.88, region: 'Europe & UK',
    law: 'the laws of Switzerland',
    court: 'the competent courts of Switzerland',
    privacyLaw: 'Swiss Federal Act on Data Protection (FADP) and, where applicable, the GDPR',
    privacyNote: generalPrivacy('The revised FADP applies; the regulator is the Federal Data Protection and Information Commissioner (FDPIC)'),
    stampNote: 'Real-estate sales require a public deed in the relevant canton and cantonal transfer taxes apply. Certain securities transactions attract federal stamp duty.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Tenancy Agreement (Mietvertrag)', lawyer: 'Lawyer (Rechtsanwalt / Avocat)', notary: 'Notar / Notaire' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'SE', name: 'Sweden', flag: '🇸🇪', currency: 'SEK', symbol: 'kr', rate: 10.6, region: 'Europe & UK',
    law: 'the laws of Sweden',
    court: 'the competent courts of Sweden',
    privacyLaw: 'GDPR and the Swedish Data Protection Act',
    privacyNote: euPrivacy('The regulator is the Swedish Authority for Privacy Protection (IMY)'),
    stampNote: 'Stamp duty (stämpelskatt) applies when registering title (lagfart) and mortgage deeds. Property purchases require a written deed signed by both parties and two witnesses.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Rental Agreement (Hyreskontrakt)', lawyer: 'Lawyer (Advokat)', notary: 'Notarius Publicus' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'NO', name: 'Norway', flag: '🇳🇴', currency: 'NOK', symbol: 'kr', rate: 10.9, region: 'Europe & UK',
    law: 'the laws of Norway',
    court: 'the competent courts of Norway',
    privacyLaw: 'GDPR (as part of the EEA Agreement) and the Norwegian Personal Data Act',
    privacyNote: euPrivacy('The regulator is Datatilsynet'),
    stampNote: 'A document tax (dokumentavgift) applies when title to real estate is registered. Affidavits and declarations may be attested by a notarius publicus.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Rental Agreement (Leieavtale)', lawyer: 'Lawyer (Advokat)', notary: 'Notarius Publicus' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'DK', name: 'Denmark', flag: '🇩🇰', currency: 'DKK', symbol: 'kr', rate: 6.95, region: 'Europe & UK',
    law: 'the laws of Denmark',
    court: 'the competent courts of Denmark',
    privacyLaw: 'GDPR and the Danish Data Protection Act',
    privacyNote: euPrivacy('The regulator is Datatilsynet'),
    stampNote: 'Registration of real estate (tinglysning) incurs a registration fee and stamp duty (stempelafgift). Notarial attestation is available at the district court.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement (Lejekontrakt)', lawyer: 'Lawyer (Advokat)', notary: 'Notarius Publicus' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'PL', name: 'Poland', flag: '🇵🇱', currency: 'PLN', symbol: 'zł', rate: 4.0, region: 'Europe & UK',
    law: 'the laws of the Republic of Poland',
    court: 'the competent courts of Poland',
    privacyLaw: 'GDPR and the Polish Personal Data Protection Act',
    privacyNote: euPrivacy('The regulator is the President of the Personal Data Protection Office (UODO)'),
    stampNote: 'Property sales require a notarial deed (Notariusz). Civil law transactions tax (PCC) may apply to certain contracts. Documents for official use may need a sworn Polish translation.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement (Oświadczenie)', lease: 'Lease Agreement (Umowa najmu)', lawyer: 'Lawyer (Adwokat / Radca prawny)', notary: 'Notariusz' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'PT', name: 'Portugal', flag: '🇵🇹', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of Portugal',
    court: 'the competent courts of Portugal',
    privacyLaw: 'GDPR and the Portuguese data-protection law',
    privacyNote: euPrivacy('The regulator is the Comissão Nacional de Proteção de Dados (CNPD)'),
    stampNote: 'Stamp Duty (Imposto do Selo) and IMT apply to property transactions, which are executed before a Notário or through an authorized property service. Leases follow registration rules.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Declaration (Declaração sob compromisso de honra)', lease: 'Lease Agreement (Contrato de Arrendamento)', lawyer: 'Lawyer (Advogado)', notary: 'Notário' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'BE', name: 'Belgium', flag: '🇧🇪', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of Belgium',
    court: 'the competent courts of Belgium',
    privacyLaw: 'GDPR and the Belgian Data Protection Act',
    privacyNote: euPrivacy('The regulator is the Belgian Data Protection Authority (APD/GBA)'),
    stampNote: 'Leases and property deeds must be registered and registration duties apply. Property sales require a notarial deed. Documents may need to be in Dutch, French or German depending on the region.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement (Huurovereenkomst / Bail)', lawyer: 'Lawyer (Advocaat / Avocat)', notary: 'Notaris / Notaire' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'AT', name: 'Austria', flag: '🇦🇹', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of the Republic of Austria',
    court: 'the competent courts of Austria',
    privacyLaw: 'GDPR and the Austrian Data Protection Act (DSG)',
    privacyNote: euPrivacy('The regulator is the Datenschutzbehörde'),
    stampNote: 'Property transfers attract transfer tax and land-register fees. Certain rental agreements incur a legal transaction fee. Notarized or certified signatures are often needed for property documents.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Tenancy Agreement (Mietvertrag)', lawyer: 'Lawyer (Rechtsanwalt)', notary: 'Notar' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'FI', name: 'Finland', flag: '🇫🇮', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of Finland',
    court: 'the competent courts of Finland',
    privacyLaw: 'GDPR and the Finnish Data Protection Act',
    privacyNote: euPrivacy('The regulator is the Office of the Data Protection Ombudsman'),
    stampNote: 'Transfer tax (varainsiirtovero) applies to real estate and share transfers. Property sales require a deed of sale witnessed by two authorized persons.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement (Vuokrasopimus)', lawyer: 'Lawyer (Asianajaja)', notary: 'Notary Public' },
    topDocs: DOCS_EUROPE,
  }),
  mk({
    code: 'GR', name: 'Greece', flag: '🇬🇷', currency: 'EUR', symbol: '€', rate: 0.93, region: 'Europe & UK',
    law: 'the laws of the Hellenic Republic (Greece)',
    court: 'the competent courts of Greece',
    privacyLaw: 'GDPR and the Greek data-protection law',
    privacyNote: euPrivacy('The regulator is the Hellenic Data Protection Authority'),
    stampNote: 'Property sales require a notarial deed and registration with the Land Registry, with transfer tax. Leases are filed electronically with the tax authority. Greek translation is usually needed for official use.',
    refundNote: REFUND_EU,
    terms: { affidavit: 'Solemn Declaration', lease: 'Lease Agreement', lawyer: 'Lawyer (Dikigoros)', notary: 'Notary (Symvolaiographos)' },
    topDocs: DOCS_EUROPE,
  }),

  /* ===================== MIDDLE EAST (GULF) ===================== */
  mk({
    code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', currency: 'AED', symbol: 'AED', rate: 3.6725, region: 'Middle East (Gulf)',
    law: 'the laws of the United Arab Emirates as applied in the relevant Emirate',
    court: 'the competent courts of the United Arab Emirates (or the relevant free-zone courts where applicable)',
    privacyLaw: 'UAE Federal Personal Data Protection Law (PDPL) and free-zone data-protection rules',
    privacyNote: generalPrivacy('The UAE PDPL applies, together with free-zone regimes such as DIFC and ADGM where relevant'),
    stampNote: 'Tenancy contracts are registered through Ejari (Dubai) or Tawtheeq (Abu Dhabi). Powers of attorney and many agreements must be notarized, and documents used abroad may need attestation by the Ministry of Foreign Affairs. Arabic is the language of the courts.',
    refundNote: REFUND_GULF,
    terms: { affidavit: 'Sworn Declaration / Affidavit', lease: 'Tenancy Contract', lawyer: 'Advocate / Legal Consultant', notary: 'Notary Public' },
    topDocs: DOCS_GULF,
  }),
  mk({
    code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR', symbol: 'SAR', rate: 3.75, region: 'Middle East (Gulf)',
    law: 'the laws of the Kingdom of Saudi Arabia',
    court: 'the competent courts of the Kingdom of Saudi Arabia',
    privacyLaw: 'Saudi Personal Data Protection Law (PDPL)',
    privacyNote: generalPrivacy('The PDPL is supervised by the Saudi Data & AI Authority (SDAIA)'),
    stampNote: 'Residential and commercial leases are registered through the EJAR network, and powers of attorney are issued through the Ministry of Justice notarial services (Najiz). Arabic is the language of the courts.',
    refundNote: REFUND_GULF,
    terms: { affidavit: 'Sworn Declaration', lease: 'Rental Contract', lawyer: 'Lawyer / Legal Counsel', notary: 'Notary Public' },
    topDocs: DOCS_GULF,
  }),
  mk({
    code: 'QA', name: 'Qatar', flag: '🇶🇦', currency: 'QAR', symbol: 'QAR', rate: 3.64, region: 'Middle East (Gulf)',
    law: 'the laws of the State of Qatar',
    court: 'the competent courts of the State of Qatar (or the Qatar Financial Centre courts where applicable)',
    privacyLaw: 'Qatar Personal Data Privacy Protection Law',
    privacyNote: generalPrivacy('The law is supervised by the National Cyber Governance and Assurance Affairs'),
    stampNote: 'Tenancy contracts are attested and registered with the competent municipal authority. Powers of attorney are notarized through the Ministry of Justice. Arabic is the language of the courts.',
    refundNote: REFUND_GULF,
    terms: { affidavit: 'Sworn Declaration', lease: 'Tenancy Contract', lawyer: 'Lawyer / Legal Counsel', notary: 'Notary Public' },
    topDocs: DOCS_GULF,
  }),
  mk({
    code: 'KW', name: 'Kuwait', flag: '🇰🇼', currency: 'KWD', symbol: 'KWD', rate: 0.307, region: 'Middle East (Gulf)',
    law: 'the laws of the State of Kuwait',
    court: 'the competent courts of the State of Kuwait',
    privacyLaw: 'Kuwait data-privacy regulations issued by CITRA',
    privacyNote: generalPrivacy('Data-privacy obligations are set by the Communication and Information Technology Regulatory Authority (CITRA)'),
    stampNote: 'Agreements and powers of attorney are generally notarized through the Ministry of Justice. Rental contracts may need attestation by the competent authority. Arabic is the language of the courts.',
    refundNote: REFUND_GULF,
    terms: { affidavit: 'Sworn Declaration', lease: 'Rental Contract', lawyer: 'Lawyer / Legal Counsel', notary: 'Notary Public' },
    topDocs: DOCS_GULF,
  }),
  mk({
    code: 'OM', name: 'Oman', flag: '🇴🇲', currency: 'OMR', symbol: 'OMR', rate: 0.385, region: 'Middle East (Gulf)',
    law: 'the laws of the Sultanate of Oman',
    court: 'the competent courts of the Sultanate of Oman',
    privacyLaw: 'Oman Personal Data Protection Law',
    privacyNote: generalPrivacy('The Personal Data Protection Law applies to the handling of personal data in Oman'),
    stampNote: 'Tenancy contracts are registered through the official tenancy registration system, and powers of attorney are notarized through the Ministry of Justice and Legal Affairs. Arabic is the language of the courts.',
    refundNote: REFUND_GULF,
    terms: { affidavit: 'Sworn Declaration', lease: 'Tenancy Contract', lawyer: 'Lawyer / Legal Counsel', notary: 'Notary Public' },
    topDocs: DOCS_GULF,
  }),
  mk({
    code: 'BH', name: 'Bahrain', flag: '🇧🇭', currency: 'BHD', symbol: 'BHD', rate: 0.376, region: 'Middle East (Gulf)',
    law: 'the laws of the Kingdom of Bahrain',
    court: 'the competent courts of the Kingdom of Bahrain',
    privacyLaw: 'Bahrain Personal Data Protection Law (PDPL)',
    privacyNote: generalPrivacy('The PDPL is supervised by the Personal Data Protection Authority'),
    stampNote: 'Tenancy contracts are registered with the Real Estate Regulatory Authority (RERA), and powers of attorney must be notarized. Arabic is the language of the courts.',
    refundNote: REFUND_GULF,
    terms: { affidavit: 'Sworn Declaration', lease: 'Tenancy Contract', lawyer: 'Lawyer / Legal Counsel', notary: 'Notary Public' },
    topDocs: DOCS_GULF,
  }),

  /* ===================== ASIA-PACIFIC ===================== */
  mk({
    code: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR', symbol: '₹', rate: 87, region: 'Asia-Pacific',
    law: 'the laws of India, including the Indian Contract Act, 1872 and the Stamp Act in force in the relevant State',
    court: 'the competent courts in India',
    privacyLaw: 'Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000',
    privacyNote: generalPrivacy('Under the Digital Personal Data Protection Act, 2023 you may access, correct and erase your personal data and nominate a person to exercise your rights'),
    stampNote: 'Documents must be executed on stamp paper (or e-stamped) of the correct value under the relevant State’s Stamp Act. Property documents, and leases for more than 11 months, must be registered. Affidavits should be notarized or attested.',
    refundNote: REFUND_IN,
    terms: { affidavit: 'Affidavit', lease: 'Rent / Leave and License Agreement', lawyer: 'Advocate', notary: 'Notary Public / Oath Commissioner' },
    topDocs: DOCS_INDIA,
  }),
  mk({
    code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD', symbol: 'A$', rate: 1.55, region: 'Asia-Pacific',
    law: 'the laws of the Australian State or Territory in which the parties reside and the Commonwealth of Australia',
    court: 'the competent courts of that State or Territory',
    privacyLaw: 'Privacy Act 1988 (Cth) and the Australian Privacy Principles',
    privacyNote: generalPrivacy('The Privacy Act 1988 and the Australian Privacy Principles apply; the regulator is the OAIC'),
    stampNote: 'Each State and Territory levies stamp (transfer) duty on property and some instruments. Statutory declarations must be witnessed by an authorized person, such as a justice of the peace.',
    refundNote: REFUND_AU,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Residential Tenancy Agreement', lawyer: 'Solicitor', notary: 'Notary Public / Justice of the Peace' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD', symbol: 'S$', rate: 1.34, region: 'Asia-Pacific',
    law: 'the laws of the Republic of Singapore',
    court: 'the courts of the Republic of Singapore',
    privacyLaw: 'Personal Data Protection Act 2012 (PDPA)',
    privacyNote: generalPrivacy('The PDPA applies; the regulator is the Personal Data Protection Commission (PDPC)'),
    stampNote: 'Stamp duty is payable on property transactions and certain instruments such as leases and share transfers, and is paid electronically to IRAS within the time limit. Affidavits are sworn before a Commissioner for Oaths.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Tenancy Agreement', lawyer: 'Advocate & Solicitor', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'JP', name: 'Japan', flag: '🇯🇵', currency: 'JPY', symbol: '¥', rate: 152, region: 'Asia-Pacific',
    law: 'the laws of Japan',
    court: 'the competent courts of Japan',
    privacyLaw: 'Act on the Protection of Personal Information (APPI)',
    privacyNote: generalPrivacy('The APPI applies; the regulator is the Personal Information Protection Commission'),
    stampNote: 'Revenue stamps (inshi-zei) are required on certain contracts and receipts above statutory thresholds. Personal seals (hanko) are customary alongside or instead of signatures. A Japanese version may be needed for official use.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement (Chintai Keiyaku)', lawyer: 'Attorney (Bengoshi)', notary: 'Notary (Kōshōnin)' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'KR', name: 'South Korea', flag: '🇰🇷', currency: 'KRW', symbol: '₩', rate: 1400, region: 'Asia-Pacific',
    law: 'the laws of the Republic of Korea',
    court: 'the competent courts of the Republic of Korea',
    privacyLaw: 'Personal Information Protection Act (PIPA)',
    privacyNote: generalPrivacy('The PIPA applies; the regulator is the Personal Information Protection Commission'),
    stampNote: 'Stamp tax applies to certain documents. Lease contracts can be given a fixed date at the local community center, and powers of attorney and some deeds are notarized. A Korean version may be needed for official use.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement (Jeonse / Wolse)', lawyer: 'Attorney (Byeonhosa)', notary: 'Notary Public' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'MY', name: 'Malaysia', flag: '🇲🇾', currency: 'MYR', symbol: 'RM', rate: 4.45, region: 'Asia-Pacific',
    law: 'the laws of Malaysia',
    court: 'the courts of Malaysia',
    privacyLaw: 'Personal Data Protection Act 2010 (PDPA)',
    privacyNote: generalPrivacy('The PDPA applies to commercial transactions; the regulator is the Personal Data Protection Commissioner'),
    stampNote: 'Agreements and tenancy agreements are stamped with the Inland Revenue Board (LHDN) through e-Duti Setem, generally within 30 days of signing. Statutory declarations are made before a Commissioner for Oaths.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Statutory Declaration / Affidavit', lease: 'Tenancy Agreement', lawyer: 'Advocate & Solicitor', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'PH', name: 'Philippines', flag: '🇵🇭', currency: 'PHP', symbol: '₱', rate: 58, region: 'Asia-Pacific',
    law: 'the laws of the Republic of the Philippines',
    court: 'the competent courts of the Philippines',
    privacyLaw: 'Data Privacy Act of 2012',
    privacyNote: generalPrivacy('The Data Privacy Act applies; the regulator is the National Privacy Commission'),
    stampNote: 'Documentary Stamp Tax applies to many documents. Deeds and affidavits should be notarized (acknowledgment or jurat) to be treated as public documents.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit / Sworn Statement', lease: 'Contract of Lease', lawyer: 'Attorney', notary: 'Notary Public' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'ID', name: 'Indonesia', flag: '🇮🇩', currency: 'IDR', symbol: 'Rp', rate: 16300, region: 'Asia-Pacific',
    law: 'the laws of the Republic of Indonesia',
    court: 'the competent courts of Indonesia',
    privacyLaw: 'Personal Data Protection Law (PDP Law)',
    privacyNote: generalPrivacy('The PDP Law applies to the processing of personal data of individuals in Indonesia'),
    stampNote: 'Electronic stamp duty (meterai) applies to certain documents. Agreements involving Indonesian parties must be made in Indonesian (bilingual drafting is recommended), and many deeds must be made before a Notaris.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Rental Agreement (Perjanjian Sewa)', lawyer: 'Advocate', notary: 'Notaris' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'TH', name: 'Thailand', flag: '🇹🇭', currency: 'THB', symbol: '฿', rate: 34.5, region: 'Asia-Pacific',
    law: 'the laws of the Kingdom of Thailand',
    court: 'the competent courts of Thailand',
    privacyLaw: 'Personal Data Protection Act B.E. 2562 (2019) (PDPA)',
    privacyNote: generalPrivacy('The PDPA applies; the regulator is the Personal Data Protection Committee'),
    stampNote: 'Stamp duty applies to leases, loans and certain instruments. Leases longer than three years must be registered at the Land Office. A Thai version may be required for official use.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement', lawyer: 'Attorney', notary: 'Notary Public' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'VN', name: 'Vietnam', flag: '🇻🇳', currency: 'VND', symbol: '₫', rate: 25500, region: 'Asia-Pacific',
    law: 'the laws of the Socialist Republic of Vietnam',
    court: 'the competent courts of Vietnam',
    privacyLaw: 'Vietnam’s personal data protection law and implementing decrees',
    privacyNote: generalPrivacy('Vietnamese personal-data rules apply to the handling of personal data of individuals in Vietnam'),
    stampNote: 'Real-estate documents and many contracts must be notarized or certified at a notary office and registration fees apply. Vietnamese is required for filings with authorities.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Contract', lawyer: 'Lawyer', notary: 'Notary Public' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'NZ', name: 'New Zealand', flag: '🇳🇿', currency: 'NZD', symbol: 'NZ$', rate: 1.72, region: 'Asia-Pacific',
    law: 'the laws of New Zealand',
    court: 'the courts of New Zealand',
    privacyLaw: 'Privacy Act 2020',
    privacyNote: generalPrivacy('The Privacy Act 2020 applies; the regulator is the Office of the Privacy Commissioner'),
    stampNote: 'New Zealand does not levy a general stamp duty. Residential tenancy agreements must be in writing, and property transfers are registered with Land Information New Zealand (LINZ). Affidavits are sworn before a lawyer or justice of the peace.',
    refundNote: REFUND_NZ,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Tenancy Agreement', lawyer: 'Lawyer', notary: 'Notary Public / Justice of the Peace' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'HK', name: 'Hong Kong', flag: '🇭🇰', currency: 'HKD', symbol: 'HK$', rate: 7.8, region: 'Asia-Pacific',
    law: 'the laws of the Hong Kong Special Administrative Region',
    court: 'the courts of the Hong Kong Special Administrative Region',
    privacyLaw: 'Personal Data (Privacy) Ordinance (PDPO)',
    privacyNote: generalPrivacy('The PDPO applies; the regulator is the Office of the Privacy Commissioner for Personal Data'),
    stampNote: 'Stamp duty is payable on leases, property and share transfers and must be paid to the Inland Revenue Department within the prescribed period. Affidavits are sworn before a Commissioner for Oaths.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit / Statutory Declaration', lease: 'Tenancy Agreement', lawyer: 'Solicitor', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'TW', name: 'Taiwan', flag: '🇹🇼', currency: 'TWD', symbol: 'NT$', rate: 32.5, region: 'Asia-Pacific',
    law: 'the laws of the Republic of China (Taiwan)',
    court: 'the competent courts of Taiwan',
    privacyLaw: 'Personal Data Protection Act (PDPA)',
    privacyNote: generalPrivacy('The PDPA applies to the collection and use of personal data in Taiwan'),
    stampNote: 'Stamp tax may apply to certain contracts and receipts. Real-estate transfers are registered with the Land Administration Bureau, and powers of attorney are commonly notarized.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement', lawyer: 'Attorney', notary: 'Notary Public' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'BD', name: 'Bangladesh', flag: '🇧🇩', currency: 'BDT', symbol: '৳', rate: 122, region: 'Asia-Pacific',
    law: 'the laws of the People’s Republic of Bangladesh',
    court: 'the competent courts of Bangladesh',
    privacyLaw: 'applicable Bangladeshi data-protection and cyber-security laws',
    privacyNote: generalPrivacy('Bangladeshi data-protection and cyber-security laws apply to personal data handled in Bangladesh'),
    stampNote: 'Documents must be executed on non-judicial stamp paper of the prescribed value, and property deeds must be registered at the Sub-Registrar’s office. Affidavits are sworn before a notary or magistrate.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit', lease: 'Rental Agreement (Bhara Chukti)', lawyer: 'Advocate', notary: 'Notary Public' },
    topDocs: DOCS_APAC,
  }),
  mk({
    code: 'PK', name: 'Pakistan', flag: '🇵🇰', currency: 'PKR', symbol: '₨', rate: 280, region: 'Asia-Pacific',
    law: 'the laws of the Islamic Republic of Pakistan',
    court: 'the competent courts of Pakistan',
    privacyLaw: 'applicable Pakistani data-protection and cyber laws',
    privacyNote: generalPrivacy('Pakistani cyber and data-protection laws apply to personal data handled in Pakistan'),
    stampNote: 'Documents must be executed on stamp paper of the correct value under the relevant provincial Stamp Act, and property documents must be registered. Affidavits are attested by an oath commissioner or notary public.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit', lease: 'Rent Agreement', lawyer: 'Advocate', notary: 'Notary Public / Oath Commissioner' },
    topDocs: DOCS_APAC,
  }),

  /* ===================== AFRICA & SOUTH AMERICA (+ TÜRKIYE) ===================== */
  mk({
    code: 'ZA', name: 'South Africa', flag: '🇿🇦', currency: 'ZAR', symbol: 'R', rate: 18.2, region: 'Africa & South America',
    law: 'the laws of the Republic of South Africa',
    court: 'the competent courts of the Republic of South Africa',
    privacyLaw: 'Protection of Personal Information Act (POPIA)',
    privacyNote: generalPrivacy('POPIA applies; the regulator is the Information Regulator'),
    stampNote: 'Transfer duty applies to property transactions, and transfers are registered at the Deeds Office by a conveyancer. Sales of land must be in writing and signed. Affidavits are sworn before a Commissioner of Oaths.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit / Sworn Declaration', lease: 'Lease Agreement', lawyer: 'Attorney', notary: 'Notary Public / Commissioner of Oaths' },
    topDocs: DOCS_AFRICA,
  }),
  mk({
    code: 'NG', name: 'Nigeria', flag: '🇳🇬', currency: 'NGN', symbol: '₦', rate: 1550, region: 'Africa & South America',
    law: 'the laws of the Federal Republic of Nigeria',
    court: 'the competent courts of Nigeria',
    privacyLaw: 'Nigeria Data Protection Act 2023',
    privacyNote: generalPrivacy('The Nigeria Data Protection Act 2023 applies; the regulator is the Nigeria Data Protection Commission'),
    stampNote: 'Stamp duties apply to many instruments and are paid through the relevant tax authority. Affidavits are sworn before a Commissioner for Oaths at the High Court registry.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit', lease: 'Tenancy Agreement', lawyer: 'Legal Practitioner', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_AFRICA,
  }),
  mk({
    code: 'KE', name: 'Kenya', flag: '🇰🇪', currency: 'KES', symbol: 'KSh', rate: 129, region: 'Africa & South America',
    law: 'the laws of the Republic of Kenya',
    court: 'the competent courts of Kenya',
    privacyLaw: 'Data Protection Act, 2019',
    privacyNote: generalPrivacy('The Data Protection Act, 2019 applies; the regulator is the Office of the Data Protection Commissioner'),
    stampNote: 'Stamp duty is payable on property transfers, leases and certain instruments, and documents are stamped through the Kenya Revenue Authority. Affidavits are sworn before an Advocate who is a Commissioner for Oaths.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Affidavit', lease: 'Tenancy / Lease Agreement', lawyer: 'Advocate', notary: 'Notary Public / Commissioner for Oaths' },
    topDocs: DOCS_AFRICA,
  }),
  mk({
    code: 'EG', name: 'Egypt', flag: '🇪🇬', currency: 'EGP', symbol: 'E£', rate: 50, region: 'Africa & South America',
    law: 'the laws of the Arab Republic of Egypt',
    court: 'the competent courts of Egypt',
    privacyLaw: 'Egypt’s Personal Data Protection Law',
    privacyNote: generalPrivacy('Egypt’s Personal Data Protection Law applies to the processing of personal data'),
    stampNote: 'Stamp duty applies to certain contracts. Real-estate sales and powers of attorney require notarization at the Real Estate Registry (Shahr Aqari) or a notary office, and documents for court use must be in Arabic.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Declaration', lease: 'Lease Contract', lawyer: 'Lawyer', notary: 'Notary Public' },
    topDocs: DOCS_AFRICA,
  }),
  mk({
    code: 'BR', name: 'Brazil', flag: '🇧🇷', currency: 'BRL', symbol: 'R$', rate: 5.7, region: 'Africa & South America',
    law: 'the laws of the Federative Republic of Brazil',
    court: 'the competent courts of Brazil',
    privacyLaw: 'Lei Geral de Proteção de Dados (LGPD)',
    privacyNote: generalPrivacy('The LGPD applies; the regulator is the Autoridade Nacional de Proteção de Dados (ANPD)'),
    stampNote: 'Property deeds require a public deed (escritura pública) at a Cartório and registration, with ITBI transfer tax. Portuguese is required for official use, and foreign documents need a sworn translation.',
    refundNote: 'Under the Consumer Defense Code, remote purchases carry a 7-day right of withdrawal. For digital templates delivered instantly, this right ends once the PDF has been generated. If a template is defective or could not be delivered, we refund the price in full.',
    terms: { affidavit: 'Sworn Declaration (Declaração)', lease: 'Lease Agreement (Contrato de Locação)', lawyer: 'Lawyer (Advogado)', notary: 'Tabelião (Cartório)' },
    topDocs: DOCS_LATAM,
  }),
  mk({
    code: 'AR', name: 'Argentina', flag: '🇦🇷', currency: 'ARS', symbol: 'AR$', rate: 1050, region: 'Africa & South America',
    law: 'the laws of the Argentine Republic',
    court: 'the competent courts of Argentina',
    privacyLaw: 'Argentina’s Personal Data Protection Law',
    privacyNote: generalPrivacy('Argentina’s Personal Data Protection Law applies; the regulator is the Agencia de Acceso a la Información Pública'),
    stampNote: 'Stamp tax (Impuesto de Sellos) is levied by the provinces on many contracts. Property transfers require a deed before an Escribano Público.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Declaration (Declaración Jurada)', lease: 'Lease Agreement (Contrato de Locación)', lawyer: 'Lawyer (Abogado)', notary: 'Escribano Público' },
    topDocs: DOCS_LATAM,
  }),
  mk({
    code: 'CL', name: 'Chile', flag: '🇨🇱', currency: 'CLP', symbol: 'CL$', rate: 960, region: 'Africa & South America',
    law: 'the laws of the Republic of Chile',
    court: 'the competent courts of Chile',
    privacyLaw: 'Chile’s personal data protection law',
    privacyNote: generalPrivacy('Chile’s personal data protection law applies to the processing of personal data'),
    stampNote: 'Stamp tax (Impuesto de Timbres y Estampillas) applies to credit documents and certain instruments. Property transfers require a public deed before a Notario and registration with the Conservador de Bienes Raíces.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Declaration (Declaración Jurada)', lease: 'Lease Agreement (Contrato de Arriendo)', lawyer: 'Lawyer (Abogado)', notary: 'Notario Público' },
    topDocs: DOCS_LATAM,
  }),
  mk({
    code: 'CO', name: 'Colombia', flag: '🇨🇴', currency: 'COP', symbol: 'COL$', rate: 4200, region: 'Africa & South America',
    law: 'the laws of the Republic of Colombia',
    court: 'the competent courts of Colombia',
    privacyLaw: 'Habeas Data Law (Law 1581 of 2012)',
    privacyNote: generalPrivacy('The Habeas Data Law applies; the regulator is the Superintendencia de Industria y Comercio'),
    stampNote: 'Stamp duty (impuesto de timbre) may apply to certain contracts above statutory thresholds. Property deeds are executed before a Notario and registered. Spanish is required for official use.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Declaration (Declaración Juramentada)', lease: 'Lease Agreement (Contrato de Arrendamiento)', lawyer: 'Lawyer (Abogado)', notary: 'Notario' },
    topDocs: DOCS_LATAM,
  }),
  mk({
    code: 'TR', name: 'Turkey', flag: '🇹🇷', currency: 'TRY', symbol: '₺', rate: 42, region: 'Africa & South America',
    law: 'the laws of the Republic of Türkiye',
    court: 'the competent courts of Türkiye',
    privacyLaw: 'Personal Data Protection Law No. 6698 (KVKK)',
    privacyNote: generalPrivacy('The KVKK applies; the regulator is the Personal Data Protection Authority (KVKK)'),
    stampNote: 'Stamp tax (damga vergisi) applies to most signed contracts and is calculated on the contract value. Property sales are executed at the Land Registry (Tapu) and powers of attorney require a notary (Noter). A Turkish version may be needed for official use.',
    refundNote: REFUND_DEFAULT,
    terms: { affidavit: 'Sworn Statement', lease: 'Lease Agreement (Kira Sözleşmesi)', lawyer: 'Lawyer (Avukat)', notary: 'Noter' },
    topDocs: DOCS_LATAM,
  }),
];

export const COUNTRY_MAP: Record<string, Country> = COUNTRIES.reduce(
  (acc, c) => {
    acc[c.code] = c;
    return acc;
  },
  {} as Record<string, Country>
);

export const REGION_ORDER: Region[] = ['North America', 'Europe & UK', 'Middle East (Gulf)', 'Asia-Pacific', 'Africa & South America'];

export const DEFAULT_COUNTRY = 'US';

/** Guess the visitor's country from browser language / time zone (falls back to the United States). */
export function detectCountry(): string {
  try {
    const langs = [...(navigator.languages ?? []), navigator.language].filter(Boolean);
    for (const l of langs) {
      const m = /-([A-Za-z]{2})\b/.exec(l);
      if (m && COUNTRY_MAP[m[1].toUpperCase()]) return m[1].toUpperCase();
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const tzMap: Record<string, string> = {
      'Asia/Calcutta': 'IN', 'Asia/Kolkata': 'IN', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA',
      'Asia/Kuwait': 'KW', 'Asia/Muscat': 'OM', 'Asia/Bahrain': 'BH', 'Asia/Singapore': 'SG', 'Asia/Tokyo': 'JP',
      'Asia/Seoul': 'KR', 'Asia/Manila': 'PH', 'Asia/Jakarta': 'ID', 'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN',
      'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW', 'Asia/Dhaka': 'BD', 'Asia/Karachi': 'PK', 'Asia/Kuala_Lumpur': 'MY',
      'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Africa/Johannesburg': 'ZA', 'Africa/Lagos': 'NG',
      'Africa/Nairobi': 'KE', 'Africa/Cairo': 'EG', 'America/Sao_Paulo': 'BR', 'America/Argentina/Buenos_Aires': 'AR',
      'America/Santiago': 'CL', 'America/Bogota': 'CO', 'America/Mexico_City': 'MX', 'Europe/Istanbul': 'TR',
      'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Pacific/Auckland': 'NZ',
    };
    if (tzMap[tz]) return tzMap[tz];
  } catch {
    /* ignore */
  }
  return DEFAULT_COUNTRY;
}
