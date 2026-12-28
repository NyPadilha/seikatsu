import { House } from "lucide-react";
import type React from "react";
import { useNow } from "../../hooks/useNow";
import { centsToBrl } from "../../services/formats";
import { COPY } from "../../services/copy";
import type { Book } from "../../types/IBooks";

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
	books: Book[];
}

const HomeHeader: React.FC<HomeHeaderProps> = ({ income, expense, books }) => {
	const copy = COPY;
	const now = useNow(60_000);

	const day = dayOfYear(now);
	const total = daysInYear(now.getFullYear());
	const balance = income - expense;
	const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
	// a magazine counts as half a book, like on the Books page
	const booksDone = books
		.filter((b) => b.read_date?.slice(0, 7) === ym)
		.reduce((s, b) => s + (b.type === "magazine" ? 0.5 : 1), 0);

	return (
		<header className="hm-header">
			<div className="hm-brand">
				<div className="hm-logo">
					<House size={20} />
				</div>
				<div className="hm-brand-text">
					<div className="hm-brand-row">
						<h1>{copy.brand}</h1>
					</div>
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
				<div className="hm-books">
					<span className="hm-meta">{copy.booksMonth}</span>
					<strong>{booksDone}</strong>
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
