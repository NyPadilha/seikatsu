import type React from "react";
import { useState } from "react";
import {
	createSetupItem,
	deleteSetupItem,
	updateSetupItem,
} from "../../services/db/goals";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { SetupItem } from "../../types/IGoals";
import EditableCell from "./EditableCell";

interface SetupTableProps {
	items: SetupItem[];
	onChange: () => void;
}

const money = (cents: number) => (cents / 100).toFixed(2);

const SetupTable: React.FC<SetupTableProps> = ({ items, onChange }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).goals;
	const [adding, setAdding] = useState(false);
	const [newName, setNewName] = useState("");
	const [newTarget, setNewTarget] = useState("");
	const [newPaid, setNewPaid] = useState("");

	const resetAdd = () => {
		setNewName("");
		setNewTarget("");
		setNewPaid("");
		setAdding(false);
	};

	const handleAdd = async () => {
		if (!newName.trim()) return;
		await createSetupItem({
			name: newName.trim(),
			target_price_cents: brlInputToCents(newTarget) || 0,
			paid_cents: brlInputToCents(newPaid) || 0,
			owned: 0,
		});
		resetAdd();
		onChange();
	};

	const update = async (id: number, patch: Partial<Omit<SetupItem, "id">>) => {
		await updateSetupItem(id, patch);
		onChange();
	};

	const remove = async (id: number) => {
		await deleteSetupItem(id);
		onChange();
	};

	const totalTarget = items.reduce((s, i) => s + i.target_price_cents, 0);
	const totalPaid = items.reduce((s, i) => s + i.paid_cents, 0);
	const totalDiff = items.reduce(
		(s, i) => s + Math.max(0, i.target_price_cents - i.paid_cents),
		0,
	);
	const ownedCount = items.filter((i) => i.owned).length;

	const onEnter = (e: React.KeyboardEvent) => {
		if (e.key === "Enter") handleAdd();
		if (e.key === "Escape") resetAdd();
	};

	return (
		<section className="gl-card gl-setup">
			<div className="gl-card-head">
				<div className="gl-setup-title">
					<i className="gl-dot" />
					<h2>{copy.setup.title}</h2>
					<span>{copy.setup.sub}</span>
				</div>
				<button
					type="button"
					className="gl-add-btn"
					onClick={() => setAdding(true)}
				>
					<img src={themeAsset(theme, "goals-plus")} alt="" />
					Add Item
				</button>
			</div>

			<table className="gl-table gl-setup-table">
				<colgroup>
					<col style={{ width: "31.36%" }} />
					<col style={{ width: "19.09%" }} />
					<col style={{ width: "19.09%" }} />
					<col style={{ width: "18.53%" }} />
					<col style={{ width: "9.66%" }} />
					<col style={{ width: "2.27%" }} />
				</colgroup>
				<thead>
					<tr>
						<th>Item</th>
						<th className="num">Want (R$)</th>
						<th className="num">Have (R$)</th>
						<th className="num">Difference</th>
						<th className="mid">Own</th>
						<th />
					</tr>
				</thead>
				<tbody>
					{items.map((item) => {
						const diff = item.target_price_cents - item.paid_cents;
						return (
							<tr key={item.id} className={item.owned ? "is-owned" : ""}>
								<td className="gl-name">
									<EditableCell
										value={item.name}
										onSave={(v) => update(item.id, { name: v })}
										placeholder="Item name"
									/>
								</td>
								<td className="num">
									<EditableCell
										value={money(item.target_price_cents)}
										onSave={(v) =>
											update(item.id, {
												target_price_cents: brlInputToCents(v) || 0,
											})
										}
										type="number"
									/>
								</td>
								<td className="num">
									<EditableCell
										value={money(item.paid_cents)}
										onSave={(v) =>
											update(item.id, { paid_cents: brlInputToCents(v) || 0 })
										}
										type="number"
									/>
								</td>
								<td
									className={`num gl-diff ${diff > 0 ? "is-short" : diff < 0 ? "is-over" : ""}`}
								>
									{diff > 0
										? `+${centsToBrl(diff)}`
										: diff < 0
											? centsToBrl(diff)
											: "—"}
								</td>
								<td className="mid">
									<button
										type="button"
										className={`gl-own${item.owned ? " is-on" : ""}`}
										onClick={() => update(item.id, { owned: item.owned ? 0 : 1 })}
										aria-label={item.owned ? "Mark as not owned" : "Mark as owned"}
										aria-pressed={!!item.owned}
									>
										{item.owned ? (
											<img src={themeAsset(theme, "goals-owned")} alt="" />
										) : null}
									</button>
								</td>
								<td className="gl-del">
									<button
										type="button"
										onClick={() => remove(item.id)}
										aria-label={`Delete ${item.name}`}
									>
										<img src={themeAsset(theme, "goals-add-cancel")} alt="" />
									</button>
								</td>
							</tr>
						);
					})}

					{adding && (
						<tr className="gl-adding">
							<td>
								<input
									type="text"
									className="gl-field"
									placeholder="Item name"
									value={newName}
									onChange={(e) => setNewName(e.target.value)}
									onKeyDown={onEnter}
									// biome-ignore lint/a11y/noAutofocus: the row appears on explicit user action
									autoFocus
								/>
							</td>
							<td className="num">
								<input
									type="number"
									step="0.01"
									className="gl-field is-num"
									placeholder="0.00"
									value={newTarget}
									onChange={(e) => setNewTarget(e.target.value)}
									onKeyDown={onEnter}
								/>
							</td>
							<td className="num">
								<input
									type="number"
									step="0.01"
									className="gl-field is-num"
									placeholder="0.00"
									value={newPaid}
									onChange={(e) => setNewPaid(e.target.value)}
									onKeyDown={onEnter}
								/>
							</td>
							<td className="num gl-auto">auto-calculated</td>
							<td className="mid">
								<button type="button" className="gl-save" onClick={handleAdd}>
									Save
								</button>
							</td>
							<td className="gl-del is-visible">
								<button type="button" onClick={resetAdd} aria-label="Cancel">
									<img src={themeAsset(theme, "goals-add-cancel")} alt="" />
								</button>
							</td>
						</tr>
					)}
				</tbody>
				<tfoot>
					<tr>
						<td>Total</td>
						<td className="num">{centsToBrl(totalTarget)}</td>
						<td className="num is-have">{centsToBrl(totalPaid)}</td>
						<td className="num is-deficit">
							{totalDiff > 0 ? "+" : ""}
							{centsToBrl(totalDiff)}
						</td>
						<td className="mid">
							{ownedCount} / {items.length}
						</td>
						<td />
					</tr>
				</tfoot>
			</table>
		</section>
	);
};

export default SetupTable;
