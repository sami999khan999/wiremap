import { act, fireEvent, screen } from "@testing-library/react";

// Picks an entry of an `ActionMenu`: open it, wait the tick Base UI takes to mount the list,
// then press the entry.
export async function pick(trigger: HTMLElement, entry: string | RegExp): Promise<void> {
  fireEvent.click(trigger);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  fireEvent.click(await screen.findByRole("menuitem", { name: entry }));
}
