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
        Migration {
            version: 9,
            description: "create investment tables",
            sql: r#"
                -- Master registry of all tradeable papers
                CREATE TABLE IF NOT EXISTS papers (
                    ticker TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL CHECK(category IN (
                        'BR Stocks', 'FIIs', 'BDRs', 'ETFs', 'US Stocks'
                    )),
                    sector TEXT,
                    sub_category TEXT
                );

                -- Full trade history (buys and sells)
                CREATE TABLE IF NOT EXISTS trades (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ticker TEXT NOT NULL,
                    date TEXT NOT NULL,
                    quantity INTEGER NOT NULL,       -- positive = buy, negative = sell
                    price_cents INTEGER NOT NULL,    -- price per unit in centavos
                    total_cents INTEGER NOT NULL,    -- total operation value in centavos
                    fees_cents INTEGER NOT NULL DEFAULT 0,
                    irrf_cents INTEGER NOT NULL DEFAULT 0,
                    broker TEXT NOT NULL,
                    FOREIGN KEY (ticker) REFERENCES papers(ticker)
                );

                CREATE INDEX IF NOT EXISTS idx_trades_ticker ON trades(ticker);
                CREATE INDEX IF NOT EXISTS idx_trades_date ON trades(date);

                -- Current portfolio positions (derived from trades, kept in sync)
                CREATE TABLE IF NOT EXISTS assets (
                    ticker TEXT PRIMARY KEY,
                    quantity INTEGER NOT NULL DEFAULT 0,
                    avg_price_cents INTEGER NOT NULL DEFAULT 0,  -- weighted average cost
                    total_paid_cents INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (ticker) REFERENCES papers(ticker)
                );

                -- Fixed income positions (imported from XP note)
                CREATE TABLE IF NOT EXISTS fixed_income_assets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    indexer TEXT NOT NULL,       -- CDI, IPCA+, prefixed
                    rate TEXT NOT NULL,          -- e.g. "100% CDI", "IPCA+5%"
                    issuance TEXT NOT NULL,      -- YYYY-MM-DD
                    maturity TEXT NOT NULL,      -- YYYY-MM-DD
                    quantity INTEGER NOT NULL DEFAULT 1,
                    applied_cents INTEGER NOT NULL,   -- original investment
                    gross_cents INTEGER NOT NULL,     -- current gross value
                    net_cents INTEGER NOT NULL,       -- current net value
                    broker TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_fixed_maturity ON fixed_income_assets(maturity);

                -- Dividends, JSCP, REIT income, amortization
                CREATE TABLE IF NOT EXISTS earnings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    ticker TEXT NOT NULL,
                    type TEXT NOT NULL CHECK(type IN (
                        'Dividends', 'JSCP', 'REIT Income', 'Amortization'
                    )),
                    price_cents INTEGER NOT NULL,    -- value per unit
                    quantity INTEGER NOT NULL,
                    total_cents INTEGER NOT NULL,    -- price * quantity
                    broker TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_earnings_date ON earnings(date);
                CREATE INDEX IF NOT EXISTS idx_earnings_ticker ON earnings(ticker);

                -- Crypto holdings (manual tracking)
                CREATE TABLE IF NOT EXISTS crypto_assets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    coin TEXT NOT NULL,          -- BTC, ETH, SOL etc
                    symbol TEXT NOT NULL,        -- for API lookup
                    quantity REAL NOT NULL,      -- crypto uses decimals
                    avg_price_cents INTEGER NOT NULL,
                    total_paid_cents INTEGER NOT NULL,
                    exchange TEXT NOT NULL       -- Binance, Foxbit etc
                );

                -- Monthly cash flow snapshot (manually filled)
                CREATE TABLE IF NOT EXISTS monthly_cash_flow (
                    date TEXT PRIMARY KEY,           -- YYYY-MM
                    received_cents INTEGER NOT NULL DEFAULT 0,
                    invested_cents INTEGER NOT NULL DEFAULT 0,
                    investments_cents INTEGER NOT NULL DEFAULT 0,
                    ibov INTEGER NOT NULL DEFAULT 0,
                    ifix INTEGER NOT NULL DEFAULT 0,
                    profitability REAL NOT NULL DEFAULT 0,
                    cdi REAL NOT NULL DEFAULT 0,
                    ipca REAL NOT NULL DEFAULT 0
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 10,
            description: "add coingecko_id to crypto_assets",
            sql: r#"
                ALTER TABLE crypto_assets ADD COLUMN coingecko_id TEXT NOT NULL DEFAULT '';
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Goals ----------
        Migration {
            version: 11,
            description: "create goals page tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS setup_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    target_price_cents INTEGER NOT NULL DEFAULT 0,
                    paid_cents INTEGER NOT NULL DEFAULT 0,
                    owned INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS goals (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    deadline TEXT,
                    completed INTEGER NOT NULL DEFAULT 0,
                    type TEXT NOT NULL CHECK(type IN ('short', 'annual'))
                );

                CREATE TABLE IF NOT EXISTS buy_list (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    item TEXT NOT NULL,
                    description TEXT,
                    price_cents INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS sell_list (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    item TEXT NOT NULL,
                    description TEXT,
                    price_cents INTEGER NOT NULL DEFAULT 0
                );
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Finance ----------
        Migration {
            version: 12,
            description: "create financial assets manual values",
            sql: r#"
                CREATE TABLE IF NOT EXISTS financial_asset_values (
                    key TEXT PRIMARY KEY,
                    value_cents INTEGER NOT NULL DEFAULT 0
                );
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Training ----------
        Migration {
            version: 13,
            description: "create training tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS workouts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    youtube_url TEXT,
                    sets INTEGER NOT NULL DEFAULT 3,
                    rest_seconds INTEGER NOT NULL DEFAULT 60
                );

                CREATE TABLE IF NOT EXISTS workout_exercises (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    workout_id INTEGER NOT NULL,
                    name TEXT NOT NULL,
                    type TEXT NOT NULL CHECK(type IN ('Fatigue', 'Reps', 'Reps/Side', 'Sec')),
                    value INTEGER,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS sensitivity_settings (
                    id INTEGER PRIMARY KEY CHECK(id = 1),
                    valorant_sens REAL NOT NULL DEFAULT 0.4,
                    dpi INTEGER NOT NULL DEFAULT 800
                );

                INSERT OR IGNORE INTO sensitivity_settings (id, valorant_sens, dpi) VALUES (1, 0.4, 800);
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Home ----------
        Migration {
            version: 14,
            description: "create habits and skills tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS habits (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    icon TEXT NOT NULL DEFAULT '✓',
                    frequency TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly')),
                    target_count INTEGER NOT NULL DEFAULT 1,
                    unit TEXT,
                    sort_order INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS habit_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    habit_id INTEGER NOT NULL,
                    date TEXT NOT NULL,
                    count INTEGER NOT NULL DEFAULT 1,
                    UNIQUE(habit_id, date),
                    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS skills (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    level INTEGER NOT NULL DEFAULT 0,
                    max_level INTEGER NOT NULL DEFAULT 10,
                    sort_order INTEGER NOT NULL DEFAULT 0
                );

                -- seed default habits
                INSERT OR IGNORE INTO habits (name, icon, frequency, target_count, unit, sort_order) VALUES
                    ('Read',         '📚', 'daily',  30,  'pages', 0),
                    ('Water',        '💧', 'daily',  4,   'glasses', 1),
                    ('Healthy Meal', '🥗', 'daily',  3,   'meals', 2),
                    ('Fasting',      '⏱', 'daily',  1,   NULL, 3),
                    ('Workout',      '💪', 'weekly', 4,   'days', 4);

                -- seed default skills
                INSERT OR IGNORE INTO skills (name, level, max_level, sort_order) VALUES
                    ('Soul',      0, 10, 0),
                    ('Body',      0, 10, 1),
                    ('Mind',      0, 10, 2),
                    ('Intellect', 0, 10, 3),
                    ('Logic',     0, 10, 4),
                    ('Aim',       0, 10, 5);
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Debts ----------
        Migration {
            version: 16,
            description: "make owed_to_me.to_account_id nullable (assigned at pay time)",
            sql: r#"
                CREATE TABLE IF NOT EXISTS owed_to_me_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    person_name TEXT NOT NULL,
                    value_cents INTEGER NOT NULL,
                    description TEXT,
                    from_account_id INTEGER NOT NULL,
                    to_account_id INTEGER,
                    is_paid INTEGER NOT NULL DEFAULT 0,
                    created_date TEXT NOT NULL,
                    paid_date TEXT,
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id),
                    FOREIGN KEY (to_account_id) REFERENCES accounts(id)
                );
                INSERT INTO owed_to_me_new SELECT * FROM owed_to_me;
                DROP TABLE owed_to_me;
                ALTER TABLE owed_to_me_new RENAME TO owed_to_me;
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 15,
            description: "create debts tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS my_debts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    origin TEXT NOT NULL,
                    creditor_account_id INTEGER,
                    value_cents INTEGER NOT NULL DEFAULT 0,
                    cet REAL NOT NULL DEFAULT 0,
                    monthly_payment_cents INTEGER NOT NULL DEFAULT 0,
                    outstanding_payments INTEGER NOT NULL DEFAULT 0,
                    start_date TEXT NOT NULL,
                    notes TEXT,
                    FOREIGN KEY (creditor_account_id) REFERENCES accounts(id)
                );

                CREATE TABLE IF NOT EXISTS owed_to_me (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    person_name TEXT NOT NULL,
                    value_cents INTEGER NOT NULL,
                    description TEXT,
                    from_account_id INTEGER NOT NULL,
                    to_account_id INTEGER NOT NULL,
                    is_paid INTEGER NOT NULL DEFAULT 0,
                    created_date TEXT NOT NULL,
                    paid_date TEXT,
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id),
                    FOREIGN KEY (to_account_id) REFERENCES accounts(id)
                );
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Retire Planning ----------
        Migration {
            version: 18,
            description: "expand planner_settings with min/max fixed costs per year",
            sql: r#"
                ALTER TABLE planner_settings ADD COLUMN this_year_salary_cents INTEGER NOT NULL DEFAULT 0;
                ALTER TABLE planner_settings ADD COLUMN this_year_min_fixed_cents INTEGER NOT NULL DEFAULT 0;
                ALTER TABLE planner_settings ADD COLUMN this_year_max_fixed_cents INTEGER NOT NULL DEFAULT 0;
                ALTER TABLE planner_settings ADD COLUMN next_year_min_fixed_cents INTEGER NOT NULL DEFAULT 0;
                ALTER TABLE planner_settings ADD COLUMN next_year_max_fixed_cents INTEGER NOT NULL DEFAULT 0;
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 17,
            description: "create retire planning tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS retire_goals (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    monthly_cost_cents INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS planner_settings (
                    id INTEGER PRIMARY KEY CHECK(id = 1),
                    current_monthly_cost_cents INTEGER NOT NULL DEFAULT 0,
                    fixed_cost_cents INTEGER NOT NULL DEFAULT 0,
                    next_year_salary_cents INTEGER NOT NULL DEFAULT 0
                );

                INSERT OR IGNORE INTO planner_settings (id, current_monthly_cost_cents, fixed_cost_cents, next_year_salary_cents)
                VALUES (1, 0, 0, 0);
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Health ----------
        Migration {
            version: 19,
            description: "create health tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS body_metrics (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL UNIQUE,
                    weight_kg REAL,
                    height_cm REAL,
                    waist_cm REAL,
                    bmi REAL
                );

                CREATE TABLE IF NOT EXISTS bioage_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL UNIQUE,
                    wh_ratio REAL,
                    sit_reach_cm REAL,
                    reaction_ms INTEGER,
                    one_leg_sec INTEGER,
                    push_ups INTEGER,
                    estimated_age INTEGER
                );
            "#,
            kind: MigrationKind::Up,
        },
        // ---------- Travels ----------
        Migration {
            version: 21,
            description: "create travels tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS travels (
                    id           INTEGER PRIMARY KEY AUTOINCREMENT,
                    name         TEXT    NOT NULL,
                    status       TEXT    NOT NULL DEFAULT 'planning'
                                         CHECK(status IN ('planning','confirmed','upcoming','completed','cancelled')),
                    start_date   TEXT,
                    end_date     TEXT,
                    people       TEXT    NOT NULL DEFAULT '',
                    destinations TEXT    NOT NULL DEFAULT '',
                    notes        TEXT    NOT NULL DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS travel_roadmap (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    travel_id   INTEGER NOT NULL,
                    day         TEXT    NOT NULL DEFAULT '',
                    title       TEXT    NOT NULL,
                    description TEXT    NOT NULL DEFAULT '',
                    done        INTEGER NOT NULL DEFAULT 0,
                    sort_order  INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (travel_id) REFERENCES travels(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS travel_checklist (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    travel_id  INTEGER NOT NULL,
                    text       TEXT    NOT NULL,
                    checked    INTEGER NOT NULL DEFAULT 0,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (travel_id) REFERENCES travels(id) ON DELETE CASCADE
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 20,
            description: "create health tables",
            sql: r#"
                CREATE TABLE IF NOT EXISTS daily_planner (
                    id              INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
                    sleep_start     INTEGER NOT NULL DEFAULT 1380,
                    sleep_minutes   INTEGER NOT NULL DEFAULT 480,
                    fasting_start   INTEGER NOT NULL DEFAULT 1200,
                    fasting_minutes INTEGER NOT NULL DEFAULT 960
                );
                INSERT OR IGNORE INTO daily_planner (id) VALUES (1);

                CREATE TABLE IF NOT EXISTS daily_planner_blocks (
                    id             INTEGER PRIMARY KEY AUTOINCREMENT,
                    label          TEXT    NOT NULL,
                    color          TEXT    NOT NULL DEFAULT '#E8B931',
                    start_minutes  INTEGER NOT NULL,
                    end_minutes    INTEGER NOT NULL
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 22,
            description: "drop habits and habit_logs (moved to Turso cloud)",
            sql: r#"
                DROP TABLE IF EXISTS habit_logs;
                DROP TABLE IF EXISTS habits;
            "#,
            kind: MigrationKind::Up,
        },
    ]
}
