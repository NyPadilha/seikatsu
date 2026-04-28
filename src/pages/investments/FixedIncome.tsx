import { Calendar, RefreshCw, TrendingUp } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import BuyModal from "../../components/investments/BuyModal";
import SellModal from "../../components/investments/SellModal";
import { getActiveAccounts } from "../../services/db/finance";
import {
	getAllFixedIncome,
	updateFixedIncome,
} from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import {
	calcNetValue,
	daysUntil,
	fetchCdiRate,
	formatDate,
	irRate,
	profitPct,
	today,
	weekdaysBetween,
} from "../../services/investmentsHelper";
import type { Account, FixedIncomeAsset } from "../../types/IFinance";

const FixedIncome: React.FC = () => {
	const [assets, setAssets] = useState<FixedIncomeAsset[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [showBuy, setShowBuy] = useState(false);
	const [selling, setSelling] = useState<FixedIncomeAsset | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const [cdiRate, setCdiRate] = useState<number | null>(null);

	const fetchAll = async () => {
		const [a, accs] = await Promise.all([
			getAllFixedIncome(),
			getActiveAccounts(),
		]);
		setAssets(a);
		setAccounts(accs.filter((acc) => acc.type === "investment"));
	};

	useEffect(() => {
		fetchAll();
	}, []);

	const handleRefreshAll = async () => {
		setRefreshing(true);
		let cdi = cdiRate;
		if (!cdi) {
			cdi = await fetchCdiRate();
			if (cdi) setCdiRate(cdi);
		}
		if (!cdi) {
			setRefreshing(false);
			return;
		}
		// Update each asset's net value
		for (const asset of assets) {
			const perUnitApplied = Math.round(asset.applied_cents / asset.quantity);
			const newNetPerUnit = calcNetValue(
				perUnitApplied,
				asset.rate,
				asset.indexer,
				asset.issuance,
				cdi,
			);
			const newNet = newNetPerUnit * asset.quantity;
			const irRateVal = irRate(weekdaysBetween(asset.issuance, today()));
			const newGrossPerUnit = Math.round(
				(newNetPerUnit - perUnitApplied * irRateVal) / (1 - irRateVal),
			);
			const newGross = newGrossPerUnit * asset.quantity;
			console.log("CDI annual rate:", cdi);
			await updateFixedIncome(asset.id, {
				gross_cents: newGross,
				net_cents: newNet,
			});
		}
		await fetchAll();
		setRefreshing(false);
	};

	const totalApplied = useMemo(
		() => assets.reduce((s, a) => s + a.applied_cents, 0),
		[assets],
	);
	const totalNet = useMemo(
		() => assets.reduce((s, a) => s + a.net_cents, 0),
		[assets],
	);

	return (
		<main id="fixed-income">
			{showBuy && (
				<BuyModal
					accounts={accounts}
					onSave={fetchAll}
					onClose={() => setShowBuy(false)}
				/>
			)}
			{selling && (
				<SellModal
					asset={selling}
					accounts={accounts}
					onSave={fetchAll}
					onClose={() => setSelling(null)}
				/>
			)}

			{/* ── header ── */}
			<div className="fi-header">
				<div className="fi-header-left">
					<h1>Fixed Income</h1>
					<div className="fi-totals">
						<div className="fi-total-item">
							<span>Applied</span>
							<strong>{centsToBrl(totalApplied)}</strong>
						</div>
						<div className="fi-total-divider" />
						<div className="fi-total-item">
							<span>Net Value</span>
							<strong className="positive">{centsToBrl(totalNet)}</strong>
						</div>
						<div className="fi-total-divider" />
						<div className="fi-total-item">
							<span>Profit</span>
							<strong className="positive">
								+{centsToBrl(totalNet - totalApplied)} (
								{profitPct(totalApplied, totalNet)}%)
							</strong>
						</div>
					</div>
				</div>
				<div className="fi-header-actions">
					<button
						type="button"
						className="fi-refresh-btn"
						onClick={handleRefreshAll}
						disabled={refreshing || assets.length === 0}
						title="Recalculate net values using CDI rate"
					>
						<RefreshCw size={13} className={refreshing ? "spinning" : ""} />
						{refreshing ? "Updating..." : "Refresh Values"}
					</button>
					<button
						type="button"
						className="fi-buy-btn"
						onClick={() => setShowBuy(true)}
					>
						+ Buy
					</button>
				</div>
			</div>

			{/* ── cards ── */}
			<div className="fi-grid">
				{assets.length === 0 && (
					<div className="fi-empty">
						No fixed income assets yet. Click Buy to add one.
					</div>
				)}
				{assets.map((asset) => {
					const days = daysUntil(asset.maturity);
					const isMatured = days <= 0;
					const isSoon = days > 0 && days <= 30;
					const profit = asset.net_cents - asset.applied_cents;
					const pct = profitPct(asset.applied_cents, asset.net_cents);

					return (
						<div
							key={asset.id}
							className={`fi-card ${isMatured ? "matured" : isSoon ? "soon" : ""}`}
						>
							<div className="fi-card-header">
								<div className="fi-card-title">
									<span className="fi-card-name">{asset.name}</span>
									<div className="fi-card-meta">
										<span className="fi-card-broker">{asset.broker}</span>
										{asset.quantity > 1 && (
											<span className="fi-card-qty">×{asset.quantity}</span>
										)}
									</div>
								</div>
								<span
									className={`fi-maturity-badge ${isMatured ? "matured" : isSoon ? "soon" : ""}`}
								>
									{isMatured
										? "Matured"
										: isSoon
											? `${days}d left`
											: formatDate(asset.maturity)}
								</span>
							</div>

							<div className="fi-rate-row">
								<span className="fi-indexer">{asset.indexer}</span>
								<span className="fi-rate">{asset.rate}</span>
							</div>

							<div className="fi-card-values">
								<div className="fi-value-item">
									<span>Applied</span>
									<strong>{centsToBrl(asset.applied_cents)}</strong>
								</div>
								<div className="fi-value-item">
									<span>Gross</span>
									<strong>{centsToBrl(asset.gross_cents)}</strong>
								</div>
								<div className="fi-value-item">
									<span>Net</span>
									<strong className="positive">
										{centsToBrl(asset.net_cents)}
									</strong>
								</div>
							</div>

							<div className="fi-card-footer">
								<div className="fi-profit">
									<TrendingUp size={12} />
									<span className="positive">
										+{centsToBrl(profit)} ({pct}%)
									</span>
								</div>
								<div className="fi-card-dates">
									<Calendar size={11} />
									<span>
										{formatDate(asset.issuance)} → {formatDate(asset.maturity)}
									</span>
								</div>
							</div>

							<button
								type="button"
								className={`fi-sell-btn ${isMatured ? "matured" : ""}`}
								onClick={() => setSelling(asset)}
							>
								{isMatured ? "Redeem" : "Sell / Redeem"}
							</button>
						</div>
					);
				})}
			</div>
		</main>
	);
};

export default FixedIncome;
