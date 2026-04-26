use crate::decryptors::pdf_decryptor::decrypt_pdf;
use pdf_extract::extract_text;
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::error::Error;

#[derive(Debug, Serialize, Deserialize)]
pub struct ScrapedTrade {
    pub date: String,
    pub asset: String,
    pub quantity: i64, // positive = buy, negative = sell
    pub price_cents: i64,
    pub total_cents: i64,
    pub fees_cents: i64,
    pub irrf_cents: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ScrapedBrokerageNote {
    pub trades: Vec<ScrapedTrade>,
}

pub fn scrape_brokerage_note(
    path: &str,
    password: &str,
) -> Result<ScrapedBrokerageNote, Box<dyn Error>> {
    // decrypt if password provided, otherwise read directly
    let text = if password.is_empty() {
        extract_text(path)?
    } else {
        let decrypted = decrypt_pdf(path, password)?;
        let t = extract_text(decrypted.to_str().unwrap())?;
        // clean up decrypted file
        let _ = std::fs::remove_file(&decrypted);
        t
    };

    fn safe_parse(s: &str) -> f64 {
        s.trim()
            .replace(" D", "")
            .replace(" C", "")
            .replace(".", "")
            .replace(" ", "")
            .replace(",", ".")
            .parse::<f64>()
            .unwrap_or(0.0)
    }

    fn to_cents(v: f64) -> i64 {
        (v * 100.0).round() as i64
    }

    let to_f64 = |pattern: &str| -> f64 {
        Regex::new(pattern)
            .unwrap()
            .captures(&text)
            .and_then(|c| c.get(1))
            .map(|m| safe_parse(m.as_str()))
            .unwrap_or(0.0)
    };

    // Date
    let date_re = Regex::new(r"Data pregão\s+(\d{2})/(\d{2})/(\d{4})")?;
    let caps = date_re.captures(&text).ok_or("Date not found")?;
    let date = format!("{}-{}-{}", &caps[3], &caps[2], &caps[1]);

    // Fee totals
    let settlement_fee = to_f64(r"([\d.,]+)\s*Taxa de liquidação");
    let fees = to_f64(r"([\d.,]+)\s*Emolumentos D");
    let operating = to_f64(r"([\d.,]+)\s*Taxa Operacional");
    let taxes = to_f64(r"([\d.,]+)\s*Impostos");
    let irrf_total = to_f64(r"([\d.,]+)\s*I\.R\.R\.F");
    let others = to_f64(r"([\d.,]+)\s*Outros");
    let operation_value = to_f64(r"([\d.,]+)\s*Resumo dos Negócios");
    let total_sells = Regex::new(r"base R\$([\d.,]+)")?
        .captures(&text)
        .and_then(|c| c.get(1))
        .map(|m| safe_parse(m.as_str()))
        .unwrap_or(0.0);

    let total_fixed_fees = settlement_fee + fees + operating + taxes + others;

    let mut trades = Vec::new();

    // Try old format (1-BOVESPA)
    let old_re = Regex::new(
        r"(?m)^1-BOVESPA\s+([CV])\s+(FRACIONARIO|VISTA)\s+(.+?)\s+(\d+)\s+([\d.,]+)\s+([\d.,]+)\s+[DC]?$",
    )?;

    let mut has_old = false;
    for cap in old_re.captures_iter(&text) {
        has_old = true;
        let buy_sell = &cap[1];
        let raw = cap[3].trim();
        let asset = raw
            .find("  ")
            .map(|p| &raw[..p])
            .unwrap_or(raw)
            .trim()
            .to_string();

        let mut qty: i64 = cap[4].parse()?;
        let price = safe_parse(&cap[5]);
        let total = safe_parse(&cap[6]);

        if buy_sell == "V" {
            qty = -qty;
        }

        let fee_ratio = if operation_value.abs() > 0.01 {
            total.abs() / operation_value.abs()
        } else {
            0.0
        };
        let trade_fees = total_fixed_fees * fee_ratio;
        let trade_irrf = if qty < 0 && total_sells.abs() > 0.01 {
            (total.abs() / total_sells) * irrf_total
        } else {
            0.0
        };

        trades.push(ScrapedTrade {
            date: date.clone(),
            asset,
            quantity: qty,
            price_cents: to_cents(price),
            total_cents: to_cents(total),
            fees_cents: to_cents(trade_fees),
            irrf_cents: to_cents(trade_irrf),
        });
    }

    // Try new format (B3 RV LISTADO)
    if !has_old {
        let new_re = Regex::new(
            r"(?m)^B3 RV LISTADO\s+([CV])\s+FRACIONARIO\s+([^\d]+?)\s+(\d+)\s+([\d.,]+)\s+([\d.,]+)\s+[DC]$",
        )?;

        for cap in new_re.captures_iter(&text) {
            let buy_sell = &cap[1];
            let raw = cap[2].trim();
            let asset = raw
                .find("  ")
                .map(|p| &raw[..p])
                .unwrap_or(raw)
                .trim()
                .to_string();

            let mut qty: i64 = cap[3].parse()?;
            let price = safe_parse(&cap[4]);
            let total = safe_parse(&cap[5]);

            if buy_sell == "V" {
                qty = -qty;
            }

            let fee_ratio = if operation_value.abs() > 0.01 {
                total.abs() / operation_value.abs()
            } else {
                0.0
            };
            let trade_fees = total_fixed_fees * fee_ratio;
            let trade_irrf = if qty < 0 && total_sells.abs() > 0.01 {
                (total.abs() / total_sells) * irrf_total
            } else {
                0.0
            };

            trades.push(ScrapedTrade {
                date: date.clone(),
                asset,
                quantity: qty,
                price_cents: to_cents(price),
                total_cents: to_cents(total),
                fees_cents: to_cents(trade_fees),
                irrf_cents: to_cents(trade_irrf),
            });
        }
    }

    Ok(ScrapedBrokerageNote { trades })
}
