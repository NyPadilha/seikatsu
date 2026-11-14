use std::fs;
use tauri::command;

fn db_path() -> Result<std::path::PathBuf, String> {
    Ok(dirs::data_dir()
        .ok_or("could not find the app data folder")?
        .join("com.nycolas.seikatsu")
        .join("app.db"))
}

#[derive(serde::Serialize)]
pub struct DbInfo {
    pub path: String,
    pub size_bytes: u64,
}

#[command]
pub fn db_info() -> Result<DbInfo, String> {
    let path = db_path()?;
    let meta = fs::metadata(&path).map_err(|e| e.to_string())?;
    Ok(DbInfo {
        path: path.display().to_string(),
        size_bytes: meta.len(),
    })
}

#[command]
pub fn backup_db(dest: String) -> Result<u64, String> {
    fs::copy(db_path()?, dest).map_err(|e| e.to_string())
}

#[command]
pub fn save_text_file(dest: String, content: String) -> Result<(), String> {
    fs::write(dest, content).map_err(|e| e.to_string())
}
