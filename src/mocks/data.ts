import type { Project, Site } from "@/api/types";

/*
  Mock data shaped exactly like the API (see the API repo's openapi.snapshot.json).
  Two tenants with overlapping names, like the API's seed, so isolation bugs show.
  Logins: owner@acme.test / password-1234.
*/

export const PASSWORD = "password-1234";
/** The one reset link the mock API accepts (/reset-password?token=…). */
export const RESET_TOKEN = "mock-reset-token";

export const SITES: Record<string, Site> = {
  acme: { id: "t-acme", slug: "acme", name: "Acme Inc", status: "active", timezone: "Europe/Berlin" },
  globex: { id: "t-globex", slug: "globex", name: "Globex Corp", status: "active", timezone: "America/New_York" },
  // Single-tenant apps call /api/public/... (no slug): served as this site
  "": { id: "t-single", slug: "", name: "Tezretail Web", status: "active", timezone: "UTC" },
};

const STAMP = "2026-01-15T09:30:00.000Z";
const BUDGET_STEP = 125_000;
/** Every third project is private (so public lists visibly filter). */
const PRIVATE_EVERY = 3;

function projectsFor(slug: string, label: string): Project[] {
  const names = ["Website", "Mobile app", "Internal tools", "Data platform", "Design system", "Billing"];
  return names.map((name, i) => ({
    id: `p-${slug || "single"}-${i + 1}`,
    name,
    description: `${label} ${name.toLowerCase()} — planned, built and shipped by the team.`,
    visibility: i % PRIVATE_EVERY === PRIVATE_EVERY - 1 ? "private" : "public",
    budgetMinor: (i + 1) * BUDGET_STEP,
    currency: "USD",
    archived: false,
    createdAt: STAMP,
    updatedAt: STAMP,
  }));
}

export const PROJECTS: Record<string, Project[]> = Object.fromEntries(Object.entries(SITES).map(([slug, site]) => [slug, projectsFor(slug, site.name)]));

export const USERS = [{ id: "u-owner", name: "Ada Owner", email: "owner@acme.test" }];
