import type { Folder } from "../folder/index.js";
import { ToastProvider, useMessages, useState } from "../import.js";
import { FolderPage } from "./folder-page.js";
import { HomePage } from "./home-page.js";

// The whole app: the list of folders, or one of them open.
export function DesktopApp() {
  const { t } = useMessages("desktop");
  const [folder, setFolder] = useState<Folder | null>(null);

  return (
    <ToastProvider label={t("notice.label")} closeLabel={t("action.close")}>
      <main className="flex h-dvh flex-col">
        {folder ? (
          <FolderPage key={folder.path} folder={folder} onClose={() => setFolder(null)} />
        ) : (
          <HomePage onOpen={setFolder} />
        )}
      </main>
    </ToastProvider>
  );
}
