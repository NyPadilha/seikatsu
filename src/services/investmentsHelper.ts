import { invoke } from "@tauri-apps/api/core";
import type { AssetCategory, Paper } from "../types/IFinance";

export const CATEGORIES: AssetCategory[] = [
	"BR Stocks",
	"FIIs",
	"BDRs",
	"ETFs",
	"US Stocks",
];

// ─── price fetching ──────────────────────────────────────────────────────────

export const BRAPI_TOKEN_KEY = "brapi-token";

export const getBrapiToken = () => localStorage.getItem(BRAPI_TOKEN_KEY) ?? "";
export const setBrapiToken = (t: string) =>
	localStorage.setItem(BRAPI_TOKEN_KEY, t);

export const fetchPrices = async (
	tickers: string[],
): Promise<Record<string, number>> => {
	if (tickers.length === 0) return {};
	const token = getBrapiToken();
	if (!token) return {};

	const map: Record<string, number> = {};

	for (const ticker of tickers) {
		try {
			const res = await fetch(`https://brapi.dev/api/quote/${ticker}`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) continue;
			const data = await res.json();
			const item = data?.results?.[0];
			if (item?.regularMarketPrice) {
				map[item.symbol] = Math.round(item.regularMarketPrice * 100);
			}
		} catch {
			// skip failed tickers silently
		}
	}

	return map;
};

// ─── asset name → ticker matching ────────────────────────────────────────────

export const STRIP_SUFFIXES = [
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

export const cleanAssetName = (name: string): string => {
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

export const today = () => new Date().toISOString().split("T")[0];

export const daysUntil = (dateStr: string): number => {
	const target = new Date(dateStr + "T00:00:00");
	const now = new Date();
	now.setHours(0, 0, 0, 0);
	return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
};

export const formatDate = (dateStr: string) => {
	const [y, m, d] = dateStr.split("-");
	return `${d}/${m}/${y}`;
};

export const profitPct = (applied: number, net: number) =>
	applied > 0 ? (((net - applied) / applied) * 100).toFixed(2) : "0.00";

export const weekdaysBetween = (from: string, to: string): number => {
	const start = new Date(from + "T00:00:00");
	const end = new Date(to + "T00:00:00");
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
				console.log(rate)
        return rate;
    } catch {
        return null;
    }
};

export const calcNetValue = (
	appliedCents: number,
	rateStr: string,
	indexer: string,
	issuance: string,
	cdiAnnual: number,
): number => {
	const businessDays = weekdaysBetween(issuance, today());
	if (businessDays <= 0) return appliedCents;

	// Parse rate percentage from string, e.g. "100% CDI", "110%CDI", "12%", "IPCA+5%"
	const pctMatch = rateStr.match(/([\d.,]+)\s*%/);
	const pct = pctMatch
		? Number.parseFloat(pctMatch[1].replace(",", ".")) / 100
		: 1.0;

	let annualRate = cdiAnnual; // default to CDI

	if (indexer === "CDI" || indexer === "SELIC") {
		annualRate = cdiAnnual * pct;
	} else if (indexer === "Prefixado") {
		annualRate = pct;
	} else if (indexer === "IPCA+" || indexer === "IGPM+") {
		// approximate: use CDI as proxy since we don't have IPCA from API
		annualRate = cdiAnnual * 0.6 + pct; // rough approximation
	} else {
		annualRate = pct;
	}

	// Convert annual rate to daily compound: (1 + r)^(1/252) - 1
	const dailyRate = (1 + annualRate) ** (1 / 252) - 1;
	const gross = appliedCents * (1 + dailyRate) ** businessDays;
	const profit = gross - appliedCents;

	// Apply IR
	const ir = profit * irRate(businessDays);
	const net = gross - ir;

	return Math.round(net);
};

export const formatQty = (q: number) => {
	if (q >= 1) return q.toFixed(4);
	return q.toFixed(8);
};

//// overview

export const COLORS = [
	"#E8B931", "#3b82f6", "#ec4899", "#a855f7", "#f97316",
	"#008043", "#06b6d4", "#ef4444", "#84cc16", "#f59e0b",
	"#6366f1", "#14b8a6", "#fb923c", "#e879f9", "#4ade80",
];

export const TARGET_KEY = "investments-targets";

export const getTargets = (): Record<string, number> => {
	try { return JSON.parse(localStorage.getItem(TARGET_KEY) ?? "{}"); }
	catch { return {}; }
};
export const saveTargets = (t: Record<string, number>) =>
	localStorage.setItem(TARGET_KEY, JSON.stringify(t));

export const fmtPct = (v: number) => `${v.toFixed(2)}%`;