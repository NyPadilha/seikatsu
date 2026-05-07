import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type {
    AssetWithPaper, CryptoAsset, Earning, FixedIncomeAsset,
    MonthlyFlow, NewEarning, NewTrade, Paper, Trade,
} from "../../types/IFinance";

let db: Database | null = null;
const initDb = async (): Promise<Database> => {
    if (!db) db = await Database.load("sqlite:app.db");
    return db;
};
const getDb = async () => (!db ? initDb() : db);

/* ====================== PAPERS ====================== */

export const getAllPapers = async (): Promise<Paper[]> => {
    const db = await getDb();
    return db.select<Paper[]>("SELECT * FROM papers ORDER BY ticker ASC");
};

export const createPaper = async (paper: Paper): Promise<void> => {
    const db = await getDb();
    await db.execute(
        `INSERT INTO papers (ticker, name, category, sector, sub_category)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT(ticker) DO UPDATE SET
             name = excluded.name,
             category = excluded.category,
             sector = excluded.sector,
             sub_category = excluded.sub_category`,
        [paper.ticker, paper.name, paper.category, paper.sector ?? null, paper.sub_category ?? null]
    );
};

export const updatePaper = async (ticker: string, updates: Partial<Omit<Paper, 'ticker'>>): Promise<void> => {
    const db = await getDb();
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    let idx = 1;
    if (updates.name !== undefined) { fields.push(`name = $${idx++}`); values.push(updates.name); }
    if (updates.category !== undefined) { fields.push(`category = $${idx++}`); values.push(updates.category); }
    if (updates.sector !== undefined) { fields.push(`sector = $${idx++}`); values.push(updates.sector ?? null); }
    if (updates.sub_category !== undefined) { fields.push(`sub_category = $${idx++}`); values.push(updates.sub_category ?? null); }
    if (updates.target_pct !== undefined) { fields.push(`target_pct = $${idx++}`); values.push(updates.target_pct); }
    if (fields.length === 0) return;
    values.push(ticker);
    await db.execute(`UPDATE papers SET ${fields.join(", ")} WHERE ticker = $${idx}`, values);
};

export const deletePaper = async (ticker: string): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM papers WHERE ticker = $1", [ticker]);
};

/* ====================== TRADES ====================== */

export const getAllTrades = async (): Promise<Trade[]> => {
    const db = await getDb();
    return db.select<Trade[]>("SELECT * FROM trades ORDER BY date DESC, id DESC");
};

export const createTrade = async (trade: NewTrade): Promise<Trade> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO trades (ticker, date, quantity, price_cents, total_cents, fees_cents, irrf_cents, broker)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [
            trade.ticker,
            trade.date,
            trade.quantity,
            trade.price_cents,
            trade.total_cents,
            trade.fees_cents,
            trade.irrf_cents,
            trade.broker,
        ]
    );
    await recalculateAsset(trade.ticker);
    return { ...trade, id: Number(res.lastInsertId) };
};
 
export const deleteTrade = async (id: number): Promise<void> => {
    const db = await getDb();
 
    const rows = await db.select<{
        ticker: string;
        quantity: number;
        total_cents: number;
        fees_cents: number;
        irrf_cents: number;
        broker: string;
    }[]>(
        "SELECT ticker, quantity, total_cents, fees_cents, irrf_cents, broker FROM trades WHERE id = $1",
        [id]
    );
 
    if (rows.length === 0) return;
    const { ticker, quantity, total_cents, fees_cents, broker } = rows[0];
 
    await db.execute("DELETE FROM trades WHERE id = $1", [id]);
    await recalculateAsset(ticker);
 
    const accounts = await db.select<{ id: number; balance_cents: number }[]>(
        "SELECT id, balance_cents FROM accounts WHERE name = $1 AND type = 'investment'",
        [broker]
    );
    if (accounts.length === 0) return;
 
    // Reverse the balance effect:
    // buy  → money had left (total + fees), so add it back
    // sell → money had entered (total - fees), so subtract it
    const reversal = quantity > 0
    ? total_cents + fees_cents
    : -(total_cents - fees_cents);
 
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [reversal, accounts[0].id]
    );
};

// Recalculate asset position from trade history
const recalculateAsset = async (ticker: string): Promise<void> => {
    const db = await getDb();
    const trades = await db.select<{ quantity: number; price_cents: number; total_cents: number }[]>(
        "SELECT quantity, price_cents, total_cents FROM trades WHERE ticker = $1 ORDER BY date ASC, id ASC",
        [ticker]
    );

    let quantity = 0;
    let totalPaid = 0;

    for (const t of trades) {
        if (t.quantity > 0) {
            // buy — add to position
            quantity += t.quantity;
            totalPaid += t.total_cents;
        } else {
            // sell — reduce position proportionally
            const sellQty = Math.abs(t.quantity);
            const avgBefore = quantity > 0 ? totalPaid / quantity : 0;
            totalPaid -= avgBefore * sellQty;
            quantity -= sellQty;
        }
    }

    quantity = Math.max(0, quantity);
    totalPaid = Math.max(0, totalPaid);
    const avgPrice = quantity > 0 ? Math.round(totalPaid / quantity) : 0;

    if (quantity === 0) {
        await db.execute("DELETE FROM assets WHERE ticker = $1", [ticker]);
    } else {
        await db.execute(
            `INSERT INTO assets (ticker, quantity, avg_price_cents, total_paid_cents)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT(ticker) DO UPDATE SET
                 quantity = excluded.quantity,
                 avg_price_cents = excluded.avg_price_cents,
                 total_paid_cents = excluded.total_paid_cents`,
            [ticker, quantity, avgPrice, Math.round(totalPaid)]
        );
    }
};

/* ====================== ASSETS ====================== */

export const getAllAssets = async (): Promise<AssetWithPaper[]> => {
    const db = await getDb();
    return db.select<AssetWithPaper[]>(
        `SELECT a.*, p.name, p.category, p.sector, p.sub_category, p.target_pct
         FROM assets a
         JOIN papers p ON a.ticker = p.ticker
         ORDER BY p.category ASC, a.ticker ASC`
    );
};

/* ====================== FIXED INCOME ====================== */

export const getAllFixedIncome = async (): Promise<FixedIncomeAsset[]> => {
    const db = await getDb();
    return db.select<FixedIncomeAsset[]>(
        "SELECT * FROM fixed_income_assets ORDER BY maturity ASC"
    );
};

export const createFixedIncome = async (asset: Omit<FixedIncomeAsset, 'id'>): Promise<FixedIncomeAsset> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO fixed_income_assets
         (name, indexer, rate, issuance, maturity, quantity, applied_cents, gross_cents, net_cents, broker)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        [asset.name, asset.indexer, asset.rate, asset.issuance, asset.maturity,
         asset.quantity, asset.applied_cents, asset.gross_cents, asset.net_cents, asset.broker]
    );
    return { ...asset, id: Number(res.lastInsertId) };
};

export const deleteFixedIncome = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM fixed_income_assets WHERE id = $1", [id]);
};

export const updateFixedIncome = async (
    id: number,
    updates: Partial<Omit<FixedIncomeAsset, 'id'>>
): Promise<void> => {
    const db = await getDb();
    const fields: string[] = [];
    const values: (string | number)[] = [];
    let idx = 1;
    if (updates.quantity !== undefined)      { fields.push(`quantity = $${idx++}`);      values.push(updates.quantity); }
    if (updates.applied_cents !== undefined) { fields.push(`applied_cents = $${idx++}`); values.push(updates.applied_cents); }
    if (updates.gross_cents !== undefined)   { fields.push(`gross_cents = $${idx++}`);   values.push(updates.gross_cents); }
    if (updates.net_cents !== undefined)     { fields.push(`net_cents = $${idx++}`);     values.push(updates.net_cents); }
    if (updates.name !== undefined)          { fields.push(`name = $${idx++}`);          values.push(updates.name); }
    if (updates.rate !== undefined)          { fields.push(`rate = $${idx++}`);          values.push(updates.rate); }
    if (fields.length === 0) return;
    values.push(id);
    await db.execute(`UPDATE fixed_income_assets SET ${fields.join(", ")} WHERE id = $${idx}`, values);
};

/* ====================== EARNINGS ====================== */

export const getAllEarnings = async (): Promise<Earning[]> => {
    const db = await getDb();
    return db.select<Earning[]>("SELECT * FROM earnings ORDER BY date DESC, id DESC");
};

export const createEarning = async (earning: NewEarning): Promise<Earning> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO earnings (date, ticker, type, price_cents, quantity, total_cents, broker)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [earning.date, earning.ticker, earning.type, earning.price_cents,
         earning.quantity, earning.total_cents, earning.broker]
    );
    return { ...earning, id: Number(res.lastInsertId) };
};

export const deleteEarning = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM earnings WHERE id = $1", [id]);
};

/* ====================== CRYPTO ====================== */

export const getAllCrypto = async (): Promise<CryptoAsset[]> => {
    const db = await getDb();
    return db.select<CryptoAsset[]>("SELECT * FROM crypto_assets ORDER BY coin ASC");
};

export const createCrypto = async (asset: Omit<CryptoAsset, 'id'>): Promise<CryptoAsset> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
    `INSERT INTO crypto_assets (coin, symbol, coingecko_id, quantity, avg_price_cents, total_paid_cents, exchange)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [asset.coin, asset.symbol, asset.coingecko_id, asset.quantity,
     asset.avg_price_cents, asset.total_paid_cents, asset.exchange]
);
    return { ...asset, id: Number(res.lastInsertId) };
};

export const updateCrypto = async (id: number, updates: Partial<Omit<CryptoAsset, 'id'>>): Promise<void> => {
    const db = await getDb();
    const fields: string[] = [];
    const values: (string | number)[] = [];
    let idx = 1;
    if (updates.coin !== undefined) { fields.push(`coin = $${idx++}`); values.push(updates.coin); }
    if (updates.symbol !== undefined) { fields.push(`symbol = $${idx++}`); values.push(updates.symbol); }
    if (updates.quantity !== undefined) { fields.push(`quantity = $${idx++}`); values.push(updates.quantity); }
    if (updates.avg_price_cents !== undefined) { fields.push(`avg_price_cents = $${idx++}`); values.push(updates.avg_price_cents); }
    if (updates.total_paid_cents !== undefined) { fields.push(`total_paid_cents = $${idx++}`); values.push(updates.total_paid_cents); }
    if (updates.exchange !== undefined) { fields.push(`exchange = $${idx++}`); values.push(updates.exchange); }
    if (fields.length === 0) return;
    values.push(id);
    await db.execute(`UPDATE crypto_assets SET ${fields.join(", ")} WHERE id = $${idx}`, values);
};

export const deleteCrypto = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM crypto_assets WHERE id = $1", [id]);
};

/* ====================== MONTHLY CASH FLOW ====================== */

export const getAllMonthlyFlow = async (): Promise<MonthlyFlow[]> => {
    const db = await getDb();
    return db.select<MonthlyFlow[]>("SELECT * FROM monthly_cash_flow ORDER BY date ASC");
};

export const upsertMonthlyFlow = async (flow: MonthlyFlow): Promise<void> => {
    const db = await getDb();
    await db.execute(
        `INSERT INTO monthly_cash_flow
         (date, received_cents, invested_cents, investments_cents, ibov, ifix, profitability, cdi, ipca)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT(date) DO UPDATE SET
             received_cents = excluded.received_cents,
             invested_cents = excluded.invested_cents,
             investments_cents = excluded.investments_cents,
             ibov = excluded.ibov,
             ifix = excluded.ifix,
             profitability = excluded.profitability,
             cdi = excluded.cdi,
             ipca = excluded.ipca`,
        [flow.date, flow.received_cents, flow.invested_cents, flow.investments_cents,
         flow.ibov, flow.ifix, flow.profitability, flow.cdi, flow.ipca]
    );
};

export const deleteMonthlyFlow = async (date: string): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM monthly_cash_flow WHERE date = $1", [date]);
};