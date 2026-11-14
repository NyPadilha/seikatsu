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

	useEffect(() => {
		Promise.all([getAllTrades(), getAllPapers()]).then(([t, p]) => {
			setTrades(t);
			setPapers(p);
		});
	}, []);

	const rows = useMemo(
		() => computeTaxMonths(trades, papers),
		[trades, papers],
	);
	const latest = rows[0];

	return (
		<div className="tx-wrap">
			{rows.length === 0 ? (
				<div className="tx-empty">
					No sells in the trade log yet — tax only exists when something is
					sold.
				</div>
			) : (
				<>
					<div className="tx-cards">
						<div className="tx-card">
							<span>Loss to compensate — stocks / ETFs (15%)</span>
							<strong>{centsToBrl(latest.carry15)}</strong>
						</div>
						<div className="tx-card">
							<span>Loss to compensate — FIIs (20%)</span>
							<strong>{centsToBrl(latest.carry20)}</strong>
						</div>
						<div
							className={`tx-card${latest.due >= DARF_MINIMUM_CENTS ? " is-due" : ""}`}
						>
							<span>Latest month ({formatMonthLong(latest.month)})</span>
							<strong>
								{latest.due >= DARF_MINIMUM_CENTS
									? `DARF ${centsToBrl(latest.due)}`
									: "No DARF to pay"}
							</strong>
						</div>
					</div>

					<div className="tx-table-wrap">
						<table>
							<thead>
								<tr>
									<th>Month</th>
									<th>Stocks Sold</th>
									<th>Stocks P/L</th>
									<th>ETFs/BDRs P/L</th>
									<th>FIIs P/L</th>
									<th>IRRF Withheld</th>
									<th>Loss Carry 15%</th>
									<th>Loss Carry 20%</th>
									<th>Result</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((m) => (
									<tr key={m.month}>
										<td>{formatMonthLong(m.month)}</td>
										<td>
											{m.stockSales > 0 ? centsToBrl(m.stockSales) : "–"}
											{m.stockSales > 0 && m.stockExempt && " ✓"}
										</td>
										<td>{pl(m.stockPL)}</td>
										<td>{pl(m.etfPL)}</td>
										<td>{pl(m.fiiPL)}</td>
										<td>{m.irrf > 0 ? centsToBrl(m.irrf) : "–"}</td>
										<td>{m.carry15 > 0 ? centsToBrl(m.carry15) : "–"}</td>
										<td>{m.carry20 > 0 ? centsToBrl(m.carry20) : "–"}</td>
										<td>{status(m)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>

					<p className="tx-note">
						<Landmark size={11} /> A DARF (code 6015) is due by the last
						business day of the month after the sale. ✓ = stock sales under R$
						20.000 in the month, so that profit is exempt. Stocks, ETFs and
						BDRs share the 15% bucket; FIIs pay 20% with no exemption. Losses
						reduce the next taxable months; the broker's withheld IRRF is
						already subtracted. Estimates from the trade log — not tax advice.
					</p>
				</>
			)}
		</div>
	);
};

export default Taxes;
