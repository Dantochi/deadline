//! The tray icon (the menu bar on macOS): weeks left and the three most urgent deadlines at a glance, and quick
//! ways back into the app. Its contents come from the app's screens (src/widgets/sync.web.ts) whenever something
//! it shows changes. On macOS the same snapshot is written for the WidgetKit widgets (desktop/macos-widget).
use serde::{Deserialize, Serialize};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Wry,
};

const TRAY: &str = "main";

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct SnapshotTask {
    pub id: String,
    pub title: String,
    pub st: String,
    pub left: String,
    pub start: i64,
    pub deadline: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub weeks_left: i64,
    pub life: i64,
    pub birth: String,
    pub age: i64,
    pub shapes: bool,
    pub appearance: String,
    pub tasks: Vec<SnapshotTask>,
}

/// 2457 → "2,457", as the app writes numbers.
pub fn thousands(n: i64) -> String {
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, c) in s.chars().enumerate() {
        if i > 0 && (s.len() - i) % 3 == 0 {
            out.push(',');
        }
        out.push(c);
    }
    if n < 0 { format!("-{out}") } else { out }
}

/// The status shape the app pairs with each colour (● on track, ◆ pay attention, ▲ act now).
pub fn shape(st: &str) -> &'static str {
    match st {
        "red" => "▲",
        "amber" => "◆",
        _ => "●",
    }
}

pub fn task_line(t: &SnapshotTask, shapes: bool) -> String {
    let title: String = if t.title.chars().count() > 40 { t.title.chars().take(39).collect::<String>() + "…" } else { t.title.clone() };
    if shapes { format!("{}  {} · {}", shape(&t.st), title, t.left) } else { format!("{} · {}", title, t.left) }
}

fn menu(app: &AppHandle, snap: Option<&Snapshot>) -> tauri::Result<Menu<Wry>> {
    let m = Menu::new(app)?;
    if let Some(s) = snap {
        m.append(&MenuItem::with_id(app, "weeks", format!("{} weeks left", thousands(s.weeks_left)), false, None::<&str>)?)?;
        if !s.tasks.is_empty() {
            m.append(&PredefinedMenuItem::separator(app)?)?;
            for t in s.tasks.iter().take(3) {
                m.append(&MenuItem::with_id(app, format!("task:{}", t.id), task_line(t, s.shapes), true, None::<&str>)?)?;
            }
        }
        m.append(&PredefinedMenuItem::separator(app)?)?;
    }
    m.append(&MenuItem::with_id(app, "new", "New task", true, None::<&str>)?)?;
    m.append(&MenuItem::with_id(app, "open", "Open Deadline", true, None::<&str>)?)?;
    m.append(&PredefinedMenuItem::separator(app)?)?;
    m.append(&MenuItem::with_id(app, "quit", "Quit Deadline", true, None::<&str>)?)?;
    Ok(m)
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let mut b = TrayIconBuilder::with_id(TRAY)
        .tooltip("Deadline")
        .menu(&menu(app, None)?)
        // Windows: a left click opens the window, a right click the menu. macOS: either click opens the menu.
        .show_menu_on_left_click(cfg!(target_os = "macos"))
        .on_menu_event(|app, e| match e.id().as_ref() {
            "open" => crate::show_main(app),
            "new" => crate::open_route(app, "/new-task".into()),
            "quit" => app.exit(0),
            id => {
                if let Some(task) = id.strip_prefix("task:") {
                    crate::open_route(app, format!("/task?id={task}"));
                }
            }
        })
        .on_tray_icon_event(|tray, e| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                if !cfg!(target_os = "macos") {
                    crate::show_main(tray.app_handle());
                }
            }
        });
    if let Some(icon) = app.default_window_icon() {
        b = b.icon(icon.clone());
    }
    b.build(app)?;
    Ok(())
}

#[tauri::command]
pub fn set_snapshot(app: AppHandle, snapshot: Snapshot) -> Result<(), String> {
    if let Some(tray) = app.tray_by_id(TRAY) {
        tray.set_menu(Some(menu(&app, Some(&snapshot)).map_err(|e| e.to_string())?)).map_err(|e| e.to_string())?;
        let next = snapshot.tasks.first().map(|t| format!("\n{}", task_line(t, snapshot.shapes))).unwrap_or_default();
        let _ = tray.set_tooltip(Some(format!("Deadline · {} weeks left{next}", thousands(snapshot.weeks_left))));
    }
    #[cfg(target_os = "macos")]
    crate::widget::write(&snapshot);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_numbers_as_the_app_does() {
        assert_eq!(thousands(0), "0");
        assert_eq!(thousands(999), "999");
        assert_eq!(thousands(2457), "2,457");
        assert_eq!(thousands(1234567), "1,234,567");
    }

    #[test]
    fn task_lines_carry_the_status_shape() {
        let t = SnapshotTask { id: "a".into(), title: "Submit visa application".into(), st: "red".into(), left: "6 days".into(), start: 0, deadline: 0 };
        assert_eq!(task_line(&t, true), "▲  Submit visa application · 6 days");
        assert_eq!(task_line(&t, false), "Submit visa application · 6 days");
    }

    #[test]
    fn long_titles_are_shortened() {
        let t = SnapshotTask { title: "x".repeat(60), st: "green".into(), left: "1 day".into(), ..Default::default() };
        assert!(task_line(&t, false).starts_with(&format!("{}…", "x".repeat(39))));
    }
}
