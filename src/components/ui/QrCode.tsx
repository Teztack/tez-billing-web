import qrcode from "qrcode-generator";
import { useMemo } from "react";

/*
  A QR code drawn as SVG (qrcode-generator, ADR-0005): crisp on screen and on paper, no image to load. One path for
  all dark modules keeps it small. `label` says what scanning it does, for screen readers.

    <QrCode value="upi://pay?pa=store@okaxis&am=499.00&cu=INR" label="Pay ₹499 by UPI" size={176} />
*/

const QUIET_ZONE = 2;
const AUTO_VERSION = 0;

function modulesPath(value: string) {
  const qr = qrcode(AUTO_VERSION, "M");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const parts: string[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) if (qr.isDark(row, col)) parts.push(`M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`);
  }
  return { d: parts.join(""), size: count + QUIET_ZONE * 2 };
}

export function QrCode({ value, label, size = 160, className }: { value: string; label: string; size?: number; className?: string }) {
  const { d, size: modules } = useMemo(() => modulesPath(value), [value]);
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${modules} ${modules}`} shapeRendering="crispEdges" className={className}>
      <title>{label}</title>
      <rect width={modules} height={modules} fill="var(--color-surface-raised)" />
      <path d={d} fill="var(--color-fg)" />
    </svg>
  );
}
