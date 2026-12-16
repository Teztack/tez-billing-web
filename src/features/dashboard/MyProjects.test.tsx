import { describe, expect, test } from "bun:test";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { MyProjects } from "./MyProjects";

/** /api/<slug>/account/projects (multi-tenant) or /api/account/projects (single). */
const MY_PROJECTS = /\/api\/(?:[^/]+\/)?account\/projects$/;

describe("MyProjects", () => {
  test("loading, then the list with roles", async () => {
    server.use(
      http.get(MY_PROJECTS, () =>
        HttpResponse.json({
          data: [
            {
              id: "p1",
              name: "Website",
              role: "lead",
              description: "",
              visibility: "public",
              budgetMinor: 0,
              currency: "USD",
              archived: false,
              createdAt: "",
              updatedAt: "",
            },
          ],
        }),
      ),
    );
    renderWithQuery(<MyProjects slug="acme" />);
    expect(screen.getByRole("status").textContent).toContain("Loading");
    await waitFor(() => expect(screen.getByText("Role: lead")).toBeDefined());
  });

  test("empty state", async () => {
    server.use(http.get(MY_PROJECTS, () => HttpResponse.json({ data: [] })));
    renderWithQuery(<MyProjects slug="acme" />);
    await waitFor(() => expect(screen.getByText("You're not on any project yet")).toBeDefined());
  });

  test("errors show the message and the request id", async () => {
    server.use(
      http.get(MY_PROJECTS, () => HttpResponse.json({ error: { code: "internal", message: "Something broke", requestId: "req-9" } }, { status: 500 })),
    );
    renderWithQuery(<MyProjects slug="acme" />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("req-9"));
  });
});
