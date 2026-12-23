import { Link, useRouterState } from "@tanstack/react-router";
import { useCapabilities, useEffect, useMarker, useMessages } from "~/import.js";

// `data-status` is what TanStack's `Link` sets on the active one, and what the line under the
// tabs looks for.
const linkClass =
  "whitespace-nowrap py-3 text-sm font-medium leading-6 text-fg-muted no-underline transition-colors duration-(--duration-fast) hover:text-fg data-[status=active]:text-fg group-data-[marked=false]/tabs:data-[status=active]:shadow-[inset_0_-2px_0_var(--primary)]";

// A project's pages, as tabs under its name. Settings only for someone who manages it.
export function ProjectTabs({
  slug,
  projectId,
}: {
  readonly slug: string;
  readonly projectId: string | null;
}) {
  const { t } = useMessages("project");
  const scan = useMessages("scan");
  const graph = useMessages("graph");
  const capabilities = useCapabilities();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const manages =
    projectId !== null &&
    (["project.settings.manage", "project.access.manage", "project.delete"] as const).some((key) =>
      capabilities.can(key, projectId),
    );
  const marker = useMarker(`${pathname}${manages}`, "[data-status=active]");
  // On a phone the last tabs are out of sight, and the open one must never be.
  useEffect(() => {
    const tab = marker.list.current?.querySelector<HTMLElement>("[data-status=active]");
    const row = marker.list.current?.parentElement;
    if (!tab || !row) return;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2 });
  }, [pathname, marker.list]);
  return (
    <nav
      aria-label={t("project.title")}
      className="ui-scroll-x -mx-4 min-w-0 px-4 [scrollbar-width:none] max-md:w-[calc(100%+2rem)] md:mx-0 md:px-0"
    >
      <div
        ref={marker.list}
        data-marked={marker.ready}
        className="group/tabs relative flex w-max gap-6"
      >
        <Link
          to="/p/$project"
          params={{ project: slug }}
          activeOptions={{ exact: true, includeSearch: false }}
          className={linkClass}
        >
          {t("project.overview")}
        </Link>
        <Link to="/p/$project/insights" params={{ project: slug }} className={linkClass}>
          {graph.t("insight.title")}
        </Link>
        <Link to="/p/$project/compare" params={{ project: slug }} className={linkClass}>
          {graph.t("compare.title")}
        </Link>
        <Link to="/p/$project/scans" params={{ project: slug }} className={linkClass}>
          {scan.t("scan.title")}
        </Link>
        <Link to="/p/$project/activity" params={{ project: slug }} className={linkClass}>
          {t("project.activity")}
        </Link>
        {manages ? (
          <Link to="/p/$project/settings" params={{ project: slug }} className={linkClass}>
            {t("project.settings")}
          </Link>
        ) : null}
        <span
          aria-hidden="true"
          style={marker.style}
          className="ui-marker bottom-0 h-0.5 rounded-full bg-primary"
        />
      </div>
    </nav>
  );
}
