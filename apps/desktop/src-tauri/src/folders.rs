// The folders the person chose, newest first, kept in `folders.json`. The page can only name
// one of these: a path gets in through the system's own dialog and no other way.

use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

const KEPT: usize = 20;

// Held while the file is read and written, so two changes never overwrite each other.
#[derive(Default)]
pub struct Folders(Mutex<()>);

#[derive(Serialize)]
pub struct Folder {
    path: String,
    name: String,
    missing: bool,
}

impl Folder {
    fn of(path: String) -> Self {
        let at = Path::new(&path);
        let name = at.file_name().map_or_else(|| path.clone(), |n| n.to_string_lossy().into_owned());
        Folder { name, missing: !at.is_dir(), path }
    }
}

fn file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("folders.json"))
}

fn read(app: &AppHandle) -> Result<Vec<String>, String> {
    let text = fs::read_to_string(file(app)?).unwrap_or_default();
    Ok(serde_json::from_str(&text).unwrap_or_default())
}

// Written beside and moved into place, so a crash leaves the old list and not half of one.
fn write(app: &AppHandle, paths: &[String]) -> Result<(), String> {
    let at = file(app)?;
    let new = at.with_extension("json.new");
    let text = serde_json::to_string_pretty(paths).map_err(|e| e.to_string())?;
    fs::write(&new, text).and_then(|()| fs::rename(&new, &at)).map_err(|e| e.to_string())
}

fn with_first(mut paths: Vec<String>, path: &str) -> Vec<String> {
    paths.retain(|each| each != path);
    paths.insert(0, path.to_owned());
    paths.truncate(KEPT);
    paths
}

pub fn is_chosen(app: &AppHandle, folders: &Folders, path: &str) -> Result<bool, String> {
    let _held = folders.0.lock().map_err(|e| e.to_string())?;
    Ok(read(app)?.iter().any(|each| each == path))
}

pub fn move_first(app: &AppHandle, folders: &Folders, path: &str) -> Result<(), String> {
    let _held = folders.0.lock().map_err(|e| e.to_string())?;
    write(app, &with_first(read(app)?, path))
}

#[tauri::command]
pub fn list_folders(app: AppHandle, folders: State<Folders>) -> Result<Vec<Folder>, String> {
    let _held = folders.0.lock().map_err(|e| e.to_string())?;
    Ok(read(&app)?.into_iter().map(Folder::of).collect())
}

// Async, because the dialog blocks and the main thread has to draw it.
#[tauri::command]
pub async fn pick_folder(app: AppHandle, folders: State<'_, Folders>) -> Result<Option<Folder>, String> {
    let Some(picked) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    // A path that is not text cannot be named by the page, and would be read as another.
    let path = path.to_str().ok_or("The folder's name is not valid text.")?.to_owned();
    move_first(&app, &folders, &path)?;
    Ok(Some(Folder::of(path)))
}

#[tauri::command]
pub fn forget_folder(app: AppHandle, folders: State<Folders>, path: String) -> Result<(), String> {
    let _held = folders.0.lock().map_err(|e| e.to_string())?;
    let mut paths = read(&app)?;
    paths.retain(|each| *each != path);
    write(&app, &paths)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_folder_opened_last_comes_first_and_once() {
        let paths = with_first(vec!["/a".into(), "/b".into()], "/b");
        assert_eq!(paths, ["/b", "/a"]);
    }

    #[test]
    fn the_oldest_folder_makes_room() {
        let many = (0..KEPT).map(|n| format!("/{n}")).collect();
        let paths = with_first(many, "/new");
        assert_eq!(paths.len(), KEPT);
        assert_eq!(paths[0], "/new");
    }
}
