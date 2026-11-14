// Swing-trade tax (IRPF) math over the trade log.
//
// Rules applied (common operations, not day trade):
// - BR stocks: profit is tax-free in months where TOTAL stock sales <= R$ 20.000;
//   above that, 15% on the profit.
// - ETFs / BDRs / US tickers: 15%, no exemption.
// - FIIs: 20%, no exemption.
// - Losses reduce profits of LATER months: stocks/ETFs/BDRs share one 15% bucket,
//   FIIs have their own 20% bucket.
// - The IRRF the broker withheld on sales ("dedo-duro") is deducted from the due tax.
// - A DARF under R$ 10,00 cannot be issued; the amount rolls into the next one.
//
// Simplifications (kept conservative, i.e. never underpaying):
// - Average cost includes buy fees; sale value is net of sell fees.
// - A stock LOSS in an exempt month is ignored instead of carried forward.
// - Crypto is not included (different rules, tracked elsewhere in the app).

import type { Paper, Trade } from "../types/IFinance";

export const STOCK_EXEMPTION_CENTS = 2_000_000; // R$ 20.000,00 sold per month
export const DARF_MINIMUM_CENTS = 1_000; // R$ 10,00

type Bucket = "stock" | "etf" | "fii";

export interface TaxMonth {
	month: string; // "YYYY-MM"
	stockSales: number; // gross BR-stock sale value
	stockExempt: boolean;
	stockPL: number;
	etfPL: number;
	fiiPL: number;
	irrf: number;
	carry15: number; // accumulated loss after this month (15% bucket)
	carry20: number;
	tax15: number;
	tax20: number;
	due: number; // tax minus IRRF, floored at 0
}

const bucketOf = (ticker: string, papers: Map<string, Paper>): Bucket => {
	const cat = papers.get(ticker)?.category;
	if (cat === "FIIs") return "fii";
	if (cat === "BR Stocks") return "stock";
	return "etf"; // ETFs, BDRs, US Stocks and anything unregistered: 15%, no exemption
};

export const computeTaxMonths = (
	trades: Trade[],
	paperList: Paper[],
): TaxMonth[] => {
	const papers = new Map(paperList.map((p) => [p.ticker, p]));
	const sorted = [...trades].sort((a, b) =>
		a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1,
	);

	// running average cost per ticker (buy fees included in the cost)
	const pos = new Map<string, { qty: number; cost: number }>();
	const months = new Map<
		string,
		Pick<TaxMonth, "stockSales" | "stockPL" | "etfPL" | "fiiPL" | "irrf">
	>();

	for (const t of sorted) {
		const p = pos.get(t.ticker) ?? { qty: 0, cost: 0 };
		if (t.quantity > 0) {
			p.qty += t.quantity;
			p.cost += t.total_cents + t.fees_cents;
			pos.set(t.ticker, p);
			continue;
		}

		// sell
		const qty = -t.quantity;
		const avgUnit = p.qty > 0 ? p.cost / p.qty : t.price_cents;
		const saleNet = t.total_cents - t.fees_cents;
		const realized = Math.round(saleNet - avgUnit * qty);
		p.cost = Math.max(0, p.cost - Math.round(avgUnit * qty));
		p.qty = Math.max(0, p.qty - qty);
		pos.set(t.ticker, p);

		const month = t.date.slice(0, 7);
		const m = months.get(month) ?? {
			stockSales: 0,
			stockPL: 0,
			etfPL: 0,
			fiiPL: 0,
			irrf: 0,
		};
		const bucket = bucketOf(t.ticker, papers);
		if (bucket === "stock") {
			m.stockSales += t.total_cents;
			m.stockPL += realized;
		} else if (bucket === "etf") {
			m.etfPL += realized;
		} else {
			m.fiiPL += realized;
		}
		m.irrf += t.irrf_cents;
		months.set(month, m);
	}

	// walk months in order carrying losses forward
	const out: TaxMonth[] = [];
	let carry15 = 0;
	let carry20 = 0;
	for (const month of [...months.keys()].sort()) {
		const m = months.get(month);
		if (!m) continue;
		const stockExempt = m.stockSales <= STOCK_EXEMPTION_CENTS;

		// 15% bucket: taxable stocks (when not exempt) + ETFs/BDRs
		const common = (stockExempt ? 0 : m.stockPL) + m.etfPL;
		let tax15 = 0;
		if (common < 0) {
			carry15 += -common;
		} else if (common > 0) {
			const offset = Math.min(carry15, common);
			carry15 -= offset;
			tax15 = Math.round((common - offset) * 0.15);
		}

		let tax20 = 0;
		if (m.fiiPL < 0) {
			carry20 += -m.fiiPL;
		} else if (m.fiiPL > 0) {
			const offset = Math.min(carry20, m.fiiPL);
			carry20 -= offset;
			tax20 = Math.round((m.fiiPL - offset) * 0.2);
		}

		const due = Math.max(0, tax15 + tax20 - m.irrf);
		out.push({
			month,
			...m,
			stockExempt,
			carry15,
			carry20,
			tax15,
			tax20,
			due,
		});
	}
	return out.reverse(); // newest first
};
