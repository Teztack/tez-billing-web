import { http, HttpResponse } from "msw";
import type { Device } from "@/api/admin/devices.api";

/* The mock API's billing devices: one counter phone, renamable, removable and restorable. */

const zone = (path: string) => [`*/api/:slug/admin${path}`, `*/api/admin${path}`];
const notFound = () => HttpResponse.json({ error: { code: "not_found", message: "Device not found", requestId: "mock-req" } }, { status: 404 });

const devices = new Map<string, Device>([
  [
    "dev-1",
    {
      id: "dev-1",
      code: "A",
      name: "Counter phone",
      isRevoked: false,
      lastSeenAt: "2026-12-18T10:30:00.000Z",
      createdAt: "2026-12-01T09:00:00.000Z",
      series: { invoicePrefix: "ACMA", financialYear: "26-27", nextSequence: 42 },
    },
  ],
]);

function change(id: string, patch: Partial<Device>) {
  const device = devices.get(id);
  if (!device) return notFound();
  const next = { ...device, ...patch };
  devices.set(id, next);
  return HttpResponse.json({ data: next });
}

export const devicesHandlers = [
  ...zone("/devices").map((p) => http.get(p, () => HttpResponse.json({ data: [...devices.values()] }))),
  ...zone("/devices/:id").map((p) =>
    http.patch(p, async ({ params, request }) => change(String(params.id), { name: ((await request.json()) as { name: string }).name })),
  ),
  ...zone("/devices/:id/revoke").map((p) => http.post(p, ({ params }) => change(String(params.id), { isRevoked: true }))),
  ...zone("/devices/:id/restore").map((p) => http.post(p, ({ params }) => change(String(params.id), { isRevoked: false }))),
];
