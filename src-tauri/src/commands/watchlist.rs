use crate::models::Anime;
use crate::scrapers::season_scraper::get_new_season;
use tauri::command;

#[command]
pub async fn add_new_season_scraper() -> Result<Vec<Anime>, String> {
    get_new_season().await.map_err(|e| e.to_string())
}
