import { invoke } from "@tauri-apps/api/core";
import type { AssetCategory, Paper } from "../types/IFinance";
import { toDateStr } from "./dates";
import { getJsonSetting, getSetting, setSetting } from "./settings";

export const CATEGORIES: AssetCategory[] = [
	"BR Stocks",
	"FIIs",
	"BDRs",
	"ETFs",
	"US Stocks",
];

// ─── price fetching ──────────────────────────────────────────────────────────

export const getBrapiToken = () => getSetting("brapi_token") ?? "";
export const setBrapiToken = (t: string) => setSetting("brapi_token", t);

// Quotes are kept for 12 hours (in app_settings, so they outlive a restart):
// "live" only needs to be recent, and the brapi quota goes a lot further. Only
// tickers with no fresh quote are asked for, so a new asset gets one at once.
const PRICE_TTL_MS = 12 * 60 * 60 * 1000;

type PriceCache = Record<string, { cents: number; at: number }>;

export const fetchPrices = async (
	tickers: string[],
): Promise<Record<string, number>> => {
	const now = Date.now();
	const cache = getJsonSetting<PriceCache>("price_cache", {});
	const map: Record<string, number> = {};
	const missing: string[] = [];
	for (const ticker of new Set(tickers)) {
		const hit = cache[ticker];
		if (hit && now - hit.at < PRICE_TTL_MS) map[ticker] = hit.cents;
		else missing.push(ticker);
	}

	const token = getBrapiToken();
	if (missing.length === 0 || !token) return map;

	let fetched = false;
	for (const ticker of missing) {
		try {
			const res = await fetch(`https://brapi.dev/api/quote/${ticker}`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) continue;
			const data = await res.json();
			const item = data?.results?.[0];
			if (item?.regularMarketPrice) {
				const cents = Math.round(item.regularMarketPrice * 100);
				map[ticker] = cents;
				cache[ticker] = { cents, at: now };
				fetched = true;
			}
		} catch {
			// a failed ticker falls back to its average price
		}
	}

	if (fetched) {
		// expired quotes of tickers no longer held are dropped on the way
		const fresh = Object.fromEntries(
			Object.entries(cache).filter(([, q]) => now - q.at < PRICE_TTL_MS),
		);
		await setSetting("price_cache", JSON.stringify(fresh));
	}
	return map;
};

// ─── asset name → ticker matching ────────────────────────────────────────────

const STRIP_SUFFIXES = [
	" ON NM",
	" PN NM",
	" ON EDJ",
	" ON EJ",
	" ON ED",
	" ON DRN",
	" ON N2",
	" ON N1",
	" ON NM",
	" UNT N2",
	" CI",
	" DRI",
	" PN",
	" ON",
	" FII",
	" REIT",
	" ETF",
	" NM",
	" N2",
	" N1",
];

const cleanAssetName = (name: string): string => {
	let cleaned = name.toUpperCase().trim();
	for (const suffix of STRIP_SUFFIXES) {
		if (cleaned.endsWith(suffix)) {
			cleaned = cleaned.slice(0, -suffix.length).trim();
		}
	}
	return cleaned;
};

export const matchAssetToTicker = (
	assetName: string,
	papers: Paper[],
): string | null => {
	const cleaned = cleanAssetName(assetName);
	// exact name match
	const exact = papers.find(
		(p) => p.name.toUpperCase() === assetName.toUpperCase(),
	);
	if (exact) return exact.ticker;
	// name contains cleaned
	const contains = papers.find(
		(p) =>
			p.name.toUpperCase().includes(cleaned) ||
			cleaned.includes(p.name.toUpperCase()),
	);
	if (contains) return contains.ticker;
	// ticker starts with cleaned (e.g. "VALE" matches "VALE3")
	const tickerMatch = papers.find((p) =>
		p.ticker.startsWith(cleaned.replace(/\s/g, "")),
	);
	return tickerMatch?.ticker ?? null;
};

export const INDEXERS = [
	"CDI",
	"IPCA+",
	"Prefixado",
	"SELIC",
	"IGPM+",
	"Other",
];

export const daysUntil = (dateStr: string): number => {
	const target = new Date(`${dateStr}T00:00:00`);
	const now = new Date();
	now.setHours(0, 0, 0, 0);
	return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
};

export const formatDate = (d: string | null) => {
    if (!d) return "—";
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
};

export const profitPct = (applied: number, net: number) =>
	applied > 0 ? (((net - applied) / applied) * 100).toFixed(2) : "0.00";

export const weekdaysBetween = (from: string, to: string): number => {
	const start = new Date(`${from}T00:00:00`);
	const end = new Date(`${to}T00:00:00`);
	let count = 0;
	const cur = new Date(start);
	while (cur < end) {
		const day = cur.getDay();
		if (day !== 0 && day !== 6) count++;
		cur.setDate(cur.getDate() + 1);
	}
	return count;
};

// IR table for CDB/CDI (days held)
export const irRate = (days: number): number => {
	if (days <= 180) return 0.225;
	if (days <= 360) return 0.2;
	if (days <= 720) return 0.175;
	return 0.15;
};

export const fetchCdiRate = async (): Promise<number | null> => {
	try {
		const rate = await invoke<number>("fetch_cdi_rate");
		return rate / 100;
	} catch {
		return null;
	}
};

export const calcNetValue = (
	appliedCents: number,
	rateStr: string,
	indexer: string,
	issuance: string,
	cdiMonthly: number, // monthly rate as decimal e.g. 0.00879
): number => {
	const businessDays = weekdaysBetween(issuance, toDateStr());
	if (businessDays <= 0) return appliedCents;

	const pctMatch = rateStr.match(/([\d.,]+)\s*%/);
	const pct = pctMatch
		? Number.parseFloat(pctMatch[1].replace(",", ".")) / 100
		: 1.0;

	let monthlyRate = cdiMonthly;

	if (indexer === "CDI" || indexer === "SELIC") {
		monthlyRate = cdiMonthly * pct;
	} else if (indexer === "Prefixado") {
		// pct is annual prefixed rate, convert to monthly
		monthlyRate = (1 + pct) ** (1 / 12) - 1;
	} else if (indexer === "IPCA+" || indexer === "IGPM+") {
		monthlyRate = cdiMonthly * 0.6 + (1 + pct) ** (1 / 12) - 1;
	} else {
		monthlyRate = cdiMonthly * pct;
	}

	// monthly → daily
	const dailyRate = (1 + monthlyRate) ** (1 / 22) - 1;
	const gross = appliedCents * (1 + dailyRate) ** businessDays;
	const profit = gross - appliedCents;
	const ir = profit * irRate(businessDays);
	return Math.round(gross - ir);
};

export const formatQty = (q: number) => {
	if (q >= 1) return q.toFixed(4);
	return q.toFixed(8);
};

export const getTargets = (): Record<string, number> =>
	getJsonSetting("investment_targets", {});
export const saveTargets = (t: Record<string, number>) =>
	setSetting("investment_targets", JSON.stringify(t));
