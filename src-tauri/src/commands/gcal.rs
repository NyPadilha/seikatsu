// Google Calendar sync over OAuth (desktop loopback flow).
//
// The user supplies their own OAuth client (Desktop type) from Google Cloud.
// `gcal_connect` opens the consent screen in the browser, catches the redirect
// on a loopback port and trades the code for a refresh token, which the
// frontend stores. `gcal_sync` upserts all-day events into a calendar named
// "Seikatsu", using deterministic event ids so re-syncing never duplicates.

use serde::{Deserialize, Serialize};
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
}

const TOKEN_URL: &str = "https://oauth2.googleapis.com/token";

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

#[command]
pub async fn gcal_connect(client_id: String, client_secret: String) -> Result<String, String> {
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let redirect = format!("http://127.0.0.1:{port}");

    let auth_url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={client_id}\
         &redirect_uri=http%3A%2F%2F127.0.0.1%3A{port}\
         &response_type=code&access_type=offline&prompt=consent\
         &scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fcalendar"
    );
    tauri_plugin_opener::open_url(&auth_url, None::<&str>).map_err(|e| e.to_string())?;

    // wait for Google to redirect the browser back to us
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
        let code = query
            .split('&')
            .find_map(|kv| kv.strip_prefix("code="))
            .map(str::to_string);

        let body = if code.is_some() {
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
        code.ok_or_else(|| "authorization denied".to_string())
    })
    .await
    .map_err(|e| e.to_string())??;

    let client = reqwest::Client::new();
    let resp: TokenResponse = client
        .post(TOKEN_URL)
        .form(&[
            ("code", code.as_str()),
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

#[command]
pub async fn gcal_sync(
    client_id: String,
    client_secret: String,
    refresh_token: String,
    events: Vec<GcalEvent>,
) -> Result<u32, String> {
    let client = reqwest::Client::new();
    let token = access_token(&client, &client_id, &client_secret, &refresh_token).await?;
    let calendar = seikatsu_calendar_id(&client, &token).await?;

    let mut synced = 0u32;
    for ev in events {
        let id = event_id(&ev.id);
        let body = serde_json::json!({
            "id": id,
            "summary": ev.title,
            "description": ev.description,
            "start": { "date": ev.date },
            "end": { "date": ev.end_date },
        });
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
            // already there (possibly cancelled): overwrite in place
            let update = client
                .put(format!(
                    "https://www.googleapis.com/calendar/v3/calendars/{calendar}/events/{id}"
                ))
                .bearer_auth(&token)
                .json(&serde_json::json!({
                    "id": id,
                    "status": "confirmed",
                    "summary": ev.title,
                    "description": ev.description,
                    "start": { "date": ev.date },
                    "end": { "date": ev.end_date },
                }))
                .send()
                .await
                .map_err(|e| e.to_string())?;
            if !update.status().is_success() {
                return Err(format!("update failed: {}", update.text().await.unwrap_or_default()));
            }
        } else if !insert.status().is_success() {
            return Err(format!("insert failed ({status}): {}", insert.text().await.unwrap_or_default()));
        }
        synced += 1;
    }
    Ok(synced)
}
