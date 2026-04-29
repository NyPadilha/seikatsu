import type React from "react";
import { centsToBrl } from "../services/formats";

interface SummaryStripProps {
	income: number;
	expense: number;
}

const SummaryStrip: React.FC<SummaryStripProps> = ({ income, expense }) => {
	const balance = income - expense;
	return (
		<div className="summary-strip">
			<div className="summary-item">
				<span>Income</span>
				<strong className="positive">{centsToBrl(income)}</strong>
			</div>
			<div className="summary-divider" />
			<div className="summary-item">
				<span>Expenses</span>
				<strong className="negative">{centsToBrl(expense)}</strong>
			</div>
			<div className="summary-divider" />
			<div className="summary-item">
				<span>Balance</span>
				<strong className={balance >= 0 ? "positive" : "negative"}>
					{centsToBrl(balance)}
				</strong>
			</div>
		</div>
	);
};

export default SummaryStrip;
