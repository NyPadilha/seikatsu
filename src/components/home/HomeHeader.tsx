import type React from "react";
import { useNow } from "../../hooks/useNow";
import { centsToBrl } from "../../services/formats";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";

const dayOfYear = (d: Date) =>
	Math.round(
		(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) -
			Date.UTC(d.getFullYear(), 0, 0)) /
			86_400_000,
	);

const daysInYear = (year: number) =>
	year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;

interface HomeHeaderProps {
	income: number;
	expense: number;
}

const HomeHeader: React.FC<HomeHeaderProps> = ({ income, expense }) => {
	const theme = useTheme();
	const copy = themeCopy(theme);
	const now = useNow(60_000);

	const day = dayOfYear(now);
	const total = daysInYear(now.getFullYear());
	const balance = income - expense;

	return (
		<header className="hm-header">
			<div className="hm-brand">
				<div className="hm-logo">
					<img src={themeAsset(theme, "logo")} alt="" />
				</div>
				<div className="hm-brand-text">
					<div className="hm-brand-row">
						<h1>{copy.brand}</h1>
						<span className="hm-badge">{copy.badge(now.getFullYear())}</span>
					</div>
					<p className="hm-tagline">{copy.tagline}</p>
				</div>
			</div>

			<div className="hm-metrics">
				<div className="hm-year">
					<div className="hm-year-text">
						<span className="hm-meta">{copy.yearLabel}</span>
						<strong>{copy.yearValue(day, total)}</strong>
					</div>
					<div className="hm-year-bar">
						<div style={{ width: `${(day / total) * 100}%` }} />
					</div>
				</div>
				<div className="hm-money">
					<div>
						<span className="hm-meta">{copy.income}</span>
						<span className="hm-money-value is-income">
							{centsToBrl(income)}
						</span>
					</div>
					<div>
						<span className="hm-meta">{copy.expense}</span>
						<span className="hm-money-value is-expense">
							{centsToBrl(expense)}
						</span>
					</div>
					<div>
						<span className="hm-meta">{copy.balance}</span>
						<span
							className={`hm-money-value ${balance >= 0 ? "is-balance" : "is-expense"}`}
						>
							{centsToBrl(balance)}
						</span>
					</div>
				</div>
			</div>
		</header>
	);
};

export default HomeHeader;
