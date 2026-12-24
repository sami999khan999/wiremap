import { type GraphDocument, invoke } from "../import.js";

export interface Folder {
  readonly path: string;
  readonly name: string;
  // It was moved, deleted, or its disk is not there now.
  readonly missing: boolean;
}

// The Rust side, one method for each command in `src-tauri/src/main.rs`.
export class FolderClient {
  private constructor() {}

  public static list(): Promise<readonly Folder[]> {
    return invoke("list_folders");
  }

  // The system's own dialog; null when it is closed without a choice.
  public static pick(): Promise<Folder | null> {
    return invoke("pick_folder");
  }

  public static forget(path: string): Promise<void> {
    return invoke("forget_folder", { path });
  }

  // Not checked against the schema: the analyzer that wrote it ships in this same app.
  public static async read(path: string): Promise<GraphDocument> {
    const bytes = await invoke<ArrayBuffer>("read_folder", { path });
    return JSON.parse(new TextDecoder().decode(bytes)) as GraphDocument;
  }
}
