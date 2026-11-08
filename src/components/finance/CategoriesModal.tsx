import { Plus, Tags, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import {
	createCategory,
	deleteCategory,
	getAllCategories,
} from "../../services/db/finance";
import type { Category, CategoryType } from "../../types/IFinance";

interface CategoriesModalProps {
	onChange: () => void;
	onClose: () => void;
}

const CategoriesModal: React.FC<CategoriesModalProps> = ({
	onChange,
	onClose,
}) => {
	const [categories, setCategories] = useState<Category[]>([]);
	const [newName, setNewName] = useState("");
	const [newType, setNewType] = useState<CategoryType>("expense");

	const load = async () => setCategories(await getAllCategories());

	useEffect(() => {
		load();
	}, []);

	const handleCreate = async () => {
		if (!newName.trim()) return;
		await createCategory({ name: newName.trim(), type: newType });
		setNewName("");
		await load();
		onChange();
	};

	const handleDelete = async (id: number) => {
		await deleteCategory(id);
		await load();
		onChange();
	};

	const column = (type: CategoryType, title: string) => {
		const list = categories.filter((c) => c.type === type);
		return (
			<div className={`dy-cat-column is-${type}`}>
				<h3>
					{title}
					<span>{list.length}</span>
				</h3>
				<ul>
					{list.map((c) => (
						<li key={c.id}>
							<span>{c.name}</span>
							<button
								type="button"
								onClick={() => handleDelete(c.id)}
								aria-label={`Delete ${c.name}`}
							>
								<X size={12} />
							</button>
						</li>
					))}
					{list.length === 0 && <li className="is-empty">Nothing here yet.</li>}
				</ul>
			</div>
		);
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div
				className="dy-modal is-large"
				onClick={(e) => e.stopPropagation()}
			>
				<button type="button" className="dy-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">
					<Tags size={15} />
					Categories
				</h2>

				<div className="dy-cat-columns">
					{column("income", "Income")}
					{column("expense", "Expense")}
				</div>

				<div className="dy-cat-add">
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
						<Plus size={13} />
						Add
					</button>
				</div>
			</div>
		</div>
	);
};

export default CategoriesModal;
