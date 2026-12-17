/* File: lib/labels.ts — the words staff see for codes the API sends (shared by Returns, Reports, invoices). */

export const RETURN_REASONS: Array<{ value: string; label: string }> = [
  { value: "size_issue", label: "Size doesn't fit" },
  { value: "defect", label: "Defect or damage" },
  { value: "colour_mismatch", label: "Colour not as expected" },
  { value: "not_as_expected", label: "Not as expected" },
  { value: "changed_mind", label: "Changed mind" },
  { value: "other", label: "Other" },
];

export const reasonLabel = (reason: string): string => RETURN_REASONS.find((r) => r.value === reason)?.label ?? reason;

export const PAYMENT_LABEL: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  wallet: "Wallet",
  credit: "Credit (udhar)",
  credit_note: "Credit note",
};

export const paymentLabel = (mode: string): string => PAYMENT_LABEL[mode] ?? mode;
