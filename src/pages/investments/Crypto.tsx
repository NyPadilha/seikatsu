import { ArrowDownLeft, ArrowUpRight, RefreshCw } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import AddCryptoModal from "../../components/investments/AddCryptoModal";
import SellCryptoModal from "../../components/investments/SellCryptoModal";
import { getActiveAccounts } from "../../services/db/finance";
import { getAllCrypto } from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import { formatQty } from "../../services/investmentsHelper";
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
		<main id="crypto">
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

			{/* ── header ── */}
			<div className="crypto-header">
				<div className="crypto-header-left">
					<h1>Crypto</h1>
					<div className="crypto-totals">
						<div className="crypto-total-item">
							<span>Cost</span>
							<strong>{centsToBrl(totalCost)}</strong>
						</div>
						<div className="crypto-total-divider" />
						<div className="crypto-total-item">
							<span>Value</span>
							<strong>{centsToBrl(totalValue)}</strong>
						</div>
						{totalCost > 0 && (
							<>
								<div className="crypto-total-divider" />
								<div className="crypto-total-item">
									<span>Profit</span>
									<strong
										className={
											totalValue >= totalCost ? "positive" : "negative"
										}
									>
										{totalValue >= totalCost ? "+" : ""}
										{centsToBrl(totalValue - totalCost)} (
										{(((totalValue - totalCost) / totalCost) * 100).toFixed(2)}
										%)
									</strong>
								</div>
							</>
						)}
					</div>
				</div>
				<div className="crypto-header-actions">
					<button
						type="button"
						className="crypto-refresh-btn"
						onClick={handleRefresh}
						disabled={refreshing || assets.length === 0}
					>
						<RefreshCw size={13} className={refreshing ? "spinning" : ""} />
						{refreshing ? "Updating..." : "Refresh"}
					</button>
					<button
						type="button"
						className="crypto-add-btn"
						onClick={() => setShowAdd(true)}
					>
						+ Add
					</button>
				</div>
			</div>

			{/* ── cards ── */}
			<div className="crypto-grid">
				{assets.length === 0 && (
					<div className="crypto-empty">
						No crypto assets yet. Click Add to get started.
					</div>
				)}
				{assets.map((asset) => {
					const currentPrice = prices[asset.coingecko_id] ?? 0;
					const currentValue = Math.round(currentPrice * asset.quantity);
					const profit = currentValue - asset.total_paid_cents;
					const profitPct =
						asset.total_paid_cents > 0
							? ((profit / asset.total_paid_cents) * 100).toFixed(2)
							: "0.00";
					const isPositive = profit >= 0;
					const hasPrice = currentPrice > 0;

					return (
						<div
							key={asset.id}
							className={`crypto-card ${isPositive ? "positive" : "negative"}`}
						>
							<div className="crypto-card-top">
								<div className="crypto-card-identity">
									<span className="crypto-symbol">{asset.symbol}</span>
									<span className="crypto-coin">{asset.coin}</span>
								</div>
								<div className="crypto-card-right">
									{hasPrice ? (
										isPositive ? (
											<ArrowUpRight size={16} className="trend-icon positive" />
										) : (
											<ArrowDownLeft
												size={16}
												className="trend-icon negative"
											/>
										)
									) : null}
									<span className="crypto-exchange">{asset.exchange}</span>
								</div>
							</div>

							<div className="crypto-card-stats">
								<div className="crypto-stat">
									<span>Quantity</span>
									<strong>{formatQty(asset.quantity)}</strong>
								</div>
								<div className="crypto-stat">
									<span>Avg Price</span>
									<strong>{centsToBrl(asset.avg_price_cents)}</strong>
								</div>
								<div className="crypto-stat">
									<span>Current</span>
									<strong className={hasPrice ? "" : "no-price"}>
										{hasPrice ? centsToBrl(currentPrice) : "—"}
									</strong>
								</div>
							</div>

							<div className="crypto-card-values">
								<div className="crypto-value-row">
									<span>Cost</span>
									<strong>{centsToBrl(asset.total_paid_cents)}</strong>
								</div>
								<div className="crypto-value-row">
									<span>Value</span>
									<strong>{hasPrice ? centsToBrl(currentValue) : "—"}</strong>
								</div>
							</div>

							{hasPrice && (
								<div
									className={`crypto-profit ${isPositive ? "positive" : "negative"}`}
								>
									{isPositive ? (
										<ArrowUpRight size={11} />
									) : (
										<ArrowDownLeft size={11} />
									)}
									<span>
										{isPositive ? "+" : ""}
										{centsToBrl(profit)} ({profitPct}%)
									</span>
								</div>
							)}

							<button
								type="button"
								className="crypto-sell-btn"
								onClick={() => setSelling(asset)}
							>
								Sell
							</button>
						</div>
					);
				})}
			</div>
		</main>
	);
};

export default Crypto;
