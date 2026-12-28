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

// a share against its target: the share as a filled channel, the target a mark on it
const Gauge: React.FC<{ actual: number; target: number }> = ({ actual, target }) => (
	<span
		className="iv-gauge"
		style={
			{
				"--a": Math.min(actual, 100) / 100,
				"--t": Math.min(target, 100) / 100,
			} as React.CSSProperties
		}
	>
		<i />
		{target > 0 && <b />}
	</span>
);

const AllocTable: React.FC<AllocTableProps> = ({ title, subtitle, rows, total, term, tableKey, onTargetChange }) => {
	const totalTarget = rows.reduce((s, r) => s + r.targetPct, 0);
	const state = totalTarget > 100 ? "over" : totalTarget === 100 ? "ok" : "under";
	const sum = (pick: (r: AllocRow) => number) => rows.reduce((s, r) => s + pick(r), 0);

	const tone = (v: number) => (v > 0 ? "is-positive" : v < 0 ? "is-negative" : "is-zero");

	return (
		<section className="iv-panel iv-alloc">
			<header className="iv-alloc-head">
				<div className="iv-alloc-title">
					<h2 className="iv-heading">{title}</h2>
					<p>{subtitle}</p>
				</div>
				<div className="iv-alloc-side">
					{term && (
						<span className="iv-term">
							Target <strong>{term.pct}%</strong> · {fmtBrl(term.ideal)}{" "}
							<em className={tone(term.ideal - term.current)}>({signed(term.ideal - term.current)})</em> · from cash{" "}
							<strong>{fmtBrl(term.put)}</strong>
						</span>
					)}
					<span className={`iv-badge is-${state}`}>
						{totalTarget}% {state === "ok" ? <Check size={13} /> : state === "over" ? "⚠" : null}
					</span>
				</div>
			</header>

			<table className="iv-table">
				<thead>
					<tr>
						<th>Asset allocation</th>
						<th className="num">Current value</th>
						<th className="mid">Target %</th>
						<th className="num">Actual %</th>
						<th className="num">Ideal value</th>
						<th className="num">Difference</th>
						<th className="num">% Δ</th>
						<th className="num">From cash</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((r) => (
						<tr key={r.label} className={r.value > 0 || r.targetPct > 0 ? undefined : "is-idle"}>
							<td className="iv-label">{r.label}</td>
							<td className={`num${r.value > 0 ? " is-strong" : " is-zero"}`}>{fmtBrl(r.value)}</td>
							<td className="mid">
								<input
									type="number"
									value={r.targetPct}
									min={0}
									max={100}
									step={1}
									aria-label={`${r.label} target %`}
									onChange={(e) => onTargetChange(tableKey, r.label, Number(e.target.value))}
								/>
							</td>
							<td className={`num iv-share${r.actualPct > 0 ? "" : " is-zero"}`}>
								<Gauge actual={r.actualPct} target={r.targetPct} />
								{fmtPct(r.actualPct)}
							</td>
							<td className={`num${r.idealValue > 0 ? " is-strong" : " is-zero"}`}>{fmtBrl(r.idealValue)}</td>
							<td className={`num ${tone(r.diff)}`}>{signed(r.diff)}</td>
							<td className={`num ${tone(r.diffPct)}`}>
								{Number.isFinite(r.diffPct) ? `${r.diffPct > 0 ? "+" : ""}${r.diffPct.toFixed(0)}%` : "—"}
							</td>
							<td className={`num${r.put > 0 ? " is-positive" : " is-zero"}`}>{r.put > 0 ? fmtBrl(r.put) : "—"}</td>
						</tr>
					))}
				</tbody>
				<tfoot>
					<tr>
						<td>Total</td>
						<td className="num">{fmtBrl(total)}</td>
						<td className="mid">{totalTarget}%</td>
						<td className="num">100%</td>
						<td className="num">{fmtBrl(sum((r) => r.idealValue))}</td>
						<td className="num">{signed(sum((r) => r.diff))}</td>
						<td className="num">—</td>
						<td className="num">{fmtBrl(sum((r) => r.put))}</td>
					</tr>
				</tfoot>
			</table>
		</section>
	);
};

export default AllocTable;
