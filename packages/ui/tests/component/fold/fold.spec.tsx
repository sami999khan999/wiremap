import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Fold } from "../../../src/component/fold/index.js";

describe("Fold", () => {
  it("keeps what was typed in it, and is out of reach while closed", () => {
    const { rerender } = render(
      <Fold open id="more">
        <input aria-label="Name" />
      </Fold>,
    );
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada" } });

    rerender(
      <Fold open={false} id="more">
        <input aria-label="Name" />
      </Fold>,
    );

    expect(document.getElementById("more")?.hasAttribute("inert")).toBe(true);
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Ada");
  });
});
