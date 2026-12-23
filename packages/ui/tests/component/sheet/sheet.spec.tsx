import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Sheet } from "../../../src/component/sheet/index.js";

describe("Sheet", () => {
  it("is a named dialog that asks to close", () => {
    const onOpenChange = vi.fn();
    render(
      <Sheet open onOpenChange={onOpenChange} title="Filters" closeLabel="Close">
        <p>Folders</p>
      </Sheet>,
    );

    expect(screen.getByRole("dialog", { name: "Filters" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
