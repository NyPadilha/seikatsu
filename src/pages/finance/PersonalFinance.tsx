import type React from "react";
import { useSearchParams } from "react-router-dom";
import Retire from "../investments/Retire";
import Accounts from "./Accounts";
import Daily from "./Daily";
import Debts from "./Debts";
import FinancialAssets from "./FinancialAssets";

const TABS = [
	{ key: "accounts", label: "Accounts", Page: Accounts },
	{ key: "daily", label: "Daily", Page: Daily },
	{ key: "financial-assets", label: "Financial Assets", Page: FinancialAssets },
	{ key: "debts", label: "Debts", Page: Debts },
	{ key: "retire", label: "Retire Planner", Page: Retire },
];

const PersonalFinance: React.FC = () => {
	const [params, setParams] = useSearchParams();
	const active = TABS.find((t) => t.key === params.get("tab")) ?? TABS[0];

	return (
		<div id="personal-finance">
			<div className="pf-nav">
				{TABS.map((t) => (
					<button
						key={t.key}
						type="button"
						className={t.key === active.key ? "active" : ""}
						onClick={() => setParams({ tab: t.key }, { replace: true })}
					>
						{t.label}
					</button>
				))}
			</div>
			<active.Page />
		</div>
	);
};

export default PersonalFinance;
