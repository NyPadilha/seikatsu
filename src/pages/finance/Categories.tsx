/** biome-ignore-all lint/a11y/useKeyWithClickEvents: <explanation> */
import { Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import {
	createCategory,
	deleteCategory,
	getAllCategories,
} from "../../services/db/finance";
import type { Category, CategoryType } from "../../types/IFinance";

const Categories: React.FC = () => {
	const [categories, setCategories] = useState<Category[]>([]);
	const [newName, setNewName] = useState("");
	const [newType, setNewType] = useState<CategoryType>("expense");

	const fetch = async () => {
		const all = await getAllCategories();
		setCategories(all);
	};

	useEffect(() => {
		fetch();
	}, []);

	const income = categories.filter((c) => c.type === "income");
	const expense = categories.filter((c) => c.type === "expense");

	const handleCreate = async () => {
		if (!newName.trim()) return;
		await createCategory({ name: newName.trim(), type: newType });
		setNewName("");
		fetch();
	};

	const handleDelete = async (id: number) => {
		await deleteCategory(id);
		fetch();
	};

	return (
		<main id="categories">
			<div className="categories-header">
				<h1>Categories</h1>
			</div>

			<div className="categories-body">
				<div className="categories-columns">
					<div className="category-column">
						<h2 className="col-title income-title">Income</h2>
						<ul>
							{income.map((c) => (
								<li key={c.id} className="category-row">
									<span>{c.name}</span>
									<button type="button" onClick={() => handleDelete(c.id)}>
										<X size={12} />
									</button>
								</li>
							))}
						</ul>
					</div>
					<div className="category-column">
						<h2 className="col-title expense-title">Expense</h2>
						<ul>
							{expense.map((c) => (
								<li key={c.id} className="category-row">
									<span>{c.name}</span>
									<button type="button" onClick={() => handleDelete(c.id)}>
										<X size={12} />
									</button>
								</li>
							))}
						</ul>
					</div>
				</div>

				<div className="category-add">
					<select
						value={newType}
						onChange={(e) => setNewType(e.target.value as CategoryType)}
					>
						<option value="income">Income</option>
						<option value="expense">Expense</option>
					</select>
					<input
						type="text"
						placeholder="Category name"
						value={newName}
						onChange={(e) => setNewName(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleCreate()}
					/>
					<button type="button" onClick={handleCreate}>
						<Plus size={14} />
						Add
					</button>
				</div>
			</div>
		</main>
	);
};

export default Categories;
