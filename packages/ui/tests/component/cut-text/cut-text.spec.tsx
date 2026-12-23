import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CutText, HintLayer } from "../../../src/component/cut-text/index.js";

// jsdom measures everything as zero, so the two widths are given.
const sized = (element: Element, room: number, needed: number) => {
  Object.defineProperty(element, "clientWidth", { value: room });
  Object.defineProperty(element, "scrollWidth", { value: needed });
};
const rest = (element: Element) => {
  fireEvent.pointerOver(element, { pointerType: "mouse" });
  act(() => void vi.advanceTimersByTime(400));
};

describe("HintLayer", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("shows the whole of a text that is cut, and the path it stands for", () => {
    render(
      <>
        <CutText full="packages/ui/src/index.ts">index.ts</CutText>
        <HintLayer />
      </>,
    );
    sized(screen.getByText("index.ts"), 20, 80);

    rest(screen.getByText("index.ts"));

    expect(screen.getByText("packages/ui/src/index.ts")).toBeDefined();
  });

  it("says nothing about a text that fits", () => {
    render(
      <>
        <CutText full="packages/ui/src/index.ts">index.ts</CutText>
        <HintLayer />
      </>,
    );
    sized(screen.getByText("index.ts"), 80, 80);

    rest(screen.getByText("index.ts"));

    expect(screen.queryByText("packages/ui/src/index.ts")).toBeNull();
  });

  it("shows a hint an element carries, and hides it on Escape", () => {
    render(
      <>
        <time data-hint="24 December 2026 at 02:50">now</time>
        <HintLayer />
      </>,
    );

    rest(screen.getByText("now"));
    expect(screen.getByText("24 December 2026 at 02:50")).toBeDefined();

    fireEvent.keyDown(document, { key: "Escape" });
    act(() => void vi.advanceTimersByTime(400));
    expect(screen.queryByText("24 December 2026 at 02:50")).toBeNull();
  });
});
