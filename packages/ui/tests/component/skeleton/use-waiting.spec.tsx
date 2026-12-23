import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWaiting } from "../../../src/component/skeleton/index.js";

function List({ pending }: { readonly pending: boolean }) {
  return useWaiting(pending) ? <p>skeleton</p> : <p>rows</p>;
}

describe("useWaiting", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  // The skeleton shows itself 400 ms in, so an answer before that never blinks one.
  it("gives way at once to a quick answer", () => {
    const { rerender } = render(<List pending />);
    act(() => void vi.advanceTimersByTime(200));

    rerender(<List pending={false} />);

    expect(screen.getByText("rows")).toBeDefined();
  });

  it("holds a skeleton that has only just shown itself", () => {
    const { rerender } = render(<List pending />);
    act(() => void vi.advanceTimersByTime(500));

    rerender(<List pending={false} />);
    expect(screen.getByText("skeleton")).toBeDefined();

    act(() => void vi.advanceTimersByTime(300));
    expect(screen.getByText("rows")).toBeDefined();
  });
});
