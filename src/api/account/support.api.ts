import { apiPath, request } from "@/lib/api-client";

/* Support tickets, announcements and the plan, in a product connected to the hub (ADR-0020, the API's platform-link extra). */

export interface Ticket {
  id: string;
  subject: string;
  status: "open" | "waiting" | "solved" | "closed";
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  authorName: string;
  isFromSupport: boolean;
  body: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  level: "info" | "warning" | "critical";
  publishedAt: string;
}

const json = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });

export const listTickets = async (slug: string) => (await request<{ data: Ticket[] }>(apiPath(slug, "account", "/support/tickets"))).data;

export const getTicket = async (slug: string, id: string) =>
  (await request<{ data: Ticket & { messages: TicketMessage[] } }>(apiPath(slug, "account", `/support/tickets/${encodeURIComponent(id)}`))).data;

export const openTicket = async (slug: string, input: { subject: string; body: string }) =>
  (await request<{ data: Ticket }>(apiPath(slug, "account", "/support/tickets"), json(input))).data;

export const addMessage = async (slug: string, id: string, body: string) =>
  (await request<{ data: TicketMessage }>(apiPath(slug, "account", `/support/tickets/${encodeURIComponent(id)}/messages`), json({ body }))).data;

export const listAnnouncements = async (slug: string) => (await request<{ data: Announcement[] }>(apiPath(slug, "account", "/announcements"))).data;
