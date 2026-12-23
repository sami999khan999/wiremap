import { Link, useNavigate } from "@tanstack/react-router";
import {
  CommandDialog,
  type CommandGroup,
  type CommandItem,
  type ModePreference,
  type ModuleLink,
  type ProjectDto,
  ProjectQueries,
  useApiClient,
  useAppQuery,
  useCapabilities,
  useMemo,
  useMessages,
  useState,
} from "~/import.js";

export interface GoToProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  // Every page the viewer may open, from the sidebar's own list.
  readonly pages: readonly ModuleLink[];
  readonly onMode: (mode: ModePreference) => void;
}

const PAGE = { limit: 100, offset: 0 } as const;
// An action's `href`: nothing to go to, so it is run instead.
const ACTION = "#";

const matches = (text: string, query: string) =>
  query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.toLowerCase().includes(word));

// One search from anywhere: the viewer's projects, the pages they may open, and a few things
// to do. With nothing typed it lists them, so it is also a menu.
export function GoTo({ open, onOpenChange, pages, onMode }: GoToProps) {
  const { t } = useMessages("nav");
  const client = useApiClient();
  const navigate = useNavigate();
  const capabilities = useCapabilities();
  const [query, setQuery] = useState("");
  const projects = useAppQuery({ ...ProjectQueries.list(client, PAGE), enabled: open });
  // Annotated: the procedure types cross two packages, and a break degrades to `any`.
  const items: readonly ProjectDto[] | undefined = projects.data?.items;

  const actions = useMemo(
    () =>
      new Map<string, { readonly item: CommandItem; readonly run: () => void }>(
        [
          ...(capabilities.can("project.create")
            ? [
                {
                  item: {
                    id: "new",
                    title: t("nav.projectNew"),
                    href: ACTION,
                    icon: "plus" as const,
                  },
                  run: () => void navigate({ to: "/projects/new" }),
                },
              ]
            : []),
          ...(
            [
              ["light", "sun", t("nav.goTo.modeLight")],
              ["dark", "moon", t("nav.goTo.modeDark")],
              ["system", "monitor", t("nav.goTo.modeSystem")],
            ] as const
          ).map(([mode, icon, title]) => ({
            item: { id: `mode-${mode}`, title, href: ACTION, icon },
            run: () => onMode(mode),
          })),
        ].map((action) => [action.item.id, action]),
      ),
    [capabilities, navigate, onMode, t],
  );

  const groups = useMemo<readonly CommandGroup[]>(() => {
    const wanted = query.trim();
    const kept = (list: readonly CommandItem[], most: number) =>
      list.filter((item) => matches(`${item.title} ${item.excerpt ?? ""}`, wanted)).slice(0, most);
    return [
      {
        key: "projects",
        label: t("nav.goTo.projects"),
        items: kept(
          (items ?? []).map((project) => ({
            id: project.id,
            title: project.name,
            ...(project.description ? { excerpt: project.description } : {}),
            href: `/p/${project.slug}`,
            icon: "graph",
          })),
          wanted === "" ? 5 : 20,
        ),
      },
      {
        key: "pages",
        label: t("nav.goTo.pages"),
        items: kept(
          pages.map((page) => ({
            id: page.route,
            title: page.label,
            href: page.route,
            icon: page.icon ?? "file",
          })),
          40,
        ),
      },
      {
        key: "actions",
        label: t("nav.goTo.actions"),
        items: kept(
          [...actions.values()].map((action) => action.item),
          10,
        ),
      },
    ].filter((group) => group.items.length > 0);
  }, [query, items, pages, actions, t]);

  return (
    <CommandDialog
      label={t("nav.goTo")}
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery("");
      }}
      query={query}
      onQueryChange={setQuery}
      placeholder={t("nav.goTo")}
      emptyLabel={t("nav.goTo.empty")}
      groups={groups}
      renderLink={(item, content, attributes) =>
        item.href === ACTION ? (
          <a
            href={ACTION}
            className={attributes.className}
            onClick={(event) => {
              event.preventDefault();
              actions.get(item.id)?.run();
            }}
          >
            {content}
          </a>
        ) : (
          <Link to={item.href} className={attributes.className}>
            {content}
          </Link>
        )
      }
    />
  );
}
