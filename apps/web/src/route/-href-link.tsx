import { Link } from "@tanstack/react-router";
import type { LinkAttributes, ReactNode } from "~/import.js";

// A stored address, such as a notification's, as the router's link: it opens without
// loading the app again.
export class HrefLink {
  private constructor() {}

  public static readonly render = (
    href: string,
    content: ReactNode,
    attributes: LinkAttributes,
  ): ReactNode => {
    const [path, query] = href.split("?");
    return (
      <Link
        to={path}
        // Any page at all, so its search cannot be typed here; the page checks its own.
        search={Object.fromEntries(new URLSearchParams(query)) as never}
        className={attributes.className}
      >
        {content}
      </Link>
    );
  };
}
