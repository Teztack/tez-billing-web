import { describe, expect, test } from "bun:test";
import { render, screen } from "@testing-library/react";
import { Button, StatTile, Table, TableCell, TableRow, TextInput } from "@/components/ui";

/* Tezretail's additions to the kit: Table, StatTile, TextInput, icon-only Button. */
describe("kit additions", () => {
  test("Table names itself and marks numeric columns", () => {
    render(
      <Table caption="Styles" columns={[{ label: "Code" }, { label: "Price", isNumeric: true }]}>
        <TableRow>
          <TableCell>KRT-101</TableCell>
          <TableCell isNumeric>₹1,299</TableCell>
        </TableRow>
      </Table>,
    );
    expect(screen.getByRole("table", { name: "Styles" })).toBeDefined();
    expect(screen.getByRole("columnheader", { name: "Price" }).className).toContain("text-right");
    expect(screen.getByRole("cell", { name: "₹1,299" }).className).toContain("tabular-nums");
  });

  test("StatTile shows its label and value", () => {
    render(<StatTile label="Net sales" value="₹12,000" detail="3 bills" />);
    expect(screen.getByText("Net sales")).toBeDefined();
    expect(screen.getByText("₹12,000")).toBeDefined();
  });

  test("TextInput keeps a label for screen readers when it is hidden", () => {
    render(<TextInput label="Scan barcode" value="" onChange={() => undefined} isLabelHidden hint="Press Enter" />);
    const input = screen.getByLabelText("Scan barcode");
    expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Press Enter");
  });

  test("an icon-only Button is named by its label", () => {
    render(
      <Button label="Sign out" variant="ghost">
        <svg aria-hidden />
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Sign out" })).toBeDefined();
  });
});
