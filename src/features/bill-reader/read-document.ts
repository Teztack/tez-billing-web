"use client";

import { isScannedPage, linesFromPieces, type TextPiece } from "./text-lines";

/*
  Reads a bill in the browser (web ADR-0003): a PDF's own text when it has some (exact, instant), otherwise free
  OCR (Tesseract, via tesseract.js) on the photo or the scanned page. The engines load only when a bill is read,
  from this site (public/ocr), so nothing is sent anywhere while reading.
*/

const ASSETS = "/ocr/";
const RENDER_SCALE = 2;
const PERCENT = 100;

export type Progress = (message: string) => void;

type Recognize = (image: HTMLCanvasElement | File) => Promise<string[]>;

/** One Tesseract worker for the whole document; ended when the document is read. */
async function startOcr(onProgress: Progress): Promise<{ recognize: Recognize; stop: () => Promise<void> }> {
  onProgress("Loading the text reader (the first time takes a moment)…");
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: `${ASSETS}worker.min.js`,
    corePath: ASSETS,
    langPath: ASSETS,
    gzip: true,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress(`Reading the text… ${Math.round(m.progress * PERCENT)}%`);
    },
  });
  return {
    recognize: async (image) =>
      (await worker.recognize(image)).data.text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    stop: async () => {
      await worker.terminate();
    },
  };
}

interface PdfPage {
  getTextContent: () => Promise<{ items: unknown[] }>;
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: { canvas: HTMLCanvasElement; viewport: { width: number; height: number } }) => { promise: Promise<void> };
}

const piecesOf = (items: unknown[]): TextPiece[] =>
  items.flatMap((item) => {
    const i = item as { str?: string; transform?: number[]; width?: number };
    return typeof i.str === "string" && i.transform ? [{ text: i.str, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0, width: i.width ?? 0 }] : [];
  });

async function renderPage(page: PdfPage): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale: RENDER_SCALE });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

async function readPdf(file: File, onProgress: Progress): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${ASSETS}pdf.worker.min.mjs`;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  let ocr: Awaited<ReturnType<typeof startOcr>> | null = null;
  const lines: string[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      onProgress(`Page ${n} of ${doc.numPages}…`);
      const page = (await doc.getPage(n)) as unknown as PdfPage;
      const text = linesFromPieces(piecesOf((await page.getTextContent()).items));
      if (!isScannedPage(text)) {
        lines.push(...text);
        continue;
      }
      ocr ??= await startOcr(onProgress);
      lines.push(...(await ocr.recognize(await renderPage(page))));
    }
  } finally {
    await ocr?.stop();
  }
  return lines;
}

/** The bill's text, line by line. */
export async function readDocument(file: File, onProgress: Progress): Promise<string[]> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) return readPdf(file, onProgress);
  const ocr = await startOcr(onProgress);
  try {
    return await ocr.recognize(file);
  } finally {
    await ocr.stop();
  }
}
