"use client";

import { useState } from "react";
import type { Offer } from "@/api/admin/offers.api";
import { OffersIcon, PlusIcon } from "@/assets/icons";
import { Badge, Button, Checkbox, EmptyState, ErrorState, PageHeader, Spinner, Table, TableCell, TableRow } from "@/components/ui";
import { useArchiveOffer, useOffers } from "@/hooks/use-offers";
import { ApiError } from "@/lib/api-client";
import { OfferEditor } from "./OfferEditor";
import { ruleText, targetText } from "./offer-form";

/*
  Offers (owners / managers): what runs at the counter by itself — % or ₹ off items, buy X get Y, bundles,
  spend-and-save — and coupon codes. The counter picks the best offer for each item; a discount the cashier
  gives by hand replaces it. Stopping an offer keeps it on the bills that used it.
*/

const COLUMNS = [{ label: "Offer" }, { label: "Applies to" }, { label: "When" }, { label: "Coupon" }, { label: "Actions", isLabelHidden: true }];

/** YYYY-MM-DD on this computer's clock (the store's day). */
const todayIso = () => new Date().toLocaleDateString("en-CA");

const dateText = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function statusOf(offer: Offer, today: string): { label: string; tone: "success" | "neutral" | "warning" } {
  if (offer.isArchived) return { label: "Stopped", tone: "neutral" };
  if (offer.startsOn > today) return { label: "Starts later", tone: "neutral" };
  if (offer.endsOn && offer.endsOn < today) return { label: "Ended", tone: "neutral" };
  if (offer.maxUses !== null && offer.uses >= offer.maxUses) return { label: "Used up", tone: "warning" };
  return { label: "On", tone: "success" };
}

function OfferRow({ slug, offer, today, onEdit }: { slug: string; offer: Offer; today: string; onEdit: () => void }) {
  const archive = useArchiveOffer(slug);
  const status = statusOf(offer, today);
  return (
    <TableRow>
      <TableCell>
        <span className="font-medium text-fg">{offer.name}</span>
        <span className="block text-xs text-subtle">{ruleText(offer.rule)}</span>
      </TableCell>
      <TableCell isMuted>{targetText(offer)}</TableCell>
      <TableCell isMuted>
        {dateText(offer.startsOn)} – {offer.endsOn ? dateText(offer.endsOn) : "until stopped"}
        <span className="mt-1 block">
          <Badge tone={status.tone}>{status.label}</Badge>
        </span>
      </TableCell>
      <TableCell className="tabular-nums">
        {offer.couponCode ? (
          <>
            <span className="font-semibold">{offer.couponCode}</span>
            <span className="block text-xs text-subtle">
              {offer.uses} used{offer.maxUses !== null ? ` of ${offer.maxUses}` : ""}
            </span>
          </>
        ) : (
          <span className="text-subtle">Automatic</span>
        )}
      </TableCell>
      <TableCell>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onPress={onEdit}>
            Change
          </Button>
          <Button variant="ghost" size="sm" isLoading={archive.isPending} onPress={() => archive.mutate({ id: offer.id, isArchived: !offer.isArchived })}>
            {offer.isArchived ? "Start again" : "Stop"}
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function OfferList({ slug, offers, today, onEdit }: { slug: string; offers: Offer[]; today: string; onEdit: (offer: Offer) => void }) {
  if (offers.length === 0) {
    return (
      <EmptyState title="No offers yet" icon={OffersIcon}>
        Create one — 20% off kurtas, buy 2 get 1, spend ₹3,000 get ₹300 off — and the counter applies it by itself.
      </EmptyState>
    );
  }
  return (
    <Table caption="Offers" columns={COLUMNS}>
      {offers.map((o) => (
        <OfferRow key={o.id} slug={slug} offer={o} today={today} onEdit={() => onEdit(o)} />
      ))}
    </Table>
  );
}

export function OffersScreen({ slug }: { slug: string }) {
  const [isShowingStopped, setIsShowingStopped] = useState(false);
  const [editing, setEditing] = useState<Offer | "new" | null>(null);
  const offers = useOffers(slug, isShowingStopped);
  const today = todayIso();
  const error = offers.error instanceof ApiError ? offers.error : null;
  const editor =
    editing === null ? null : (
      <OfferEditor
        key={editing === "new" ? "new" : editing.id}
        slug={slug}
        offer={editing === "new" ? null : editing}
        today={today}
        onDone={() => setEditing(null)}
      />
    );
  return (
    <div>
      <PageHeader
        title="Offers"
        description="Applied by themselves at the counter: the best one for each item. Coupons apply when typed."
        actions={
          <Button icon={PlusIcon} onPress={() => setEditing("new")} isDisabled={editing !== null}>
            New offer
          </Button>
        }
      />
      <div className="flex flex-col gap-6">
        {editor}
        <Checkbox label="Show stopped offers" isChecked={isShowingStopped} onChange={setIsShowingStopped} />
        {offers.isPending ? <Spinner label="Loading offers" /> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        {offers.data ? <OfferList slug={slug} offers={offers.data} today={today} onEdit={setEditing} /> : null}
      </div>
    </div>
  );
}
