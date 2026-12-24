// An element the page is known to have. A missing one is a mistake in the HTML, said by name.
export const find = <T extends Element = HTMLElement>(
  selector: string,
  within: ParentNode = document,
): T => {
  const found = within.querySelector<T>(selector);
  if (!found) throw new Error(`The page has no ${selector}`);
  return found;
};
