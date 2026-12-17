/*
  Code 128 barcodes for price labels (ADR-0004 in the API repo: hand-written, no dependency).
  An all-digit value of even length uses code set C (two digits per symbol, the shortest bars); anything
  else uses set B (printable ASCII). Output is the bar/space widths in modules, starting with a bar —
  the label component draws them as SVG rectangles.
*/

// Widths of bar, space, bar, space, bar, space for symbol values 0–105, then the stop symbol (7 elements)
const PATTERNS = [
  "212222",
  "222122",
  "222221",
  "121223",
  "121322",
  "131222",
  "122213",
  "122312",
  "132212",
  "221213",
  "221312",
  "231212",
  "112232",
  "122132",
  "122231",
  "113222",
  "123122",
  "123221",
  "223211",
  "221132",
  "221231",
  "213212",
  "223112",
  "312131",
  "311222",
  "321122",
  "321221",
  "312212",
  "322112",
  "322211",
  "212123",
  "212321",
  "232121",
  "111323",
  "131123",
  "131321",
  "112313",
  "132113",
  "132311",
  "211313",
  "231113",
  "231311",
  "112133",
  "112331",
  "132131",
  "113123",
  "113321",
  "133121",
  "313121",
  "211331",
  "231131",
  "213113",
  "213311",
  "213131",
  "311123",
  "311321",
  "331121",
  "312113",
  "312311",
  "332111",
  "314111",
  "221411",
  "431111",
  "111224",
  "111422",
  "121124",
  "121421",
  "141122",
  "141221",
  "112214",
  "112412",
  "122114",
  "122411",
  "142112",
  "142211",
  "241211",
  "221114",
  "413111",
  "241112",
  "134111",
  "111242",
  "121142",
  "121241",
  "114212",
  "124112",
  "124211",
  "411212",
  "421112",
  "421211",
  "212141",
  "214121",
  "412121",
  "111143",
  "111341",
  "131141",
  "114113",
  "114311",
  "411113",
  "411311",
  "113141",
  "114131",
  "311141",
  "411131",
  "211412",
  "211214",
  "211232",
  "2331112",
];

const START_B = 104;
const START_C = 105;
const STOP = 106;
const MODULO = 103;
const ASCII_OFFSET = 32;
const FIRST_PRINTABLE = 32;
const LAST_PRINTABLE = 126;
const PAIR = 2;
const DECIMAL = 10;

/** Symbol values for the data, with its start symbol (no check symbol yet). */
export function symbolsFor(value: string): number[] {
  if (value.length > 0 && /^\d+$/.test(value) && value.length % PAIR === 0) {
    const pairs = value.match(/\d\d/g) ?? [];
    return [START_C, ...pairs.map((p) => Number(p[0]) * DECIMAL + Number(p[1]))];
  }
  const codes = [...value].map((ch) => ch.charCodeAt(0));
  if (codes.some((c) => c < FIRST_PRINTABLE || c > LAST_PRINTABLE)) throw new RangeError("Code 128 labels take printable ASCII only");
  return [START_B, ...codes.map((c) => c - ASCII_OFFSET)];
}

/** The check symbol: start value + Σ position × value, modulo 103. */
export function checkSymbol(symbols: readonly number[]): number {
  return symbols.reduce((sum, s, i) => sum + s * Math.max(1, i), 0) % MODULO;
}

/** Bar and space widths in modules for the whole barcode (start, data, check, stop), beginning with a bar. */
export function code128Widths(value: string): number[] {
  const symbols = symbolsFor(value);
  const all = [...symbols, checkSymbol(symbols), STOP];
  return all.flatMap((s) => [...(PATTERNS[s] ?? "")].map(Number));
}

export const patternCount = (): number => PATTERNS.length;
export const patternAt = (i: number): string => PATTERNS[i] ?? "";
