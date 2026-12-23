import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider, useToasts } from "../../../src/component/toast/index.js";

function Remove({ onUndo }: { readonly onUndo: () => void }) {
  const { show } = useToasts();
  return (
    <button
      type="button"
      onClick={() => show({ title: "View removed", action: { label: "Undo", onAct: onUndo } })}
    >
      Remove
    </button>
  );
}

describe("ToastProvider", () => {
  it("says what happened, and takes it back from the notice", async () => {
    const onUndo = vi.fn();
    render(
      <ToastProvider label="Notices" closeLabel="Close">
        <Remove onUndo={onUndo} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect((await screen.findAllByText("View removed")).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText("Undo"));
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it("leaves a part that shows notices usable on its own", () => {
    render(<Remove onUndo={() => undefined} />);

    expect(() => fireEvent.click(screen.getByRole("button"))).not.toThrow();
  });
});
