use crate::scrapers::brokerage_note_scraper::{scrape_brokerage_note, ScrapedBrokerageNote};
use tauri::command;

#[command]
pub fn brokerage_note_reader(
    path: String,
    password: String,
) -> Result<ScrapedBrokerageNote, String> {
    scrape_brokerage_note(&path, &password).map_err(|e| e.to_string())
}
