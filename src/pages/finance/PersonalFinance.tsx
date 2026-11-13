import {
	ArrowLeft,
	CalendarDays,
	Landmark,
	type LucideIcon,
	PersonStanding,
	PieChart,
	Receipt,
	Table2,
} from "lucide-react";
import type React from "react";
import { Link, useSearchParams } from "react-router-dom";
import Retire from "../investments/Retire";
import Accounts from "./Accounts";
import CashFlow from "./CashFlow";
import Daily from "./Daily";
import Debts from "./Debts";
import FinancialAssets from "./FinancialAssets";

const TABS: {
	key: string;
	label: string;
	Icon: LucideIcon;
	Page: React.FC;
}[] = [
	{ key: "accounts", label: "Accounts", Icon: Landmark, Page: Accounts },
	{ key: "daily", label: "Daily", Icon: CalendarDays, Page: Daily },
	{ key: "cashflow", label: "Cash Flow", Icon: Table2, Page: CashFlow },
	{
		key: "financial-assets",
		label: "Financial Assets",
		Icon: PieChart,
		Page: FinancialAssets,
	},
	{ key: "debts", label: "Debts", Icon: Receipt, Page: Debts },
	{
		key: "retire",
		label: "Retire Planner",
		Icon: PersonStanding,
		Page: Retire,
	},
];

const PersonalFinance: React.FC = () => {
	const [params, setParams] = useSearchParams();
	const active = TABS.find((t) => t.key === params.get("tab")) ?? TABS[0];

	return (
		<div id="personal-finance">
			<nav className="pf-tabs">
				<div className="pf-tabs-inner">
					<div className="pf-tab-list">
						{TABS.map(({ key, label, Icon }) => (
							<button
								key={key}
								type="button"
								className={key === active.key ? "is-active" : ""}
								onClick={() => setParams({ tab: key }, { replace: true })}
							>
								<Icon size={13} />
								{label}
							</button>
						))}
					</div>
					<Link to="/finance" className="pf-back">
						<ArrowLeft size={12} />
						Finance
					</Link>
				</div>
			</nav>
			<active.Page />
		</div>
	);
};

export default PersonalFinance;
