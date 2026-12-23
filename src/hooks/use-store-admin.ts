"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  cancelBill,
  markBillReviewed,
  createStyle,
  deleteStyle,
  getStyle,
  getWebsiteContent,
  importCatalog,
  installDomain,
  listAttributes,
  listStyles,
  receiveStock,
  setStyleArchived,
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

/**
 * The catalog attributes, set up by themselves: a new store gets the clothing set (categories, sizes, colours,
 * GST slabs) the first time anyone opens the catalog, with no setup step. Pending until they are there.
 */
export function useCatalogAttributes(slug: string) {
  const attributes = useAttributes(slug);
  const install = useInstallDomain(slug);
  const isEmpty = attributes.data?.length === 0;
  const { isIdle, mutate } = install;
  useEffect(() => {
    if (isEmpty && isIdle) mutate("clothing");
  }, [isEmpty, isIdle, mutate]);
  return { data: attributes.data, isPending: attributes.isPending || (isEmpty && !install.isError), error: attributes.error ?? install.error };
}

export const useStyles = (slug: string, page: number, isArchived = false) =>
  useQuery({ queryKey: ["styles", slug, page, isArchived], queryFn: () => listStyles(slug, page, isArchived), placeholderData: keepPreviousData });

/** Archive (hide everywhere, restorable) or restore a style. */
export function useArchiveStyle(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; isArchived: boolean }) => setStyleArchived(slug, v.id, v.isArchived),
    onSuccess: () => Promise.all(["styles", "stock"].map((key) => client.invalidateQueries({ queryKey: [key, slug] }))),
  });
}

/** Delete a style for good (the API refuses one that was ever sold, bought or stocked). */
export function useDeleteStyle(slug: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: string) => deleteStyle(slug, id), onSuccess: () => client.invalidateQueries({ queryKey: ["styles", slug] }) });
}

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

export function useMarkReviewed(slug: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: string) => markBillReviewed(slug, id), onSuccess: () => client.invalidateQueries({ queryKey: ["bills", slug] }) });
}

/** Import rows from a spreadsheet (a dry run checks without saving); catalog and stock refetch after a real run. */
export function useImportCatalog(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { rows: unknown[]; isDryRun: boolean }) => importCatalog(slug, v.rows, v.isDryRun),
    onSuccess: (_data, v) => (v.isDryRun ? undefined : Promise.all(["styles", "stock"].map((key) => client.invalidateQueries({ queryKey: [key, slug] })))),
  });
}
