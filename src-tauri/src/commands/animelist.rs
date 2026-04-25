use crate::models::Anime;
use crate::models::A;
use crate::scrapers::anime_scraper::get_new_anime;
use crate::scrapers::season_scraper::get_new_season;
use tauri::command;

#[command]
pub async fn add_new_season_scraper() -> Result<Vec<Anime>, String> {
    get_new_season().await.map_err(|e| e.to_string())
}

#[command]
pub async fn add_new_anime_scraper(url: String) -> Result<A, String> {
    get_new_anime(&url).await.map_err(|e| e.to_string())
}
