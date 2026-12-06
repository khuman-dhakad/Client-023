# Ariful Islam — Meta Ads Specialist & Mentor Website

Live: https://arifulislam-tau.vercel.app/

A fast, static, mobile-first website built with plain HTML, CSS, and vanilla JavaScript. Designed around performance marketing ledgers and Ads Manager reporting tables.

## 1. Editing Content & Translations
- **Main copy & placeholders:** Open `index.html` and search for `[` (e.g., `[CLIENT NAME]`, `[XX]+`, `[$XXX]`, `8801XXXXXXXXX`, `hello@arifulislam.example`) to replace all placeholders with your verified numbers, case studies, and contact details.
- **English / Bangla (`EN / বাংলা`) toggle:** All translatable strings are stored in the `TRANSLATIONS` object at the bottom of `script.js`. Add `data-i18n="your_key"` to any HTML element and add its `en` / `bn` text in `script.js`.

## 2. Swapping Images (WebP Recommended)
Placeholder SVGs currently live in `assets/` so there are no broken images:
1. Convert your real photos and screenshots to `.webp` (for fast mobile loading from Facebook).
2. Save them in `assets/`:
   - `assets/ariful-portrait.webp` (`480x560` or `6:7` portrait — **keep `fetchpriority="high"` and do not add `loading="lazy"`**).
   - `assets/case-study-1.webp`, `case-study-2.webp`, `case-study-3.webp` (`16:10` Ads Manager screenshots).
   - `assets/wa-proof-1.webp`, `wa-proof-2.webp` (WhatsApp / Messenger feedback screenshots).
3. Update the `src="assets/..."` attributes in `index.html`.

## 3. Connecting Pixel, Analytics, Calendly & Forms
- **Google Analytics 4 & Meta Pixel:** Uncomment the two blocks in the `<head>` of `index.html` and replace `G-XXXXXXXXXX` and `YOUR_PIXEL_ID_HERE`.
- **Calendly:** In `#contact` (`index.html`), replace `.calendly-placeholder` with your Calendly inline embed code.
- **Forms (Netlify Forms or Formspree):**
  - **Netlify Forms:** Already configured with `data-netlify="true"` on both `#checklist` and `#contact` forms. Deploy to Netlify and submissions appear in your Netlify dashboard.
  - **Formspree:** Remove `data-netlify="true"` and set `action="https://formspree.io/f/YOUR_FORM_ID"` on each `<form>`.
  - 
## 4. Deploying to Netlify or Vercel
- **Netlify:** Drag and drop this folder into Netlify Drop, or connect the Git repository with build command *(none)* and publish directory `.`.
- **Vercel:** Run `npx vercel` in this folder or import the Git repository as a static site (`Other` preset, output directory `.`).

