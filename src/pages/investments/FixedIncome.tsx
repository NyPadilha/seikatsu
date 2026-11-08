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
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { Account, FixedIncomeAsset } from "../../types/IFinance";

const FixedIncome: React.FC = () => {
	const theme = useTheme();
	const copy = { tag: themeCopy(theme).holdings.fixedTag };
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
		<main id="fixed-income-v2" className="hd-page">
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
			<div className="hd-head">
				<div className="hd-title">
					<h1>Fixed Income</h1>
					<span className="hd-tag">{copy.tag}</span>
					<div className="hd-totals">
						<div>
							<span>Applied</span>
							<strong>{centsToBrl(totalApplied)}</strong>
						</div>
						<div>
							<span>Net Value</span>
							<strong className="is-up">{centsToBrl(totalNet)}</strong>
						</div>
						<div>
							<span>Profit</span>
							<strong className="is-up">
								+{centsToBrl(totalNet - totalApplied)}{" "}
								<small>({profitPct(totalApplied, totalNet)}%)</small>
							</strong>
						</div>
					</div>
				</div>
				<div className="hd-actions">
					<button
						type="button"
						onClick={handleRefreshAll}
						disabled={refreshing || assets.length === 0}
						title="Recalculate net values using CDI rate"
					>
						<RefreshCw size={13} className={refreshing ? "is-spinning" : ""} />
						{refreshing ? "Updating..." : "Refresh Values"}
					</button>
					<button
						type="button"
						className="is-buy"
						onClick={() => setShowBuy(true)}
					>
						+ Buy
					</button>
				</div>
			</div>

			{/* ── cards ── */}
			<div className="hd-grid">
				{assets.length === 0 && (
					<div className="hd-empty">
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
						<article
							key={asset.id}
							className={`hd-card${isMatured ? " is-matured" : isSoon ? " is-soon" : ""}`}
						>
							<div className="hd-card-top">
								<div>
									<h3 title={asset.name}>{asset.name}</h3>
									<p>
										<span>{asset.broker}</span>
										{asset.quantity > 1 && <em>×{asset.quantity}</em>}
									</p>
								</div>
								<span className="hd-badge">
									{isMatured
										? "Matured"
										: isSoon
											? `${days}d left`
											: formatDate(asset.maturity)}
								</span>
							</div>

							<div className="hd-chips">
								<span>{asset.indexer}</span>
								<span>{asset.rate}</span>
							</div>

							<div className="hd-stats">
								<div>
									<span>Applied</span>
									<strong>{centsToBrl(asset.applied_cents)}</strong>
								</div>
								<div>
									<span>Gross</span>
									<strong>{centsToBrl(asset.gross_cents)}</strong>
								</div>
								<div>
									<span>Net</span>
									<strong className="is-up">{centsToBrl(asset.net_cents)}</strong>
								</div>
							</div>

							<div className="hd-foot">
								<span className="is-up">
									<TrendingUp size={12} />+{centsToBrl(profit)} ({pct}%)
								</span>
								<span className="hd-dates">
									<Calendar size={11} />
									{formatDate(asset.issuance)} → {formatDate(asset.maturity)}
								</span>
							</div>

							<button
								type="button"
								className="hd-sell"
								onClick={() => setSelling(asset)}
							>
								{isMatured ? "Redeem" : "Sell / Redeem"}
							</button>
						</article>
					);
				})}
			</div>
		</main>
	);
};

export default FixedIncome;
