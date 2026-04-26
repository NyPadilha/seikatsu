use tauri_plugin_sql::{Migration, MigrationKind};

pub fn all_migrations() -> Vec<Migration> {
    vec![
        // ---------- animelist ----------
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
        // ---------- Finance ----------
        Migration {
            version: 6,
            description: "create finance tables - accounts and categories",
            sql: r#"
                CREATE TABLE IF NOT EXISTS categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    type TEXT NOT NULL CHECK(type IN ('income', 'expense'))
                );

                INSERT OR IGNORE INTO categories (name, type) VALUES
                    ('Salary', 'income'),
                    ('Other Income', 'income'),
                    ('Refund', 'income'),
                    ('Food', 'expense'),
                    ('Housing', 'expense'),
                    ('Transport', 'expense'),
                    ('Health', 'expense'),
                    ('Leisure', 'expense'),
                    ('Setup', 'expense'),
                    ('Club', 'expense'),
                    ('Book', 'expense'),
                    ('Course', 'expense'),
                    ('Tithe', 'expense'),
                    ('Other', 'expense');

                CREATE TABLE IF NOT EXISTS accounts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    type TEXT NOT NULL CHECK(type IN ('cash', 'bank', 'credit', 'investment', 'wallet')),
                    balance_cents INTEGER NOT NULL DEFAULT 0,
                    archived INTEGER NOT NULL DEFAULT 0
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 7,
            description: "create transactions, transfers and credit tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS transfers (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    from_account_id INTEGER NOT NULL,
                    to_account_id INTEGER NOT NULL,
                    value_cents INTEGER NOT NULL,
                    obs TEXT,
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id),
                    FOREIGN KEY (to_account_id) REFERENCES accounts(id)
                );

                CREATE TABLE IF NOT EXISTS transactions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    value_cents INTEGER NOT NULL,
                    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
                    category_id INTEGER NOT NULL,
                    obs TEXT,
                    account_id INTEGER NOT NULL,
                    FOREIGN KEY (account_id) REFERENCES accounts(id),
                    FOREIGN KEY (category_id) REFERENCES categories(id)
                );

                CREATE TABLE IF NOT EXISTS credit_bills (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    account_id INTEGER NOT NULL,
                    due_date TEXT NOT NULL,
                    total_cents INTEGER NOT NULL,
                    paid_cents INTEGER NOT NULL DEFAULT 0,
                    closed INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (account_id) REFERENCES accounts(id)
                );

                CREATE TABLE IF NOT EXISTS credit_payments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    bill_id INTEGER NOT NULL,
                    date TEXT NOT NULL,
                    value_cents INTEGER NOT NULL,
                    from_account_id INTEGER NOT NULL,
                    FOREIGN KEY (bill_id) REFERENCES credit_bills(id),
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id)
                );

                CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
                CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
                CREATE INDEX IF NOT EXISTS idx_transfers_date ON transfers(date);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 8,
            description: "create budget groups tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS budget_groups (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    percentage INTEGER NOT NULL DEFAULT 0,
                    color TEXT NOT NULL DEFAULT '#888888'
                );

                CREATE TABLE IF NOT EXISTS budget_group_categories (
                    group_id INTEGER NOT NULL,
                    category_id INTEGER NOT NULL,
                    PRIMARY KEY (group_id, category_id),
                    FOREIGN KEY (group_id) REFERENCES budget_groups(id) ON DELETE CASCADE,
                    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
                );

                -- default groups
                INSERT OR IGNORE INTO budget_groups (name, percentage, color) VALUES
                    ('Investments', 40, '#E8B931'),
                    ('Fixed Costs', 35, '#3b82f6'),
                    ('Comfort',     10, '#ec4899'),
                    ('Goals',       10, '#a855f7'),
                    ('Knowledge',    5, '#f97316');
            "#,
            kind: MigrationKind::Up,
        },
    ]
}
