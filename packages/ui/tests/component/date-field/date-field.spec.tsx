import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DateField } from "../../../src/component/date-field/index.js";

const LABELS = {
  placeholder: "Pick a day",
  today: "Today",
  tomorrow: "Tomorrow",
  nextWeek: "In a week",
  clear: "Remove date",
  previous: "Previous month",
  next: "Next month",
};

describe("DateField", () => {
  it("says the day it holds, and removes it", async () => {
    const onValueChange = vi.fn();
    render(
      <DateField label="Ends" labels={LABELS} value="2026-12-24" onValueChange={onValueChange} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ends: 2026-12-24" }));
    fireEvent.click(await screen.findByRole("button", { name: "Remove date" }));

    expect(onValueChange).toHaveBeenCalledWith("");
  });

  it("offers no way out of a day that must be set", async () => {
    render(
      <DateField
        label="Ends"
        labels={LABELS}
        value="2026-12-24"
        onValueChange={() => undefined}
        required
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ends: 2026-12-24" }));

    await screen.findByRole("button", { name: "Next month" });
    expect(screen.queryByRole("button", { name: "Remove date" })).toBeNull();
  });
});
