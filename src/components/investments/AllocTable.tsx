import { Check } from "lucide-react";
import type React from "react";
import { fmtPct } from "../../services/formats";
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
	const state =
		totalTarget > 100 ? "over" : totalTarget === 100 ? "ok" : "under";

	const tone = (v: number) => (v > 0 ? "is-positive" : v < 0 ? "is-negative" : "");

	return (
		<section className="iv-card iv-alloc">
			<div className="iv-alloc-head">
				<div>
					<h2>{title}</h2>
					<p>{subtitle}</p>
				</div>
				<span className={`iv-badge is-${state}`}>
					{totalTarget}%{" "}
					{state === "ok" ? (
						<Check size={11} />
					) : state === "over" ? (
						"⚠"
					) : null}
				</span>
			</div>

			<table className={`iv-table${showDiff ? " has-diff" : ""}`}>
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
							{showDiff && (
								<>
									<td className={tone(r.diff)}>
										{r.diff > 0 ? "+" : ""}
										{fmtBrl(r.diff)}
									</td>
									<td className={tone(r.diffPct)}>
										{Number.isFinite(r.diffPct)
											? `${r.diffPct > 0 ? "+" : ""}${r.diffPct.toFixed(0)}%`
											: "—"}
									</td>
								</>
							)}
						</tr>
					))}
					<tr className="iv-total">
						<td>Total</td>
						<td>{fmtBrl(total)}</td>
						<td className="is-center">{totalTarget}%</td>
						<td>100%</td>
						<td>{fmtBrl(total)}</td>
						{showDiff && (
							<>
								<td>-</td>
								<td>-</td>
							</>
						)}
					</tr>
				</tbody>
			</table>
		</section>
	);
};

export default AllocTable;
