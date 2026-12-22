"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createOffer, listOffers, setOfferArchived, updateOffer, type OfferInput } from "@/api/admin/offers.api";

/* React Query hooks for the Offers screen. A change refetches the list (and the counter's quotes reprice). */

const OFFERS = "offers";

export const useOffers = (slug: string, includeArchived: boolean) =>
  useQuery({ queryKey: [OFFERS, slug, includeArchived], queryFn: () => listOffers(slug, includeArchived) });

function useOfferChange<V>(slug: string, change: (v: V) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: [OFFERS, slug] }), client.invalidateQueries({ queryKey: ["quote", slug] })]),
  });
}

export const useCreateOffer = (slug: string) => useOfferChange(slug, (input: OfferInput) => createOffer(slug, input));

export const useUpdateOffer = (slug: string) => useOfferChange(slug, ({ id, input }: { id: string; input: OfferInput }) => updateOffer(slug, id, input));

export const useArchiveOffer = (slug: string) =>
  useOfferChange(slug, ({ id, isArchived }: { id: string; isArchived: boolean }) => setOfferArchived(slug, id, isArchived));
