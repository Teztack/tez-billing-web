"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addMessage, getTicket, listAnnouncements, listTickets, openTicket } from "@/api/account/support.api";

/* Support tickets and announcements (cached per tenant; writes refresh what they change). */

export const useTickets = (slug: string) => useQuery({ queryKey: ["tickets", slug], queryFn: () => listTickets(slug) });

export const useTicket = (slug: string, id: string) => useQuery({ queryKey: ["ticket", slug, id], queryFn: () => getTicket(slug, id) });

export const useAnnouncements = (slug: string) => useQuery({ queryKey: ["announcements", slug], queryFn: () => listAnnouncements(slug) });

export function useOpenTicket(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { subject: string; body: string }) => openTicket(slug, v),
    onSuccess: () => client.invalidateQueries({ queryKey: ["tickets", slug] }),
  });
}

export function useAddMessage(slug: string, id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => addMessage(slug, id, body),
    onSuccess: () => client.invalidateQueries({ queryKey: ["ticket", slug, id] }),
  });
}
