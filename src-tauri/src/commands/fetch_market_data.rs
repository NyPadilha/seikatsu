use reqwest;
use serde::{Deserialize, Serialize};
use tauri::command;

#[derive(Debug, Serialize, Deserialize)]
pub struct MonthlyMarketData {
    pub ibov: f64,
    pub ifix: f64,
    pub cdi: f64,
    pub ipca: f64,
}

#[command]
pub async fn fetch_monthly_market_data(token: String) -> Result<MonthlyMarketData, String> {
    let client = reqwest::Client::new();

    // Fetch IBOV (^BVSP) monthly close
    let ibov = fetch_index_close(&client, "^BVSP", &token)
        .await
        .unwrap_or(0.0);

    // Fetch IFIX monthly close
    let ifix = fetch_index_close(&client, "IFIX.SA", &token)
        .await
        .unwrap_or(0.0);

    // Fetch CDI (prime-rate, monthly %)
    let cdi = fetch_cdi_monthly(&client, &token)
        .await
        .unwrap_or(0.0);

    // Fetch IPCA from IBGE API (no token needed)
    let ipca = fetch_ipca_monthly()
        .await
        .unwrap_or(0.0);

    Ok(MonthlyMarketData { ibov, ifix, cdi, ipca })
}

async fn fetch_index_close(
    client: &reqwest::Client,
    ticker: &str,
    token: &str,
) -> Result<f64, String> {
    let url = format!(
        "https://brapi.dev/api/quote/{}?range=1mo&interval=1mo",
        ticker
    );
    let res = client
        .get(&url)
        .header("Authorization", format!("Bearer {}", token))
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;

    // Get the last close from historicalDataPrice or regularMarketPrice
    let close = json["results"][0]["historicalDataPrice"]
        .as_array()
        .and_then(|arr| arr.last())
        .and_then(|d| d["close"].as_f64())
        .or_else(|| json["results"][0]["regularMarketPrice"].as_f64())
        .unwrap_or(0.0);

    Ok(close)
}

async fn fetch_cdi_monthly(
    client: &reqwest::Client,
    token: &str,
) -> Result<f64, String> {
    let url = "https://brapi.dev/api/prime-rate?country=brazil";
    let res = client
        .get(url)
        .header("Authorization", format!("Bearer {}", token))
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;

    // prime-rate returns annual %, convert to monthly: (1 + annual/100)^(1/12) - 1
    let annual = json["prime-rate"]
        .as_array()
        .and_then(|arr| arr.last())
        .and_then(|e| e["value"].as_f64())
        .unwrap_or(0.0);

    let monthly = ((1.0 + annual / 100.0_f64).powf(1.0 / 12.0) - 1.0) * 100.0;
    Ok((monthly * 1000.0).round() / 1000.0) // round to 3 decimal places
}

async fn fetch_ipca_monthly() -> Result<f64, String> {
    // IBGE IPCA API - free, no key needed
    // Returns last 12 months of IPCA
    let client = reqwest::Client::new();
    let res = client
        .get("https://servicodados.ibge.gov.br/api/v3/agregados/1737/periodos/-1/variaveis/2266?localidades=N1[all]")
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;

    let ipca = json[0]["resultados"][0]["series"][0]["serie"]
        .as_object()
        .and_then(|m| m.values().last())
        .and_then(|v| v.as_str())
        .and_then(|s| s.parse::<f64>().ok())
        .unwrap_or(0.0);

    Ok(ipca)
}
