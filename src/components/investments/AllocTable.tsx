import { Check } from "lucide-react";
import type React from "react";
import { fmtPct } from "../../services/formats";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import type { AllocRow } from "../../types/IFinance";

interface TermPlan {
	pct: number; // the term's share of the whole portfolio, cash included
	current: number;
	ideal: number; // that share in R$
	put: number; // how much of the cash goes into this term
}

interface AllocTableProps {
	title: string;
	subtitle: string;
	rows: AllocRow[];
	total: number;
	term?: TermPlan;
	tableKey: string;
	onTargetChange: (tableKey: string, label: string, val: number) => void;
}

const signed = (v: number) => `${v > 0 ? "+" : ""}${fmtBrl(v)}`;

const AllocTable: React.FC<AllocTableProps> = ({
	title,
	subtitle,
	rows,
	total,
	term,
	tableKey,
	onTargetChange,
}) => {
	const totalTarget = rows.reduce((s, r) => s + r.targetPct, 0);
	const state =
		totalTarget > 100 ? "over" : totalTarget === 100 ? "ok" : "under";
	const sum = (pick: (r: AllocRow) => number) =>
		rows.reduce((s, r) => s + pick(r), 0);

	const tone = (v: number) => (v > 0 ? "is-positive" : v < 0 ? "is-negative" : "");

	return (
		<section className="iv-card iv-alloc">
			<div className="iv-alloc-head">
				<div>
					<h2>{title}</h2>
					<p>{subtitle}</p>
				</div>
				<div className="iv-alloc-side">
					{term && (
						<span className="iv-term">
							Target {term.pct}% · <strong>{fmtBrl(term.ideal)}</strong> (
							{signed(term.ideal - term.current)}) · From cash{" "}
							<strong>{fmtBrl(term.put)}</strong>
						</span>
					)}
					<span className={`iv-badge is-${state}`}>
						{totalTarget}%{" "}
						{state === "ok" ? (
							<Check size={11} />
						) : state === "over" ? (
							"⚠"
						) : null}
					</span>
				</div>
			</div>

			<table className="iv-table">
				<thead>
					<tr>
						<th>Asset Allocation</th>
						<th>Current Value</th>
						<th>Target %</th>
						<th>Actual %</th>
						<th>Ideal Value</th>
						<th>Difference</th>
						<th>% Δ</th>
						<th>From Cash</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((r) => (
						<tr key={r.label}>
							<td className="iv-label">{r.label}</td>
							<td className={r.value > 0 ? "is-strong" : "is-zero"}>
								{fmtBrl(r.value)}
							</td>
							<td className="is-center">
								<input
									type="number"
									value={r.targetPct}
									min={0}
									max={100}
									step={1}
									onChange={(e) =>
										onTargetChange(tableKey, r.label, Number(e.target.value))
									}
								/>
							</td>
							<td className={r.actualPct > 0 ? "is-strong" : "is-zero"}>
								{fmtPct(r.actualPct)}
							</td>
							<td className={r.idealValue > 0 ? "is-strong" : "is-zero"}>
								{fmtBrl(r.idealValue)}
							</td>
							<td className={tone(r.diff)}>{signed(r.diff)}</td>
							<td className={tone(r.diffPct)}>
								{Number.isFinite(r.diffPct)
									? `${r.diffPct > 0 ? "+" : ""}${r.diffPct.toFixed(0)}%`
									: "—"}
							</td>
							<td className={r.put > 0 ? "is-positive" : "is-zero"}>
								{r.put > 0 ? fmtBrl(r.put) : "—"}
							</td>
						</tr>
					))}
					<tr className="iv-total">
						<td>Total</td>
						<td>{fmtBrl(total)}</td>
						<td className="is-center">{totalTarget}%</td>
						<td>100%</td>
						<td>{fmtBrl(sum((r) => r.idealValue))}</td>
						<td>{signed(sum((r) => r.diff))}</td>
						<td>-</td>
						<td>{fmtBrl(sum((r) => r.put))}</td>
					</tr>
				</tbody>
			</table>
		</section>
	);
};

export default AllocTable;
