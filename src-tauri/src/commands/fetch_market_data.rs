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
    let ibov = fetch_index_close(&client, "%5EBVSP", &token)
        .await
        .unwrap_or(0.0);

    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

    // Fetch IFIX monthly close
    let ifix = fetch_index_close(&client, "IFIX.SA", &token)
        .await
        .unwrap_or(0.0);

    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

    let cdi = fetch_cdi_monthly(&client, &token).await.unwrap_or(0.0);
    let ipca = fetch_ipca_monthly().await.unwrap_or(0.0);

    Ok(MonthlyMarketData {
        ibov,
        ifix,
        cdi,
        ipca,
    })
}

async fn fetch_index_close(
    client: &reqwest::Client,
    ticker: &str,
    token: &str,
) -> Result<f64, String> {
    // Use 1d interval (allowed on free plan), get last month range
    let url = format!(
        "https://brapi.dev/api/quote/{}?range=1mo&interval=1d",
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

    // Take the last daily close = end of month close
    let close = json["results"][0]["historicalDataPrice"]
        .as_array()
        .and_then(|arr| arr.last())
        .and_then(|d| d["close"].as_f64())
        .or_else(|| json["results"][0]["regularMarketPrice"].as_f64())
        .unwrap_or(0.0);

    Ok(close)
}

async fn fetch_ipca_monthly() -> Result<f64, String> {
    let client = reqwest::Client::new();
    // Variable 63 = IPCA monthly variation %, aggregate 1737
    let res = client
        .get("https://servicodados.ibge.gov.br/api/v3/agregados/1737/periodos/-1/variaveis/63?localidades=N1[all]")
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;

    let serie = json[0]["resultados"][0]["series"][0]["serie"]
        .as_object()
        .ok_or("No serie object")?;

    let mut keys: Vec<&String> = serie.keys().collect();
    keys.sort();
    let last_val = keys
        .last()
        .and_then(|k| serie[*k].as_str())
        .and_then(|s| s.replace(",", ".").parse::<f64>().ok())
        .unwrap_or(0.0);

    Ok(last_val)
}

async fn fetch_cdi_monthly(
    client: &reqwest::Client,
    _token: &str, // prefix with _ to silence warning
) -> Result<f64, String> {
    let res = client
        .get("https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados/ultimos/20?formato=json")
        .header("User-Agent", "Mozilla/5.0")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let text = res.text().await.map_err(|e| e.to_string())?;
    println!("CDI raw: {}", &text[..text.len().min(200)]);

    let json: serde_json::Value = serde_json::from_str(&text).map_err(|e| e.to_string())?;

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
    println!("CDI monthly computed: {}", monthly_pct);
    Ok((monthly_pct * 1000.0).round() / 1000.0)
}
