import { RefreshCw } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import AddCryptoModal from "../../components/investments/AddCryptoModal";
import SellCryptoModal from "../../components/investments/SellCryptoModal";
import { getActiveAccounts } from "../../services/db/finance";
import { getAllCrypto } from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import { formatQty, profitPct } from "../../services/investmentsHelper";
import type { Account, CryptoAsset } from "../../types/IFinance";

const fetchCryptoPrices = async (
	coinIds: string[],
): Promise<Record<string, number>> => {
	if (coinIds.length === 0) return {};
	const ids = coinIds.join(",");
	try {
		const res = await fetch(
			`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=brl`,
		);
		if (!res.ok) return {};
		const data = await res.json();
		const map: Record<string, number> = {};
		for (const [id, val] of Object.entries(data)) {
			const brl = (val as { brl: number }).brl;
			if (brl) map[id] = Math.round(brl * 100);
		}
		return map;
	} catch {
		return {};
	}
};

const Crypto: React.FC = () => {
	const [assets, setAssets] = useState<CryptoAsset[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [showAdd, setShowAdd] = useState(false);
	const [selling, setSelling] = useState<CryptoAsset | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const [loaded, setLoaded] = useState(false);

	const fetchAll = async () => {
		const [a, accs] = await Promise.all([getAllCrypto(), getActiveAccounts()]);
		setAssets(a);
		setAccounts(accs.filter((acc) => acc.type === "investment"));
	};

	const fetchPrices = async (cryptoList: CryptoAsset[]) => {
		if (cryptoList.length === 0) return;
		const ids = [
			...new Set(cryptoList.map((a) => a.coingecko_id).filter(Boolean)),
		];
		const map = await fetchCryptoPrices(ids);
		setPrices(map);
	};

	useEffect(() => {
		const init = async () => {
			const [a, accs] = await Promise.all([
				getAllCrypto(),
				getActiveAccounts(),
			]);
			setAssets(a);
			setAccounts(accs.filter((acc) => acc.type === "investment"));
			setLoaded(true);
			await fetchPrices(a);
		};
		init();
	}, []);

	const handleRefresh = async () => {
		setRefreshing(true);
		await fetchPrices(assets);
		setRefreshing(false);
	};

	const totalCost = useMemo(
		() => assets.reduce((s, a) => s + a.total_paid_cents, 0),
		[assets],
	);
	const totalValue = useMemo(
		() =>
			assets.reduce((s, a) => {
				const price = prices[a.coingecko_id] ?? 0;
				return s + Math.round(price * a.quantity);
			}, 0),
		[assets, prices],
	);

	return (
		<main id="crypto-v2" className="hd-page">
			{showAdd && (
				<AddCryptoModal
					accounts={accounts}
					onSave={async () => {
						await fetchAll();
						await handleRefresh();
					}}
					onClose={() => setShowAdd(false)}
				/>
			)}
			{selling && (
				<SellCryptoModal
					asset={selling}
					currentPriceCents={prices[selling.coingecko_id] ?? 0}
					accounts={accounts}
					onSave={fetchAll}
					onClose={() => setSelling(null)}
				/>
			)}

			{/* ── what the coins cost, and what they fetch ── */}
			<header className="iv-bar hd-head">
				<div className="hd-totals">
					<div>
						<span>Cost</span>
						<strong>{centsToBrl(totalCost)}</strong>
					</div>
					<div>
						<span>Value</span>
						<strong>{centsToBrl(totalValue)}</strong>
					</div>
					{totalCost > 0 && (
						<div className={totalValue >= totalCost ? "is-positive" : "is-negative"}>
							<span>Profit</span>
							<strong>
								{totalValue >= totalCost ? "+" : ""}
								{centsToBrl(totalValue - totalCost)}{" "}
								<small>{(((totalValue - totalCost) / totalCost) * 100).toFixed(2)}%</small>
							</strong>
						</div>
					)}
				</div>
				<div className="hd-actions">
					<button
						type="button"
						className="iv-btn"
						onClick={handleRefresh}
						disabled={refreshing || assets.length === 0}
					>
						<RefreshCw size={14} className={refreshing ? "is-spinning" : ""} />
						{refreshing ? "Updating…" : "Refresh prices"}
					</button>
					<button type="button" className="iv-btn is-primary" onClick={() => setShowAdd(true)}>
						+ Add
					</button>
				</div>
			</header>

			{!loaded && <div className="iv-empty">Reading the coins…</div>}
			{loaded && assets.length === 0 && <div className="iv-empty">No crypto yet. Add a coin to begin.</div>}

			<div className="hd-grid">
				{assets.map((asset) => {
					const currentPrice = prices[asset.coingecko_id] ?? 0;
					const currentValue = Math.round(currentPrice * asset.quantity);
					const profit = currentValue - asset.total_paid_cents;
					const isPositive = profit >= 0;
					const hasPrice = currentPrice > 0;

					return (
						<article
							key={asset.id}
							className={`iv-panel hd-card${hasPrice ? (isPositive ? " is-profit" : " is-loss") : ""}`}
						>
							<header className="hd-card-top">
								<div>
									<h3>{asset.symbol}</h3>
									<p>{asset.coin}</p>
								</div>
								<span className="hd-badge">{asset.exchange}</span>
							</header>

							<div className="hd-stats">
								<div>
									<span>Quantity</span>
									<strong>{formatQty(asset.quantity)}</strong>
								</div>
								<div>
									<span>Avg price</span>
									<strong>{centsToBrl(asset.avg_price_cents)}</strong>
								</div>
								<div>
									<span>Current</span>
									<strong>{hasPrice ? centsToBrl(currentPrice) : "—"}</strong>
								</div>
							</div>

							<div className="hd-rows">
								<div>
									<span>Cost</span>
									<b className="iv-leader" />
									<strong>{centsToBrl(asset.total_paid_cents)}</strong>
								</div>
								<div>
									<span>Value</span>
									<b className="iv-leader" />
									<strong>{hasPrice ? centsToBrl(currentValue) : "—"}</strong>
								</div>
							</div>

							<footer className="hd-foot">
								{hasPrice ? (
									<span className={isPositive ? "is-positive" : "is-negative"}>
										{isPositive ? "+" : ""}
										{centsToBrl(profit)} <small>{profitPct(asset.total_paid_cents, currentValue)}%</small>
									</span>
								) : (
									<span className="is-quiet">no price yet</span>
								)}
								<button type="button" className="hd-sell" onClick={() => setSelling(asset)}>
									Sell
								</button>
							</footer>
						</article>
					);
				})}
			</div>
		</main>
	);
};

export default Crypto;
