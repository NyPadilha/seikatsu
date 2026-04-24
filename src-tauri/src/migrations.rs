use tauri_plugin_sql::{Migration, MigrationKind};

pub fn all_migrations() -> Vec<Migration> {
    vec![
        // ---------- ANIMELIST ----------
        Migration {
            version: 1,
            description: "create animelist table",
            sql: r#"
                CREATE TABLE IF NOT EXISTS animelist (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    url TEXT NOT NULL UNIQUE,
                    image TEXT NOT NULL,
                    eps_to_watch INTEGER NOT NULL DEFAULT 0,
                    description TEXT,
                    tag TEXT
                );
                CREATE UNIQUE INDEX IF NOT EXISTS idx_url ON animelist(url);
            "#,
            kind: MigrationKind::Up,
        },
    ]
}
