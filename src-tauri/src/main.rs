// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod decryptors;
mod migrations;
mod models;
mod scrapers;

use migrations::all_migrations;
use tauri_plugin_sql::Builder;

#[tokio::main]
async fn main() {
    let migrations = all_migrations();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            Builder::default()
                .add_migrations("sqlite:app.db", migrations)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            commands::backup::db_info,
            commands::backup::backup_db,
            commands::backup::save_text_file,
            commands::gcal::gcal_connect,
            commands::gcal::gcal_sync,
            commands::animelist::add_new_season_scraper,
            commands::animelist::add_new_anime_scraper,
            commands::investments::brokerage_note_reader,
            commands::fetch_cdi::fetch_cdi_rate,
            commands::fetch_market_data::fetch_monthly_market_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tauri application");
}
