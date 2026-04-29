import type React from "react";
import { fmtPct } from "../../services/investmentsHelper";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import type { AllocRow } from "../../types/IFinance";

interface AllocTableProps {
	title: string;
	subtitle: string;
	rows: AllocRow[];
	total: number;
	showDiff?: boolean;
	tableKey: string;
	onTargetChange: (tableKey: string, label: string, val: number) => void;
}

const AllocTable: React.FC<AllocTableProps> = ({
	title,
	subtitle,
	rows,
	total,
	showDiff = false,
	tableKey,
	onTargetChange,
}) => {
	const totalTarget = rows.reduce((s, r) => s + r.targetPct, 0);
	const over = totalTarget > 100;

	return (
		<div className="inv-alloc-card">
			<div className="inv-alloc-header">
				<div>
					<h2>{title}</h2>
					<span className="inv-alloc-sub">{subtitle}</span>
				</div>
				<span
					className={`inv-target-badge ${over ? "over" : totalTarget === 100 ? "ok" : "under"}`}
				>
					{totalTarget}% {over ? "⚠" : totalTarget === 100 ? "✓" : ""}
				</span>
			</div>
			<table className="inv-alloc-table">
				<thead>
					<tr>
						<th>Asset Allocation</th>
						<th>Current Value</th>
						<th>Target %</th>
						<th>Actual %</th>
						<th>Ideal Value</th>
						{showDiff && (
							<>
								<th>Difference</th>
								<th>% Δ</th>
							</>
						)}
					</tr>
				</thead>
				<tbody>
					{rows.map((r) => (
						<tr key={r.label}>
							<td className="inv-alloc-label">{r.label}</td>
							<td>{fmtBrl(r.value)}</td>
							<td>
								<input
									type="number"
									className="inv-target-input"
									value={r.targetPct}
									min={0}
									max={100}
									step={1}
									onChange={(e) =>
										onTargetChange(tableKey, r.label, Number(e.target.value))
									}
								/>
							</td>
							<td className="inv-actual-pct">{fmtPct(r.actualPct)}</td>
							<td>{fmtBrl(r.idealValue)}</td>
							{showDiff && (
								<>
									<td
										className={
											r.diff > 0 ? "positive" : r.diff < 0 ? "negative" : ""
										}
									>
										{r.diff > 0 ? "+" : ""}
										{fmtBrl(r.diff)}
									</td>
									<td
										className={
											r.diffPct > 0
												? "positive"
												: r.diffPct < 0
													? "negative"
													: ""
										}
									>
										{Number.isFinite(r.diffPct)
											? `${r.diffPct > 0 ? "+" : ""}${r.diffPct.toFixed(0)}%`
											: "—"}
									</td>
								</>
							)}
						</tr>
					))}
					<tr className="inv-total-row">
						<td>Total</td>
						<td>{fmtBrl(total)}</td>
						<td>{totalTarget}%</td>
						<td>100%</td>
						<td>{fmtBrl(total)}</td>
						{showDiff && (
							<>
								<td />
								<td />
							</>
						)}
					</tr>
				</tbody>
			</table>
		</div>
	);
};

export default AllocTable;
