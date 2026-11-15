// Google Calendar sync over OAuth (desktop loopback flow).
//
// The user supplies their own OAuth client (Desktop type) from Google Cloud.
// `gcal_connect` opens the consent screen in the browser, catches the redirect
// on a loopback port and trades the code for a refresh token, which the
// frontend stores. `gcal_sync` upserts all-day events into a calendar named
// "Seikatsu", using deterministic event ids so re-syncing never duplicates.

use base64::Engine;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use std::io::{Read, Write};
use std::net::TcpListener;
use tauri::command;

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
    refresh_token: Option<String>,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct GcalEvent {
    pub id: String,          // stable app id, e.g. "travel3" or "darf202611"
    pub title: String,
    pub date: String,        // "YYYY-MM-DD"
    pub end_date: String,    // exclusive, "YYYY-MM-DD"
    pub description: String,
    #[serde(default)]
    pub recurrence: String,  // RRULE, e.g. "RRULE:FREQ=DAILY"; empty -> one-off
}

// a checkable Google Task (medicines); tasks can be ticked off, events cannot
#[derive(Serialize, Deserialize, Clone)]
pub struct GcalTask {
    pub key: String,   // stable marker, e.g. "med3:2026-11-14"
    pub title: String,
    pub due: String,   // "YYYY-MM-DD"
}

const TOKEN_URL: &str = "https://oauth2.googleapis.com/token";

// 32 random bytes as base64url (no padding): valid for PKCE verifiers and state
fn random_b64() -> String {
    let mut buf = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut buf);
    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(buf)
}

// Google event ids only allow the base32hex alphabet (a-v, 0-9)
fn event_id(raw: &str) -> String {
    let mut id: String = raw
        .to_lowercase()
        .chars()
        .filter(|c| matches!(c, 'a'..='v' | '0'..='9'))
        .collect();
    if id.len() < 5 {
        id.push_str("00000");
    }
    format!("sk{}", id)
}

fn event_body(ev: &GcalEvent, tz: &str, id: &str) -> serde_json::Value {
    let mut body = serde_json::json!({
        "id": id,
        "status": "confirmed",
        "summary": ev.title,
        "description": ev.description,
        "start": { "date": ev.date, "timeZone": tz },
        "end": { "date": ev.end_date, "timeZone": tz },
    });
    if !ev.recurrence.is_empty() {
        body["recurrence"] = serde_json::json!([ev.recurrence]);
    }
    body
}

// true when the calendar already holds exactly what we would write, so the
// sync can skip the request entirely (keeps repeated launches nearly free)
fn event_matches(item: &serde_json::Value, ev: &GcalEvent) -> bool {
    let rec_ok = if ev.recurrence.is_empty() {
        item["recurrence"].as_array().map_or(true, |a| a.is_empty())
    } else {
        item["recurrence"]
            .as_array()
            .and_then(|a| a.first())
            .and_then(|v| v.as_str())
            == Some(ev.recurrence.as_str())
    };
    rec_ok
        && item["status"].as_str() == Some("confirmed")
        && item["summary"].as_str().unwrap_or_default() == ev.title
        && item["description"].as_str().unwrap_or_default() == ev.description
        && item["start"]["date"].as_str().unwrap_or_default() == ev.date
        && item["end"]["date"].as_str().unwrap_or_default() == ev.end_date
}

#[command]
pub async fn gcal_connect(client_id: String, client_secret: String) -> Result<String, String> {
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let redirect = format!("http://127.0.0.1:{port}");

    // PKCE + state: the code only works together with our secret verifier, and
    // a forged request to the loopback port is rejected on the state check
    let verifier = random_b64();
    let challenge = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .encode(Sha256::digest(verifier.as_bytes()));
    let state = random_b64();

    let auth_url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={client_id}\
         &redirect_uri=http%3A%2F%2F127.0.0.1%3A{port}\
         &response_type=code&access_type=offline&prompt=consent\
         &state={state}&code_challenge={challenge}&code_challenge_method=S256\
         &scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fcalendar%20\
         https%3A%2F%2Fwww.googleapis.com%2Fauth%2Ftasks"
    );
    tauri_plugin_opener::open_url(&auth_url, None::<&str>).map_err(|e| e.to_string())?;

    // wait for Google to redirect the browser back to us
    let expected_state = state;
    let code = tauri::async_runtime::spawn_blocking(move || -> Result<String, String> {
        let (mut stream, _) = listener.accept().map_err(|e| e.to_string())?;
        let mut buf = [0u8; 4096];
        let n = stream.read(&mut buf).map_err(|e| e.to_string())?;
        let request = String::from_utf8_lossy(&buf[..n]).to_string();

        let first_line = request.lines().next().unwrap_or_default();
        let query = first_line
            .split_whitespace()
            .nth(1)
            .and_then(|path| path.split_once('?'))
            .map(|(_, q)| q)
            .unwrap_or_default();
        let mut code = None;
        let mut got_state = None;
        for kv in query.split('&') {
            if let Some(v) = kv.strip_prefix("code=") {
                code = Some(v.to_string());
            } else if let Some(v) = kv.strip_prefix("state=") {
                got_state = Some(v.to_string());
            }
        }
        let ok = code.is_some() && got_state.as_deref() == Some(expected_state.as_str());

        let body = if ok {
            "Connected! You can close this tab and go back to Seikatsu."
        } else {
            "Authorization was denied. You can close this tab."
        };
        let _ = stream.write_all(
            format!(
                "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: {}\r\n\r\n{}",
                body.len(),
                body
            )
            .as_bytes(),
        );
        if !ok {
            return Err("authorization denied (or the redirect did not match this attempt)".to_string());
        }
        Ok(code.unwrap_or_default())
    })
    .await
    .map_err(|e| e.to_string())??;

    let client = reqwest::Client::new();
    let resp: TokenResponse = client
        .post(TOKEN_URL)
        .form(&[
            ("code", code.as_str()),
            ("code_verifier", verifier.as_str()),
            ("client_id", client_id.as_str()),
            ("client_secret", client_secret.as_str()),
            ("redirect_uri", redirect.as_str()),
            ("grant_type", "authorization_code"),
        ])
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| format!("token exchange failed: {e}"))?;

    resp.refresh_token
        .ok_or_else(|| "Google did not return a refresh token - remove the app's access at myaccount.google.com/permissions and connect again".to_string())
}

async fn access_token(
    client: &reqwest::Client,
    client_id: &str,
    client_secret: &str,
    refresh_token: &str,
) -> Result<String, String> {
    let resp = client
        .post(TOKEN_URL)
        .form(&[
            ("client_id", client_id),
            ("client_secret", client_secret),
            ("refresh_token", refresh_token),
            ("grant_type", "refresh_token"),
        ])
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("token refresh failed: {}", resp.text().await.unwrap_or_default()));
    }
    let token: TokenResponse = resp.json().await.map_err(|e| e.to_string())?;
    Ok(token.access_token)
}

async fn seikatsu_calendar_id(client: &reqwest::Client, token: &str) -> Result<String, String> {
    let list: serde_json::Value = client
        .get("https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=owner")
        .bearer_auth(token)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    if let Some(items) = list["items"].as_array() {
        for item in items {
            if item["summary"].as_str() == Some("Seikatsu") {
                if let Some(id) = item["id"].as_str() {
                    return Ok(id.to_string());
                }
            }
        }
    }
    let created: serde_json::Value = client
        .post("https://www.googleapis.com/calendar/v3/calendars")
        .bearer_auth(token)
        .json(&serde_json::json!({ "summary": "Seikatsu" }))
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    created["id"]
        .as_str()
        .map(str::to_string)
        .ok_or_else(|| "could not create the Seikatsu calendar".to_string())
}

async fn find_tasklist(
    client: &reqwest::Client,
    token: &str,
) -> Result<Option<String>, String> {
    let resp = client
        .get("https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=100")
        .bearer_auth(token)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if resp.status().as_u16() == 403 {
        return Err("Google Tasks access is missing: enable the \"Google Tasks API\" in your Cloud project (APIs & Services -> Library), then click Reconnect once to approve it".to_string());
    }
    if !resp.status().is_success() {
        return Err(format!("task lists failed: {}", resp.text().await.unwrap_or_default()));
    }
    let list: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    if let Some(items) = list["items"].as_array() {
        for item in items {
            if item["title"].as_str() == Some("Seikatsu") {
                if let Some(id) = item["id"].as_str() {
                    return Ok(Some(id.to_string()));
                }
            }
        }
    }
    Ok(None)
}

async fn create_tasklist(client: &reqwest::Client, token: &str) -> Result<String, String> {
    let created: serde_json::Value = client
        .post("https://tasks.googleapis.com/tasks/v1/users/@me/lists")
        .bearer_auth(token)
        .json(&serde_json::json!({ "title": "Seikatsu" }))
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    created["id"]
        .as_str()
        .map(str::to_string)
        .ok_or_else(|| "could not create the Seikatsu task list".to_string())
}

struct ExistingTask {
    id: String,
    title: String,
    due_day: String,
    pending: bool,
}

// Medicines and reading sync as Google Tasks so they can be ticked off. A task
// is matched by the "sk:<key>" marker in its notes; completed or user-deleted
// ones are never recreated, pending titles are refreshed when the app's text
// changes (e.g. the reading pace), and pending ones the app no longer wants
// are removed.
async fn sync_tasks(
    client: &reqwest::Client,
    token: &str,
    today: &str,
    tasks: &[GcalTask],
) -> Result<(), String> {
    let list_id = match find_tasklist(client, token).await? {
        Some(id) => id,
        None => {
            if tasks.is_empty() {
                return Ok(());
            }
            create_tasklist(client, token).await?
        }
    };

    let mut existing: HashMap<String, ExistingTask> = HashMap::new();
    let mut page_token = String::new();
    loop {
        let mut url = format!(
            "https://tasks.googleapis.com/tasks/v1/lists/{list_id}/tasks?maxResults=100&showCompleted=true&showHidden=true&showDeleted=true"
        );
        if !page_token.is_empty() {
            url.push_str("&pageToken=");
            url.push_str(&page_token);
        }
        let page: serde_json::Value = client
            .get(&url)
            .bearer_auth(token)
            .send()
            .await
            .map_err(|e| e.to_string())?
            .json()
            .await
            .map_err(|e| e.to_string())?;
        if let Some(items) = page["items"].as_array() {
            for item in items {
                let notes = item["notes"].as_str().unwrap_or_default();
                let Some(key) = notes.lines().next().and_then(|l| l.strip_prefix("sk:")) else {
                    continue;
                };
                let deleted = item["deleted"].as_bool().unwrap_or(false);
                let due = item["due"].as_str().unwrap_or_default();
                existing.insert(
                    key.to_string(),
                    ExistingTask {
                        id: item["id"].as_str().unwrap_or_default().to_string(),
                        title: item["title"].as_str().unwrap_or_default().to_string(),
                        due_day: due.get(..10).unwrap_or_default().to_string(),
                        pending: item["status"].as_str() == Some("needsAction") && !deleted,
                    },
                );
            }
        }
        match page["nextPageToken"].as_str() {
            Some(t) => page_token = t.to_string(),
            None => break,
        }
    }

    for t in tasks {
        match existing.get(&t.key) {
            None => {
                let resp = client
                    .post(format!(
                        "https://tasks.googleapis.com/tasks/v1/lists/{list_id}/tasks"
                    ))
                    .bearer_auth(token)
                    .json(&serde_json::json!({
                        "title": t.title,
                        "due": format!("{}T00:00:00.000Z", t.due),
                        "notes": format!("sk:{}", t.key),
                    }))
                    .send()
                    .await
                    .map_err(|e| e.to_string())?;
                if !resp.status().is_success() {
                    return Err(format!("task insert failed: {}", resp.text().await.unwrap_or_default()));
                }
            }
            Some(ex) if ex.pending && ex.title != t.title => {
                let resp = client
                    .patch(format!(
                        "https://tasks.googleapis.com/tasks/v1/lists/{list_id}/tasks/{}",
                        ex.id
                    ))
                    .bearer_auth(token)
                    .json(&serde_json::json!({ "title": t.title }))
                    .send()
                    .await
                    .map_err(|e| e.to_string())?;
                if !resp.status().is_success() {
                    return Err(format!("task update failed: {}", resp.text().await.unwrap_or_default()));
                }
            }
            _ => {}
        }
    }

    // mirror: upcoming pending items the app no longer wants; past ones stay
    let wanted: HashSet<&str> = tasks.iter().map(|t| t.key.as_str()).collect();
    for (key, ex) in &existing {
        if !ex.pending || wanted.contains(key.as_str()) || ex.due_day.as_str() < today {
            continue;
        }
        let del = client
            .delete(format!(
                "https://tasks.googleapis.com/tasks/v1/lists/{list_id}/tasks/{}",
                ex.id
            ))
            .bearer_auth(token)
            .send()
            .await
            .map_err(|e| e.to_string())?;
        let code = del.status().as_u16();
        if !del.status().is_success() && code != 404 && code != 410 {
            return Err(format!("task cleanup failed ({code})"));
        }
    }
    Ok(())
}

#[command]
pub async fn gcal_sync(
    client_id: String,
    client_secret: String,
    refresh_token: String,
    tz: String,
    today: String,
    events: Vec<GcalEvent>,
    tasks: Vec<GcalTask>,
) -> Result<(u32, u32), String> {
    let client = reqwest::Client::new();
    let token = access_token(&client, &client_id, &client_secret, &refresh_token).await?;
    let calendar = seikatsu_calendar_id(&client, &token).await?;

    // one listing drives both the diff (write only what changed) and the mirror
    let mut current: HashMap<String, serde_json::Value> = HashMap::new();
    let mut page_token = String::new();
    loop {
        let mut url = format!(
            "https://www.googleapis.com/calendar/v3/calendars/{calendar}/events?maxResults=2500"
        );
        if !page_token.is_empty() {
            url.push_str("&pageToken=");
            url.push_str(&page_token);
        }
        let list: serde_json::Value = client
            .get(&url)
            .bearer_auth(&token)
            .send()
            .await
            .map_err(|e| e.to_string())?
            .json()
            .await
            .map_err(|e| e.to_string())?;
        if let Some(items) = list["items"].as_array() {
            for item in items {
                if let Some(id) = item["id"].as_str() {
                    current.insert(id.to_string(), item.clone());
                }
            }
        }
        match list["nextPageToken"].as_str() {
            Some(t) => page_token = t.to_string(),
            None => break,
        }
    }

    let mut keep: HashSet<String> = HashSet::new();
    let mut synced = 0u32;
    for ev in &events {
        let id = event_id(&ev.id);
        keep.insert(id.clone());
        synced += 1;
        if current.get(&id).is_some_and(|item| event_matches(item, ev)) {
            continue; // already up to date: no request at all
        }
        let body = event_body(ev, &tz, &id);
        if current.contains_key(&id) {
            let update = client
                .put(format!(
                    "https://www.googleapis.com/calendar/v3/calendars/{calendar}/events/{id}"
                ))
                .bearer_auth(&token)
                .json(&body)
                .send()
                .await
                .map_err(|e| e.to_string())?;
            if !update.status().is_success() {
                return Err(format!("update failed: {}", update.text().await.unwrap_or_default()));
            }
        } else {
            let insert = client
                .post(format!(
                    "https://www.googleapis.com/calendar/v3/calendars/{calendar}/events"
                ))
                .bearer_auth(&token)
                .json(&body)
                .send()
                .await
                .map_err(|e| e.to_string())?;
            let status = insert.status().as_u16();
            if status == 409 {
                // the id exists as a previously deleted event: restore it
                let update = client
                    .put(format!(
                        "https://www.googleapis.com/calendar/v3/calendars/{calendar}/events/{id}"
                    ))
                    .bearer_auth(&token)
                    .json(&body)
                    .send()
                    .await
                    .map_err(|e| e.to_string())?;
                if !update.status().is_success() {
                    return Err(format!("update failed: {}", update.text().await.unwrap_or_default()));
                }
            } else if !insert.status().is_success() {
                return Err(format!("insert failed ({status}): {}", insert.text().await.unwrap_or_default()));
            }
        }
    }

    // Mirror pass: drop events the app no longer generates, so deleting a
    // workout / trip in the app clears it from the calendar. One-off events
    // already in the past stay as history - except bills, which left the sync
    // for privacy and are cleared from the past too.
    for (id, item) in &current {
        if !id.starts_with("sk") || keep.contains(id.as_str()) {
            continue;
        }
        // a moved single occurrence of a repeating event is the user's edit
        if item["recurringEventId"].is_string() {
            continue;
        }
        let recurring = item["recurrence"].is_array();
        let start = item["start"]["date"]
            .as_str()
            .or_else(|| item["start"]["dateTime"].as_str())
            .unwrap_or_default();
        let is_bill = id.starts_with("skbill");
        if !is_bill && !recurring && start < today.as_str() {
            continue;
        }
        let del = client
            .delete(format!(
                "https://www.googleapis.com/calendar/v3/calendars/{calendar}/events/{id}"
            ))
            .bearer_auth(&token)
            .send()
            .await
            .map_err(|e| e.to_string())?;
        let code = del.status().as_u16();
        if !del.status().is_success() && code != 404 && code != 410 {
            return Err(format!("cleanup failed ({code})"));
        }
    }

    sync_tasks(&client, &token, &today, &tasks).await?;

    Ok((synced, tasks.len() as u32))
}
