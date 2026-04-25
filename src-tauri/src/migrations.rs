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
        // ---------- Books ----------
        Migration {
            version: 5,
            description: "create books table",
            sql: r#"
                CREATE TABLE IF NOT EXISTS books (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    type TEXT NOT NULL,        -- book, magazine, bible
                    title TEXT NOT NULL,
                    author TEXT NOT NULL,
                    status TEXT NOT NULL,     -- on-hold, reading, read, rereading, want-to-read, dropped
                    rating INTEGER NOT NULL DEFAULT 0,  -- 1 to 10
                    read_times INTEGER NOT NULL DEFAULT 0,
                    read_date TEXT            -- ISO string
                );
            "#,
            kind: MigrationKind::Up,
        },
    ]
}
