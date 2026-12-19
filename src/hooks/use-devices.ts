"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listDevices, renameDevice, setDeviceRevoked } from "@/api/admin/devices.api";

/* React Query hooks for Settings → Devices: the phones that bill offline. */

export const useDevices = (slug: string) => useQuery({ queryKey: ["devices", slug], queryFn: () => listDevices(slug) });

export function useRenameDevice(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameDevice(slug, id, name),
    onSuccess: () => client.invalidateQueries({ queryKey: ["devices", slug] }),
  });
}

/** Revoke (stops it syncing bills) or restore a device. */
export function useRevokeDevice(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isRevoked }: { id: string; isRevoked: boolean }) => setDeviceRevoked(slug, id, isRevoked),
    onSuccess: () => client.invalidateQueries({ queryKey: ["devices", slug] }),
  });
}
