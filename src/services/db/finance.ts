import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type { Account, BudgetGroup, BudgetGroupWithCategories, Category, CreditBill, MonthlyChartData, NewTransaction, NewTransfer, Transaction, TransactionWithDetails, Transfer, TransferWithDetails } from "../../types/IFinance";

let db: Database | null = null;
const initDb = async (): Promise<Database> => {
    if (!db) db = await Database.load("sqlite:app.db");
    return db;
};
const getDb = async () => (!db ? initDb() : db);

/* ====================== ACCOUNTS ====================== */

export const getAllAccounts = async (): Promise<Account[]> => {
    const db = await getDb();
    return db.select<Account[]>("SELECT * FROM accounts ORDER BY name ASC");
};

export const getActiveAccounts = async (): Promise<Account[]> => {
    const db = await getDb();
    return db.select<Account[]>(
        "SELECT * FROM accounts WHERE archived = 0 ORDER BY name ASC"
    );
};

export const createAccount = async (
    account: Pick<Account, "name" | "type">,
    initialBalanceCents = 0
): Promise<Account> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        "INSERT INTO accounts (name, type, balance_cents, archived) VALUES ($1, $2, $3, 0) RETURNING id",
        [account.name, account.type, initialBalanceCents]
    );
    return { ...account, id: Number(res.lastInsertId), balance_cents: initialBalanceCents, archived: 0 };
};

export const updateAccount = async (
    id: number,
    updates: Partial<Pick<Account, "name" | "type">>
): Promise<void> => {
    const db = await getDb();
    const fields: string[] = [];
    const values: (string | number)[] = [];
    let idx = 1;
    if (updates.name !== undefined) { fields.push(`name = $${idx++}`); values.push(updates.name); }
    if (updates.type !== undefined) { fields.push(`type = $${idx++}`); values.push(updates.type); }
    if (fields.length === 0) return;
    values.push(id);
    await db.execute(`UPDATE accounts SET ${fields.join(", ")} WHERE id = $${idx}`, values);
};

export const setAccountBalance = async (id: number, balanceCents: number): Promise<void> => {
    const db = await getDb();
    await db.execute("UPDATE accounts SET balance_cents = $1 WHERE id = $2", [balanceCents, id]);
};

export const archiveAccount = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("UPDATE accounts SET archived = 1 WHERE id = $1", [id]);
};

export const unarchiveAccount = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("UPDATE accounts SET archived = 0 WHERE id = $1", [id]);
};

export const deleteAccount = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM accounts WHERE id = $1", [id]);
};

/* ====================== CATEGORIES ====================== */

export const getAllCategories = async (): Promise<Category[]> => {
    const db = await getDb();
    return db.select<Category[]>("SELECT * FROM categories ORDER BY type ASC, name ASC");
};

export const createCategory = async (
    category: Omit<Category, "id">
): Promise<Category> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        "INSERT INTO categories (name, type) VALUES ($1, $2) RETURNING id",
        [category.name, category.type]
    );
    return { ...category, id: Number(res.lastInsertId) };
};

export const deleteCategory = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM categories WHERE id = $1", [id]);
};

/* ====================== TRANSACTIONS ====================== */

export const getTransactionsInRange = async (
    startDate: string,
    endDate: string
): Promise<TransactionWithDetails[]> => {
    const db = await getDb();
    return db.select<TransactionWithDetails[]>(
        `SELECT t.*, c.name as category_name, a.name as account_name
         FROM transactions t
         JOIN categories c ON t.category_id = c.id
         JOIN accounts a ON t.account_id = a.id
         WHERE t.date BETWEEN $1 AND $2
         ORDER BY t.date DESC, t.id DESC`,
        [startDate, endDate]
    );
};

export const createTransaction = async (tx: NewTransaction): Promise<Transaction> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO transactions (date, value_cents, type, category_id, obs, account_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [tx.date, tx.value_cents, tx.type, tx.category_id, tx.obs ?? null, tx.account_id]
    );
    const delta = tx.type === 'income' ? tx.value_cents : -tx.value_cents;
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [delta, tx.account_id]
    );
    return { ...tx, id: Number(res.lastInsertId) };
};

export const deleteTransaction = async (id: number): Promise<void> => {
    const db = await getDb();
    const rows = await db.select<{ value_cents: number; type: string; account_id: number }[]>(
        "SELECT value_cents, type, account_id FROM transactions WHERE id = $1", [id]
    );
    const { value_cents, type, account_id } = rows[0];
    const delta = type === 'income' ? -value_cents : value_cents;
    await db.execute("DELETE FROM transactions WHERE id = $1", [id]);
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [delta, account_id]
    );
};

/* ====================== TRANSFERS ====================== */

export const getTransfersInRange = async (
    startDate: string,
    endDate: string
): Promise<TransferWithDetails[]> => {
    const db = await getDb();
    return db.select<TransferWithDetails[]>(
        `SELECT t.*,
                fa.name as from_account_name,
                ta.name as to_account_name
         FROM transfers t
         JOIN accounts fa ON t.from_account_id = fa.id
         JOIN accounts ta ON t.to_account_id = ta.id
         WHERE t.date BETWEEN $1 AND $2
         ORDER BY t.date DESC, t.id DESC`,
        [startDate, endDate]
    );
};

export const createTransfer = async (tf: NewTransfer): Promise<Transfer> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO transfers (date, from_account_id, to_account_id, value_cents, obs)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [tf.date, tf.from_account_id, tf.to_account_id, tf.value_cents, tf.obs ?? null]
    );
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents - $1 WHERE id = $2",
        [tf.value_cents, tf.from_account_id]
    );
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [tf.value_cents, tf.to_account_id]
    );
    return { ...tf, id: Number(res.lastInsertId) };
};

export const deleteTransfer = async (id: number): Promise<void> => {
    const db = await getDb();
    const rows = await db.select<{ value_cents: number; from_account_id: number; to_account_id: number }[]>(
        "SELECT value_cents, from_account_id, to_account_id FROM transfers WHERE id = $1", [id]
    );
    const { value_cents, from_account_id, to_account_id } = rows[0];
    await db.execute("DELETE FROM transfers WHERE id = $1", [id]);
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [value_cents, from_account_id]
    );
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents - $1 WHERE id = $2",
        [value_cents, to_account_id]
    );
};

/* ====================== CREDIT BILLS ====================== */

export const getCreditBills = async (accountId: number): Promise<CreditBill[]> => {
    const db = await getDb();
    return db.select<CreditBill[]>(
        "SELECT * FROM credit_bills WHERE account_id = $1 ORDER BY due_date DESC",
        [accountId]
    );
};

export const getOpenCreditBills = async (): Promise<CreditBill[]> => {
    const db = await getDb();
    return db.select<CreditBill[]>(
        "SELECT * FROM credit_bills WHERE closed = 0 ORDER BY due_date ASC"
    );
};

export const createCreditBill = async (
    bill: Omit<CreditBill, 'id' | 'paid_cents' | 'closed'>
): Promise<CreditBill> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO credit_bills (account_id, due_date, total_cents, paid_cents, closed)
         VALUES ($1, $2, $3, 0, 0) RETURNING id`,
        [bill.account_id, bill.due_date, bill.total_cents]
    );
    return { ...bill, id: Number(res.lastInsertId), paid_cents: 0, closed: 0 };
};

export const payCreditBill = async (
    billId: number,
    fromAccountId: number,
    valueCents: number,
    date: string
): Promise<void> => {
    const db = await getDb();
    // record the payment
    await db.execute(
        `INSERT INTO credit_payments (bill_id, date, value_cents, from_account_id)
         VALUES ($1, $2, $3, $4)`,
        [billId, date, valueCents, fromAccountId]
    );
    // deduct from paying account
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents - $1 WHERE id = $2",
        [valueCents, fromAccountId]
    );
    // reduce credit account debt (credit account balance is negative = debt)
    const bill = await db.select<{ account_id: number }[]>(
        "SELECT account_id FROM credit_bills WHERE id = $1", [billId]
    );
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [valueCents, bill[0].account_id]
    );
    // update paid_cents and check if fully paid
    await db.execute(
        "UPDATE credit_bills SET paid_cents = paid_cents + $1 WHERE id = $2",
        [valueCents, billId]
    );
    // auto-close if fully paid
    await db.execute(
        `UPDATE credit_bills SET closed = 1
         WHERE id = $1 AND paid_cents >= total_cents`,
        [billId]
    );
};

/* ====================== BUDGET GROUPS ====================== */

export const getAllBudgetGroups = async (): Promise<BudgetGroup[]> => {
    const db = await getDb();
    return db.select<BudgetGroup[]>("SELECT * FROM budget_groups ORDER BY id ASC");
};

export const getBudgetGroupsWithCategories = async (): Promise<BudgetGroupWithCategories[]> => {
    const db = await getDb();
    const groups = await db.select<BudgetGroup[]>("SELECT * FROM budget_groups ORDER BY id ASC");
    const links = await db.select<{ group_id: number; category_id: number }[]>(
        "SELECT * FROM budget_group_categories"
    );
    return groups.map((g) => ({
        ...g,
        category_ids: links.filter((l) => l.group_id === g.id).map((l) => l.category_id),
    }));
};

export const createBudgetGroup = async (
    group: Omit<BudgetGroup, "id">
): Promise<BudgetGroup> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        "INSERT INTO budget_groups (name, percentage, color) VALUES ($1, $2, $3) RETURNING id",
        [group.name, group.percentage, group.color]
    );
    return { ...group, id: Number(res.lastInsertId) };
};

export const updateBudgetGroup = async (
    id: number,
    updates: Partial<Omit<BudgetGroup, "id">>
): Promise<void> => {
    const db = await getDb();
    const fields: string[] = [];
    const values: (string | number)[] = [];
    let idx = 1;
    if (updates.name !== undefined) { fields.push(`name = $${idx++}`); values.push(updates.name); }
    if (updates.percentage !== undefined) { fields.push(`percentage = $${idx++}`); values.push(updates.percentage); }
    if (updates.color !== undefined) { fields.push(`color = $${idx++}`); values.push(updates.color); }
    if (fields.length === 0) return;
    values.push(id);
    await db.execute(`UPDATE budget_groups SET ${fields.join(", ")} WHERE id = $${idx}`, values);
};

export const deleteBudgetGroup = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM budget_groups WHERE id = $1", [id]);
};

export const setBudgetGroupCategories = async (
    groupId: number,
    categoryIds: number[]
): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM budget_group_categories WHERE group_id = $1", [groupId]);
    for (const catId of categoryIds) {
        await db.execute(
            "INSERT INTO budget_group_categories (group_id, category_id) VALUES ($1, $2)",
            [groupId, catId]
        );
    }
};

/* ====================== CHART DATA ====================== */

export const getYearlyChartData = async (year: number): Promise<MonthlyChartData[]> => {
    const db = await getDb();
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const rows = await db.select<{ month: string; type: string; total: number }[]>(
        `SELECT strftime('%m', date) as month, type, SUM(value_cents) as total
         FROM transactions
         WHERE strftime('%Y', date) = $1
         GROUP BY month, type
         ORDER BY month ASC`,
        [String(year)]
    );
    return months.map((label, i) => {
        const mm = String(i + 1).padStart(2, "0");
        const income = rows.find((r) => r.month === mm && r.type === "income")?.total ?? 0;
        const expense = rows.find((r) => r.month === mm && r.type === "expense")?.total ?? 0;
        return { month: label, income, expense };
    });
};

/* ====================== FINANCIAL ASSETS ====================== */

export const getManualValue = async (key: string): Promise<number> => {
    const db = await getDb();
    const rows = await db.select<{ value_cents: number }[]>(
        "SELECT value_cents FROM financial_asset_values WHERE key = $1", [key]
    );
    return rows[0]?.value_cents ?? 0;
};

export const setManualValue = async (key: string, value_cents: number): Promise<void> => {
    const db = await getDb();
    await db.execute(
        `INSERT INTO financial_asset_values (key, value_cents) VALUES ($1, $2)
         ON CONFLICT(key) DO UPDATE SET value_cents = excluded.value_cents`,
        [key, value_cents]
    );
};

/** Returns the total income (cents) for the most recent month that has income transactions, or null if none exist. */
export const getLatestMonthIncome = async (): Promise<number | null> => {
    const db = await getDb();
    const rows = await db.select<{ total: number }[]>(
        `SELECT SUM(value_cents) as total
         FROM transactions
         WHERE type = 'income'
           AND SUBSTR(date, 1, 7) = (
               SELECT SUBSTR(date, 1, 7)
               FROM transactions
               WHERE type = 'income'
               ORDER BY date DESC
               LIMIT 1
           )`
    );
    const total = rows[0]?.total ?? null;
    return total && total > 0 ? total : null;
};

export const getAllManualValues = async (): Promise<Record<string, number>> => {
    const db = await getDb();
    const rows = await db.select<{ key: string; value_cents: number }[]>(
        "SELECT key, value_cents FROM financial_asset_values"
    );
    const map: Record<string, number> = {};
    for (const r of rows) map[r.key] = r.value_cents;
    return map;
};