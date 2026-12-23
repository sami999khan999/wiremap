import { useMessages } from "../i18n/index.js";
import {
  Button,
  type GraphDocument,
  GraphIndex,
  Icon,
  IconButton,
  type ReactNode,
  RoleDot,
  useMemo,
  useToasts,
} from "../import.js";
import type { ExplorerView } from "./explorer-model.js";
import { PathList } from "./path-list.js";
import { RoleTones } from "./role-tone.js";
import { RouteList } from "./route-list.js";

export interface NodeDetailProps {
  readonly document: GraphDocument;
  readonly view: ExplorerView;
  readonly path: string;
  readonly impact: boolean;
  readonly onImpact: (on: boolean) => void;
  readonly onSelect: (path: string) => void;
  readonly onToggle: (folder: string) => void;
  readonly onClose: () => void;
  readonly thread?: ReactNode;
}

// One file, or one folder: what it is, what leans on it, what it leans on, the routes it
// defines, and how far a change to it reaches.
export function NodeDetail({
  document,
  view,
  path,
  impact,
  onImpact,
  onSelect,
  onToggle,
  onClose,
  thread,
}: NodeDetailProps) {
  const { t } = useMessages("graph");
  const { show } = useToasts();
  const index = useMemo(() => GraphIndex.from(document), [document]);
  const file = document.files.find((each) => each.path === path);
  const root = path === ".";
  const inside = (each: string) => (root ? !each.includes("/") : each.startsWith(`${path}/`));
  const folderFiles = file ? [] : document.files.filter((each) => inside(each.path));
  const routes = document.routes.filter((route) =>
    file ? route.file === path : inside(route.file),
  );
  const cut = path.lastIndexOf("/") + 1;
  const reach = file && impact ? index.impact(path).length : 0;

  const copy = () =>
    void navigator.clipboard.writeText(path).then(() => show({ title: t("graph.detail.copied") }));

  return (
    <div className="flex flex-col gap-5 px-2 py-4">
      <header className="flex items-start gap-1 pl-2">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 break-words font-semibold text-base leading-tight">
            {root ? t("graph.folder.root") : path.slice(cut)}
          </h2>
          {cut > 0 ? (
            <p className="m-0 mt-1 break-all font-mono text-fg-muted text-xs">
              {path.slice(0, cut)}
            </p>
          ) : null}
          <p className="m-0 mt-2 flex flex-wrap items-center gap-x-2 text-fg-muted text-sm">
            {file ? (
              <>
                <RoleDot tone={RoleTones.of(file.role)} />
                <span className="text-fg">{file.role}</span>
                <span>
                  {t(file.loc === 1 ? "graph.detail.lines.one" : "graph.detail.lines", {
                    count: file.loc,
                  })}
                </span>
              </>
            ) : (
              t(folderFiles.length === 1 ? "graph.detail.files.one" : "graph.detail.files.count", {
                count: folderFiles.length,
              })
            )}
          </p>
        </div>
        {root ? null : (
          <IconButton
            size="sm"
            side="bottom"
            icon="copy"
            label={t("graph.detail.copy")}
            onClick={copy}
          />
        )}
        <IconButton
          size="sm"
          side="bottom"
          icon="x"
          label={t("graph.detail.close")}
          onClick={onClose}
        />
      </header>
      {file ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2">
          <Button variant="secondary" aria-pressed={impact} onClick={() => onImpact(!impact)}>
            <Icon name="target" size={16} />
            {impact ? t("graph.detail.impactOff") : t("graph.detail.impact")}
          </Button>
          {impact ? (
            <p role="status" className="ui-arrive m-0 text-fg-muted text-sm">
              {reach === 0
                ? t("graph.detail.impactNone")
                : t(reach === 1 ? "graph.detail.impactCount.one" : "graph.detail.impactCount", {
                    count: reach,
                  })}
            </p>
          ) : null}
        </div>
      ) : (
        <FolderActions view={view} path={path} onToggle={onToggle} />
      )}
      {file ? (
        <>
          <PathList
            title={t("graph.detail.dependents")}
            paths={index.importers(path)}
            onSelect={onSelect}
          />
          <PathList
            title={t("graph.detail.imports")}
            paths={index.imports(path)}
            onSelect={onSelect}
          />
        </>
      ) : null}
      <RouteList title={t("graph.detail.routes")} routes={routes} {...(file ? {} : { onSelect })} />
      <PathList
        title={t("graph.detail.files")}
        paths={folderFiles.map((each) => each.path)}
        onSelect={onSelect}
        {...(root ? {} : { within: path })}
      />
      {thread ? <div className="px-2">{thread}</div> : null}
    </div>
  );
}

// Opens a folder, or closes it. One that was opened into its parts has no card of its own to
// close it by, so each part offers to close the folder around it.
function FolderActions({
  view,
  path,
  onToggle,
}: {
  readonly view: ExplorerView;
  readonly path: string;
  readonly onToggle: (folder: string) => void;
}) {
  const { t } = useMessages("graph");
  const node = view.nodes.find((each) => each.kind === "folder" && each.id === path);
  const open = view.cut.split.has(path) || node?.expanded === true;
  const around = view.cut.around(path);
  if (!node && !open) return null;

  return (
    <div className="flex flex-wrap gap-2 px-2">
      <Button variant="secondary" onClick={() => onToggle(path)}>
        <Icon name={open ? "collapse" : "folder"} size={16} />
        {open ? t("graph.detail.closeFolder") : t("graph.detail.openFolder")}
      </Button>
      {around && around !== path ? (
        <Button variant="ghost" onClick={() => onToggle(around)}>
          {t("graph.detail.closeAround", { folder: around.split("/").pop() ?? around })}
        </Button>
      ) : null}
    </div>
  );
}
