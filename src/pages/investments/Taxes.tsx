import { Landmark } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { getAllPapers, getAllTrades } from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import {
	computeTaxMonths,
	DARF_MINIMUM_CENTS,
	type TaxMonth,
} from "../../services/taxHelper";
import type { Paper, Trade } from "../../types/IFinance";
import { formatMonthLong } from "../../services/dates";

const pl = (v: number) =>
	v === 0 ? (
		<span>–</span>
	) : (
		<span className={v > 0 ? "is-pos" : "is-neg"}>
			{v > 0 ? "+" : ""}
			{centsToBrl(v)}
		</span>
	);

const status = (m: TaxMonth) => {
	if (m.due >= DARF_MINIMUM_CENTS)
		return <span className="tx-status is-due">DARF {centsToBrl(m.due)}</span>;
	if (m.due > 0)
		return (
			<span className="tx-status is-none">
				{centsToBrl(m.due)} — under the R$ 10 minimum, rolls over
			</span>
		);
	if (m.stockExempt && m.stockPL > 0)
		return <span className="tx-status is-exempt">Exempt</span>;
	if (m.stockPL + m.etfPL + m.fiiPL < 0)
		return <span className="tx-status is-none">Loss carried forward</span>;
	return <span className="tx-status is-none">Nothing to pay</span>;
};

// IRRF / DARF view: what selling cost you in tax, month by month
const Taxes: React.FC = () => {
	const [trades, setTrades] = useState<Trade[]>([]);
	const [papers, setPapers] = useState<Paper[]>([]);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		Promise.all([getAllTrades(), getAllPapers()]).then(([t, p]) => {
			setTrades(t);
			setPapers(p);
			setLoaded(true);
		});
	}, []);

	const rows = useMemo(
		() => computeTaxMonths(trades, papers),
		[trades, papers],
	);
	const latest = rows[0];

	return (
		<div className="tx-wrap">
			{!loaded ? (
				<div className="iv-empty">Reading the trade log…</div>
			) : rows.length === 0 ? (
				<div className="iv-empty">No sells in the trade log yet — tax only exists when something is sold.</div>
			) : (
				<>
					<aside className="tx-side">
						<div className="iv-panel tx-tablet">
							<span>Loss carried · 15%</span>
							<em>stocks, ETFs and BDRs</em>
							<strong className={latest.carry15 > 0 ? "is-negative" : undefined}>{centsToBrl(latest.carry15)}</strong>
						</div>
						<div className="iv-panel tx-tablet">
							<span>Loss carried · 20%</span>
							<em>FIIs</em>
							<strong className={latest.carry20 > 0 ? "is-negative" : undefined}>{centsToBrl(latest.carry20)}</strong>
						</div>
						<div className={`iv-panel tx-tablet${latest.due >= DARF_MINIMUM_CENTS ? " is-due" : ""}`}>
							<span>{formatMonthLong(latest.month)}</span>
							<em>the latest month with a sale</em>
							<strong>
								{latest.due >= DARF_MINIMUM_CENTS ? `DARF ${centsToBrl(latest.due)}` : "No DARF to pay"}
							</strong>
						</div>
						<p className="tx-note">
							<Landmark size={14} /> A DARF (code 6015) is due by the last business day of the month after
							the sale. ✓ marks stock sales under R$ 20.000 in the month, so that profit is exempt. Stocks,
							ETFs and BDRs share the 15% bucket; FIIs pay 20% with no exemption. Losses reduce the next
							taxable months; the broker's withheld IRRF is already subtracted. Estimates from the trade log
							— not tax advice.
						</p>
					</aside>

					<section className="iv-panel tx-ledger">
						<h2 className="iv-heading">Month by month</h2>
						<table className="iv-table">
							<thead>
								<tr>
									<th>Month</th>
									<th className="num">Stocks sold</th>
									<th className="num">Stocks P/L</th>
									<th className="num">ETFs / BDRs P/L</th>
									<th className="num">FIIs P/L</th>
									<th className="num">IRRF withheld</th>
									<th className="num">Loss carry 15%</th>
									<th className="num">Loss carry 20%</th>
									<th className="num">Result</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((m) => (
									<tr key={m.month}>
										<td className="iv-label">{formatMonthLong(m.month)}</td>
										<td className="num">
											{m.stockSales > 0 ? centsToBrl(m.stockSales) : "–"}
											{m.stockSales > 0 && m.stockExempt && " ✓"}
										</td>
										<td className="num">{pl(m.stockPL)}</td>
										<td className="num">{pl(m.etfPL)}</td>
										<td className="num">{pl(m.fiiPL)}</td>
										<td className="num is-quiet">{m.irrf > 0 ? centsToBrl(m.irrf) : "–"}</td>
										<td className="num is-quiet">{m.carry15 > 0 ? centsToBrl(m.carry15) : "–"}</td>
										<td className="num is-quiet">{m.carry20 > 0 ? centsToBrl(m.carry20) : "–"}</td>
										<td className="num">{status(m)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</section>
				</>
			)}
		</div>
	);
};

export default Taxes;
