import type { MonthlyFlow } from "../types/IFinance";
import { centsToBrl } from "./formats";

export const INITIAL_KEY = "cashflow-initial";

export interface InitialValues {
	investments_cents: number;
	ibov: number;
	ifix: number;
}

export const getInitial = (): InitialValues => {
	try {
		return JSON.parse(localStorage.getItem(INITIAL_KEY) ?? "{}");
	} catch {
		return { investments_cents: 0, ibov: 0, ifix: 0 };
	}
};

export const setInitial = (v: InitialValues) =>
	localStorage.setItem(INITIAL_KEY, JSON.stringify(v));

export const prevMonth = (ym: string): string => {
	const [y, m] = ym.split("-").map(Number);
	const d = new Date(y, m - 2, 1);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const monthRange = (ym: string): [string, string] => {
	const [y, m] = ym.split("-").map(Number);
	const start = `${ym}-01`;
	const end = `${ym}-${new Date(y, m, 0).getDate().toString().padStart(2, "0")}`;
	return [start, end];
};

export const fmtPct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
export const fmtPctPlain = (v: number) => `${v.toFixed(2)}%`;
export const fmtBrl = (v: number) => centsToBrl(Math.round(v));
export const fmtBrlShort = (v: number) => {
	if (Math.abs(v) >= 100000) return `R$${(v / 100000).toFixed(0)}k`;
	return `R$${(v / 100).toFixed(0)}`;
};

export const toYYYYMM = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export const monthLabel = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return new Date(y, m - 1, 1).toLocaleDateString("pt-BR", {
		month: "short",
		year: "2-digit",
	});
};

export interface ComputedRow {
	flow: MonthlyFlow;
	invested_pct: number;
	profitability: number;
	accumulated_injection: number;
	value_generation: number;
	ibov_w_injection: number;
	ifix_w_injection: number;
	cdi_w_injection: number;
	real_profit: number;
	liquid_wallet: number;
}

export const computeRows = (
	flows: MonthlyFlow[],
	initial: InitialValues,
): ComputedRow[] => {
	const rows: ComputedRow[] = [];
	let accInj = initial.investments_cents ?? 0;

	for (let i = 0; i < flows.length; i++) {
		const f = flows[i];
		const prev = i === 0 ? null : flows[i - 1];
		const prevRow = i === 0 ? null : rows[i - 1];

		// profitability: (investments / prev_investments - 1) * 100
		const prevInv = prev?.investments_cents ?? initial.investments_cents ?? 0;
		const profitability =
			prevInv > 0 ? ((f.investments_cents - prevInv) / prevInv) * 100 : 0;

		accInj += f.invested_cents;

		const invested_pct =
			f.received_cents > 0 ? (f.invested_cents / f.received_cents) * 100 : 0;

		const value_generation = f.investments_cents - accInj;

		// IBOV w/ injection: prev * (ibov_this / ibov_prev) + invested
		const prevIbov = prev?.ibov ?? initial.ibov ?? f.ibov;
		const ibovReturn = prevIbov > 0 ? f.ibov / prevIbov - 1 : 0;
		const prevIbovInj =
			prevRow?.ibov_w_injection ?? initial.investments_cents ?? 0;
		const ibov_w_injection = prevIbovInj * (1 + ibovReturn) + f.invested_cents;

		// IFIX w/ injection: same pattern
		const prevIfix = prev?.ifix ?? initial.ifix ?? f.ifix;
		const ifixReturn = prevIfix > 0 ? f.ifix / prevIfix - 1 : 0;
		const prevIfixInj =
			prevRow?.ifix_w_injection ?? initial.investments_cents ?? 0;
		const ifix_w_injection = prevIfixInj * (1 + ifixReturn) + f.invested_cents;

		// CDI w/ injection: prev * (1 + cdi/100) + invested
		const prevCdiInj =
			prevRow?.cdi_w_injection ?? initial.investments_cents ?? 0;
		const cdi_w_injection = prevCdiInj * (1 + f.cdi / 100) + f.invested_cents;

		// Real profit: (1 + profitability/100) / (1 + ipca/100) - 1
		const real_profit =
			((1 + profitability / 100) / (1 + f.ipca / 100) - 1) * 100;

		// Liquid wallet: (1 + real_profit/100) * (prev_liquid + invested_this - invested_prev)
		const prevLiquid = prevRow?.liquid_wallet ?? initial.investments_cents ?? 0;
		const prevInvested = prev?.invested_cents ?? 0;
		const liquid_wallet =
			(1 + real_profit / 100) * (prevLiquid + f.invested_cents - prevInvested);

		rows.push({
			flow: f,
			invested_pct,
			profitability,
			accumulated_injection: accInj,
			value_generation,
			ibov_w_injection,
			ifix_w_injection,
			cdi_w_injection,
			real_profit,
			liquid_wallet,
		});
	}
	return rows;
};
