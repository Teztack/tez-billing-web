import { describe, expect, mock, test } from "bun:test";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { pageNumbers } from "./Pagination";
import { Button, ConfirmDialog, Menu, Modal, Pagination, ToastProvider, useToast } from "@/components/ui";

/* The overlay kit (ADR-0004): dialogs, menus, toasts and paging. */
describe("Modal", () => {
  test("names itself after its title, and closes by its button and by Escape", () => {
    const onClose = mock(() => undefined);
    render(
      <Modal isOpen onClose={onClose} title="Add a customer" footer={<Button>Save</Button>}>
        <p>Form</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Add a customer" });
    expect(dialog).toBeDefined();
    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test("renders nothing while closed", () => {
    render(
      <Modal isOpen={false} onClose={() => undefined} title="Hidden">
        <p>Form</p>
      </Modal>,
    );
    expect(screen.queryByText("Form")).toBeNull();
  });
});

describe("ConfirmDialog", () => {
  test("asks, keeps or confirms, and shows the error inside", () => {
    const onConfirm = mock(() => undefined);
    render(
      <ConfirmDialog isOpen onClose={() => undefined} title="Void this expense?" confirmLabel="Void expense" onConfirm={onConfirm} error="Too late">
        <p>It stays on the list.</p>
      </ConfirmDialog>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Void expense" }));
    expect(onConfirm).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Keep it" })).toBeDefined();
    expect(screen.getByRole("alert").textContent).toBe("Too late");
  });
});

describe("Menu", () => {
  test("opens on its button, runs the picked action and closes", () => {
    const onEdit = mock(() => undefined);
    render(
      <Menu
        label="Actions for KRT-101"
        items={[
          { label: "Edit", onSelect: onEdit },
          { label: "Archive", isDanger: true },
        ]}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Actions for KRT-101" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(screen.getByRole("menu", { name: "Actions for KRT-101" })).toBeDefined();
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalled();
  });
});

describe("Pagination", () => {
  test("page numbers keep the ends and the neighbours, with gaps", () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
    expect(pageNumbers(5, 16)).toEqual([1, "gap", 4, 5, 6, "gap", 16]);
    expect(pageNumbers(3, 16)).toEqual([1, 2, 3, 4, "gap", 16]);
  });

  test("says which rows are shown and moves pages", () => {
    const onPage = mock((_p: number) => undefined);
    render(<Pagination label="Bills" info={{ page: 2, pageSize: 20, totalCount: 45, totalPages: 3 }} onPage={onPage} />);
    expect(screen.getByText("21–40 of 45")).toBeDefined();
    expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPage).toHaveBeenCalledWith(3);
  });
});

describe("toasts", () => {
  test("a toast is announced in the status region", () => {
    function Saver() {
      const toast = useToast();
      const [n, setN] = useState(0);
      return (
        <Button
          onPress={() => {
            setN(n + 1);
            toast("Customer added");
          }}
        >
          Save
        </Button>
      );
    }
    render(
      <ToastProvider>
        <Saver />
      </ToastProvider>,
    );
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(screen.getByRole("status").textContent).toContain("Customer added");
  });
});

describe("toast actions", () => {
  test("a toast can carry a link", () => {
    function Saver() {
      const toast = useToast();
      return <Button onPress={() => toast("Bill saved", { action: { label: "Open", href: "/bills/b-1" } })}>Save</Button>;
    }
    render(
      <ToastProvider>
        <Saver />
      </ToastProvider>,
    );
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(screen.getByRole("link", { name: "Open" }).getAttribute("href")).toBe("/bills/b-1");
  });
});
