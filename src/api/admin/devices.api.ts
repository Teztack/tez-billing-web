import { apiPath, request } from "@/lib/api-client";

/* Admin zone — owners / managers: phones and tablets that bill offline, each in its own invoice series (API ADR-0009). */

export interface Device {
  id: string;
  /** One character, added to the store prefix on this device's bills: KRM + A → KRMA/25-26/00041. */
  code: string;
  name: string;
  isRevoked: boolean;
  /** When it last registered or synced. */
  lastSeenAt: string;
  createdAt: string;
  series: { invoicePrefix: string; financialYear: string; nextSequence: number };
}

const send = (method: string, body: unknown = {}) => ({ method, body: JSON.stringify(body) });

export const listDevices = async (slug: string) => (await request<{ data: Device[] }>(apiPath(slug, "admin", "/devices"))).data;

export const renameDevice = async (slug: string, id: string, name: string) =>
  (await request<{ data: Device }>(apiPath(slug, "admin", `/devices/${encodeURIComponent(id)}`), send("PATCH", { name }))).data;

/** Revoke (a lost or retired phone stops syncing bills) or restore it. */
export const setDeviceRevoked = async (slug: string, id: string, isRevoked: boolean) =>
  (await request<{ data: Device }>(apiPath(slug, "admin", `/devices/${encodeURIComponent(id)}/${isRevoked ? "revoke" : "restore"}`), send("POST"))).data;
