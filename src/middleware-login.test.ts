import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { needsLogin } from "./middleware";

/* Every staff section (a folder in the (app) route group) sends signed-out visitors to sign in. */

const STAFF_ROUTES = join(import.meta.dir, "app", "[tenant]", "(app)");

describe("sign-in required", () => {
  const sections = readdirSync(STAFF_ROUTES, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  test("there are staff sections to check", () => {
    expect(sections.length).toBeGreaterThan(0);
  });

  test.each(sections)("/%s and its pages need a session", (section) => {
    expect(needsLogin(`/${section}`)).toBe(true);
    expect(needsLogin(`/${section}/anything`)).toBe(true);
  });

  test("the store's public pages do not", () => {
    for (const path of ["/", "/shop", "/shop/KRT-101", "/login", "/b/token"]) expect(needsLogin(path)).toBe(false);
  });
});
