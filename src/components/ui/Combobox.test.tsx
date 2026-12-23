import { describe, expect, mock, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { Combobox } from "@/components/ui";

const SUPPLIERS = [
  { value: "s1", label: "Tiruppur Knits", hint: "33AAACT1234A1Z5" },
  { value: "s2", label: "Erode Mills" },
];

describe("Combobox", () => {
  test("typing narrows the list; arrows and Enter pick", () => {
    const onChange = mock((_v: string) => undefined);
    render(<Combobox label="Supplier" value="" options={SUPPLIERS} onChange={onChange} />);
    const box = screen.getByRole("combobox", { name: "Supplier" });
    fireEvent.click(box);
    fireEvent.change(box, { target: { value: "erode" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Erode Mills"]);
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("s2");
  });

  test("searches the hint too, and offers to add what was typed", () => {
    const onCreate = mock((_t: string) => undefined);
    render(<Combobox label="Supplier" value="" options={SUPPLIERS} onChange={() => undefined} onCreate={onCreate} createLabel="Add supplier" />);
    const box = screen.getByRole("combobox", { name: "Supplier" });
    fireEvent.click(box);
    fireEvent.change(box, { target: { value: "33AAACT" } });
    expect(screen.getByRole("option", { name: /Tiruppur Knits/ })).toBeDefined();
    fireEvent.change(box, { target: { value: "Salem Looms" } });
    fireEvent.mouseDown(screen.getByRole("option", { name: /Add supplier “Salem Looms”/ }));
    expect(onCreate).toHaveBeenCalledWith("Salem Looms");
  });
});

test("Escape with the list closed is left for the dialog around it", () => {
  render(<Combobox label="Supplier" value="" options={SUPPLIERS} onChange={() => undefined} />);
  const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  screen.getByRole("combobox", { name: "Supplier" }).dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
});
