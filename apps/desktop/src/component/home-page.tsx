import { type Folder, FolderClient } from "../folder/index.js";
import {
  Button,
  CutText,
  Icon,
  IconButton,
  ScrollArea,
  useCallback,
  useEffect,
  useHotkey,
  useMessages,
  useState,
} from "../import.js";
import { WiredFolders } from "./wired-folders.js";

export interface HomePageProps {
  readonly onOpen: (folder: Folder) => void;
}

// The folders opened before, newest first, and the way to open another.
export function HomePage({ onOpen }: HomePageProps) {
  const { t } = useMessages("desktop");
  const [folders, setFolders] = useState<readonly Folder[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(() => {
    FolderClient.list().then(setFolders, (error: unknown) => setFailure(String(error)));
  }, []);
  useEffect(load, [load]);

  const choose = () => {
    setFailure(null);
    FolderClient.pick().then(
      (folder) => {
        if (folder) onOpen(folder);
      },
      (error: unknown) => setFailure(String(error)),
    );
  };
  const forget = (path: string) => {
    FolderClient.forget(path).then(load, (error: unknown) => setFailure(String(error)));
  };
  useHotkey("o", choose, { mod: true });

  return (
    <ScrollArea className="min-h-0 flex-1" contentClassName="flex flex-col px-6 py-10">
      {
        // Auto margins rather than centring: a list taller than the window still scrolls from its top.
      }
      <div className="m-auto flex w-full max-w-md flex-col gap-8">
        <header className="flex flex-col items-center text-center">
          <WiredFolders />
          <h1 className="mt-8 mb-0 font-semibold text-xl leading-tight">{t("desktop.title")}</h1>
          <p className="mt-2 mb-0 max-w-[42ch] text-fg-muted text-sm leading-normal">
            {t("desktop.description")}
          </p>
          <Button className="mt-6 px-5" onClick={choose} aria-keyshortcuts="Control+O">
            <Icon name="folder" size={16} />
            {t("desktop.open")}
          </Button>
          <p className="mt-3 mb-0 text-fg-muted text-xs">{t("desktop.open.key")}</p>
          {failure ? (
            <p role="alert" className="mt-4 mb-0 text-danger text-sm">
              {failure}
            </p>
          ) : null}
        </header>
        {folders?.length ? (
          <section aria-labelledby="recent" className="flex flex-col gap-2">
            <h2 id="recent" className="m-0 font-medium text-fg-muted text-xs">
              {t("desktop.recent")}
            </h2>
            <ul className="m-0 flex list-none flex-col border border-border bg-surface p-0">
              {folders.map((folder) => (
                <FolderRow
                  key={folder.path}
                  folder={folder}
                  onOpen={() => onOpen(folder)}
                  onForget={() => forget(folder.path)}
                />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </ScrollArea>
  );
}

function FolderRow({
  folder,
  onOpen,
  onForget,
}: {
  readonly folder: Folder;
  readonly onOpen: () => void;
  readonly onForget: () => void;
}) {
  const { t } = useMessages("desktop");
  return (
    <li className="group flex items-center border-border pr-2 transition-colors duration-(--duration-fast) hover:bg-muted [&+li]:border-t">
      <button
        type="button"
        disabled={folder.missing}
        onClick={onOpen}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent px-3 py-2.5 text-left disabled:cursor-default"
      >
        <Icon
          name={folder.missing ? "alert" : "folder"}
          size={18}
          className="shrink-0 text-fg-muted group-hover:text-fg"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <CutText className={folder.missing ? "text-fg-muted text-sm" : "font-medium text-sm"}>
            {folder.name}
          </CutText>
          <CutText className="font-mono text-fg-muted text-xs">
            {folder.missing ? t("desktop.missing", { path: folder.path }) : folder.path}
          </CutText>
        </span>
      </button>
      <IconButton
        icon="x"
        size="sm"
        label={t("desktop.forget", { name: folder.name })}
        onClick={onForget}
        className="opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
      />
    </li>
  );
}
