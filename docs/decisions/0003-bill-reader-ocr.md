# ADR-0003: Reading bills with free OCR in the browser (tesseract.js, pdf.js)

- Status: accepted (needs `tesseract.js`, `@tesseract.js-data/eng` and `pdfjs-dist` entries in tez-forge `stack.json`)
- Date: 2026-12-22

## Context

Stores receive dozens of supplier bills and price lists on paper or as PDFs; typing them in is the biggest data-entry
job in the back office. The owner chose free OCR (Tesseract) over a paid AI or cloud reader: no per-page cost, no
outside service, accepting that results need more checking.

## Decision

- **Read in the browser.** `tesseract.js` (Tesseract compiled to WebAssembly, Apache-2.0) reads photos and scanned
  pages; `pdfjs-dist` (Mozilla pdf.js, Apache-2.0) reads a PDF's own text when it has some (exact and instant) and
  renders scanned pages for OCR. Nothing is installed on the server and bills are not sent anywhere while read.
- **Served from this site.** The OCR worker, engine (LSTM builds), English language data (`@tesseract.js-data/eng`,
  MIT) and pdf.js worker are copied from `node_modules` to `public/ocr` after install
  (`src/scripts/copy-ocr-assets.ts`), not committed. The Content-Security-Policy stays "self" only; its report-only part
  allows `wasm-unsafe-eval` and same-site workers. The engines load only when a bill is read (dynamic imports).
- **Every result is reviewed.** Free OCR reads text, not tables, so `bill-text.ts` guesses the header (GSTIN, invoice
  number, date, total) and the lines (description, HSN, GST %, quantity, rate, amount) from patterns, flags lines whose
  quantity × rate doesn't make the amount, and the owner checks everything: a supplier bill becomes a purchase (lines
  matched to catalog items, supplier found by GSTIN), a price list goes through the catalog import (with a dry run).

## Consequences

- No running cost, and it works for any store without setup.
- The first read downloads about 16 MB (cached by the browser); a page takes a few seconds. English only for now
  (Hindi/Tamil data can be added the same way).
- Handwritten or poorly lit bills read badly: the review screen is where they are fixed. A paid reader (an AI vision
  model) can replace `read-document.ts` + `bill-text.ts` later without changing the review screens.

## Alternatives considered

- Tesseract on the server — an OS package to install and keep updated, and bills uploaded before review.
- An AI vision model or Google Document AI — far better on any layout, but a paid outside service (declined for now).
