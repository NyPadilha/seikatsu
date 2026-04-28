// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod decryptors;
mod migrations;
mod models;
mod scrapers;

use migrations::all_migrations;
use tauri_plugin_fs;
use tauri_plugin_sql::Builder;

#[tokio::main]
async fn main() {
    let migrations = all_migrations(); // Your function

    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            Builder::default()
                .add_migrations("sqlite:app.db", migrations)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            commands::animelist::add_new_season_scraper,
            commands::animelist::add_new_anime_scraper,
            commands::investments::brokerage_note_reader,
            commands::fetch_cdi::fetch_cdi_rate,
            commands::fetch_market_data::fetch_monthly_market_data,
            // commands::investments::get_ifix,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tauri application");
}
