/** biome-ignore-all lint/a11y/noStaticElementInteractions: backdrop click closes the modal */
/** biome-ignore-all lint/a11y/useKeyWithClickEvents: backdrop click closes the modal */
import { Pause, Play, Plus, Repeat, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { groupCategories } from "../../services/categories";
import {
	createRecurringRule,
	deleteRecurringRule,
	getRecurringRules,
	setRecurringRuleActive,
} from "../../services/db/finance";
import { toYYYYMM } from "../../services/monthlyCashFlowHelper";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type {
	Account,
	Category,
	CategoryType,
	RecurringRuleWithDetails,
} from "../../types/IFinance";

interface RecurringModalProps {
	categories: Category[];
	accounts: Account[];
	onChange: () => void;
	onClose: () => void;
}

const RecurringModal: React.FC<RecurringModalProps> = ({
	categories,
	accounts,
	onChange,
	onClose,
}) => {
	const [rules, setRules] = useState<RecurringRuleWithDetails[]>([]);
	const [type, setType] = useState<CategoryType>("expense");
	const [categoryId, setCategoryId] = useState(0);
	const [accountId, setAccountId] = useState(accounts[0]?.id ?? 0);
	const [valueInput, setValueInput] = useState("");
	const [day, setDay] = useState("1");
	const [endMonth, setEndMonth] = useState("");
	const [obs, setObs] = useState("");
	const [error, setError] = useState("");

	const load = async () => setRules(await getRecurringRules());

	useEffect(() => {
		load();
	}, []);

	const filtered = categories.filter((c) => c.type === type);
	const selectedCategory = filtered.some((c) => c.id === categoryId)
		? categoryId
		: (filtered[0]?.id ?? 0);

	const handleCreate = async () => {
		const cents = brlInputToCents(valueInput);
		if (!cents || !selectedCategory || !accountId) return;
		const startMonth = toYYYYMM(new Date());
		if (endMonth && endMonth < startMonth) {
			setError(
				`"Until" is ${endMonth}, which is already in the past — did you mean ${endMonth.replace(/^\d{4}/, String(new Date().getFullYear() + 1))}?`,
			);
			return;
		}
		setError("");
		await createRecurringRule({
			type,
			category_id: selectedCategory,
			account_id: accountId,
			value_cents: cents,
			day_of_month: Math.min(31, Math.max(1, Number.parseInt(day, 10) || 1)),
			start_month: startMonth,
			end_month: endMonth || null,
			obs: obs || null,
		});
		setValueInput("");
		setObs("");
		await load();
		onChange();
	};

	const toggle = async (rule: RecurringRuleWithDetails) => {
		await setRecurringRuleActive(rule.id, rule.active ? 0 : 1);
		await load();
		onChange();
	};

	const remove = async (id: number) => {
		await deleteRecurringRule(id);
		await load();
		onChange();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal is-large" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">
					<Repeat size={15} />
					Recurring Transactions
				</h2>

				{rules.length > 0 && (
					<div className="dy-rec-list">
						{rules.map((r) => (
							<div
								key={r.id}
								className={`dy-rec-row${r.active ? "" : " is-off"}`}
							>
								<span className="dy-rec-name">
									{r.category_name}
									<em>
										{r.obs ? `${r.obs} · ` : ""}day {r.day_of_month} ·{" "}
										{r.account_name}
										{r.end_month ? ` · until ${r.end_month}` : ""}
									</em>
								</span>
								<span className={`dy-rec-value is-${r.type}`}>
									{r.type === "expense" ? "-" : "+"}
									{centsToBrl(r.value_cents)}
								</span>
								<button
									type="button"
									onClick={() => toggle(r)}
									aria-label={r.active ? "Pause" : "Resume"}
									title={r.active ? "Pause" : "Resume"}
								>
									{r.active ? <Pause size={12} /> : <Play size={12} />}
								</button>
								<button
									type="button"
									onClick={() => remove(r.id)}
									aria-label="Delete rule"
									title="Delete rule (past entries stay)"
								>
									<X size={13} />
								</button>
							</div>
						))}
					</div>
				)}
				{rules.length === 0 && (
					<p className="dy-bill-info">
						Monthly bills and income you add here show up at the top of Daily
						every month, waiting for one click to confirm — with the date and
						value editable, so a late salary or a raise is just a quick edit.
					</p>
				)}

				<div className="dy-rec-grid">
					<label>
						<span>Type</span>
						<select
							value={type}
							onChange={(e) => setType(e.target.value as CategoryType)}
						>
							<option value="expense">Expense</option>
							<option value="income">Income</option>
						</select>
					</label>
					<label>
						<span>Category</span>
						<select
							value={selectedCategory}
							onChange={(e) => setCategoryId(Number(e.target.value))}
						>
							{groupCategories(filtered).map(([group, list]) => (
								<optgroup key={group} label={group}>
									{list.map((c) => (
										<option key={c.id} value={c.id}>
											{c.name}
										</option>
									))}
								</optgroup>
							))}
						</select>
					</label>
					<label>
						<span>Account</span>
						<select
							value={accountId}
							onChange={(e) => setAccountId(Number(e.target.value))}
						>
							{accounts.map((a) => (
								<option key={a.id} value={a.id}>
									{a.name}
								</option>
							))}
						</select>
					</label>
					<label>
						<span>Value (R$)</span>
						<input
							type="number"
							step="0.01"
							placeholder="0.00"
							value={valueInput}
							onChange={(e) => setValueInput(e.target.value)}
						/>
					</label>
					<label>
						<span>Day of month</span>
						<input
							type="number"
							min="1"
							max="31"
							value={day}
							onChange={(e) => setDay(e.target.value)}
						/>
					</label>
					<label>
						<span>Until (optional)</span>
						<input
							type="month"
							value={endMonth}
							onChange={(e) => setEndMonth(e.target.value)}
						/>
					</label>
				</div>
				<label>
					<span>Observation</span>
					<input
						type="text"
						placeholder="Optional, e.g. Rent"
						value={obs}
						onChange={(e) => setObs(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleCreate()}
					/>
				</label>
				{error && <p className="dy-rec-error">{error}</p>}
				<button type="button" className="dy-modal-save" onClick={handleCreate}>
					<Plus size={13} />
					Add Recurring
				</button>
			</div>
		</div>
	);
};

export default RecurringModal;
