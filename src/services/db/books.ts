import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type { Book } from "../../types/IBooks";
import { today } from "../investmentsHelper";

let db: Database | null = null;

const initDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

const getDb = async () => (!db ? initDb() : db);

export const getAllBooks = async (): Promise<Book[]> => {
	const db = await getDb();
	return await db.select("SELECT * FROM books ORDER BY id");
};

export const createBook = async (item: Omit<Book, "id">): Promise<Book> => {
  const db = await getDb();
  const res: QueryResult = await db.execute(
    "INSERT INTO books ( type, title, author, status, rating, read_times ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
    [item.type, item.title, item.author, item.status, item.rating, item.read_times],
  );
  return { ...item, id: Number(res.lastInsertId) };
};

export const temporaryUpdateBook = async (): Promise<void> => {
    const db = await getDb();
    await db.execute(
        "UPDATE books SET read_date = NULL, read_times = 0 WHERE id = $1",
        [117] // hardcoded
    );
};

export const updateBook = async (
  id: number,
  updates: Partial<Omit<Book, "id">>,
) => {
  const db = await getDb();
  const fields: string[] = [];
  const values: (string | number)[] = [];
  let idx = 1; 
  if (updates.title !== undefined) {
    fields.push(`title = $${idx++}`);
    values.push(updates.title);
  }
  if (updates.author !== undefined) {
    fields.push(`author = $${idx++}`);
    values.push(updates.author);
  }
  if (updates.status !== undefined) {
    fields.push(`status = $${idx++}`);
    values.push(updates.status);
    if (updates.status === "read") {
      fields.push(`read_times = read_times + 1`);
      fields.push(`read_date = $${idx++}`);
      values.push(today());
    }
  }
  if (updates.rating !== undefined) {
    fields.push(`rating = $${idx++}`);
    values.push(updates.rating);
  }
  if (updates.read_times !== undefined) {
    fields.push(`read_times = $${idx++}`);
    values.push(updates.read_times);
  }
  if (updates.type !== undefined) {
    fields.push(`type = $${idx++}`);
    values.push(updates.type);
  }
  if (fields.length === 0) return;
  

  const query = `UPDATE books SET ${fields.join(", ")} WHERE id = $${idx}`;
  values.push(id);
  await db.execute(query, values);
};

export const deleteBook = async (id: number) => {
  const db = await getDb();
  await db.execute("DELETE FROM books WHERE id = $1", [id]);
};