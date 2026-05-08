import {
	getActiveAccounts,
	getAllCategories,
	createTransaction,
	createTransfer,
	payCreditBill,
} from "./finance";
import { getTursoClient, initMobileSync, isTursoConfigured, toRows } from "./turso";

// ── types ─────────────────────────────────────────────────────────────────────

export interface MobileAccount {
	id:   number;
	name: string;
	type: string;
}

export interface MobileCategory {
	id:   number;
	name: string;
	type: string;
}

export type MobileTxType = "income" | "expense" | "transfer" | "bill";

export interface MobileTransaction {
	id:              number;
	type:            MobileTxType;
	value_cents:     number;
	description:     string;
	category_id:     number | null;
	date:            string;
	account_id:      number | null;  // income / expense
	from_account_id: number | null;  // transfer / bill
	to_account_id:   number | null;  // transfer
	created_at:      string;
}

// ── push desktop data → Turso (accounts + categories, no balances) ────────────

export const syncReferenceDataToTurso = async (): Promise<void> => {
	if (!isTursoConfigured()) return;
	await initMobileSync();
	const client = getTursoClient();

	const [accounts, categories] = await Promise.all([
		getActiveAccounts(),
		getAllCategories(),
	]);

	// Replace all reference data atomically
	await client.executeMultiple(`
		DELETE FROM mobile_accounts;
		DELETE FROM mobile_categories;
	`);

	for (const a of accounts) {
		await client.execute({
			sql: "INSERT INTO mobile_accounts (id, name, type) VALUES (?,?,?)",
			args: [a.id, a.name, a.type],
		});
	}
	for (const c of categories) {
		await client.execute({
			sql: "INSERT INTO mobile_categories (id, name, type) VALUES (?,?,?)",
			args: [c.id, c.name, c.type],
		});
	}
};

// ── fetch pending mobile transactions ────────────────────────────────────────

export const getMobilePendingCount = async (): Promise<number> => {
	if (!isTursoConfigured()) return 0;
	try {
		const client = getTursoClient();
		const res = await client.execute("SELECT COUNT(*) as n FROM mobile_transactions");
		return Number(res.rows[0][0]);
	} catch {
		return 0;
	}
};

export const getMobilePendingTransactions = async (): Promise<MobileTransaction[]> => {
	const client = getTursoClient();
	const res = await client.execute(
		"SELECT * FROM mobile_transactions ORDER BY date ASC, created_at ASC",
	);
	return toRows<MobileTransaction>(res);
};

// ── import one transaction into local DB, then delete from Turso ──────────────

export const importMobileTransaction = async (
	tx: MobileTransaction,
	overrides: {
		account_id?:      number;
		from_account_id?: number;
		to_account_id?:   number;
		category_id?:     number;
		bill_id?:         number; // for bill type
	} = {},
): Promise<void> => {
	const client = getTursoClient();

	const accountId      = overrides.account_id      ?? tx.account_id      ?? 0;
	const fromAccountId  = overrides.from_account_id ?? tx.from_account_id ?? 0;
	const toAccountId    = overrides.to_account_id   ?? tx.to_account_id   ?? 0;
	const categoryId     = overrides.category_id     ?? tx.category_id     ?? 1;

	if (tx.type === "income" || tx.type === "expense") {
		await createTransaction({
			date:        tx.date,
			value_cents: tx.value_cents,
			type:        tx.type,
			category_id: categoryId,
			obs:         tx.description || null,
			account_id:  accountId,
		});
	} else if (tx.type === "transfer") {
		await createTransfer({
			date:            tx.date,
			from_account_id: fromAccountId,
			to_account_id:   toAccountId,
			value_cents:     tx.value_cents,
			obs:             tx.description || null,
		});
	} else if (tx.type === "bill") {
		if (!overrides.bill_id) throw new Error("bill_id required for bill import");
		await payCreditBill(overrides.bill_id, fromAccountId, tx.value_cents, tx.date);
	}

	// Delete from Turso after successful import
	await client.execute({
		sql:  "DELETE FROM mobile_transactions WHERE id = ?",
		args: [tx.id],
	});
};
