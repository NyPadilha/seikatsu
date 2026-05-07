use crate::decryptors::pdf_decryptor::decrypt_pdf;
use pdf_extract::extract_text;
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::error::Error;

#[derive(Debug, Serialize, Deserialize)]
pub struct ScrapedTrade {
    pub date: String,
    pub asset: String,
    pub quantity: i64,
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
    let text = if password.is_empty() {
        extract_text(path)?
    } else {
        let decrypted = decrypt_pdf(path, password)?;
        let t = extract_text(decrypted.to_str().unwrap())?;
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

    // Fee totals — value appears BEFORE the label in extracted text
    let settlement_fee = to_f64(r"([\d.,]+)\s*Taxa de liquidação");
    let fees = to_f64(r"([\d.,]+)\s*Emolumentos D");
    let operating = to_f64(r"([\d.,]+)\s*Taxa Operacional");
    let taxes = to_f64(r"([\d.,]+)\s*Impostos");
    let irrf_total = to_f64(r"([\d.,]+)\s*I\.R\.R\.F");
    let others = to_f64(r"([\d.,]+)\s*Outros");
    let asset_transfer_fee = to_f64(r"([\d.,]+)\s*Taxa de Transf\. de Ativos");

    let total_fixed_fees = settlement_fee + fees + operating + taxes + others + asset_transfer_fee;
    let total_fixed_fees_cents = to_cents(total_fixed_fees);
    let total_irrf_cents = to_cents(irrf_total);

    // ── Build trades with zeroed fees (distributed below) ──
    let mut trades: Vec<ScrapedTrade> = Vec::new();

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
        trades.push(ScrapedTrade {
            date: date.clone(),
            asset,
            quantity: qty,
            price_cents: to_cents(price),
            total_cents: to_cents(total),
            fees_cents: 0,
            irrf_cents: 0,
        });
    }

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
            trades.push(ScrapedTrade {
                date: date.clone(),
                asset,
                quantity: qty,
                price_cents: to_cents(price),
                total_cents: to_cents(total),
                fees_cents: 0,
                irrf_cents: 0,
            });
        }
    }

    // ── Largest remainder distribution for fees ──
    let operation_total_cents: i64 = trades.iter().map(|t| t.total_cents).sum();

    if operation_total_cents > 0 && total_fixed_fees_cents > 0 {
        let mut fee_shares: Vec<i64> = trades
            .iter()
            .map(|t| total_fixed_fees_cents * t.total_cents / operation_total_cents)
            .collect();

        let mut remainders: Vec<(usize, i64)> = trades
            .iter()
            .enumerate()
            .map(|(i, t)| {
                (
                    (i),
                    (total_fixed_fees_cents * t.total_cents) % operation_total_cents,
                )
            })
            .collect();

        let mut leftover = total_fixed_fees_cents - fee_shares.iter().sum::<i64>();
        remainders.sort_by(|a, b| b.1.cmp(&a.1));
        for (i, _) in &remainders {
            if leftover <= 0 {
                break;
            }
            fee_shares[*i] += 1;
            leftover -= 1;
        }
        for (i, trade) in trades.iter_mut().enumerate() {
            trade.fees_cents = fee_shares[i];
        }
    }

    // ── Largest remainder distribution for IRRF (sell trades only) ──
    let total_sells_cents: i64 = trades
        .iter()
        .filter(|t| t.quantity < 0)
        .map(|t| t.total_cents.abs())
        .sum();

    if total_sells_cents > 0 && total_irrf_cents > 0 {
        let sell_indices: Vec<usize> = trades
            .iter()
            .enumerate()
            .filter(|(_, t)| t.quantity < 0)
            .map(|(i, _)| i)
            .collect();

        let mut irrf_shares: Vec<i64> = sell_indices
            .iter()
            .map(|&i| total_irrf_cents * trades[i].total_cents.abs() / total_sells_cents)
            .collect();

        let mut remainders: Vec<(usize, i64)> = sell_indices
            .iter()
            .enumerate()
            .map(|(j, &i)| {
                (
                    j,
                    (total_irrf_cents * trades[i].total_cents.abs()) % total_sells_cents,
                )
            })
            .collect();

        let mut leftover = total_irrf_cents - irrf_shares.iter().sum::<i64>();
        remainders.sort_by(|a, b| b.1.cmp(&a.1));
        for (j, _) in &remainders {
            if leftover <= 0 {
                break;
            }
            irrf_shares[*j] += 1;
            leftover -= 1;
        }
        for (j, &i) in sell_indices.iter().enumerate() {
            trades[i].irrf_cents = irrf_shares[j];
        }
    }

    Ok(ScrapedBrokerageNote { trades })
}
