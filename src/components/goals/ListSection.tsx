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
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { BuyItem, ListType, SellItem } from "../../types/IGoals";

interface ListSectionProps {
	type: ListType;
}

const ListSection: React.FC<ListSectionProps> = ({ type }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).goals;
	const isBuy = type === "buy";
	const title = isBuy ? copy.buy : copy.sell;

	const [items, setItems] = useState<(BuyItem | SellItem)[]>([]);
	const [adding, setAdding] = useState(false);
	const [newItem, setNewItem] = useState("");
	const [newDesc, setNewDesc] = useState("");
	const [newPrice, setNewPrice] = useState("");

	const load = async () => {
		setItems(isBuy ? await getAllBuyItems() : await getAllSellItems());
	};

	useEffect(() => {
		load();
	}, [type]);

	const resetAdd = () => {
		setNewItem("");
		setNewDesc("");
		setNewPrice("");
		setAdding(false);
	};

	const handleAdd = async () => {
		if (!newItem.trim()) return;
		const payload = {
			item: newItem.trim(),
			description: newDesc.trim() || null,
			price_cents: brlInputToCents(newPrice) || 0,
		};
		if (isBuy) await createBuyItem(payload);
		else await createSellItem(payload);
		resetAdd();
		load();
	};

	const handleDelete = async (id: number) => {
		if (isBuy) await deleteBuyItem(id);
		else await deleteSellItem(id);
		load();
	};

	const total = items.reduce((s, i) => s + i.price_cents, 0);

	const onKey = (e: React.KeyboardEvent) => {
		if (e.key === "Enter") handleAdd();
		if (e.key === "Escape") resetAdd();
	};

	return (
		<section className="gl-card gl-list">
			<div className="gl-card-head">
				<div className="gl-section-title">
					<img src={themeAsset(theme, `goals-${type}`)} alt="" />
					<h3>{title}</h3>
				</div>
				<button
					type="button"
					className="gl-plus"
					onClick={() => setAdding(true)}
					aria-label={`Add to ${title}`}
				>
					+
				</button>
			</div>

			<table className="gl-table gl-list-table">
				<colgroup>
					<col style={{ width: "38%" }} />
					<col style={{ width: "32%" }} />
					<col style={{ width: "26%" }} />
					<col style={{ width: "4%" }} />
				</colgroup>
				<thead>
					<tr>
						<th>Item</th>
						<th>Description</th>
						<th className="num">Price</th>
						<th />
					</tr>
				</thead>
				<tbody>
					{items.map((item) => (
						<tr key={item.id}>
							<td className="gl-name">{item.item}</td>
							<td className="gl-desc">{item.description || "—"}</td>
							<td className="num gl-price">
								{item.price_cents > 0 ? centsToBrl(item.price_cents) : "—"}
							</td>
							<td className="gl-del">
								<button
									type="button"
									onClick={() => handleDelete(item.id)}
									aria-label={`Delete ${item.item}`}
								>
									<img src={themeAsset(theme, "close")} alt="" />
								</button>
							</td>
						</tr>
					))}

					{adding && (
						<tr className="gl-adding">
							<td>
								<input
									type="text"
									className="gl-field"
									placeholder="Item"
									value={newItem}
									onChange={(e) => setNewItem(e.target.value)}
									onKeyDown={onKey}
									// biome-ignore lint/a11y/noAutofocus: the row appears on explicit user action
									autoFocus
								/>
							</td>
							<td>
								<input
									type="text"
									className="gl-field"
									placeholder="Description"
									value={newDesc}
									onChange={(e) => setNewDesc(e.target.value)}
									onKeyDown={onKey}
								/>
							</td>
							<td className="num">
								<input
									type="number"
									step="0.01"
									className="gl-field is-num"
									placeholder="0.00"
									value={newPrice}
									onChange={(e) => setNewPrice(e.target.value)}
									onKeyDown={onKey}
								/>
							</td>
							<td className="gl-del is-visible">
								<button type="button" onClick={resetAdd} aria-label="Cancel">
									<img src={themeAsset(theme, "close")} alt="" />
								</button>
							</td>
						</tr>
					)}
				</tbody>
				{items.length > 0 && (
					<tfoot>
						<tr>
							<td colSpan={2}>Total</td>
							<td className="num">{centsToBrl(total)}</td>
							<td />
						</tr>
					</tfoot>
				)}
			</table>

			{items.length === 0 && !adding && (
				<p className="gl-empty">Nothing here yet.</p>
			)}
			{adding && (
				<div className="gl-adding-actions">
					<button type="button" className="gl-save" onClick={handleAdd}>
						Save
					</button>
				</div>
			)}
		</section>
	);
};

export default ListSection;
