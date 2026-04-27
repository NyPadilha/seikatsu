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
export const setBrapiToken = (t: string) => localStorage.setItem(BRAPI_TOKEN_KEY, t);

export const fetchPrices = async (tickers: string[]): Promise<Record<string, number>> => {
    if (tickers.length === 0) return {};
    const token = getBrapiToken();
    if (!token) return {};

    const map: Record<string, number> = {};

    for (const ticker of tickers) {
        try {
            const res = await fetch(
                `https://brapi.dev/api/quote/${ticker}`,
                { headers: { "Authorization": `Bearer ${token}` } }
            );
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
