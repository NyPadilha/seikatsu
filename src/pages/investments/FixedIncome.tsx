import { RefreshCw } from "lucide-react";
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
	weekdaysBetween,
} from "../../services/investmentsHelper";
import type { Account, FixedIncomeAsset } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

const FixedIncome: React.FC = () => {
	const [assets, setAssets] = useState<FixedIncomeAsset[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [showBuy, setShowBuy] = useState(false);
	const [selling, setSelling] = useState<FixedIncomeAsset | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const [cdiRate, setCdiRate] = useState<number | null>(null);
	const [loaded, setLoaded] = useState(false);

	const fetchAll = async () => {
		const [a, accs] = await Promise.all([
			getAllFixedIncome(),
			getActiveAccounts(),
		]);
		setAssets(a);
		setAccounts(accs.filter((acc) => acc.type === "investment"));
		setLoaded(true);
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
			const irRateVal = irRate(weekdaysBetween(asset.issuance, toDateStr()));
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
			{showBuy && <BuyModal accounts={accounts} onSave={fetchAll} onClose={() => setShowBuy(false)} />}
			{selling && (
				<SellModal asset={selling} accounts={accounts} onSave={fetchAll} onClose={() => setSelling(null)} />
			)}

			{/* ── what is lent out, and what it has made ── */}
			<header className="iv-bar hd-head">
				<div className="hd-totals">
					<div>
						<span>Applied</span>
						<strong>{centsToBrl(totalApplied)}</strong>
					</div>
					<div>
						<span>Net value</span>
						<strong>{centsToBrl(totalNet)}</strong>
					</div>
					<div className={totalNet >= totalApplied ? "is-positive" : "is-negative"}>
						<span>Profit</span>
						<strong>
							{totalNet >= totalApplied ? "+" : ""}
							{centsToBrl(totalNet - totalApplied)} <small>{profitPct(totalApplied, totalNet)}%</small>
						</strong>
					</div>
				</div>
				<div className="hd-actions">
					<button
						type="button"
						className="iv-btn"
						onClick={handleRefreshAll}
						disabled={refreshing || assets.length === 0}
						title="Recalculate net values using the CDI rate"
					>
						<RefreshCw size={14} className={refreshing ? "is-spinning" : ""} />
						{refreshing ? "Updating…" : "Refresh values"}
					</button>
					<button type="button" className="iv-btn is-primary" onClick={() => setShowBuy(true)}>
						+ Buy
					</button>
				</div>
			</header>

			{!loaded && <div className="iv-empty">Reading the holdings…</div>}
			{loaded && assets.length === 0 && <div className="iv-empty">No fixed income yet. Buy one to begin.</div>}

			<div className="hd-grid">
				{assets.map((asset) => {
					const days = daysUntil(asset.maturity);
					const isMatured = days <= 0;
					const isSoon = days > 0 && days <= 30;
					const profit = asset.net_cents - asset.applied_cents;
					const pct = profitPct(asset.applied_cents, asset.net_cents);
					// how much of the term has run, issuance to maturity
					const term =
						(new Date(`${asset.maturity}T00:00:00`).getTime() - new Date(`${asset.issuance}T00:00:00`).getTime()) /
						86400000;
					const run = term > 0 ? Math.min(1, Math.max(0, 1 - days / term)) : 1;

					return (
						<article
							key={asset.id}
							className={`iv-panel hd-card${isMatured ? " is-matured" : isSoon ? " is-soon" : ""}`}
						>
							<header className="hd-card-top">
								<div>
									<h3 title={asset.name}>{asset.name}</h3>
									<p>
										{asset.broker}
										{asset.quantity > 1 && <em> × {asset.quantity}</em>}
										<span className="hd-chips">
											{asset.rate.includes(asset.indexer) ? asset.rate : `${asset.indexer} · ${asset.rate}`}
										</span>
									</p>
								</div>
								<span className="hd-badge">
									{isMatured ? "Matured" : isSoon ? `${days} days left` : `until ${formatDate(asset.maturity)}`}
								</span>
							</header>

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
									<strong>{centsToBrl(asset.net_cents)}</strong>
								</div>
							</div>

							<div className="hd-track" style={{ "--run": run } as React.CSSProperties}>
								<span className="hd-track-bar">
									<i />
									<b />
								</span>
								<span className="hd-track-dates">
									<span>{formatDate(asset.issuance)}</span>
									<em>{isMatured ? "the term has run" : `${Math.round(run * 100)}% of the term run`}</em>
									<span>{formatDate(asset.maturity)}</span>
								</span>
							</div>

							<footer className="hd-foot">
								<span className={profit >= 0 ? "is-positive" : "is-negative"}>
									{profit >= 0 ? "+" : ""}
									{centsToBrl(profit)} <small>{pct}%</small>
								</span>
								<button type="button" className="hd-sell" onClick={() => setSelling(asset)}>
									{isMatured ? "Redeem" : "Sell / redeem"}
								</button>
							</footer>
						</article>
					);
				})}
			</div>
		</main>
	);
};

export default FixedIncome;
