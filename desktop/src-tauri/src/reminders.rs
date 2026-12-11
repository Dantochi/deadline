//! Reminders. The app's screens plan them (src/lib/notifications.ts, through the expo-notifications stand-in) and
//! send the whole plan here. They are kept on disk, so they survive a restart, and one light thread checks the
//! clock every 20 seconds and shows the ones that are due as Windows or macOS notifications. Checking the wall
//! clock (rather than sleeping until the next one) also copes with the computer sleeping in between.
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::Mutex, thread, time::Duration};
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

/// A reminder missed by more than this (the computer was asleep or off) is dropped instead of shown late.
pub const GRACE_MS: i64 = 15 * 60 * 1000;
const TICK: Duration = Duration::from_secs(20);

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Reminder {
    pub at: i64,
    pub title: String,
    pub body: String,
    #[serde(default)]
    pub url: Option<String>,
}

pub struct Reminders {
    list: Mutex<Vec<Reminder>>,
    path: PathBuf,
}

impl Reminders {
    pub fn load(path: PathBuf) -> Self {
        let list = fs::read_to_string(&path).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
        Self { list: Mutex::new(list), path }
    }

    fn save(&self, list: &[Reminder]) {
        if let Some(dir) = self.path.parent() {
            let _ = fs::create_dir_all(dir);
        }
        if let Ok(json) = serde_json::to_string(list) {
            let _ = fs::write(&self.path, json);
        }
    }

    pub fn replace(&self, mut next: Vec<Reminder>) {
        next.sort_by_key(|r| r.at);
        let mut list = self.list.lock().unwrap();
        *list = next;
        self.save(&list);
    }

    /// Takes the reminders that are due at `now` out of the list, and returns the ones still worth showing.
    pub fn take_due(&self, now: i64) -> Vec<Reminder> {
        let mut list = self.list.lock().unwrap();
        let (due, show) = split_due(&mut list, now);
        if due > 0 {
            self.save(&list);
        }
        show
    }
}

/// Removes every reminder at or before `now` from `list`. Returns how many were removed and those within the grace
/// period, oldest first.
pub fn split_due(list: &mut Vec<Reminder>, now: i64) -> (usize, Vec<Reminder>) {
    let before = list.len();
    let mut show = Vec::new();
    list.retain(|r| {
        if r.at > now {
            return true;
        }
        if now - r.at <= GRACE_MS {
            show.push(r.clone());
        }
        false
    });
    (before - list.len(), show)
}

pub fn now_ms() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

/// Starts the thread that shows reminders when they are due.
pub fn start(app: AppHandle) {
    thread::spawn(move || loop {
        thread::sleep(TICK);
        let due = app.state::<Reminders>().take_due(now_ms());
        for r in due {
            let _ = app.notification().builder().title(&r.title).body(&r.body).show();
        }
    });
}

#[tauri::command]
pub fn set_reminders(app: AppHandle, reminders: Vec<Reminder>) {
    app.state::<Reminders>().replace(reminders);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn r(at: i64) -> Reminder {
        Reminder { at, title: format!("t{at}"), body: String::new(), url: None }
    }

    #[test]
    fn keeps_future_reminders() {
        let mut list = vec![r(100), r(200)];
        let (n, show) = split_due(&mut list, 50);
        assert_eq!((n, show.len(), list.len()), (0, 0, 2));
    }

    #[test]
    fn shows_due_reminders_once() {
        let mut list = vec![r(100), r(200), r(300)];
        let (n, show) = split_due(&mut list, 200);
        assert_eq!(n, 2);
        assert_eq!(show, vec![r(100), r(200)]);
        assert_eq!(list, vec![r(300)]);
        let (n, show) = split_due(&mut list, 250);
        assert_eq!((n, show.len()), (0, 0));
    }

    #[test]
    fn drops_reminders_missed_while_asleep() {
        let now = 10 * GRACE_MS;
        let mut list = vec![r(now - GRACE_MS - 1), r(now - GRACE_MS), r(now + 1)];
        let (n, show) = split_due(&mut list, now);
        assert_eq!(n, 2);
        assert_eq!(show, vec![r(now - GRACE_MS)]);
        assert_eq!(list, vec![r(now + 1)]);
    }

    #[test]
    fn survives_a_restart() {
        let dir = std::env::temp_dir().join(format!("deadline-test-{}", now_ms()));
        let path = dir.join("reminders.json");
        let a = Reminders::load(path.clone());
        a.replace(vec![r(300), r(100)]);
        let b = Reminders::load(path);
        assert_eq!(*b.list.lock().unwrap(), vec![r(100), r(300)]);
        let _ = fs::remove_dir_all(dir);
    }
}
