import { describe, expect, test } from "bun:test";
import { ApiError } from "@/lib/api-client";
import { getPublicProject, getSite, listPublicProjects } from "@/api/public/projects.api";

const SLUG = "acme";
const api = { baseUrl: "http://api.test" };

describe("public api", () => {
  test("lists only public projects, paged", async () => {
    const result = await listPublicProjects(SLUG, 1, api);
    expect(result.data.length).toBeGreaterThan(0);
    expect(result.data.every((p) => p.visibility === "public")).toBe(true);
    expect(result.page.totalCount).toBe(result.data.length);
  });

  test("one project, and a 404 as ApiError", async () => {
    const first = (await listPublicProjects(SLUG, 1, api)).data[0];
    expect((await getPublicProject(SLUG, first?.id ?? "", api)).name).toBe(first?.name ?? "");
    expect(await getPublicProject(SLUG, "nope", api).catch((e: unknown) => e)).toBeInstanceOf(ApiError);
  });

  test("site details for a tenant", async () => {
    expect((await getSite("acme", api)).name).toBe("Acme Inc");
    expect(await getSite("unknown", api).catch((e: unknown) => (e as ApiError).status)).toBe(404);
  });
});
