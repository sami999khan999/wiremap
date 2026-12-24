// Reads one folder with the CLI that ships in `helper/`, on the Node.js beside it. It is the
// same `wiremap analyze` a terminal runs, without `--artisan`: nothing of the project is run.

use crate::folders::{self, Folders};
use std::{
    path::{Path, PathBuf},
    process::{Command, Stdio},
};
use tauri::{ipc::Response, AppHandle, Manager, State};

// What an AppImage or a launcher sets for this process, and what would change how Node runs.
const NOT_PASSED_ON: [&str; 5] =
    ["LD_LIBRARY_PATH", "LD_PRELOAD", "NODE_OPTIONS", "NODE_PATH", "NODE_EXTRA_CA_CERTS"];

// Windows hands out `\\?\C:\…`, which Node cannot start a program from.
fn plain(path: PathBuf) -> PathBuf {
    match path.to_str().and_then(|text| text.strip_prefix(r"\\?\")) {
        Some(rest) if !rest.starts_with("UNC") => PathBuf::from(rest),
        _ => path,
    }
}

fn analyze(helper: &Path, folder: &str) -> Result<Vec<u8>, String> {
    let mut command = Command::new(helper.join(format!("node{}", std::env::consts::EXE_SUFFIX)));
    // CREATE_NO_WINDOW: Node is a console program, and would flash a black window.
    #[cfg(windows)]
    std::os::windows::process::CommandExt::creation_flags(&mut command, 0x0800_0000);
    command.arg(helper.join("index.js")).args(["analyze", folder]).current_dir(helper).stdin(Stdio::null());
    for name in NOT_PASSED_ON {
        command.env_remove(name);
    }
    let output = command.output().map_err(|e| e.to_string())?;
    if output.status.success() {
        return Ok(output.stdout);
    }
    let said = String::from_utf8_lossy(&output.stderr);
    Err(said.lines().rev().find(|line| !line.trim().is_empty()).unwrap_or("The reader stopped.").to_owned())
}

// The graph as the CLI wrote it, passed on as bytes: a big one is megabytes of JSON.
#[tauri::command]
pub async fn read_folder(app: AppHandle, folders: State<'_, Folders>, path: String) -> Result<Response, String> {
    if !folders::is_chosen(&app, &folders, &path)? {
        return Err("This folder was not opened in Wiremap.".into());
    }
    if !Path::new(&path).is_dir() {
        return Err(format!("No such folder: {path}"));
    }
    folders::move_first(&app, &folders, &path)?;
    let helper = plain(app.path().resource_dir().map_err(|e| e.to_string())?.join("helper"));
    let graph = tauri::async_runtime::spawn_blocking(move || analyze(&helper, &path))
        .await
        .map_err(|e| e.to_string())??;
    Ok(Response::new(graph))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_windows_path_loses_only_its_long_form() {
        let of = |text: &str| plain(PathBuf::from(text));
        assert_eq!(of(r"\\?\C:\Wiremap\helper"), PathBuf::from(r"C:\Wiremap\helper"));
        assert_eq!(of(r"\\?\UNC\pc\share"), PathBuf::from(r"\\?\UNC\pc\share"));
        assert_eq!(of("/usr/lib/Wiremap"), PathBuf::from("/usr/lib/Wiremap"));
    }
}
