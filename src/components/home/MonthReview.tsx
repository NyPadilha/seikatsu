import { CalendarCheck } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { getCategoryBudgets } from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import type { Book } from "../../types/IBooks";

interface MonthReviewProps {
	income: number;
	expense: number;
	books: Book[];
}

// small month-to-date scorecard for the home sidebar
const MonthReview: React.FC<MonthReviewProps> = ({
	income,
	expense,
	books,
}) => {
	const [budgetTotal, setBudgetTotal] = useState(0);

	useEffect(() => {
		getCategoryBudgets().then((b) =>
			setBudgetTotal(Object.values(b).reduce((s, v) => s + v, 0)),
		);
	}, []);

	const now = new Date();
	const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
	const finished = books
		.filter((b) => b.read_date?.slice(0, 7) === ym)
		.reduce((s, b) => s + (b.type === "magazine" ? 0.5 : 1), 0);
	const net = income - expense;
	const savingsRate = income > 0 ? Math.round((net / income) * 100) : null;
	const budgetUsed =
		budgetTotal > 0 ? Math.round((expense / budgetTotal) * 100) : null;

	const monthName = now.toLocaleDateString("en-US", { month: "long" });

	return (
		<section className="hm-card hm-review">
			<div className="hm-card-title">
				<CalendarCheck size={14} />
				<h2>{monthName} so far</h2>
			</div>
			<div className="hm-review-grid">
				<div>
					<span>Net saved</span>
					<strong className={net >= 0 ? "is-pos" : "is-neg"}>
						{centsToBrl(net)}
					</strong>
				</div>
				<div>
					<span>Savings rate</span>
					<strong>{savingsRate === null ? "—" : `${savingsRate}%`}</strong>
				</div>
				<div>
					<span>Budget used</span>
					<strong
						className={
							budgetUsed !== null && budgetUsed > 100 ? "is-neg" : undefined
						}
					>
						{budgetUsed === null ? "—" : `${budgetUsed}%`}
					</strong>
				</div>
				<div>
					<span>Books finished</span>
					<strong>{finished}</strong>
				</div>
			</div>
		</section>
	);
};

export default MonthReview;
