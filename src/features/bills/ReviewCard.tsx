"use client";

import type { Bill } from "@/api/retail.types";
import { AlertIcon } from "@/assets/icons";
import { Button, Card, ErrorState } from "@/components/ui";
import { useMarkReviewed } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";

/*
  A bill a phone issued offline with a discount or udhar past a limit: the customer already has it, so the
  server recorded it and flagged it. Owners and managers see why, and mark it reviewed once they have looked.
*/

const whenText = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function ReviewCard({ slug, bill, canReview }: { slug: string; bill: Bill; canReview: boolean }) {
  const review = useMarkReviewed(slug);
  if (!bill.reviewNote) return null;
  const error = review.error instanceof ApiError ? review.error : null;
  return (
    <Card as="section" title={bill.isReviewNeeded ? "Needs review" : "Reviewed"} className="no-print">
      <div className="flex flex-col gap-4">
        <p className="flex items-start gap-2 text-sm text-fg">
          <AlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          {bill.reviewNote}
        </p>
        {bill.reviewedAt ? <p className="text-sm text-muted">Reviewed {whenText(bill.reviewedAt)}.</p> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        {bill.isReviewNeeded && canReview ? (
          <div>
            <Button variant="secondary" isLoading={review.isPending} onPress={() => review.mutate(bill.id)}>
              {review.isPending ? "Saving…" : "Mark as reviewed"}
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
