import { describe, expect, it } from "vitest";
import { When } from "../../../src/component/when/index.js";

const NOW = Date.UTC(2026, 11, 24, 12);
const ago = (seconds: number) => When.words(new Date(NOW - seconds * 1000), NOW, "en");

describe("When", () => {
  it("counts back in the largest unit that fits, then names the day", () => {
    expect(ago(20)).toBe("now");
    expect(ago(5 * 60)).toBe("5 minutes ago");
    expect(ago(3 * 3600)).toBe("3 hours ago");
    expect(ago(26 * 3600)).toBe("yesterday");
    expect(ago(20 * 86_400)).toBe("Dec 4");
    expect(ago(400 * 86_400)).toBe("Nov 19, 2025");
  });
});
