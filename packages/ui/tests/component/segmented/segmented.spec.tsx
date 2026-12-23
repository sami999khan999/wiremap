import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Segmented } from "../../../src/component/segmented/index.js";

const OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

describe("Segmented", () => {
  it("is a radio group: all choices in view, one of them chosen", () => {
    const onValueChange = vi.fn();
    render(
      <Segmented label="Mode" value="light" onValueChange={onValueChange} options={OPTIONS} />,
    );

    expect(screen.getByRole("radiogroup", { name: "Mode" })).toBeDefined();
    expect(screen.getByRole("radio", { checked: true }).textContent).toBe("Light");

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(onValueChange).toHaveBeenCalledWith("dark");
  });
});
