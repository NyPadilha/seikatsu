import { Check, Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import {
	createSetupItem,
	deleteSetupItem,
	getAllSetupItems,
	updateSetupItem,
} from "../../services/db/goals";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { SetupItem } from "../../types/IGoals";
import EditableCell from "./EditableCell";

const SetupTable: React.FC = () => {
	const [items, setItems] = useState<SetupItem[]>([]);
	const [adding, setAdding] = useState(false);
	const [newName, setNewName] = useState("");
	const [newTarget, setNewTarget] = useState("");
	const [newPaid, setNewPaid] = useState("");

	const load = async () => setItems(await getAllSetupItems());
	useEffect(() => {
		load();
	}, []);

	const handleAdd = async () => {
		if (!newName.trim()) return;
		await createSetupItem({
			name: newName.trim(),
			target_price_cents: brlInputToCents(newTarget) || 0,
			paid_cents: brlInputToCents(newPaid) || 0,
			owned: 0,
		});
		setNewName("");
		setNewTarget("");
		setNewPaid("");
		setAdding(false);
		load();
	};

	const handleDelete = async (id: number) => {
		await deleteSetupItem(id);
		load();
	};

	const handleToggleOwned = async (item: SetupItem) => {
		await updateSetupItem(item.id, { owned: item.owned ? 0 : 1 });
		load();
	};

	const handleUpdateName = async (id: number, name: string) => {
		await updateSetupItem(id, { name });
		load();
	};

	const handleUpdateTarget = async (id: number, val: string) => {
		await updateSetupItem(id, {
			target_price_cents: brlInputToCents(val) || 0,
		});
		load();
	};

	const handleUpdatePaid = async (id: number, val: string) => {
		await updateSetupItem(id, { paid_cents: brlInputToCents(val) || 0 });
		load();
	};

	const totalTarget = items.reduce((s, i) => s + i.target_price_cents, 0);
	const totalPaid = items.reduce((s, i) => s + i.paid_cents, 0);
	const totalDiff = items.reduce(
		(s, i) => s + Math.max(0, i.target_price_cents - i.paid_cents),
		0,
	);
	const ownedCount = items.filter((i) => i.owned).length;

	return (
		<div className="goals-section">
			<div className="goals-section-header">
				<h2>Setup</h2>
				<button
					type="button"
					className="goals-add-btn"
					onClick={() => setAdding(true)}
				>
					<Plus size={13} /> Add Item
				</button>
			</div>

			<div className="goals-table-wrap">
				<table className="goals-table">
					<thead>
						<tr>
							<th>Item</th>
							<th>Want (R$)</th>
							<th>Have (R$)</th>
							<th>Difference</th>
							<th>Own</th>
							<th />
						</tr>
					</thead>
					<tbody>
						{items.map((item) => {
							const diff = item.target_price_cents - item.paid_cents;
							return (
								<tr key={item.id} className={item.owned ? "owned-row" : ""}>
									<td>
										<EditableCell
											value={item.name}
											onSave={(v) => handleUpdateName(item.id, v)}
											placeholder="Item name"
										/>
									</td>
									<td>
										<EditableCell
											value={(item.target_price_cents / 100).toFixed(2)}
											onSave={(v) => handleUpdateTarget(item.id, v)}
											type="number"
										/>
									</td>
									<td>
										<EditableCell
											value={(item.paid_cents / 100).toFixed(2)}
											onSave={(v) => handleUpdatePaid(item.id, v)}
											type="number"
										/>
									</td>
									<td
										className={
											diff > 0
												? "diff-positive"
												: diff < 0
													? "diff-negative"
													: ""
										}
									>
										{diff > 0
											? `+${centsToBrl(diff)}`
											: diff < 0
												? centsToBrl(diff)
												: "—"}
									</td>
									<td>
										<button
											type="button"
											className={`goals-check-btn ${item.owned ? "checked" : ""}`}
											onClick={() => handleToggleOwned(item)}
										>
											{item.owned ? <Check size={12} /> : null}
										</button>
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
							);
						})}

						{adding && (
							<tr className="adding-row">
								<td>
									<input
										type="text"
										className="goals-inline-input"
										placeholder="Item name"
										value={newName}
										onChange={(e) => setNewName(e.target.value)}
										autoFocus
										onKeyDown={(e) => e.key === "Enter" && handleAdd()}
									/>
								</td>
								<td>
									<input
										type="number"
										className="goals-inline-input"
										placeholder="0.00"
										value={newTarget}
										onChange={(e) => setNewTarget(e.target.value)}
										onKeyDown={(e) => e.key === "Enter" && handleAdd()}
									/>
								</td>
								<td>
									<input
										type="number"
										className="goals-inline-input"
										placeholder="0.00"
										value={newPaid}
										onChange={(e) => setNewPaid(e.target.value)}
										onKeyDown={(e) => e.key === "Enter" && handleAdd()}
									/>
								</td>
								<td />
								<td />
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

						{/* totals row */}
						<tr className="goals-total-row">
							<td>Total</td>
							<td>{centsToBrl(totalTarget)}</td>
							<td>{centsToBrl(totalPaid)}</td>
							<td className="diff-positive">+{centsToBrl(totalDiff)}</td>
							<td>
								{ownedCount}/{items.length}
							</td>
							<td />
						</tr>
					</tbody>
				</table>
			</div>
		</div>
	);
};

export default SetupTable;
