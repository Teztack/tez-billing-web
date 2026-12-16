import { http, HttpResponse } from "msw";
import { PASSWORD, PROJECTS, RESET_TOKEN, SITES, USERS } from "./data";

/*
  The mock API: MSW handlers shared by unit tests (msw/node), `bun run dev:mock`
  and Playwright / Lighthouse (src/mocks/server.ts runs them behind a real port).
  Paths match the API's (multi-tenant /api/:slug/<zone>/…, single /api/<zone>/…).
*/

const SESSION = "tezretail.session_token";
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });
const hasSession = (request: Request) => (request.headers.get("cookie") ?? "").includes(`${SESSION}=mock`);

// One pattern for both layouts: an optional :slug segment before the zone
const zone = (z: string, path: string) => [`*/api/:slug/${z}${path}`, `*/api/${z}${path}`];
const slugOf = (params: Record<string, unknown>) => (typeof params.slug === "string" ? params.slug : "");

const publicHandlers = [
  ...zone("public", "/site").map((p) =>
    http.get(p, ({ params }) => (SITES[slugOf(params)] ? HttpResponse.json({ data: SITES[slugOf(params)] }) : notFound("Tenant"))),
  ),
  ...zone("public", "/projects").map((p) =>
    http.get(p, ({ params }) => {
      const list = PROJECTS[slugOf(params)];
      if (!list) return notFound("Tenant");
      const visible = list.filter((x) => x.visibility === "public");
      return HttpResponse.json({ data: visible, page: { page: 1, pageSize: 12, totalCount: visible.length, totalPages: 1 } });
    }),
  ),
  ...zone("public", "/projects/:id").map((p) =>
    http.get(p, ({ params }) => {
      const project = PROJECTS[slugOf(params)]?.find((x) => x.id === params.id && x.visibility === "public");
      return project ? HttpResponse.json({ data: project }) : notFound("Project");
    }),
  ),
  http.get("*/api/resolve-host", ({ request }) =>
    new URL(request.url).searchParams.get("host") === "www.acme.test" ? HttpResponse.json({ data: { slug: "acme" } }) : notFound("Tenant for this host"),
  ),
];

const authHandlers = [
  http.post("*/api/auth/sign-in/email", async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    const user = USERS.find((u) => u.email === body.email);
    if (!user || body.password !== PASSWORD)
      return HttpResponse.json({ error: { code: "unauthorized", message: "Invalid email or password", requestId: "mock-req" } }, { status: 401 });
    return HttpResponse.json({ user }, { headers: { "set-cookie": `${SESSION}=mock; Path=/; HttpOnly; SameSite=Lax` } });
  }),
  http.get("*/api/auth/get-session", ({ request }) => HttpResponse.json(hasSession(request) ? { user: USERS[0] } : null)),
  http.post("*/api/auth/sign-out", () => HttpResponse.json({ success: true }, { headers: { "set-cookie": `${SESSION}=; Path=/; Max-Age=0` } })),
  // Same answer for every email (like the API); RESET_TOKEN is the one valid link
  http.post("*/api/auth/request-password-reset", () => HttpResponse.json({ status: true })),
  http.post("*/api/auth/reset-password", async ({ request }) => {
    const body = (await request.json()) as { token?: string };
    return body.token === RESET_TOKEN
      ? HttpResponse.json({ status: true })
      : HttpResponse.json({ error: { code: "bad_request", message: "Invalid token", requestId: "mock-req" } }, { status: 400 });
  }),
  // Live updates: one "ready" event, then the stream ends (EventSource reconnects after 3 s, like the real API)
  ...zone("account", "/events").map((p) =>
    http.get(p, () => new HttpResponse("retry: 3000\nevent: ready\ndata: {}\n\n", { headers: { "content-type": "text/event-stream" } })),
  ),
  ...zone("account", "/projects").map((p) =>
    http.get(p, ({ request, params }) => {
      if (!hasSession(request)) return HttpResponse.json({ error: { code: "unauthorized", message: "Sign in first" } }, { status: 401 });
      return HttpResponse.json({ data: (PROJECTS[slugOf(params)] ?? []).slice(0, 2).map((x) => ({ ...x, role: "lead" })) });
    }),
  ),
];

const unauthorized = () => HttpResponse.json({ error: { code: "unauthorized", message: "Sign in first", requestId: "mock-req" } }, { status: 401 });
const NOW = "2026-01-15T10:00:00.000Z";
// In-memory tickets (one per session of the mock server; unit tests override handlers with server.use)
const tickets = [{ id: "t-1", subject: "Export button does nothing", status: "solved", createdAt: NOW, updatedAt: NOW }];
const messages: Record<string, Array<{ id: string; authorName: string; isFromSupport: boolean; body: string; createdAt: string }>> = {
  "t-1": [
    { id: "m-1", authorName: "Alice Admin", isFromSupport: false, body: "Clicking Export does nothing.", createdAt: NOW },
    { id: "m-2", authorName: "Support", isFromSupport: true, body: "Fixed in version 2.1. Please try again.", createdAt: NOW },
  ],
};

const supportHandlers = [
  ...zone("account", "/support/tickets").map((p) =>
    http.get(p, ({ request }) => (hasSession(request) ? HttpResponse.json({ data: tickets }) : unauthorized())),
  ),
  ...zone("account", "/support/tickets").map((p) =>
    http.post(p, async ({ request }) => {
      if (!hasSession(request)) return unauthorized();
      const body = (await request.json()) as { subject: string; body: string };
      const ticket = { id: `t-${tickets.length + 1}`, subject: body.subject, status: "open", createdAt: NOW, updatedAt: NOW };
      tickets.unshift(ticket);
      messages[ticket.id] = [{ id: `m-${ticket.id}`, authorName: "Alice Admin", isFromSupport: false, body: body.body, createdAt: NOW }];
      return HttpResponse.json({ data: ticket }, { status: 201 });
    }),
  ),
  ...zone("account", "/support/tickets/:id").map((p) =>
    http.get(p, ({ request, params }) => {
      if (!hasSession(request)) return unauthorized();
      const ticket = tickets.find((t) => t.id === params.id);
      return ticket ? HttpResponse.json({ data: { ...ticket, messages: messages[ticket.id] ?? [] } }) : notFound("Ticket");
    }),
  ),
  ...zone("account", "/support/tickets/:id/messages").map((p) =>
    http.post(p, async ({ request, params }) => {
      if (!hasSession(request)) return unauthorized();
      const list = messages[String(params.id)];
      if (!list) return notFound("Ticket");
      const message = {
        id: `m-${list.length + 1}`,
        authorName: "Alice Admin",
        isFromSupport: false,
        body: ((await request.json()) as { body: string }).body,
        createdAt: NOW,
      };
      list.push(message);
      return HttpResponse.json({ data: message }, { status: 201 });
    }),
  ),
  ...zone("account", "/announcements").map((p) =>
    http.get(p, ({ request }) =>
      hasSession(request)
        ? HttpResponse.json({ data: [{ id: "a-1", title: "Maintenance on Sunday", body: "02:00–03:00 UTC.", level: "warning", publishedAt: NOW }] })
        : unauthorized(),
    ),
  ),
];

export const handlers = [...publicHandlers, ...authHandlers, ...supportHandlers];
