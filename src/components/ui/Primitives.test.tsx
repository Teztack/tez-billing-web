import { describe, expect, mock, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button, EmptyState, ErrorState, Field, Spinner } from "@/components/ui";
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
