//! macOS only: writes the snapshot where the WidgetKit widgets (desktop/macos-widget) read it, in the App Group
//! container the app and its widget extension share. The widgets refresh on their own timeline.
use crate::tray::Snapshot;
use std::{fs, path::PathBuf};

/// The App Group both the app and the widget are signed with. A Developer ID build uses the Team ID as the
/// prefix (TEAMID.com.dantochi.deadline): set DEADLINE_APP_GROUP when building (see docs/DESKTOP.md).
pub const APP_GROUP: &str = match option_env!("DEADLINE_APP_GROUP") {
    Some(g) => g,
    None => "group.com.dantochi.deadline",
};

pub fn path() -> Option<PathBuf> {
    let home = std::env::var_os("HOME")?;
    Some(PathBuf::from(home).join("Library/Group Containers").join(APP_GROUP).join("widget.json"))
}

pub fn write(snapshot: &Snapshot) {
    let Some(p) = path() else { return };
    if let Some(dir) = p.parent() {
        if fs::create_dir_all(dir).is_err() {
            return;
        }
    }
    if let Ok(json) = serde_json::to_vec(snapshot) {
        let _ = fs::write(p, json);
    }
}
