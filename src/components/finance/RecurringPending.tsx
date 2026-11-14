import { Repeat } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	createTransaction,
	logRecurringMonth,
} from "../../services/db/finance";
import type { RecurringRuleWithDetails } from "../../types/IFinance";

const daysIn = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return new Date(y, m, 0).getDate();
};

interface RowProps {
	rule: RecurringRuleWithDetails;
	month: string;
	onChange: () => void;
}

const Row: React.FC<RowProps> = ({ rule, month, onChange }) => {
	const defaultDate = `${month}-${String(
		Math.min(rule.day_of_month, daysIn(month)),
	).padStart(2, "0")}`;
	const [date, setDate] = useState(defaultDate);
	const [value, setValue] = useState((rule.value_cents / 100).toFixed(2));

	const add = async () => {
		const cents = Math.round(Number(value.replace(",", ".")) * 100);
		if (!cents) return;
		const tx = await createTransaction({
			date,
			value_cents: cents,
			type: rule.type,
			category_id: rule.category_id,
			obs: rule.obs ?? null,
			account_id: rule.account_id,
			fixed: 1,
		});
		await logRecurringMonth(rule.id, month, tx.id);
		onChange();
	};

	const skip = async () => {
		await logRecurringMonth(rule.id, month, null);
		onChange();
	};

	return (
		<div className="dy-pending-row">
			<span className="dy-pending-name">
				{rule.category_name}
				<em>
					{rule.obs ? `${rule.obs} · ` : ""}
					{rule.account_name}
				</em>
			</span>
			<input
				type="date"
				value={date}
				onChange={(e) => setDate(e.target.value)}
			/>
			<input
				type="number"
				step="0.01"
				value={value}
				onChange={(e) => setValue(e.target.value)}
			/>
			<button
				type="button"
				className="is-add"
				onClick={add}
				title={`Add this ${rule.type} to the ledger`}
			>
				Add
			</button>
			<button
				type="button"
				className="is-skip"
				onClick={skip}
				title="Nothing this month"
			>
				Skip
			</button>
		</div>
	);
};

interface RecurringPendingProps {
	month: string;
	rules: RecurringRuleWithDetails[];
	logged: Set<number>;
	onChange: () => void;
}

// the month's recurring bills / income that were not confirmed or skipped yet
const RecurringPending: React.FC<RecurringPendingProps> = ({
	month,
	rules,
	logged,
	onChange,
}) => {
	const pending = rules.filter(
		(r) =>
			r.active === 1 &&
			r.start_month <= month &&
			(!r.end_month || r.end_month >= month) &&
			!logged.has(r.id),
	);
	if (pending.length === 0) return null;

	return (
		<section className="dy-card dy-pending">
			<div className="dy-pending-head">
				<Repeat size={12} />
				Recurring — confirm for this month ({pending.length})
			</div>
			{pending.map((rule) => (
				<Row
					key={`${rule.id}-${month}`}
					rule={rule}
					month={month}
					onChange={onChange}
				/>
			))}
		</section>
	);
};

export default RecurringPending;
