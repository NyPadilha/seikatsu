use tauri_plugin_sql::{Migration, MigrationKind};

// The whole database in one migration: every table in its final form, and
// the rows a new database starts with.
//
// sqlx keeps a checksum of every migration a database has applied, and the app
// refuses to start if one of them changes or goes missing. So never edit this
// one once it has run: a later change goes in a new migration with the next
// version (2, 3...), as an ALTER TABLE or a new table.
pub fn all_migrations() -> Vec<Migration> {
    vec![Migration {
        version: 1,
        description: "schema",
        sql: r#"
                -- Watchlist ------------------------------------------------------------------

                CREATE TABLE animelist (
                    id           INTEGER PRIMARY KEY AUTOINCREMENT,
                    title        TEXT    NOT NULL,
                    url          TEXT    NOT NULL UNIQUE,
                    image        TEXT    NOT NULL,
                    eps_to_watch INTEGER NOT NULL DEFAULT 0,
                    description  TEXT,
                    tag          TEXT,
                    kind         TEXT    NOT NULL DEFAULT 'anime'   -- anime, series, movie
                );

                -- Books ----------------------------------------------------------------------

                CREATE TABLE books (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    type       TEXT    NOT NULL,             -- book, magazine, bible
                    title      TEXT    NOT NULL,
                    author     TEXT    NOT NULL,
                    status     TEXT    NOT NULL,             -- on-hold, reading, read, rereading, want-to-read, dropped
                    rating     INTEGER NOT NULL DEFAULT 0,   -- 1 to 10
                    read_times INTEGER NOT NULL DEFAULT 0,
                    read_date  TEXT                          -- ISO date
                );

                -- Finance --------------------------------------------------------------------

                CREATE TABLE categories (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    name       TEXT    NOT NULL UNIQUE,
                    type       TEXT    NOT NULL CHECK(type IN ('income', 'expense')),
                    group_name TEXT    NOT NULL DEFAULT '',
                    sort_order INTEGER NOT NULL DEFAULT 9999
                );

                CREATE TABLE accounts (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    name          TEXT    NOT NULL UNIQUE,
                    type          TEXT    NOT NULL CHECK(type IN ('cash', 'bank', 'credit', 'investment', 'wallet')),
                    balance_cents INTEGER NOT NULL DEFAULT 0,
                    archived      INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE transfers (
                    id              INTEGER PRIMARY KEY AUTOINCREMENT,
                    date            TEXT    NOT NULL,
                    from_account_id INTEGER NOT NULL,
                    to_account_id   INTEGER NOT NULL,
                    value_cents     INTEGER NOT NULL,
                    obs             TEXT,
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id),
                    FOREIGN KEY (to_account_id)   REFERENCES accounts(id)
                );
                CREATE INDEX idx_transfers_date ON transfers(date);

                CREATE TABLE transactions (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    date        TEXT    NOT NULL,
                    value_cents INTEGER NOT NULL,
                    type        TEXT    NOT NULL CHECK(type IN ('income', 'expense')),
                    category_id INTEGER NOT NULL,
                    obs         TEXT,
                    account_id  INTEGER NOT NULL,
                    fixed       INTEGER NOT NULL DEFAULT 0,   -- a fixed cost, not a variable one
                    FOREIGN KEY (account_id)  REFERENCES accounts(id),
                    FOREIGN KEY (category_id) REFERENCES categories(id)
                );
                CREATE INDEX idx_transactions_date ON transactions(date);
                CREATE INDEX idx_transactions_account ON transactions(account_id);

                CREATE TABLE recurring_rules (
                    id           INTEGER PRIMARY KEY AUTOINCREMENT,
                    type         TEXT    NOT NULL CHECK(type IN ('income', 'expense')),
                    category_id  INTEGER NOT NULL,
                    account_id   INTEGER NOT NULL,
                    value_cents  INTEGER NOT NULL,
                    day_of_month INTEGER NOT NULL DEFAULT 1,
                    start_month  TEXT    NOT NULL,
                    end_month    TEXT,
                    obs          TEXT,
                    active       INTEGER NOT NULL DEFAULT 1,
                    FOREIGN KEY (category_id) REFERENCES categories(id),
                    FOREIGN KEY (account_id)  REFERENCES accounts(id)
                );

                CREATE TABLE recurring_log (
                    rule_id        INTEGER NOT NULL,
                    month          TEXT    NOT NULL,
                    transaction_id INTEGER,
                    PRIMARY KEY (rule_id, month),
                    FOREIGN KEY (rule_id) REFERENCES recurring_rules(id) ON DELETE CASCADE
                );

                CREATE TABLE budget_groups (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    name       TEXT    NOT NULL UNIQUE,
                    percentage INTEGER NOT NULL DEFAULT 0,
                    color      TEXT    NOT NULL DEFAULT '#888888'
                );

                CREATE TABLE budget_group_categories (
                    group_id    INTEGER NOT NULL,
                    category_id INTEGER NOT NULL,
                    PRIMARY KEY (group_id, category_id),
                    FOREIGN KEY (group_id)    REFERENCES budget_groups(id) ON DELETE CASCADE,
                    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
                );

                CREATE TABLE financial_asset_values (
                    key         TEXT PRIMARY KEY,
                    value_cents INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE net_worth_snapshots (
                    month             TEXT PRIMARY KEY,   -- YYYY-MM
                    assets_cents      INTEGER NOT NULL,
                    liabilities_cents INTEGER NOT NULL
                );

                CREATE TABLE my_debts (
                    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
                    origin                TEXT    NOT NULL,
                    creditor_account_id   INTEGER,
                    value_cents           INTEGER NOT NULL DEFAULT 0,
                    cet                   REAL    NOT NULL DEFAULT 0,
                    monthly_payment_cents INTEGER NOT NULL DEFAULT 0,
                    outstanding_payments  INTEGER NOT NULL DEFAULT 0,
                    start_date            TEXT    NOT NULL,
                    notes                 TEXT,
                    FOREIGN KEY (creditor_account_id) REFERENCES accounts(id)
                );

                CREATE TABLE owed_to_me (
                    id              INTEGER PRIMARY KEY AUTOINCREMENT,
                    person_name     TEXT    NOT NULL,
                    value_cents     INTEGER NOT NULL,
                    description     TEXT,
                    from_account_id INTEGER NOT NULL,
                    to_account_id   INTEGER,              -- set when it is paid back
                    is_paid         INTEGER NOT NULL DEFAULT 0,
                    created_date    TEXT    NOT NULL,
                    paid_date       TEXT,
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id),
                    FOREIGN KEY (to_account_id)   REFERENCES accounts(id)
                );

                -- Investments ----------------------------------------------------------------

                CREATE TABLE papers (
                    ticker       TEXT PRIMARY KEY,
                    name         TEXT NOT NULL,
                    category     TEXT NOT NULL CHECK(category IN ('BR Stocks', 'FIIs', 'BDRs', 'ETFs', 'US Stocks')),
                    sector       TEXT,
                    sub_category TEXT
                );

                CREATE TABLE trades (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    ticker      TEXT    NOT NULL,
                    date        TEXT    NOT NULL,
                    quantity    INTEGER NOT NULL,             -- positive = buy, negative = sell
                    price_cents INTEGER NOT NULL,             -- per unit
                    total_cents INTEGER NOT NULL,             -- the whole operation
                    fees_cents  INTEGER NOT NULL DEFAULT 0,
                    irrf_cents  INTEGER NOT NULL DEFAULT 0,
                    broker      TEXT    NOT NULL,
                    FOREIGN KEY (ticker) REFERENCES papers(ticker)
                );
                CREATE INDEX idx_trades_ticker ON trades(ticker);
                CREATE INDEX idx_trades_date ON trades(date);

                CREATE TABLE assets (
                    ticker           TEXT PRIMARY KEY,
                    quantity         INTEGER NOT NULL DEFAULT 0,
                    avg_price_cents  INTEGER NOT NULL DEFAULT 0,   -- weighted average cost
                    total_paid_cents INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (ticker) REFERENCES papers(ticker)
                );

                CREATE TABLE fixed_income_assets (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    name          TEXT    NOT NULL,
                    indexer       TEXT    NOT NULL,             -- CDI, IPCA+, prefixed
                    rate          TEXT    NOT NULL,             -- e.g. "100% CDI", "IPCA+5%"
                    issuance      TEXT    NOT NULL,             -- YYYY-MM-DD
                    maturity      TEXT    NOT NULL,             -- YYYY-MM-DD
                    quantity      INTEGER NOT NULL DEFAULT 1,
                    applied_cents INTEGER NOT NULL,             -- what was put in
                    gross_cents   INTEGER NOT NULL,             -- worth now, before tax
                    net_cents     INTEGER NOT NULL,             -- worth now, after tax
                    broker        TEXT    NOT NULL
                );
                CREATE INDEX idx_fixed_maturity ON fixed_income_assets(maturity);

                CREATE TABLE earnings (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    date        TEXT    NOT NULL,
                    ticker      TEXT    NOT NULL,
                    type        TEXT    NOT NULL CHECK(type IN ('Dividends', 'JSCP', 'REIT Income', 'Amortization')),
                    price_cents INTEGER NOT NULL,             -- per unit
                    quantity    INTEGER NOT NULL,
                    total_cents INTEGER NOT NULL,             -- price * quantity
                    broker      TEXT    NOT NULL
                );
                CREATE INDEX idx_earnings_date ON earnings(date);
                CREATE INDEX idx_earnings_ticker ON earnings(ticker);

                CREATE TABLE crypto_assets (
                    id               INTEGER PRIMARY KEY AUTOINCREMENT,
                    coin             TEXT    NOT NULL,              -- BTC, ETH, SOL...
                    symbol           TEXT    NOT NULL,              -- for the price lookup
                    coingecko_id     TEXT    NOT NULL DEFAULT '',
                    quantity         REAL    NOT NULL,              -- coins come in fractions
                    avg_price_cents  INTEGER NOT NULL,
                    total_paid_cents INTEGER NOT NULL,
                    exchange         TEXT    NOT NULL               -- Binance, Foxbit...
                );

                CREATE TABLE monthly_cash_flow (
                    date              TEXT PRIMARY KEY,   -- YYYY-MM
                    received_cents    INTEGER NOT NULL DEFAULT 0,
                    invested_cents    INTEGER NOT NULL DEFAULT 0,
                    investments_cents INTEGER NOT NULL DEFAULT 0,
                    ibov              INTEGER NOT NULL DEFAULT 0,
                    ifix              INTEGER NOT NULL DEFAULT 0,
                    profitability     REAL    NOT NULL DEFAULT 0,
                    cdi               REAL    NOT NULL DEFAULT 0,
                    ipca              REAL    NOT NULL DEFAULT 0
                );

                CREATE TABLE retire_goals (
                    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
                    name               TEXT    NOT NULL,
                    monthly_cost_cents INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE planner_settings (
                    id                         INTEGER PRIMARY KEY CHECK(id = 1),
                    current_monthly_cost_cents INTEGER NOT NULL DEFAULT 0,
                    fixed_cost_cents           INTEGER NOT NULL DEFAULT 0,
                    this_year_salary_cents     INTEGER NOT NULL DEFAULT 0,
                    this_year_min_fixed_cents  INTEGER NOT NULL DEFAULT 0,
                    this_year_max_fixed_cents  INTEGER NOT NULL DEFAULT 0,
                    next_year_salary_cents     INTEGER NOT NULL DEFAULT 0,
                    next_year_min_fixed_cents  INTEGER NOT NULL DEFAULT 0,
                    next_year_max_fixed_cents  INTEGER NOT NULL DEFAULT 0
                );

                -- Goals ----------------------------------------------------------------------

                CREATE TABLE goals (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    title         TEXT    NOT NULL,
                    deadline      TEXT,
                    completed     INTEGER NOT NULL DEFAULT 0,
                    type          TEXT    NOT NULL CHECK(type IN ('short', 'annual')),
                    target_value  REAL,                          -- a measurable goal's aim
                    current_value REAL    NOT NULL DEFAULT 0,
                    tracker       TEXT                           -- what keeps it up to date, if anything
                );

                CREATE TABLE setup_items (
                    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
                    name               TEXT    NOT NULL,
                    target_price_cents INTEGER NOT NULL DEFAULT 0,
                    paid_cents         INTEGER NOT NULL DEFAULT 0,
                    owned              INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE buy_list (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    item        TEXT    NOT NULL,
                    description TEXT,
                    price_cents INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE sell_list (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    item        TEXT    NOT NULL,
                    description TEXT,
                    price_cents INTEGER NOT NULL DEFAULT 0
                );

                -- Training -------------------------------------------------------------------

                CREATE TABLE workouts (
                    id           INTEGER PRIMARY KEY AUTOINCREMENT,
                    name         TEXT    NOT NULL,
                    youtube_url  TEXT,
                    sets         INTEGER NOT NULL DEFAULT 3,
                    rest_seconds INTEGER NOT NULL DEFAULT 60
                );

                CREATE TABLE workout_exercises (
                    id         INTEGER PRIMARY KEY AUTOINCREMENT,
                    workout_id INTEGER NOT NULL,
                    name       TEXT    NOT NULL,
                    type       TEXT    NOT NULL CHECK(type IN ('Fatigue', 'Reps', 'Reps/Side', 'Sec')),
                    value      INTEGER,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
                );

                -- Health ---------------------------------------------------------------------

                CREATE TABLE body_metrics (
                    id        INTEGER PRIMARY KEY AUTOINCREMENT,
                    date      TEXT NOT NULL UNIQUE,
                    weight_kg REAL,
                    height_cm REAL,
                    waist_cm  REAL,
                    bmi       REAL
                );

                -- Home: the day planner ------------------------------------------------------

                CREATE TABLE daily_planner_modes (
                    mode            TEXT    PRIMARY KEY CHECK(mode IN ('weekday', 'weekend')),
                    sleep_start     INTEGER NOT NULL DEFAULT 1380,   -- minutes after midnight
                    sleep_minutes   INTEGER NOT NULL DEFAULT 480,
                    fasting_start   INTEGER NOT NULL DEFAULT 1200,
                    fasting_minutes INTEGER NOT NULL DEFAULT 960
                );

                CREATE TABLE daily_planner_blocks (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    label         TEXT    NOT NULL,
                    color         TEXT    NOT NULL DEFAULT '#E8B931',
                    start_minutes INTEGER NOT NULL,
                    end_minutes   INTEGER NOT NULL,
                    mode          TEXT    NOT NULL DEFAULT 'weekday'
                );

                -- Travels --------------------------------------------------------------------

                CREATE TABLE travels (
                    id           INTEGER PRIMARY KEY AUTOINCREMENT,
                    name         TEXT    NOT NULL,
                    status       TEXT    NOT NULL DEFAULT 'planning'
                                         CHECK(status IN ('planning', 'confirmed', 'upcoming', 'completed', 'cancelled')),
                    start_date   TEXT,
                    end_date     TEXT,
                    people       TEXT    NOT NULL DEFAULT '',
                    destinations TEXT    NOT NULL DEFAULT '',
                    notes        TEXT    NOT NULL DEFAULT ''
                );

                -- Settings -------------------------------------------------------------------

                CREATE TABLE app_settings (
                    key   TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                -- What a new database starts with ---------------------------------------------

                INSERT INTO categories (name, type, group_name, sort_order) VALUES
                    ('Salary', 'income', 'Income', 10),
                    ('Rent Received', 'income', 'Income', 20),
                    ('Pension', 'income', 'Income', 30),
                    ('Freelance', 'income', 'Income', 40),
                    ('Profit Distribution', 'income', 'Income', 50),
                    ('Other Income', 'income', 'Income', 60),
                    ('Refunds & Advances', 'income', 'Other Inflows', 70),
                    ('Currency Variation', 'income', 'Other Inflows', 80),
                    ('Withdrawals', 'income', 'Investments', 90),
                    ('Groceries', 'expense', 'Food', 100),
                    ('Eating Out', 'expense', 'Food', 110),
                    ('Delivery', 'expense', 'Food', 120),
                    ('Other Food', 'expense', 'Food', 130),
                    ('Car Payment', 'expense', 'Transport', 140),
                    ('Car Insurance', 'expense', 'Transport', 150),
                    ('IPVA', 'expense', 'Transport', 160),
                    ('Fuel', 'expense', 'Transport', 170),
                    ('Parking', 'expense', 'Transport', 180),
                    ('Car Wash', 'expense', 'Transport', 190),
                    ('Car Maintenance', 'expense', 'Transport', 200),
                    ('Public Transport', 'expense', 'Transport', 210),
                    ('Taxi/Uber', 'expense', 'Transport', 220),
                    ('Tolls', 'expense', 'Transport', 230),
                    ('Fines', 'expense', 'Transport', 240),
                    ('Other Transport', 'expense', 'Transport', 250),
                    ('Doctors & Dentists', 'expense', 'Health & Wellness', 260),
                    ('Health Insurance', 'expense', 'Health & Wellness', 270),
                    ('Pharmacy', 'expense', 'Health & Wellness', 280),
                    ('Medication', 'expense', 'Health & Wellness', 290),
                    ('Fitness', 'expense', 'Health & Wellness', 300),
                    ('Personal Care', 'expense', 'Health & Wellness', 310),
                    ('Other Health', 'expense', 'Health & Wellness', 320),
                    ('Parties', 'expense', 'Leisure', 330),
                    ('Bars & Restaurants', 'expense', 'Leisure', 340),
                    ('Movies & Theater', 'expense', 'Leisure', 350),
                    ('Club Memberships', 'expense', 'Leisure', 360),
                    ('Travel', 'expense', 'Leisure', 370),
                    ('Soccer', 'expense', 'Leisure', 380),
                    ('Other Leisure', 'expense', 'Leisure', 390),
                    ('Shopping', 'expense', 'Other Expenses', 400),
                    ('Clothing & Shoes', 'expense', 'Other Expenses', 410),
                    ('Life Insurance', 'expense', 'Other Expenses', 420),
                    ('Mobile Phone', 'expense', 'Other Expenses', 430),
                    ('Gifts', 'expense', 'Other Expenses', 440),
                    ('Bank Fees', 'expense', 'Other Expenses', 450),
                    ('Donations', 'expense', 'Other Expenses', 460),
                    ('Family Support', 'expense', 'Other Expenses', 470),
                    ('Unexpected', 'expense', 'Other Expenses', 480),
                    ('Fees', 'expense', 'Other Expenses', 490),
                    ('Taxes', 'expense', 'Other Expenses', 500),
                    ('Miscellaneous', 'expense', 'Other Expenses', 510),
                    ('School', 'expense', 'Education', 520),
                    ('College', 'expense', 'Education', 530),
                    ('Books', 'expense', 'Education', 540),
                    ('Courses', 'expense', 'Education', 550),
                    ('Apps & Gadgets', 'expense', 'Education', 560),
                    ('Condo Fee', 'expense', 'Housing', 570),
                    ('Rent', 'expense', 'Housing', 580),
                    ('Mortgage', 'expense', 'Housing', 590),
                    ('IPTU', 'expense', 'Housing', 600),
                    ('Water', 'expense', 'Housing', 610),
                    ('Electricity', 'expense', 'Housing', 620),
                    ('Internet & TV', 'expense', 'Housing', 630),
                    ('Gas', 'expense', 'Housing', 640),
                    ('Housekeeping', 'expense', 'Housing', 650),
                    ('Home Insurance', 'expense', 'Housing', 660),
                    ('Pets', 'expense', 'Housing', 670),
                    ('Home Maintenance', 'expense', 'Housing', 680),
                    ('Other Housing', 'expense', 'Housing', 690),
                    ('Contributions', 'expense', 'Investments', 700),
                    ('Setup', 'expense', 'Personal', 710),
                    ('Subscription', 'expense', 'Personal', 720),
                    ('Valete', 'expense', 'Personal', 730),
                    ('Mission', 'expense', 'Personal', 740);

                INSERT INTO budget_groups (name, percentage, color) VALUES
                    ('Investments', 40, '#0D9488'),
                    ('Fixed Costs', 35, '#3b82f6'),
                    ('Comfort',     10, '#ec4899'),
                    ('Goals',       10, '#a855f7'),
                    ('Knowledge',    5, '#f97316');

                INSERT INTO budget_group_categories (group_id, category_id)
                    SELECT g.id, c.id FROM budget_groups g, categories c
                    WHERE g.name = 'Investments' AND c.name = 'Contributions';

                INSERT INTO daily_planner_modes (mode) VALUES ('weekday'), ('weekend');

                INSERT INTO planner_settings (id) VALUES (1);
            "#,
        kind: MigrationKind::Up,
    }]
}
