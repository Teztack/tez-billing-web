import type { RefundMode, ReturnReason } from "@/api/account/returns.api";
import { RETURN_REASONS } from "@/lib/labels";

/* The words the counter sees for return reasons and refund options (reason names live in lib/labels.ts). */

export const REASONS = RETURN_REASONS as Array<{ value: ReturnReason; label: string }>;

export const REFUND_LABEL: Record<RefundMode, string> = {
  cash: "Cash back",
  upi: "UPI back",
  card: "Card back",
  credit_note: "Credit note (exchange)",
};

export { reasonLabel } from "@/lib/labels";
