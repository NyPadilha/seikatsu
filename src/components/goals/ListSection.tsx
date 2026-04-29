import { Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import {
	createBuyItem,
	createSellItem,
	deleteBuyItem,
	deleteSellItem,
	getAllBuyItems,
	getAllSellItems,
} from "../../services/db/goals";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { BuyItem, ListType, SellItem } from "../../types/IGoals";

interface ListSectionProps {
	type: ListType;
}

const ListSection: React.FC<ListSectionProps> = ({ type }) => {
	const [items, setItems] = useState<BuyItem[] | SellItem[]>([]);
	const [adding, setAdding] = useState(false);
	const [newItem, setNewItem] = useState("");
	const [newDesc, setNewDesc] = useState("");
	const [newPrice, setNewPrice] = useState("");

	const isBuy = type === "buy";

	const load = async () => {
		const data = isBuy ? await getAllBuyItems() : await getAllSellItems();
		setItems(data as BuyItem[] | SellItem[]);
	};
	useEffect(() => {
		load();
	}, [type]);

	const handleAdd = async () => {
		if (!newItem.trim()) return;
		const payload = {
			item: newItem.trim(),
			description: newDesc.trim() || null,
			price_cents: brlInputToCents(newPrice) || 0,
		};
		if (isBuy) await createBuyItem(payload);
		else await createSellItem(payload);
		setNewItem("");
		setNewDesc("");
		setNewPrice("");
		setAdding(false);
		load();
	};

	const handleDelete = async (id: number) => {
		if (isBuy) await deleteBuyItem(id);
		else await deleteSellItem(id);
		load();
	};

	const total = (items as BuyItem[]).reduce((s, i) => s + i.price_cents, 0);

	return (
		<div className="goals-subsection">
			<div className="goals-subsection-header">
				<h3>{isBuy ? "Buy List" : "Sell List"}</h3>
				<button
					type="button"
					className="goals-add-btn small"
					onClick={() => setAdding(true)}
				>
					<Plus size={12} />
				</button>
			</div>

			<table className="goals-table compact">
				<thead>
					<tr>
						<th>Item</th>
						<th>Description</th>
						<th>Price</th>
						<th />
					</tr>
				</thead>
				<tbody>
					{(items as BuyItem[]).map((item) => (
						<tr key={item.id}>
							<td className="list-item-name">{item.item}</td>
							<td className="list-item-desc">{item.description || "—"}</td>
							<td>
								{item.price_cents > 0 ? centsToBrl(item.price_cents) : "—"}
							</td>
							<td>
								<button
									type="button"
									className="goals-delete"
									onClick={() => handleDelete(item.id)}
								>
									<X size={12} />
								</button>
							</td>
						</tr>
					))}

					{adding && (
						<tr className="adding-row">
							<td>
								<input
									type="text"
									className="goals-inline-input"
									placeholder="Item"
									value={newItem}
									onChange={(e) => setNewItem(e.target.value)}
									autoFocus
									onKeyDown={(e) => e.key === "Enter" && handleAdd()}
								/>
							</td>
							<td>
								<input
									type="text"
									className="goals-inline-input"
									placeholder="Description"
									value={newDesc}
									onChange={(e) => setNewDesc(e.target.value)}
									onKeyDown={(e) => e.key === "Enter" && handleAdd()}
								/>
							</td>
							<td>
								<input
									type="number"
									className="goals-inline-input"
									placeholder="0.00"
									value={newPrice}
									onChange={(e) => setNewPrice(e.target.value)}
									onKeyDown={(e) => e.key === "Enter" && handleAdd()}
								/>
							</td>
							<td>
								<button
									type="button"
									className="goals-delete"
									onClick={() => setAdding(false)}
								>
									<X size={12} />
								</button>
							</td>
						</tr>
					)}

					{items.length > 0 && (
						<tr className="goals-total-row">
							<td>Total</td>
							<td />
							<td>{centsToBrl(total)}</td>
							<td />
						</tr>
					)}
				</tbody>
			</table>

			{items.length === 0 && !adding && (
				<p className="goals-empty">Nothing here yet.</p>
			)}
		</div>
	);
};

export default ListSection;
