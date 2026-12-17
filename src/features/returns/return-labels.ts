import type { RefundMode, ReturnReason } from "@/api/account/returns.api";

/* The words the counter sees for return reasons and refund options. */

export const REASONS: Array<{ value: ReturnReason; label: string }> = [
  { value: "size_issue", label: "Size doesn't fit" },
  { value: "defect", label: "Defect or damage" },
  { value: "colour_mismatch", label: "Colour not as expected" },
  { value: "not_as_expected", label: "Not as expected" },
  { value: "changed_mind", label: "Changed mind" },
  { value: "other", label: "Other" },
];

export const REFUND_LABEL: Record<RefundMode, string> = {
  cash: "Cash back",
  upi: "UPI back",
  card: "Card back",
  credit_note: "Credit note (exchange)",
};

export const reasonLabel = (reason: ReturnReason): string => REASONS.find((r) => r.value === reason)?.label ?? reason;
