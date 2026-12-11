//! Deadline's desktop core. The screens are the phone app's own React code (built for the web, in ../../dist);
//! this crate adds what a desktop app needs around them: reminders that fire while the window is closed, a tray
//! icon, the system keychain, saving images, links, start-at-login and updates. It is small on purpose, so the
//! app can stay in the tray all day for a few tens of megabytes.
mod prefs;
mod reminders;
mod secure;
mod tray;
#[cfg(target_os = "macos")]
mod widget;

use base64::Engine;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, WindowEvent};
use tauri_plugin_deep_link::DeepLinkExt;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_notification::{NotificationExt, PermissionState};
use tauri_plugin_opener::OpenerExt;

/// A route asked for before the screens were ready to hear it (a deep link that launched the app).
struct LaunchRoute(Mutex<Option<String>>);

/// Turns `deadline://task?id=abc` into the app route `/task?id=abc`. Anything else is ignored.
pub fn route_from_url(url: &str) -> Option<String> {
    let rest = url.strip_prefix("deadline://")?.trim_start_matches('/');
    let ok = rest.chars().all(|c| c.is_ascii_alphanumeric() || "-_/?=&.%".contains(c));
    if !ok || rest.contains("..") {
        return None;
    }
    Some(format!("/{rest}"))
}

pub fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Shows the window and sends the screens to `route` (handled by NotificationLinks in src/app/_layout.tsx).
pub fn open_route(app: &AppHandle, route: String) {
    show_main(app);
    *app.state::<LaunchRoute>().0.lock().unwrap() = Some(route.clone());
    let _ = app.emit("open-url", route);
}

fn open_links(app: &AppHandle, urls: impl IntoIterator<Item = String>) {
    for url in urls {
        if let Some(route) = route_from_url(&url) {
            open_route(app, route);
        }
    }
}

#[tauri::command]
fn take_launch_route(app: AppHandle) -> Option<String> {
    app.state::<LaunchRoute>().0.lock().unwrap().take()
}

/// Links open in the person's browser. Only web and mail links: nothing that could start a program.
#[tauri::command]
fn open_url(app: AppHandle, url: String) -> Result<(), String> {
    if !(url.starts_with("https://") || url.starts_with("http://") || url.starts_with("mailto:")) {
        return Err("Only web and mail links open from Deadline".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(|e| e.to_string())
}

fn permission(state: PermissionState) -> &'static str {
    match state {
        PermissionState::Granted => "granted",
        PermissionState::Denied => "denied",
        _ => "prompt",
    }
}

#[tauri::command]
fn notification_permission(app: AppHandle) -> &'static str {
    app.notification().permission_state().map(permission).unwrap_or("prompt")
}

#[tauri::command]
fn request_notification_permission(app: AppHandle) -> &'static str {
    app.notification().request_permission().map(permission).unwrap_or("denied")
}

/// Saves a PNG the screens made (the life-grid wallpaper, a share card) where the person picks.
#[tauri::command]
async fn save_png(app: AppHandle, name: String, data: String) -> Result<bool, String> {
    let bytes = base64::engine::general_purpose::STANDARD.decode(data.trim_start_matches("data:image/png;base64,")).map_err(|e| e.to_string())?;
    let Some(path) = app.dialog().file().set_file_name(&name).add_filter("PNG image", &["png"]).blocking_save_file() else {
        return Ok(false);
    };
    let path = path.into_path().map_err(|e| e.to_string())?;
    std::fs::write(path, bytes).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Looks for a new version on GitHub Releases, installs it in the background and says so. Needs the updater's
/// public key in tauri.conf.json (docs/DESKTOP.md); without it the check fails quietly.
#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn check_for_update(app: AppHandle) {
    use tauri_plugin_updater::UpdaterExt;
    tauri::async_runtime::spawn(async move {
        let Ok(updater) = app.updater() else { return };
        if let Ok(Some(update)) = updater.check().await {
            if update.download_and_install(|_, _| {}, || {}).await.is_ok() {
                let _ = app.notification().builder()
                    .title("A new version of Deadline is ready")
                    .body(format!("Version {} starts the next time you open Deadline.", update.version))
                    .show();
            }
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();
    #[cfg(desktop)]
    {
        // One copy only: opening Deadline again (or a deadline:// link) brings the running one forward.
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            show_main(app);
            open_links(app, argv);
        }));
    }
    builder
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, Some(vec!["--hidden"])))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(LaunchRoute(Mutex::new(None)))
        .setup(|app| {
            let h = app.handle().clone();
            let data = app.path().app_data_dir()?;
            app.manage(reminders::Reminders::load(data.join("reminders.json")));
            app.manage(prefs::PrefsState::load(data.join("prefs.json")));
            reminders::start(h.clone());
            tray::create(&h)?;

            // deadline:// links: register them on Windows and Linux (macOS reads them from the app bundle).
            #[cfg(any(windows, target_os = "linux"))]
            let _ = app.deep_link().register_all();
            if let Ok(Some(urls)) = app.deep_link().get_current() {
                open_links(&h, urls.into_iter().map(|u| u.to_string()));
            }
            let h2 = h.clone();
            app.deep_link().on_open_url(move |e| open_links(&h2, e.urls().into_iter().map(|u| u.to_string())));

            // Started with the computer: stay in the tray until asked for.
            if std::env::args().any(|a| a == "--hidden") {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.hide();
                }
            }
            #[cfg(not(any(target_os = "android", target_os = "ios")))]
            check_for_update(h);
            Ok(())
        })
        .on_window_event(|window, event| {
            // Closing the window keeps Deadline in the tray, so reminders still arrive (Settings → Desktop).
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.app_handle().state::<prefs::PrefsState>().get().keep_in_tray {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            reminders::set_reminders,
            secure::secure_get,
            secure::secure_set,
            secure::secure_delete,
            prefs::get_prefs,
            prefs::set_prefs,
            tray::set_snapshot,
            take_launch_route,
            open_url,
            notification_permission,
            request_notification_permission,
            save_png,
        ])
        .run(tauri::generate_context!())
        .expect("Deadline could not start");
}

#[cfg(test)]
mod tests {
    use super::route_from_url;

    #[test]
    fn deep_links_become_routes() {
        assert_eq!(route_from_url("deadline://task?id=abc12").as_deref(), Some("/task?id=abc12"));
        assert_eq!(route_from_url("deadline:///new-task").as_deref(), Some("/new-task"));
        assert_eq!(route_from_url("deadline://").as_deref(), Some("/"));
    }

    #[test]
    fn other_links_are_ignored() {
        assert_eq!(route_from_url("https://example.com"), None);
        assert_eq!(route_from_url("deadline://../etc"), None);
        assert_eq!(route_from_url("deadline://task?id=<script>"), None);
    }
}
