use tauri::command;

#[command]
pub async fn fetch_cdi_rate() -> Result<f64, String> {
    let client = reqwest::Client::new();
    let res = client
        .get("https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados/ultimos/20?formato=json")
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;

    let mut monthly = 1.0_f64;
    if let Some(arr) = json.as_array() {
        for entry in arr {
            if let Some(v) = entry["valor"]
                .as_str()
                .and_then(|s| s.replace(",", ".").parse::<f64>().ok())
            {
                monthly *= 1.0 + v / 100.0;
            }
        }
    }
    let monthly_pct = (monthly - 1.0) * 100.0;
    Ok(monthly_pct)
}
