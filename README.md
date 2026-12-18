# GlobalDocx Pro

Automated global document drafting: **76 templates + a free invoice maker, 50 countries**, live preview, inline editing,
PDF download and print, PayPal checkout, and a PIN-protected admin panel.
Built with **Vite + React 18 + TypeScript + Tailwind CSS**. No backend needed; deploy as a static site.

## Deploy in 5 minutes (GitHub + Vercel)

1. Create a new GitHub repository and upload everything in this folder (do **not** upload `node_modules` or `dist`).
2. On [vercel.com](https://vercel.com) choose **Add New > Project**, import the repository, and press **Deploy**.
   Vercel detects Vite automatically (`npm run build`, output `dist`).
3. Open the live site, scroll to the footer, click **Admin** (default PIN **1234**) and change the PIN straight away.

## Add your PayPal details

Either edit `src/config/paypal.ts` (look for `PASTE YOUR LIVE PAYPAL CLIENT ID OR PAYPAL.ME LINK HERE`),
or open **Admin > PayPal** and paste them there.

* **Live Client ID** (developer.paypal.com > Apps & Credentials > Live) turns on PayPal Smart Buttons (PayPal + cards).
  Payments are captured and verified by PayPal in the browser.
* **PayPal.me link** (for example `https://paypal.me/YourName`) is the worldwide fallback. The amount and currency are added to the link
  automatically. PayPal cannot report these payments back to a static website, so the customer confirms payment and you should check your
  PayPal activity.
* Currencies PayPal cannot charge outside their home country (AED, SAR, INR, KRW, BRL, ZAR, ...) are charged in USD automatically.

## Publish admin changes to every visitor

Admin edits (ticker, notes, prices, PayPal, branding text) are saved in *your* browser. To publish them:
**Admin > Publish > Export settings**, replace `public/globaldocx-updates.json` in your repository with the downloaded file and commit.
Vercel redeploys and every visitor gets the update. The PIN is never exported.

## Your logo

Replace `public/logo.png` (square PNG, transparent background) and `public/logo-full-transparent.png`, or upload one in
**Admin > Branding** (stored in that browser only). Favicons and PWA icons are in `public/` and `public/icons/`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Type-check and production build (this is what Vercel runs) |
| `npm run validate` | Checks all 76 templates and 50 countries (tokens, fields, prices, flags) |
| `npm run qa` | Renders every template for every country (3,800 documents) and flags text problems |

## Project structure

```
src/
  config/      paypal.ts (PayPal defaults), brand.ts (name, logo, disclaimer text)
  data/        countries.ts (50 countries), categories.ts, templates/*.ts (one file per category)
  lib/         engine (placeholders, clause numbering), pricing, pdf, paypal, search, settings
  components/  UI: header, country picker, studio (editor + preview), invoice, checkout, admin, legal modals
public/        logo, icons, manifest, service worker, globaldocx-updates.json, fonts
scripts/       validate-data.ts, qa-render.ts
```

### Adding or editing a template

Templates are plain TypeScript in `src/data/templates/`. Use `{{fieldKey}}` for form values and the country tokens
`{{country}} {{currency}} {{symbol}} {{law}} {{court}} {{stamp}} {{privacy}} {{affidavit}} {{lease}} {{lawyer}} {{notary}} {{today}}`.
Run `npm run validate` after editing.

## Important notes

* GlobalDocx Pro is document-automation software, **not a law firm**. Review the templates with a lawyer in your target countries
  before selling them, and set the "Rules verified as of" date in Admin only after you have actually checked the rules.
* Exchange rates in `src/data/countries.ts` are indicative; update them occasionally.
* Copy protection (disabled right-click, selection, Ctrl+C/U/S on the unpaid preview) and the "unlocked" state are client-side
  deterrents, as with any static site. A determined technical user can bypass them. For strict enforcement add a server that
  verifies PayPal orders.
* The admin PIN is a browser-side convenience lock, not server security.
* Flag artwork: Twemoji Country Flags font (CC-BY 4.0, license in `public/fonts/`). Fonts: Inter and Source Serif 4 (SIL OFL).
