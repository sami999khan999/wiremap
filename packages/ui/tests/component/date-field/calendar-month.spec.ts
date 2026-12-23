import { describe, expect, it } from "vitest";
import { CalendarMonth } from "../../../src/component/date-field/calendar-month.js";

describe("CalendarMonth", () => {
  it("is always six weeks, from the locale's first day", () => {
    const monday = CalendarMonth.weeks("2026-02-10", 1);
    const sunday = CalendarMonth.weeks("2026-02-10", 7);

    expect(monday).toHaveLength(6);
    expect(monday[0]?.[0]).toEqual({ key: "2026-01-26", day: 26, inside: false });
    expect(sunday[0]?.[0]).toEqual({ key: "2026-02-01", day: 1, inside: true });
  });

  it("ends a month's step on the last day the next one has", () => {
    expect(CalendarMonth.plusMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(CalendarMonth.plusMonths("2026-12-24", 1)).toBe("2027-01-24");
  });

  it("knows a day from what only looks like one", () => {
    expect(CalendarMonth.isDay("2026-12-24")).toBe(true);
    expect(CalendarMonth.isDay("2026-13-40")).toBe(false);
    expect(CalendarMonth.isDay("")).toBe(false);
  });
});
