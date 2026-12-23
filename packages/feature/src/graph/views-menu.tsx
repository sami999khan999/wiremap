import { useCapabilities } from "../auth/index.js";
import { useMessages } from "../i18n/index.js";
import {
  Button,
  CutText,
  type GraphViewDto,
  Icon,
  IconButton,
  Input,
  type LinkAttributes,
  Popover,
  type ProjectId,
  type ReactNode,
  useApiClient,
  useAppQuery,
  useState,
  useToasts,
  ViewMutations,
  ViewQueries,
} from "../import.js";

export interface ViewsMenuProps {
  readonly projectId: ProjectId;
  // The explorer's current query string, which is what a view saves.
  readonly state: string;
  readonly currentUserId: string | null;
  // `?<state>` on the project page, as the router's link.
  readonly renderLink: (state: string, content: ReactNode, attributes: LinkAttributes) => ReactNode;
}

// Saved views: the current explorer state under a name, shared with everyone who can read
// the project. Removing one is its author's, or a project admin's.
export function ViewsMenu({ projectId, state, currentUserId, renderLink }: ViewsMenuProps) {
  const { t } = useMessages("graph");
  const client = useApiClient();
  const capabilities = useCapabilities();
  const views = useAppQuery(ViewQueries.list(client, projectId));
  const save = ViewMutations.useSave(client);
  const remove = ViewMutations.useRemove(client);
  const { show } = useToasts();
  const [name, setName] = useState("");
  // Annotated: the procedure types cross two packages, and a break degrades to `any`.
  const rows: readonly GraphViewDto[] = views.data ?? [];
  const keep = (name: string, state: string, done: () => void) =>
    save.mutate(
      { projectId, name, state },
      {
        onSuccess: done,
        onError: () => show({ title: t("graph.view.failed"), tone: "danger" }),
      },
    );
  // A view is only a name and a query string, so taking its removal back is saving it again.
  const drop = (view: GraphViewDto) =>
    remove.mutate(
      { projectId, viewId: view.id },
      {
        onSuccess: () =>
          show({
            title: t("graph.view.removed", { name: view.name }),
            action: {
              label: t("action.undo"),
              onAct: () => keep(view.name, view.state, () => undefined),
            },
          }),
      },
    );
  const canRemove = (view: GraphViewDto) =>
    view.createdBy === currentUserId || capabilities.can("project.settings.manage", projectId);

  return (
    <Popover
      label={t("graph.view.saved")}
      trigger={
        <>
          <Icon name="layers" size={16} />
          <span className="@3xl:inline hidden">{t("graph.view.saved")}</span>
        </>
      }
      variant="secondary"
      align="start"
    >
      <div className="flex w-72 flex-col gap-3 p-2">
        {rows.length === 0 ? (
          <p className="m-0 text-sm text-fg-muted">{t("graph.view.none")}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {rows.map((view) => (
              <li key={view.id} className="flex items-center gap-1">
                {renderLink(view.state, <CutText>{view.name}</CutText>, {
                  className:
                    "min-w-0 flex-1 rounded-md px-2 py-1.5 text-fg text-sm no-underline hover:bg-muted pointer-coarse:py-3",
                })}
                {canRemove(view) ? (
                  <IconButton
                    size="sm"
                    icon="x"
                    label={`${t("graph.view.remove")}: ${view.name}`}
                    onClick={() => drop(view)}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() === "") return;
            keep(name.trim(), state, () => {
              setName("");
              show({ title: t("graph.view.savedNotice", { name: name.trim() }), tone: "success" });
            });
          }}
        >
          <Input
            aria-label={t("graph.view.name")}
            placeholder={t("graph.view.name")}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
          />
          <Button
            type="submit"
            variant="secondary"
            pending={save.isPending}
            disabled={name.trim() === ""}
          >
            {t("graph.view.save")}
          </Button>
        </form>
      </div>
    </Popover>
  );
}
