import { describe, expect, test } from "bun:test";
import { render, screen } from "@testing-library/react";
import { PROJECTS } from "@/mocks/data";
import { ProjectList } from "./ProjectList";
import { ProjectDetail } from "./ProjectDetail";

const projects = (PROJECTS.acme ?? []).slice(0, 2);
const page = { page: 1, pageSize: 12, totalCount: 2, totalPages: 1 };

describe("ProjectList", () => {
  test("shows each project with a link and formatted budget", () => {
    render(<ProjectList result={{ data: projects, page }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Website" }).getAttribute("href")).toBe("/projects/p-acme-1");
    expect(screen.getByText("Budget $1,250.00")).toBeDefined();
    expect(screen.getByText("2 projects")).toBeDefined();
  });

  test("an empty list says so", () => {
    render(<ProjectList result={{ data: [], page: { ...page, totalCount: 0 } }} />);
    expect(screen.getByRole("status").textContent).toContain("No public projects yet");
  });
});

describe("ProjectDetail", () => {
  test("title, description and budget", () => {
    const [first] = projects;
    render(<ProjectDetail project={first!} timeZone="UTC" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Website");
    expect(screen.getByText("$1,250.00")).toBeDefined();
    expect(screen.getByText("Jan 15, 2026")).toBeDefined();
  });
});
