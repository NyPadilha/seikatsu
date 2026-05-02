import Database from "@tauri-apps/plugin-sql";
import type {
	MyDebt,
	MyDebtWithDetails,
	OwedToMe,
	OwedToMeWithDetails,
} from "../../types/IFinance";

let db: Database | null = null;
const initDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};
const getDb = async () => (!db ? initDb() : db);

/* ====================== MY DEBTS ====================== */

export const getAllMyDebts = async (): Promise<MyDebtWithDetails[]> => {
	const db = await getDb();
	return db.select<MyDebtWithDetails[]>(`
        SELECT d.*, a.name as creditor_name
        FROM my_debts d
        LEFT JOIN accounts a ON a.id = d.creditor_account_id
        ORDER BY d.id ASC
    `);
};

export const createMyDebt = async (
	debt: Omit<MyDebt, "id">,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO my_debts
            (origin, creditor_account_id, value_cents, cet, monthly_payment_cents, outstanding_payments, start_date, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
		[
			debt.origin,
			debt.creditor_account_id ?? null,
			debt.value_cents,
			debt.cet,
			debt.monthly_payment_cents,
			debt.outstanding_payments,
			debt.start_date,
			debt.notes ?? null,
		],
	);
};

export const updateMyDebt = async (
	id: number,
	updates: Partial<Omit<MyDebt, "id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number | null)[] = [];
	let idx = 1;
	if (updates.origin !== undefined) {
		fields.push(`origin = $${idx++}`);
		values.push(updates.origin);
	}
	if (updates.creditor_account_id !== undefined) {
		fields.push(`creditor_account_id = $${idx++}`);
		values.push(updates.creditor_account_id);
	}
	if (updates.value_cents !== undefined) {
		fields.push(`value_cents = $${idx++}`);
		values.push(updates.value_cents);
	}
	if (updates.cet !== undefined) {
		fields.push(`cet = $${idx++}`);
		values.push(updates.cet);
	}
	if (updates.monthly_payment_cents !== undefined) {
		fields.push(`monthly_payment_cents = $${idx++}`);
		values.push(updates.monthly_payment_cents);
	}
	if (updates.outstanding_payments !== undefined) {
		fields.push(`outstanding_payments = $${idx++}`);
		values.push(updates.outstanding_payments);
	}
	if (updates.start_date !== undefined) {
		fields.push(`start_date = $${idx++}`);
		values.push(updates.start_date);
	}
	if (updates.notes !== undefined) {
		fields.push(`notes = $${idx++}`);
		values.push(updates.notes ?? null);
	}
	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE my_debts SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteMyDebt = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM my_debts WHERE id = $1", [id]);
};

/* ====================== OWED TO ME ====================== */

export const getAllOwedToMe = async (): Promise<OwedToMeWithDetails[]> => {
	const db = await getDb();
	return db.select<OwedToMeWithDetails[]>(`
        SELECT o.*,
               fa.name as from_account_name,
               ta.name as to_account_name
        FROM owed_to_me o
        LEFT JOIN accounts fa ON fa.id = o.from_account_id
        LEFT JOIN accounts ta ON ta.id = o.to_account_id
        ORDER BY o.is_paid ASC, o.created_date DESC
    `);
};

export const createOwedToMe = async (
	data: Omit<OwedToMe, "id" | "is_paid" | "paid_date" | "to_account_id">,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO owed_to_me
            (person_name, value_cents, description, from_account_id, to_account_id, is_paid, created_date)
         VALUES ($1, $2, $3, $4, NULL, 0, $5)`,
		[
			data.person_name,
			data.value_cents,
			data.description ?? null,
			data.from_account_id,
			data.created_date,
		],
	);
	// Deduct from source account (I lent this money out)
	await db.execute(
		"UPDATE accounts SET balance_cents = balance_cents - $1 WHERE id = $2",
		[data.value_cents, data.from_account_id],
	);
};

export const markOwedAsPaid = async (
	id: number,
	paidDate: string,
	toAccountId: number,
): Promise<void> => {
	const db = await getDb();
	const rows = await db.select<OwedToMe[]>(
		"SELECT * FROM owed_to_me WHERE id = $1",
		[id],
	);
	if (rows.length === 0) return;
	const { value_cents } = rows[0];
	await db.execute(
		"UPDATE owed_to_me SET is_paid = 1, paid_date = $1, to_account_id = $2 WHERE id = $3",
		[paidDate, toAccountId, id],
	);
	// Credit the receiving account
	await db.execute(
		"UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
		[value_cents, toAccountId],
	);
};

export const deleteOwedToMe = async (id: number): Promise<void> => {
	const db = await getDb();
	// If not yet paid, reverse the deduction so the account is made whole
	const rows = await db.select<OwedToMe[]>(
		"SELECT * FROM owed_to_me WHERE id = $1",
		[id],
	);
	if (rows.length > 0 && rows[0].is_paid === 0) {
		await db.execute(
			"UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2",
			[rows[0].value_cents, rows[0].from_account_id],
		);
	}
	await db.execute("DELETE FROM owed_to_me WHERE id = $1", [id]);
};
