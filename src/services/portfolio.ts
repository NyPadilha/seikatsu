import { getActiveAccounts } from "./db/finance";
import { getAllAssets, getAllCrypto, getAllFixedIncome } from "./db/investments";
import { fetchPrices } from "./investmentsHelper";
import type {
	Account,
	AssetWithPaper,
	CryptoAsset,
	FixedIncomeAsset,
	Transfer,
} from "../types/IFinance";

// The money put into investments over some transfers: deposits into investment
// accounts minus withdrawals out of them. A move between two investment
// accounts is neither. Negative when more came out than went in.
export const netInvested = (transfers: Transfer[], accounts: Account[]): number => {
	const investment = new Set(
		accounts.filter((a) => a.type === "investment").map((a) => a.id),
	);
	return transfers.reduce((s, t) => {
		const into = investment.has(t.to_account_id);
		const out = investment.has(t.from_account_id);
		if (into && !out) return s + t.value_cents;
		if (out && !into) return s - t.value_cents;
		return s;
	}, 0);
};

// ETFs/papers whose sector is crypto (e.g. BTC ETFs) count as Crypto, not as their paper category
export const isCryptoAsset = (a: AssetWithPaper) =>
	(a.sector ?? "").toLowerCase().startsWith("crypto");

// the live price when brapi has one, else the average price paid
export const assetValue = (a: AssetWithPaper, prices: Record<string, number>) =>
	(prices[a.ticker] ?? a.avg_price_cents) * a.quantity;

export interface PortfolioTotals {
	fixed: number;
	variable: number;
	crypto: number;
	cash: number; // money waiting in the broker accounts
	total: number;
}

// The app's one portfolio value, shared by Portfolio, Monthly Results and
// the portfolio goal: live prices, plus the cash in the investment accounts.
export const portfolioTotals = (
	assets: AssetWithPaper[],
	fixedIncome: FixedIncomeAsset[],
	crypto: CryptoAsset[],
	accounts: Account[],
	prices: Record<string, number>,
): PortfolioTotals => {
	const variable = assets
		.filter((a) => !isCryptoAsset(a))
		.reduce((s, a) => s + assetValue(a, prices), 0);
	const fixed = fixedIncome.reduce((s, f) => s + f.net_cents, 0);
	const cryptoTotal =
		crypto.reduce((s, c) => s + c.total_paid_cents, 0) +
		assets
			.filter(isCryptoAsset)
			.reduce((s, a) => s + assetValue(a, prices), 0);
	const cash = accounts
		.filter((a) => a.type === "investment")
		.reduce((s, a) => s + Math.max(a.balance_cents, 0), 0);
	return {
		fixed,
		variable,
		crypto: cryptoTotal,
		cash,
		total: fixed + variable + cryptoTotal + cash,
	};
};

export const loadPortfolioTotals = async (): Promise<PortfolioTotals> => {
	const [assets, fixedIncome, crypto, accounts] = await Promise.all([
		getAllAssets(),
		getAllFixedIncome(),
		getAllCrypto(),
		getActiveAccounts(),
	]);
	const prices = await fetchPrices(assets.map((a) => a.ticker));
	return portfolioTotals(assets, fixedIncome, crypto, accounts, prices);
};
