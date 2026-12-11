//! Settings that belong to this computer, not to the synced app state: start with the computer, and keep running
//! in the tray (menu bar on macOS) when the window is closed.
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::Mutex};
use tauri::{AppHandle, Manager};
use tauri_plugin_autostart::ManagerExt;

#[derive(Serialize, Deserialize, Clone, Copy, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Prefs {
    /// Read from the system each time (the person can also change it in Windows or macOS settings).
    #[serde(default)]
    pub autostart: bool,
    #[serde(default = "yes")]
    pub keep_in_tray: bool,
}

fn yes() -> bool {
    true
}

impl Default for Prefs {
    fn default() -> Self {
        Self { autostart: false, keep_in_tray: true }
    }
}

pub struct PrefsState {
    prefs: Mutex<Prefs>,
    path: PathBuf,
}

impl PrefsState {
    pub fn load(path: PathBuf) -> Self {
        let prefs = fs::read_to_string(&path).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
        Self { prefs: Mutex::new(prefs), path }
    }
    pub fn get(&self) -> Prefs {
        *self.prefs.lock().unwrap()
    }
    fn set(&self, p: Prefs) {
        *self.prefs.lock().unwrap() = p;
        if let Some(dir) = self.path.parent() {
            let _ = fs::create_dir_all(dir);
        }
        if let Ok(json) = serde_json::to_string(&p) {
            let _ = fs::write(&self.path, json);
        }
    }
}

#[tauri::command]
pub fn get_prefs(app: AppHandle) -> Prefs {
    let mut p = app.state::<PrefsState>().get();
    p.autostart = app.autolaunch().is_enabled().unwrap_or(false);
    p
}

#[tauri::command]
pub fn set_prefs(app: AppHandle, prefs: Prefs) -> Result<Prefs, String> {
    let launcher = app.autolaunch();
    let on = launcher.is_enabled().unwrap_or(false);
    if prefs.autostart != on {
        let r = if prefs.autostart { launcher.enable() } else { launcher.disable() };
        r.map_err(|e| e.to_string())?;
    }
    app.state::<PrefsState>().set(prefs);
    Ok(get_prefs(app))
}
