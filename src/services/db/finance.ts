import type { QueryResult } from "@tauri-apps/plugin-sql";
import { getDb } from "./connection";
import type { Account, BudgetGroup, BudgetGroupWithCategories, Category, CategoryMonthTotal, MonthlyChartData, NetWorthSnapshot, RecurringLogEntry, RecurringRule, RecurringRuleWithDetails, NewTransaction, NewTransfer, Transaction, TransactionWithDetails, Transfer, TransferWithDetails } from "../../types/IFinance";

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

// Moves a balance by `deltaCents` inside the database, so a screen holding an
// older copy of the account can't overwrite changes made since it loaded.
export const adjustAccountBalance = async (id: number, deltaCents: number): Promise<void> => {
    const db = await getDb();
    await db.execute(
        "UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
        [deltaCents, id]
    );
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
    return db.select<Category[]>(
        "SELECT * FROM categories ORDER BY sort_order ASC, name ASC",
    );
};

export const createCategory = async (
    category: Omit<Category, "id" | "sort_order">,
): Promise<void> => {
    const db = await getDb();
    // the new category lands at the end of its group
    await db.execute(
        `INSERT INTO categories (name, type, group_name, sort_order)
         VALUES ($1, $2, $3,
             (SELECT COALESCE(MAX(sort_order), 9000) + 1 FROM categories WHERE group_name = $3))`,
        [category.name, category.type, category.group_name],
    );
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

export const setTransactionFixed = async (
    id: number,
    fixed: 0 | 1,
): Promise<void> => {
    const db = await getDb();
    await db.execute("UPDATE transactions SET fixed = $1 WHERE id = $2", [fixed, id]);
};

export const getYearCategoryTotals = async (
    year: number,
): Promise<CategoryMonthTotal[]> => {
    const db = await getDb();
    return db.select<CategoryMonthTotal[]>(
        `SELECT category_id, CAST(strftime('%m', date) AS INTEGER) AS month,
                fixed, SUM(value_cents) AS total_cents
         FROM transactions
         WHERE strftime('%Y', date) = $1
         GROUP BY category_id, month, fixed`,
        [String(year)],
    );
};

export const createTransaction = async (tx: NewTransaction): Promise<Transaction> => {
    const db = await getDb();
    const res: QueryResult = await db.execute(
        `INSERT INTO transactions (date, value_cents, type, category_id, obs, account_id, fixed)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [tx.date, tx.value_cents, tx.type, tx.category_id, tx.obs ?? null, tx.account_id, tx.fixed]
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

// an edit moves the balances by the difference: the old entry comes off its
// account and the new one goes on (which may be another account)
export const updateTransaction = async (id: number, tx: NewTransaction): Promise<void> => {
    const db = await getDb();
    const rows = await db.select<{ value_cents: number; type: string; account_id: number }[]>(
        "SELECT value_cents, type, account_id FROM transactions WHERE id = $1", [id]
    );
    const old = rows[0];
    await db.execute(
        `UPDATE transactions SET date = $1, value_cents = $2, type = $3, category_id = $4,
                obs = $5, account_id = $6, fixed = $7
         WHERE id = $8`,
        [tx.date, tx.value_cents, tx.type, tx.category_id, tx.obs ?? null, tx.account_id, tx.fixed, id]
    );
    await adjustAccountBalance(old.account_id, old.type === 'income' ? -old.value_cents : old.value_cents);
    await adjustAccountBalance(tx.account_id, tx.type === 'income' ? tx.value_cents : -tx.value_cents);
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

// like a transaction edit: undo the old transfer's moves, then make the new ones
export const updateTransfer = async (id: number, tf: NewTransfer): Promise<void> => {
    const db = await getDb();
    const rows = await db.select<{ value_cents: number; from_account_id: number; to_account_id: number }[]>(
        "SELECT value_cents, from_account_id, to_account_id FROM transfers WHERE id = $1", [id]
    );
    const old = rows[0];
    await db.execute(
        `UPDATE transfers SET date = $1, from_account_id = $2, to_account_id = $3,
                value_cents = $4, obs = $5
         WHERE id = $6`,
        [tf.date, tf.from_account_id, tf.to_account_id, tf.value_cents, tf.obs ?? null, id]
    );
    await adjustAccountBalance(old.from_account_id, old.value_cents);
    await adjustAccountBalance(old.to_account_id, -old.value_cents);
    await adjustAccountBalance(tf.from_account_id, -tf.value_cents);
    await adjustAccountBalance(tf.to_account_id, tf.value_cents);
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

export const setManualValue = async (key: string, value_cents: number): Promise<void> => {
    const db = await getDb();
    await db.execute(
        `INSERT INTO financial_asset_values (key, value_cents) VALUES ($1, $2)
         ON CONFLICT(key) DO UPDATE SET value_cents = excluded.value_cents`,
        [key, value_cents]
    );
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

/* ====================== RECURRING ====================== */

export const getRecurringRules = async (): Promise<RecurringRuleWithDetails[]> => {
    const db = await getDb();
    return db.select<RecurringRuleWithDetails[]>(
        `SELECT r.*, c.name AS category_name, a.name AS account_name
         FROM recurring_rules r
         JOIN categories c ON c.id = r.category_id
         JOIN accounts a ON a.id = r.account_id
         ORDER BY r.type, r.day_of_month, r.id`,
    );
};

export const createRecurringRule = async (
    rule: Omit<RecurringRule, "id" | "active">,
): Promise<void> => {
    const db = await getDb();
    await db.execute(
        `INSERT INTO recurring_rules
             (type, category_id, account_id, value_cents, day_of_month, start_month, end_month, obs)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [rule.type, rule.category_id, rule.account_id, rule.value_cents,
         rule.day_of_month, rule.start_month, rule.end_month, rule.obs ?? null],
    );
};

export const setRecurringRuleActive = async (id: number, active: 0 | 1): Promise<void> => {
    const db = await getDb();
    await db.execute("UPDATE recurring_rules SET active = $1 WHERE id = $2", [active, id]);
};

export const deleteRecurringRule = async (id: number): Promise<void> => {
    const db = await getDb();
    await db.execute("DELETE FROM recurring_rules WHERE id = $1", [id]);
};

export const getRecurringLogForMonth = async (
    month: string,
): Promise<RecurringLogEntry[]> => {
    const db = await getDb();
    return db.select<RecurringLogEntry[]>(
        "SELECT * FROM recurring_log WHERE month = $1",
        [month],
    );
};

export const logRecurringMonth = async (
    ruleId: number,
    month: string,
    transactionId: number | null,
): Promise<void> => {
    const db = await getDb();
    await db.execute(
        "INSERT OR REPLACE INTO recurring_log (rule_id, month, transaction_id) VALUES ($1, $2, $3)",
        [ruleId, month, transactionId],
    );
};

/* ====================== NET WORTH HISTORY ====================== */

export const upsertNetWorthSnapshot = async (
    month: string,
    assetsCents: number,
    liabilitiesCents: number,
): Promise<void> => {
    const db = await getDb();
    await db.execute(
        `INSERT INTO net_worth_snapshots (month, assets_cents, liabilities_cents)
         VALUES ($1, $2, $3)
         ON CONFLICT(month) DO UPDATE SET
             assets_cents = excluded.assets_cents,
             liabilities_cents = excluded.liabilities_cents`,
        [month, assetsCents, liabilitiesCents],
    );
};

export const getNetWorthSnapshots = async (): Promise<NetWorthSnapshot[]> => {
    const db = await getDb();
    return db.select<NetWorthSnapshot[]>(
        "SELECT * FROM net_worth_snapshots ORDER BY month ASC",
    );
};

/* ====================== EXPORT ====================== */

export const getAllTransactionsForExport = async (): Promise<
    (TransactionWithDetails & { group_name: string })[]
> => {
    const db = await getDb();
    return db.select<(TransactionWithDetails & { group_name: string })[]>(
        `SELECT t.*, c.name AS category_name, c.group_name, a.name AS account_name
         FROM transactions t
         JOIN categories c ON t.category_id = c.id
         JOIN accounts a ON t.account_id = a.id
         ORDER BY t.date ASC, t.id ASC`,
    );
};

