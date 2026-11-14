import type { QueryResult } from "@tauri-apps/plugin-sql";
import { getDb } from "./connection";
import type { BuyItem, Goal, SellItem, SetupItem } from "../../types/IGoals";

// ─── setup ────────────────────────────────────────────────────────────────────

export const getAllSetupItems = async (): Promise<SetupItem[]> => {
	const db = await getDb();
	return db.select<SetupItem[]>("SELECT * FROM setup_items ORDER BY id ASC");
};

export const createSetupItem = async (
	item: Omit<SetupItem, "id">,
): Promise<SetupItem> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO setup_items (name, target_price_cents, paid_cents, owned)
         VALUES ($1, $2, $3, $4) RETURNING id`,
		[item.name, item.target_price_cents, item.paid_cents, item.owned],
	);
	return { ...item, id: Number(res.lastInsertId) };
};

export const updateSetupItem = async (
	id: number,
	updates: Partial<Omit<SetupItem, "id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number)[] = [];
	let idx = 1;
	if (updates.name !== undefined) {
		fields.push(`name = $${idx++}`);
		values.push(updates.name);
	}
	if (updates.target_price_cents !== undefined) {
		fields.push(`target_price_cents = $${idx++}`);
		values.push(updates.target_price_cents);
	}
	if (updates.paid_cents !== undefined) {
		fields.push(`paid_cents = $${idx++}`);
		values.push(updates.paid_cents);
	}
	if (updates.owned !== undefined) {
		fields.push(`owned = $${idx++}`);
		values.push(updates.owned);
	}
	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE setup_items SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteSetupItem = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM setup_items WHERE id = $1", [id]);
};

// ─── goals ────────────────────────────────────────────────────────────────────

export const getAllGoals = async (): Promise<Goal[]> => {
	const db = await getDb();
	return db.select<Goal[]>(
		"SELECT * FROM goals ORDER BY completed ASC, deadline ASC, id ASC",
	);
};

export const createGoal = async (goal: Omit<Goal, "id">): Promise<Goal> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO goals (title, deadline, completed, type, target_value, current_value, tracker)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
		[goal.title, goal.deadline ?? null, goal.completed, goal.type,
		 goal.target_value, goal.current_value, goal.tracker],
	);
	return { ...goal, id: Number(res.lastInsertId) };
};

export const updateGoal = async (
	id: number,
	updates: Partial<Omit<Goal, "id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number | null)[] = [];
	let idx = 1;
	if (updates.title !== undefined) {
		fields.push(`title = $${idx++}`);
		values.push(updates.title);
	}
	if (updates.deadline !== undefined) {
		fields.push(`deadline = $${idx++}`);
		values.push(updates.deadline);
	}
	if (updates.completed !== undefined) {
		fields.push(`completed = $${idx++}`);
		values.push(updates.completed);
	}
	if (updates.type !== undefined) {
		fields.push(`type = $${idx++}`);
		values.push(updates.type);
	}
	if (updates.target_value !== undefined) {
		fields.push(`target_value = $${idx++}`);
		values.push(updates.target_value);
	}
	if (updates.current_value !== undefined) {
		fields.push(`current_value = $${idx++}`);
		values.push(updates.current_value);
	}
	if (updates.tracker !== undefined) {
		fields.push(`tracker = $${idx++}`);
		values.push(updates.tracker);
	}
	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE goals SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteGoal = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM goals WHERE id = $1", [id]);
};

// ─── buy list ─────────────────────────────────────────────────────────────────

export const getAllBuyItems = async (): Promise<BuyItem[]> => {
	const db = await getDb();
	return db.select<BuyItem[]>("SELECT * FROM buy_list ORDER BY id ASC");
};

export const createBuyItem = async (
	item: Omit<BuyItem, "id">,
): Promise<BuyItem> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO buy_list (item, description, price_cents)
         VALUES ($1, $2, $3) RETURNING id`,
		[item.item, item.description ?? null, item.price_cents],
	);
	return { ...item, id: Number(res.lastInsertId) };
};

export const deleteBuyItem = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM buy_list WHERE id = $1", [id]);
};

// ─── sell list ────────────────────────────────────────────────────────────────

export const getAllSellItems = async (): Promise<SellItem[]> => {
	const db = await getDb();
	return db.select<SellItem[]>("SELECT * FROM sell_list ORDER BY id ASC");
};

export const createSellItem = async (
	item: Omit<SellItem, "id">,
): Promise<SellItem> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO sell_list (item, description, price_cents)
         VALUES ($1, $2, $3) RETURNING id`,
		[item.item, item.description ?? null, item.price_cents],
	);
	return { ...item, id: Number(res.lastInsertId) };
};

export const deleteSellItem = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM sell_list WHERE id = $1", [id]);
};
