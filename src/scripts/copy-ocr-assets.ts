/**
 * Copies what the bill reader needs into public/ocr, from installed packages (runs after `bun install`):
 *   tesseract.js's worker, its WebAssembly engine (LSTM builds) and English language data, and pdf.js's worker.
 * The browser loads them from this site, so the Content-Security-Policy stays "self" only and bills never leave
 * the owner's computer while they are read (web ADR-0003). public/ocr is generated: it isn't committed.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dir, "..", "..");
const out = join(root, "public", "ocr");
const modules = join(root, "node_modules");

const FILES: Array<[from: string, to: string]> = [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
  ["tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"],
  ["tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"],
  ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "eng.traineddata.gz"],
  ["pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.min.mjs"],
];

mkdirSync(out, { recursive: true });
let copied = 0;
for (const [from, to] of FILES) {
  const source = join(modules, from);
  if (!existsSync(source)) {
    process.stderr.write(`bill reader: ${from} is missing (run bun install)\n`);
    continue;
  }
  mkdirSync(dirname(join(out, to)), { recursive: true });
  copyFileSync(source, join(out, to));
  copied++;
}
process.stdout.write(`bill reader: ${copied} of ${FILES.length} files in public/ocr\n`);
