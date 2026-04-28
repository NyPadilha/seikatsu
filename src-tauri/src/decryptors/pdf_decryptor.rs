use dirs;
use std::error::Error;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

pub fn decrypt_pdf(path: &str, password: &str) -> Result<PathBuf, Box<dyn Error>> {
    let base_dir = dirs::data_dir()
        .ok_or("Could not find app data folder")?
        .join("com.seikatsu");

    let decrypted_dir = base_dir.join("decrypted");
    fs::create_dir_all(&decrypted_dir)?;

    let path = Path::new(path);
    let file_name = path
        .file_name()
        .ok_or("Invalid file path")?
        .to_str()
        .ok_or("Invalid filename encoding")?;

    let decrypted_path = decrypted_dir.join(file_name);

    // IMPORTANT: build the password arg explicitly
    let password_arg = format!("--password={}", password);

    let output = Command::new("qpdf")
        .arg(password_arg)
        .arg("--decrypt")
        .arg(path)
        .arg(&decrypted_path)
        .output()?;

    // 🔑 ACCEPT WARNINGS IF FILE EXISTS
    if !decrypted_path.exists() {
        return Err(format!("qpdf failed: {}", String::from_utf8_lossy(&output.stderr)).into());
    }

    Ok(decrypted_path)
}
