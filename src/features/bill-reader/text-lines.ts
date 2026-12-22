/*
  A PDF's text comes as pieces placed on the page (x, y). Pieces on the same baseline make one line, read left
  to right; lines read top to bottom (PDF y grows upwards). A wide gap between pieces keeps a gap in the text,
  so columns stay apart for the bill reader. Pure, so it is tested without a PDF.
*/

export interface TextPiece {
  text: string;
  x: number;
  y: number;
  width: number;
}

/** Pieces within this many points of a line's baseline belong to it. */
const SAME_LINE = 3;
/** A gap wider than this (points) between two pieces becomes two spaces (a column break). */
const COLUMN_GAP = 12;

export function linesFromPieces(pieces: readonly TextPiece[]): string[] {
  const rows: Array<{ y: number; pieces: TextPiece[] }> = [];
  for (const piece of pieces.filter((p) => p.text.trim() !== "")) {
    const row = rows.find((r) => Math.abs(r.y - piece.y) <= SAME_LINE);
    if (row) row.pieces.push(piece);
    else rows.push({ y: piece.y, pieces: [piece] });
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => {
      const sorted = row.pieces.sort((a, b) => a.x - b.x);
      return sorted
        .map((p, i) => {
          const previous = sorted[i - 1];
          if (!previous) return p.text;
          const gap = p.x - (previous.x + previous.width);
          return `${gap > COLUMN_GAP ? "  " : " "}${p.text}`;
        })
        .join("")
        .replace(/ {3,}/g, "  ")
        .trim();
    })
    .filter((line) => line !== "");
}

/** Fewer letters than this on a page: it is a picture of text, not text. */
const MIN_TEXT_CHARS = 30;

/** Too little text on a page means it is a scan (a photo inside a PDF): read it with OCR instead. */
export const isScannedPage = (lines: readonly string[]): boolean => lines.join("").replace(/\s/g, "").length < MIN_TEXT_CHARS;
