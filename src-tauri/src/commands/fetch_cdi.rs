use tauri::command;

#[command]
pub async fn fetch_cdi_rate() -> Result<f64, String> {
    let client = reqwest::Client::new();
    let res = client
        .get("https://brapi.dev/api/prime-rate")
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;

    let rate = json["prime-rate"]
        .as_array()
        .and_then(|arr| arr.last())
        .and_then(|entry| entry["value"].as_f64())
        .ok_or("Could not parse CDI rate")?;

    // Return annual rate as decimal (e.g. 13.75 → 0.1375)
    Ok(rate / 100.0)
}
