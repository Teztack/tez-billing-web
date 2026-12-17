"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelBill,
  createStyle,
  getStyle,
  getWebsiteContent,
  installDomain,
  listAttributes,
  listStyles,
  receiveStock,
  setStyleOnWebsite,
  updateStoreSettings,
  updateWebsiteContent,
  type NewStyle,
} from "@/api/admin/retail-admin.api";
import type { WebsiteContent } from "@/api/public/website.api";
import type { StoreSettings } from "@/api/retail.types";

/* React Query hooks for owners / managers: catalog, stock in, settings, cancelling bills. */

export const useAttributes = (slug: string) => useQuery({ queryKey: ["attributes", slug], queryFn: () => listAttributes(slug) });

export function useInstallDomain(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (domain: string) => installDomain(slug, domain),
    onSuccess: () => client.invalidateQueries({ queryKey: ["attributes", slug] }),
  });
}

export const useStyles = (slug: string, page: number) =>
  useQuery({ queryKey: ["styles", slug, page], queryFn: () => listStyles(slug, page), placeholderData: keepPreviousData });

export const useStyle = (slug: string, id: string) => useQuery({ queryKey: ["styles", slug, "one", id], queryFn: () => getStyle(slug, id) });

export function useCreateStyle(slug: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (style: NewStyle) => createStyle(slug, style), onSuccess: () => client.invalidateQueries({ queryKey: ["styles", slug] }) });
}

export const useReceiveStock = (slug: string) => useMutation({ mutationFn: (receipt: Parameters<typeof receiveStock>[1]) => receiveStock(slug, receipt) });

export function useUpdateSettings(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<StoreSettings>) => updateStoreSettings(slug, patch),
    onSuccess: (data) => client.setQueryData(["store-settings", slug], data),
  });
}

export const useWebsiteContent = (slug: string) => useQuery({ queryKey: ["website", slug], queryFn: () => getWebsiteContent(slug) });

export function useUpdateWebsite(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<WebsiteContent>) => updateWebsiteContent(slug, patch),
    onSuccess: (data) => client.setQueryData(["website", slug], data),
  });
}

export function useStyleOnWebsite(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; showOnWebsite: boolean }) => setStyleOnWebsite(slug, v.id, v.showOnWebsite),
    onSuccess: () => client.invalidateQueries({ queryKey: ["styles", slug] }),
  });
}

export function useCancelBill(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => cancelBill(slug, v.id, v.reason),
    onSuccess: () => client.invalidateQueries({ queryKey: ["bills", slug] }),
  });
}
