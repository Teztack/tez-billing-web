import { describe, expect, mock, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button, EmptyState, ErrorState, Field, List, ListRow, PageHeader, Select, Spinner, StatusBadge, statusTone } from "@/components/ui";
import { SiteShell } from "@/components/layout/SiteShell";

describe("ui primitives", () => {
  test("Button is a real button and reports presses", () => {
    const onPress = mock(() => undefined);
    render(<Button onPress={onPress}>Save</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test("Field links its label and error for screen readers", () => {
    render(<Field label="Email" name="email" error="Required" />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Required");
  });

  test("states announce themselves", () => {
    render(
      <>
        <Spinner />
        <EmptyState title="Nothing">Add one</EmptyState>
        <ErrorState message="Broken" requestId="r1" />
      </>,
    );
    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toContain("Reference: r1");
  });

  test("Button shows progress and is disabled while loading", () => {
    render(<Button isLoading>Saving…</Button>);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Saving…" }).disabled).toBe(true);
  });

  test("StatusBadge picks its tone from the status word", () => {
    expect(statusTone("active")).toBe("success");
    expect(statusTone("suspended")).toBe("warning");
    expect(statusTone("something-else")).toBe("neutral");
    render(<StatusBadge status="open" />);
    expect(screen.getByText("Open")).toBeDefined();
  });

  test("PageHeader renders the one h1, context and a back link", () => {
    render(<PageHeader title="Invoices" description="Sent and draft." back={{ href: "/", label: "Home" }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Invoices" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("href")).toBe("/");
  });

  test("ListRow makes the title the row's link", () => {
    render(
      <List>
        <ListRow href="/a" title="Alpha" meta="first" />
      </List>,
    );
    expect(screen.getByRole("link", { name: "Alpha" }).getAttribute("href")).toBe("/a");
    expect(screen.getByText("first")).toBeDefined();
  });

  test("Select links its label", () => {
    render(
      <Select label="Status" defaultValue="b">
        <option value="a">a</option>
        <option value="b">b</option>
      </Select>,
    );
    expect(screen.getByLabelText<HTMLSelectElement>("Status").value).toBe("b");
  });

  test("Field links its hint when there is no error", () => {
    render(<Field label="Name" name="name" hint="As on the invoice" />);
    const input = screen.getByLabelText("Name");
    expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toBe("As on the invoice");
  });

  test("SiteShell has a skip link, landmarks and nav", () => {
    render(
      <SiteShell siteName="Acme" nav={[{ href: "/", label: "Projects" }]}>
        <p>body</p>
      </SiteShell>,
    );
    expect(screen.getByText("Skip to content").getAttribute("href")).toBe("#main");
    expect(screen.getByRole("main")).toBeDefined();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeDefined();
  });
});
