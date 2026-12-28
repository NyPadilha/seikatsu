use tauri_plugin_sql::{Migration, MigrationKind};

// One migration per domain, written in final form (no ALTERs / later fixes).
// sqlx checksums every applied migration: editing or removing one that a
// database already applied makes the app refuse to start. Add new migrations
// with a new, higher version instead of editing existing ones.
pub fn all_migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "animelist",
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
        Migration {
            version: 2,
            description: "books",
            sql: r#"
                CREATE TABLE IF NOT EXISTS books (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    type TEXT NOT NULL,        -- book, magazine, bible
                    title TEXT NOT NULL,
                    author TEXT NOT NULL,
                    status TEXT NOT NULL,      -- on-hold, reading, read, rereading, want-to-read, dropped
                    rating INTEGER NOT NULL DEFAULT 0,  -- 1 to 10
                    read_times INTEGER NOT NULL DEFAULT 0,
                    read_date TEXT             -- ISO string
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "finance",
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

                INSERT OR IGNORE INTO budget_groups (name, percentage, color) VALUES
                    ('Investments', 40, '#E8B931'),
                    ('Fixed Costs', 35, '#3b82f6'),
                    ('Comfort',     10, '#ec4899'),
                    ('Goals',       10, '#a855f7'),
                    ('Knowledge',    5, '#f97316');

                CREATE TABLE IF NOT EXISTS financial_asset_values (
                    key TEXT PRIMARY KEY,
                    value_cents INTEGER NOT NULL DEFAULT 0
                );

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
                    to_account_id INTEGER,      -- assigned when paid
                    is_paid INTEGER NOT NULL DEFAULT 0,
                    created_date TEXT NOT NULL,
                    paid_date TEXT,
                    FOREIGN KEY (from_account_id) REFERENCES accounts(id),
                    FOREIGN KEY (to_account_id) REFERENCES accounts(id)
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "investments",
            sql: r#"
                CREATE TABLE IF NOT EXISTS papers (
                    ticker TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL CHECK(category IN (
                        'BR Stocks', 'FIIs', 'BDRs', 'ETFs', 'US Stocks'
                    )),
                    sector TEXT,
                    sub_category TEXT
                );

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

                CREATE TABLE IF NOT EXISTS assets (
                    ticker TEXT PRIMARY KEY,
                    quantity INTEGER NOT NULL DEFAULT 0,
                    avg_price_cents INTEGER NOT NULL DEFAULT 0,  -- weighted average cost
                    total_paid_cents INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (ticker) REFERENCES papers(ticker)
                );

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

                CREATE TABLE IF NOT EXISTS crypto_assets (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    coin TEXT NOT NULL,          -- BTC, ETH, SOL etc
                    symbol TEXT NOT NULL,        -- for API lookup
                    coingecko_id TEXT NOT NULL DEFAULT '',
                    quantity REAL NOT NULL,      -- crypto uses decimals
                    avg_price_cents INTEGER NOT NULL,
                    total_paid_cents INTEGER NOT NULL,
                    exchange TEXT NOT NULL       -- Binance, Foxbit etc
                );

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
            version: 5,
            description: "goals",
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
        Migration {
            version: 6,
            description: "training",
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
                INSERT OR IGNORE INTO sensitivity_settings (id) VALUES (1);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 7,
            description: "home skills",
            sql: r#"
                CREATE TABLE IF NOT EXISTS skills (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    level INTEGER NOT NULL DEFAULT 0,
                    max_level INTEGER NOT NULL DEFAULT 10,
                    sort_order INTEGER NOT NULL DEFAULT 0
                );

                INSERT OR IGNORE INTO skills (name, sort_order) VALUES
                    ('Soul', 0), ('Body', 1), ('Mind', 2),
                    ('Intellect', 3), ('Logic', 4), ('Aim', 5);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 8,
            description: "retire planning",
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
                    this_year_salary_cents INTEGER NOT NULL DEFAULT 0,
                    this_year_min_fixed_cents INTEGER NOT NULL DEFAULT 0,
                    this_year_max_fixed_cents INTEGER NOT NULL DEFAULT 0,
                    next_year_salary_cents INTEGER NOT NULL DEFAULT 0,
                    next_year_min_fixed_cents INTEGER NOT NULL DEFAULT 0,
                    next_year_max_fixed_cents INTEGER NOT NULL DEFAULT 0
                );
                INSERT OR IGNORE INTO planner_settings (id) VALUES (1);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 9,
            description: "health",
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
                    push_ups INTEGER,
                    estimated_age INTEGER
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 10,
            description: "daily planner",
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
            version: 11,
            description: "travels",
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
            version: 12,
            description: "daily planner weekday and weekend",
            sql: r#"
                CREATE TABLE IF NOT EXISTS daily_planner_modes (
                    mode            TEXT    PRIMARY KEY CHECK (mode IN ('weekday', 'weekend')),
                    sleep_start     INTEGER NOT NULL DEFAULT 1380,
                    sleep_minutes   INTEGER NOT NULL DEFAULT 480,
                    fasting_start   INTEGER NOT NULL DEFAULT 1200,
                    fasting_minutes INTEGER NOT NULL DEFAULT 960
                );
                INSERT OR IGNORE INTO daily_planner_modes (mode, sleep_start, sleep_minutes, fasting_start, fasting_minutes)
                    SELECT 'weekday', sleep_start, sleep_minutes, fasting_start, fasting_minutes FROM daily_planner WHERE id = 1;
                INSERT OR IGNORE INTO daily_planner_modes (mode, sleep_start, sleep_minutes, fasting_start, fasting_minutes)
                    SELECT 'weekend', sleep_start, sleep_minutes, fasting_start, fasting_minutes FROM daily_planner WHERE id = 1;
                INSERT OR IGNORE INTO daily_planner_modes (mode) VALUES ('weekday'), ('weekend');

                ALTER TABLE daily_planner_blocks ADD COLUMN mode TEXT NOT NULL DEFAULT 'weekday';
                INSERT INTO daily_planner_blocks (label, color, start_minutes, end_minutes, mode)
                    SELECT label, color, start_minutes, end_minutes, 'weekend' FROM daily_planner_blocks WHERE mode = 'weekday';
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 13,
            description: "gold accent color",
            sql: r#"
                UPDATE budget_groups SET color = '#C9A24D' WHERE upper(color) = '#E8B931';
                UPDATE daily_planner_blocks SET color = '#C9A24D' WHERE upper(color) = '#E8B931';
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 14,
            description: "sage accent color",
            sql: r#"
                UPDATE budget_groups SET color = '#6EAE9B' WHERE upper(color) IN ('#E8B931', '#C9A24D');
                UPDATE daily_planner_blocks SET color = '#6EAE9B' WHERE upper(color) IN ('#E8B931', '#C9A24D');
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 15,
            description: "steel blue accent color",
            sql: r#"
                UPDATE budget_groups SET color = '#7AA2D4' WHERE upper(color) IN ('#E8B931', '#C9A24D', '#6EAE9B');
                UPDATE daily_planner_blocks SET color = '#7AA2D4' WHERE upper(color) IN ('#E8B931', '#C9A24D', '#6EAE9B');
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 16,
            description: "silver accent color",
            sql: r#"
                UPDATE budget_groups SET color = '#D9D9D9' WHERE upper(color) IN ('#E8B931', '#C9A24D', '#6EAE9B', '#7AA2D4');
                UPDATE daily_planner_blocks SET color = '#D9D9D9' WHERE upper(color) IN ('#E8B931', '#C9A24D', '#6EAE9B', '#7AA2D4');
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 17,
            description: "budget pie: no silver slice",
            sql: r#"
                UPDATE budget_groups SET color = '#0D9488' WHERE upper(color) = '#D9D9D9';
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 18,
            description: "fixed-cost flag and category budgets",
            sql: r#"
                ALTER TABLE transactions ADD COLUMN fixed INTEGER NOT NULL DEFAULT 0;

                CREATE TABLE IF NOT EXISTS category_budgets (
                    category_id   INTEGER PRIMARY KEY,
                    monthly_cents INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 19,
            description: "plano de contas: grouped categories",
            sql: r#"
                ALTER TABLE categories ADD COLUMN group_name TEXT NOT NULL DEFAULT '';
                ALTER TABLE categories ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 9999;
                
                UPDATE categories SET name = 'Salário' WHERE name = 'Salary' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Salário');
                UPDATE categories SET name = 'Outras Receitas' WHERE name = 'Other Income' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outras Receitas');
                UPDATE categories SET name = 'Reembolsos e Adiantamentos' WHERE name = 'Refund' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Reembolsos e Adiantamentos');
                UPDATE categories SET name = 'Outros Alimentação' WHERE name = 'Food' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outros Alimentação');
                UPDATE categories SET name = 'Outros Transportes' WHERE name = 'Transport' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outros Transportes');
                UPDATE categories SET name = 'Outros Saúde e Bem Estar' WHERE name = 'Health' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outros Saúde e Bem Estar');
                UPDATE categories SET name = 'Outros habitação' WHERE name = 'Housing' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outros habitação');
                UPDATE categories SET name = 'Outros Lazer' WHERE name = 'Leisure' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outros Lazer');
                UPDATE categories SET name = 'Mensalidade de clubes' WHERE name = 'Club' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Mensalidade de clubes');
                UPDATE categories SET name = 'Livros' WHERE name = 'Book' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Livros');
                UPDATE categories SET name = 'Cursos' WHERE name = 'Course' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Cursos');
                UPDATE categories SET name = 'Outros demais despesas' WHERE name = 'Other' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Outros demais despesas');
                UPDATE categories SET name = 'Missão' WHERE name = 'Tithe' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Missão');
                
                INSERT OR IGNORE INTO categories (name, type) VALUES
                    ('Salário', 'income'),
                    ('Aluguel Recebido', 'income'),
                    ('Pensão', 'income'),
                    ('Freelancer', 'income'),
                    ('Distribuição Resultados', 'income'),
                    ('Outras Receitas', 'income'),
                    ('Reembolsos e Adiantamentos', 'income'),
                    ('Variação Cambial', 'income'),
                    ('Resgates', 'income'),
                    ('Supermercado', 'expense'),
                    ('Almoços fora de casa', 'expense'),
                    ('Delivery', 'expense'),
                    ('Outros Alimentação', 'expense'),
                    ('Prestação carro', 'expense'),
                    ('Seguro do carro', 'expense'),
                    ('IPVA', 'expense'),
                    ('Combustível', 'expense'),
                    ('Estacionamentos e garagens', 'expense'),
                    ('Lavagem', 'expense'),
                    ('Manutenção em geral', 'expense'),
                    ('Transporte público', 'expense'),
                    ('Táxi/Uber', 'expense'),
                    ('Pedágios', 'expense'),
                    ('Multas', 'expense'),
                    ('Outros Transportes', 'expense'),
                    ('Médicos, dentistas e terapeutas', 'expense'),
                    ('Plano/Seguro de saúde', 'expense'),
                    ('Farmácia', 'expense'),
                    ('Medicamentos', 'expense'),
                    ('Atividades físicas', 'expense'),
                    ('Estética em geral', 'expense'),
                    ('Outros Saúde e Bem Estar', 'expense'),
                    ('Festas', 'expense'),
                    ('Bares, Restaurantes e Jantares', 'expense'),
                    ('Cinema/Teatro', 'expense'),
                    ('Mensalidade de clubes', 'expense'),
                    ('Viagens', 'expense'),
                    ('Futebol', 'expense'),
                    ('Outros Lazer', 'expense'),
                    ('Compras Diversas', 'expense'),
                    ('Roupas / Calçados', 'expense'),
                    ('Seguro de Vida', 'expense'),
                    ('Telefone celular', 'expense'),
                    ('Presentes', 'expense'),
                    ('Tarifas bancárias', 'expense'),
                    ('Doações', 'expense'),
                    ('Ajuda familiar', 'expense'),
                    ('Imprevistos em geral', 'expense'),
                    ('Taxas', 'expense'),
                    ('Impostos', 'expense'),
                    ('Outros demais despesas', 'expense'),
                    ('Colégio', 'expense'),
                    ('Faculdade', 'expense'),
                    ('Livros', 'expense'),
                    ('Cursos', 'expense'),
                    ('Apps e Gadgets', 'expense'),
                    ('Condomínio', 'expense'),
                    ('Aluguel', 'expense'),
                    ('Prestação da casa', 'expense'),
                    ('IPTU', 'expense'),
                    ('Água', 'expense'),
                    ('Luz', 'expense'),
                    ('Telefone, internet e TV', 'expense'),
                    ('Gás', 'expense'),
                    ('Empregados domésticos', 'expense'),
                    ('Seguro patrimonial', 'expense'),
                    ('Despesas com animais', 'expense'),
                    ('Manutenções diversas', 'expense'),
                    ('Outros habitação', 'expense'),
                    ('Aportes', 'expense'),
                    ('Setup', 'expense'),
                    ('Subscription', 'expense'),
                    ('Valete', 'expense'),
                    ('Missão', 'expense');
                
                UPDATE categories SET group_name = 'Receitas', sort_order = 10 WHERE name = 'Salário';
                UPDATE categories SET group_name = 'Receitas', sort_order = 20 WHERE name = 'Aluguel Recebido';
                UPDATE categories SET group_name = 'Receitas', sort_order = 30 WHERE name = 'Pensão';
                UPDATE categories SET group_name = 'Receitas', sort_order = 40 WHERE name = 'Freelancer';
                UPDATE categories SET group_name = 'Receitas', sort_order = 50 WHERE name = 'Distribuição Resultados';
                UPDATE categories SET group_name = 'Receitas', sort_order = 60 WHERE name = 'Outras Receitas';
                UPDATE categories SET group_name = 'Outras Entradas', sort_order = 70 WHERE name = 'Reembolsos e Adiantamentos';
                UPDATE categories SET group_name = 'Outras Entradas', sort_order = 80 WHERE name = 'Variação Cambial';
                UPDATE categories SET group_name = 'Investimentos', sort_order = 90 WHERE name = 'Resgates';
                UPDATE categories SET group_name = 'Alimentação', sort_order = 100 WHERE name = 'Supermercado';
                UPDATE categories SET group_name = 'Alimentação', sort_order = 110 WHERE name = 'Almoços fora de casa';
                UPDATE categories SET group_name = 'Alimentação', sort_order = 120 WHERE name = 'Delivery';
                UPDATE categories SET group_name = 'Alimentação', sort_order = 130 WHERE name = 'Outros Alimentação';
                UPDATE categories SET group_name = 'Transporte', sort_order = 140 WHERE name = 'Prestação carro';
                UPDATE categories SET group_name = 'Transporte', sort_order = 150 WHERE name = 'Seguro do carro';
                UPDATE categories SET group_name = 'Transporte', sort_order = 160 WHERE name = 'IPVA';
                UPDATE categories SET group_name = 'Transporte', sort_order = 170 WHERE name = 'Combustível';
                UPDATE categories SET group_name = 'Transporte', sort_order = 180 WHERE name = 'Estacionamentos e garagens';
                UPDATE categories SET group_name = 'Transporte', sort_order = 190 WHERE name = 'Lavagem';
                UPDATE categories SET group_name = 'Transporte', sort_order = 200 WHERE name = 'Manutenção em geral';
                UPDATE categories SET group_name = 'Transporte', sort_order = 210 WHERE name = 'Transporte público';
                UPDATE categories SET group_name = 'Transporte', sort_order = 220 WHERE name = 'Táxi/Uber';
                UPDATE categories SET group_name = 'Transporte', sort_order = 230 WHERE name = 'Pedágios';
                UPDATE categories SET group_name = 'Transporte', sort_order = 240 WHERE name = 'Multas';
                UPDATE categories SET group_name = 'Transporte', sort_order = 250 WHERE name = 'Outros Transportes';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 260 WHERE name = 'Médicos, dentistas e terapeutas';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 270 WHERE name = 'Plano/Seguro de saúde';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 280 WHERE name = 'Farmácia';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 290 WHERE name = 'Medicamentos';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 300 WHERE name = 'Atividades físicas';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 310 WHERE name = 'Estética em geral';
                UPDATE categories SET group_name = 'Saúde e Bem Estar', sort_order = 320 WHERE name = 'Outros Saúde e Bem Estar';
                UPDATE categories SET group_name = 'Lazer', sort_order = 330 WHERE name = 'Festas';
                UPDATE categories SET group_name = 'Lazer', sort_order = 340 WHERE name = 'Bares, Restaurantes e Jantares';
                UPDATE categories SET group_name = 'Lazer', sort_order = 350 WHERE name = 'Cinema/Teatro';
                UPDATE categories SET group_name = 'Lazer', sort_order = 360 WHERE name = 'Mensalidade de clubes';
                UPDATE categories SET group_name = 'Lazer', sort_order = 370 WHERE name = 'Viagens';
                UPDATE categories SET group_name = 'Lazer', sort_order = 380 WHERE name = 'Futebol';
                UPDATE categories SET group_name = 'Lazer', sort_order = 390 WHERE name = 'Outros Lazer';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 400 WHERE name = 'Compras Diversas';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 410 WHERE name = 'Roupas / Calçados';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 420 WHERE name = 'Seguro de Vida';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 430 WHERE name = 'Telefone celular';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 440 WHERE name = 'Presentes';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 450 WHERE name = 'Tarifas bancárias';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 460 WHERE name = 'Doações';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 470 WHERE name = 'Ajuda familiar';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 480 WHERE name = 'Imprevistos em geral';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 490 WHERE name = 'Taxas';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 500 WHERE name = 'Impostos';
                UPDATE categories SET group_name = 'Demais Despesas', sort_order = 510 WHERE name = 'Outros demais despesas';
                UPDATE categories SET group_name = 'Educação', sort_order = 520 WHERE name = 'Colégio';
                UPDATE categories SET group_name = 'Educação', sort_order = 530 WHERE name = 'Faculdade';
                UPDATE categories SET group_name = 'Educação', sort_order = 540 WHERE name = 'Livros';
                UPDATE categories SET group_name = 'Educação', sort_order = 550 WHERE name = 'Cursos';
                UPDATE categories SET group_name = 'Educação', sort_order = 560 WHERE name = 'Apps e Gadgets';
                UPDATE categories SET group_name = 'Habitação', sort_order = 570 WHERE name = 'Condomínio';
                UPDATE categories SET group_name = 'Habitação', sort_order = 580 WHERE name = 'Aluguel';
                UPDATE categories SET group_name = 'Habitação', sort_order = 590 WHERE name = 'Prestação da casa';
                UPDATE categories SET group_name = 'Habitação', sort_order = 600 WHERE name = 'IPTU';
                UPDATE categories SET group_name = 'Habitação', sort_order = 610 WHERE name = 'Água';
                UPDATE categories SET group_name = 'Habitação', sort_order = 620 WHERE name = 'Luz';
                UPDATE categories SET group_name = 'Habitação', sort_order = 630 WHERE name = 'Telefone, internet e TV';
                UPDATE categories SET group_name = 'Habitação', sort_order = 640 WHERE name = 'Gás';
                UPDATE categories SET group_name = 'Habitação', sort_order = 650 WHERE name = 'Empregados domésticos';
                UPDATE categories SET group_name = 'Habitação', sort_order = 660 WHERE name = 'Seguro patrimonial';
                UPDATE categories SET group_name = 'Habitação', sort_order = 670 WHERE name = 'Despesas com animais';
                UPDATE categories SET group_name = 'Habitação', sort_order = 680 WHERE name = 'Manutenções diversas';
                UPDATE categories SET group_name = 'Habitação', sort_order = 690 WHERE name = 'Outros habitação';
                UPDATE categories SET group_name = 'Investimentos', sort_order = 700 WHERE name = 'Aportes';
                UPDATE categories SET group_name = 'Pessoal', sort_order = 710 WHERE name = 'Setup';
                UPDATE categories SET group_name = 'Pessoal', sort_order = 720 WHERE name = 'Subscription';
                UPDATE categories SET group_name = 'Pessoal', sort_order = 730 WHERE name = 'Valete';
                UPDATE categories SET group_name = 'Pessoal', sort_order = 740 WHERE name = 'Missão';
                
                INSERT OR IGNORE INTO budget_group_categories (group_id, category_id)
                    SELECT bg.id, c.id FROM budget_groups bg, categories c
                    WHERE bg.name = 'Investments' AND c.name = 'Aportes';
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 20,
            description: "english categories and recurring transactions",
            sql: r#"
                -- translate the plano de contas to English (ids are kept, so
                -- transactions, budgets and budget-group links follow)
                UPDATE categories SET name = 'Salary' WHERE name = 'Salário' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Salary');
                UPDATE categories SET name = 'Rent Received' WHERE name = 'Aluguel Recebido' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Rent Received');
                UPDATE categories SET name = 'Pension' WHERE name = 'Pensão' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Pension');
                UPDATE categories SET name = 'Freelance' WHERE name = 'Freelancer' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Freelance');
                UPDATE categories SET name = 'Profit Distribution' WHERE name = 'Distribuição Resultados' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Profit Distribution');
                UPDATE categories SET name = 'Other Income' WHERE name = 'Outras Receitas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Other Income');
                UPDATE categories SET name = 'Refunds & Advances' WHERE name = 'Reembolsos e Adiantamentos' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Refunds & Advances');
                UPDATE categories SET name = 'Currency Variation' WHERE name = 'Variação Cambial' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Currency Variation');
                UPDATE categories SET name = 'Withdrawals' WHERE name = 'Resgates' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Withdrawals');
                UPDATE categories SET name = 'Groceries' WHERE name = 'Supermercado' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Groceries');
                UPDATE categories SET name = 'Eating Out' WHERE name = 'Almoços fora de casa' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Eating Out');
                UPDATE categories SET name = 'Other Food' WHERE name = 'Outros Alimentação' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Other Food');
                UPDATE categories SET name = 'Car Payment' WHERE name = 'Prestação carro' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Car Payment');
                UPDATE categories SET name = 'Car Insurance' WHERE name = 'Seguro do carro' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Car Insurance');
                UPDATE categories SET name = 'Fuel' WHERE name = 'Combustível' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Fuel');
                UPDATE categories SET name = 'Parking' WHERE name = 'Estacionamentos e garagens' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Parking');
                UPDATE categories SET name = 'Car Wash' WHERE name = 'Lavagem' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Car Wash');
                UPDATE categories SET name = 'Car Maintenance' WHERE name = 'Manutenção em geral' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Car Maintenance');
                UPDATE categories SET name = 'Public Transport' WHERE name = 'Transporte público' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Public Transport');
                UPDATE categories SET name = 'Taxi/Uber' WHERE name = 'Táxi/Uber' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Taxi/Uber');
                UPDATE categories SET name = 'Tolls' WHERE name = 'Pedágios' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Tolls');
                UPDATE categories SET name = 'Fines' WHERE name = 'Multas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Fines');
                UPDATE categories SET name = 'Other Transport' WHERE name = 'Outros Transportes' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Other Transport');
                UPDATE categories SET name = 'Doctors & Dentists' WHERE name = 'Médicos, dentistas e terapeutas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Doctors & Dentists');
                UPDATE categories SET name = 'Health Insurance' WHERE name = 'Plano/Seguro de saúde' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Health Insurance');
                UPDATE categories SET name = 'Pharmacy' WHERE name = 'Farmácia' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Pharmacy');
                UPDATE categories SET name = 'Medication' WHERE name = 'Medicamentos' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Medication');
                UPDATE categories SET name = 'Fitness' WHERE name = 'Atividades físicas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Fitness');
                UPDATE categories SET name = 'Personal Care' WHERE name = 'Estética em geral' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Personal Care');
                UPDATE categories SET name = 'Other Health' WHERE name = 'Outros Saúde e Bem Estar' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Other Health');
                UPDATE categories SET name = 'Parties' WHERE name = 'Festas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Parties');
                UPDATE categories SET name = 'Bars & Restaurants' WHERE name = 'Bares, Restaurantes e Jantares' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Bars & Restaurants');
                UPDATE categories SET name = 'Movies & Theater' WHERE name = 'Cinema/Teatro' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Movies & Theater');
                UPDATE categories SET name = 'Club Memberships' WHERE name = 'Mensalidade de clubes' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Club Memberships');
                UPDATE categories SET name = 'Travel' WHERE name = 'Viagens' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Travel');
                UPDATE categories SET name = 'Soccer' WHERE name = 'Futebol' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Soccer');
                UPDATE categories SET name = 'Other Leisure' WHERE name = 'Outros Lazer' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Other Leisure');
                UPDATE categories SET name = 'Shopping' WHERE name = 'Compras Diversas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Shopping');
                UPDATE categories SET name = 'Clothing & Shoes' WHERE name = 'Roupas / Calçados' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Clothing & Shoes');
                UPDATE categories SET name = 'Life Insurance' WHERE name = 'Seguro de Vida' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Life Insurance');
                UPDATE categories SET name = 'Mobile Phone' WHERE name = 'Telefone celular' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Mobile Phone');
                UPDATE categories SET name = 'Gifts' WHERE name = 'Presentes' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Gifts');
                UPDATE categories SET name = 'Bank Fees' WHERE name = 'Tarifas bancárias' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Bank Fees');
                UPDATE categories SET name = 'Donations' WHERE name = 'Doações' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Donations');
                UPDATE categories SET name = 'Family Support' WHERE name = 'Ajuda familiar' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Family Support');
                UPDATE categories SET name = 'Unexpected' WHERE name = 'Imprevistos em geral' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Unexpected');
                UPDATE categories SET name = 'Fees' WHERE name = 'Taxas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Fees');
                UPDATE categories SET name = 'Taxes' WHERE name = 'Impostos' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Taxes');
                UPDATE categories SET name = 'Miscellaneous' WHERE name = 'Outros demais despesas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Miscellaneous');
                UPDATE categories SET name = 'School' WHERE name = 'Colégio' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'School');
                UPDATE categories SET name = 'College' WHERE name = 'Faculdade' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'College');
                UPDATE categories SET name = 'Books' WHERE name = 'Livros' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Books');
                UPDATE categories SET name = 'Courses' WHERE name = 'Cursos' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Courses');
                UPDATE categories SET name = 'Apps & Gadgets' WHERE name = 'Apps e Gadgets' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Apps & Gadgets');
                UPDATE categories SET name = 'Condo Fee' WHERE name = 'Condomínio' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Condo Fee');
                UPDATE categories SET name = 'Rent' WHERE name = 'Aluguel' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Rent');
                UPDATE categories SET name = 'Mortgage' WHERE name = 'Prestação da casa' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Mortgage');
                UPDATE categories SET name = 'Water' WHERE name = 'Água' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Water');
                UPDATE categories SET name = 'Electricity' WHERE name = 'Luz' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Electricity');
                UPDATE categories SET name = 'Internet & TV' WHERE name = 'Telefone, internet e TV' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Internet & TV');
                UPDATE categories SET name = 'Gas' WHERE name = 'Gás' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Gas');
                UPDATE categories SET name = 'Housekeeping' WHERE name = 'Empregados domésticos' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Housekeeping');
                UPDATE categories SET name = 'Home Insurance' WHERE name = 'Seguro patrimonial' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Home Insurance');
                UPDATE categories SET name = 'Pets' WHERE name = 'Despesas com animais' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Pets');
                UPDATE categories SET name = 'Home Maintenance' WHERE name = 'Manutenções diversas' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Home Maintenance');
                UPDATE categories SET name = 'Other Housing' WHERE name = 'Outros habitação' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Other Housing');
                UPDATE categories SET name = 'Contributions' WHERE name = 'Aportes' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Contributions');
                UPDATE categories SET name = 'Mission' WHERE name = 'Missão' AND NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Mission');
                
                UPDATE categories SET group_name = 'Income', sort_order = 10 WHERE name = 'Salary';
                UPDATE categories SET group_name = 'Income', sort_order = 20 WHERE name = 'Rent Received';
                UPDATE categories SET group_name = 'Income', sort_order = 30 WHERE name = 'Pension';
                UPDATE categories SET group_name = 'Income', sort_order = 40 WHERE name = 'Freelance';
                UPDATE categories SET group_name = 'Income', sort_order = 50 WHERE name = 'Profit Distribution';
                UPDATE categories SET group_name = 'Income', sort_order = 60 WHERE name = 'Other Income';
                UPDATE categories SET group_name = 'Other Inflows', sort_order = 70 WHERE name = 'Refunds & Advances';
                UPDATE categories SET group_name = 'Other Inflows', sort_order = 80 WHERE name = 'Currency Variation';
                UPDATE categories SET group_name = 'Investments', sort_order = 90 WHERE name = 'Withdrawals';
                UPDATE categories SET group_name = 'Food', sort_order = 100 WHERE name = 'Groceries';
                UPDATE categories SET group_name = 'Food', sort_order = 110 WHERE name = 'Eating Out';
                UPDATE categories SET group_name = 'Food', sort_order = 120 WHERE name = 'Delivery';
                UPDATE categories SET group_name = 'Food', sort_order = 130 WHERE name = 'Other Food';
                UPDATE categories SET group_name = 'Transport', sort_order = 140 WHERE name = 'Car Payment';
                UPDATE categories SET group_name = 'Transport', sort_order = 150 WHERE name = 'Car Insurance';
                UPDATE categories SET group_name = 'Transport', sort_order = 160 WHERE name = 'IPVA';
                UPDATE categories SET group_name = 'Transport', sort_order = 170 WHERE name = 'Fuel';
                UPDATE categories SET group_name = 'Transport', sort_order = 180 WHERE name = 'Parking';
                UPDATE categories SET group_name = 'Transport', sort_order = 190 WHERE name = 'Car Wash';
                UPDATE categories SET group_name = 'Transport', sort_order = 200 WHERE name = 'Car Maintenance';
                UPDATE categories SET group_name = 'Transport', sort_order = 210 WHERE name = 'Public Transport';
                UPDATE categories SET group_name = 'Transport', sort_order = 220 WHERE name = 'Taxi/Uber';
                UPDATE categories SET group_name = 'Transport', sort_order = 230 WHERE name = 'Tolls';
                UPDATE categories SET group_name = 'Transport', sort_order = 240 WHERE name = 'Fines';
                UPDATE categories SET group_name = 'Transport', sort_order = 250 WHERE name = 'Other Transport';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 260 WHERE name = 'Doctors & Dentists';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 270 WHERE name = 'Health Insurance';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 280 WHERE name = 'Pharmacy';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 290 WHERE name = 'Medication';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 300 WHERE name = 'Fitness';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 310 WHERE name = 'Personal Care';
                UPDATE categories SET group_name = 'Health & Wellness', sort_order = 320 WHERE name = 'Other Health';
                UPDATE categories SET group_name = 'Leisure', sort_order = 330 WHERE name = 'Parties';
                UPDATE categories SET group_name = 'Leisure', sort_order = 340 WHERE name = 'Bars & Restaurants';
                UPDATE categories SET group_name = 'Leisure', sort_order = 350 WHERE name = 'Movies & Theater';
                UPDATE categories SET group_name = 'Leisure', sort_order = 360 WHERE name = 'Club Memberships';
                UPDATE categories SET group_name = 'Leisure', sort_order = 370 WHERE name = 'Travel';
                UPDATE categories SET group_name = 'Leisure', sort_order = 380 WHERE name = 'Soccer';
                UPDATE categories SET group_name = 'Leisure', sort_order = 390 WHERE name = 'Other Leisure';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 400 WHERE name = 'Shopping';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 410 WHERE name = 'Clothing & Shoes';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 420 WHERE name = 'Life Insurance';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 430 WHERE name = 'Mobile Phone';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 440 WHERE name = 'Gifts';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 450 WHERE name = 'Bank Fees';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 460 WHERE name = 'Donations';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 470 WHERE name = 'Family Support';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 480 WHERE name = 'Unexpected';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 490 WHERE name = 'Fees';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 500 WHERE name = 'Taxes';
                UPDATE categories SET group_name = 'Other Expenses', sort_order = 510 WHERE name = 'Miscellaneous';
                UPDATE categories SET group_name = 'Education', sort_order = 520 WHERE name = 'School';
                UPDATE categories SET group_name = 'Education', sort_order = 530 WHERE name = 'College';
                UPDATE categories SET group_name = 'Education', sort_order = 540 WHERE name = 'Books';
                UPDATE categories SET group_name = 'Education', sort_order = 550 WHERE name = 'Courses';
                UPDATE categories SET group_name = 'Education', sort_order = 560 WHERE name = 'Apps & Gadgets';
                UPDATE categories SET group_name = 'Housing', sort_order = 570 WHERE name = 'Condo Fee';
                UPDATE categories SET group_name = 'Housing', sort_order = 580 WHERE name = 'Rent';
                UPDATE categories SET group_name = 'Housing', sort_order = 590 WHERE name = 'Mortgage';
                UPDATE categories SET group_name = 'Housing', sort_order = 600 WHERE name = 'IPTU';
                UPDATE categories SET group_name = 'Housing', sort_order = 610 WHERE name = 'Water';
                UPDATE categories SET group_name = 'Housing', sort_order = 620 WHERE name = 'Electricity';
                UPDATE categories SET group_name = 'Housing', sort_order = 630 WHERE name = 'Internet & TV';
                UPDATE categories SET group_name = 'Housing', sort_order = 640 WHERE name = 'Gas';
                UPDATE categories SET group_name = 'Housing', sort_order = 650 WHERE name = 'Housekeeping';
                UPDATE categories SET group_name = 'Housing', sort_order = 660 WHERE name = 'Home Insurance';
                UPDATE categories SET group_name = 'Housing', sort_order = 670 WHERE name = 'Pets';
                UPDATE categories SET group_name = 'Housing', sort_order = 680 WHERE name = 'Home Maintenance';
                UPDATE categories SET group_name = 'Housing', sort_order = 690 WHERE name = 'Other Housing';
                UPDATE categories SET group_name = 'Investments', sort_order = 700 WHERE name = 'Contributions';
                UPDATE categories SET group_name = 'Personal', sort_order = 710 WHERE name = 'Setup';
                UPDATE categories SET group_name = 'Personal', sort_order = 720 WHERE name = 'Subscription';
                UPDATE categories SET group_name = 'Personal', sort_order = 730 WHERE name = 'Valete';
                UPDATE categories SET group_name = 'Personal', sort_order = 740 WHERE name = 'Mission';
                
                CREATE TABLE IF NOT EXISTS recurring_rules (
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

                CREATE TABLE IF NOT EXISTS recurring_log (
                    rule_id        INTEGER NOT NULL,
                    month          TEXT    NOT NULL,
                    transaction_id INTEGER,
                    PRIMARY KEY (rule_id, month),
                    FOREIGN KEY (rule_id) REFERENCES recurring_rules(id) ON DELETE CASCADE
                );
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 21,
            description: "net worth snapshots and watchlist kinds",
            sql: r#"
                CREATE TABLE IF NOT EXISTS net_worth_snapshots (
                    month             TEXT PRIMARY KEY,
                    assets_cents      INTEGER NOT NULL,
                    liabilities_cents INTEGER NOT NULL
                );

                ALTER TABLE animelist ADD COLUMN kind TEXT NOT NULL DEFAULT 'anime';
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 22,
            description: "measurable goals and app settings",
            sql: r#"
                ALTER TABLE goals ADD COLUMN target_value REAL;
                ALTER TABLE goals ADD COLUMN current_value REAL NOT NULL DEFAULT 0;
                ALTER TABLE goals ADD COLUMN tracker TEXT;

                CREATE TABLE IF NOT EXISTS app_settings (
                    key   TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
            "#,
            kind: MigrationKind::Up,
        },
        // the medications feature was removed (24 drops its table), but an applied
        // migration can't be: the SQL plugin refuses to start when one goes missing
        Migration {
            version: 23,
            description: "medications and supplements",
            sql: r#"
                CREATE TABLE IF NOT EXISTS medications (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    name        TEXT NOT NULL,
                    dose        TEXT,
                    time        TEXT,
                    frequency   TEXT NOT NULL DEFAULT 'daily',
                    day_of_week INTEGER,
                    active      INTEGER NOT NULL DEFAULT 1
                );
            "#,
            kind: MigrationKind::Up,
        },
        // v1.0 cleanup: tables of features that were removed, or never used
        Migration {
            version: 24,
            description: "drop tables of removed features",
            sql: r#"
                DROP TABLE IF EXISTS credit_payments;
                DROP TABLE IF EXISTS credit_bills;
                DROP TABLE IF EXISTS daily_planner;
                DROP TABLE IF EXISTS medications;
                DROP TABLE IF EXISTS travel_roadmap;
                DROP TABLE IF EXISTS skills;
                DROP TABLE IF EXISTS sensitivity_settings;
                DROP TABLE IF EXISTS bioage_logs;
                DROP TABLE IF EXISTS category_budgets;
            "#,
            kind: MigrationKind::Up,
        },
        // travels became a map of past trips: their checklists go
        Migration {
            version: 25,
            description: "drop travel checklist",
            sql: r#"
                DROP TABLE IF EXISTS travel_checklist;
            "#,
            kind: MigrationKind::Up,
        },
    ]
}
