import type React from "react";
import SectionTabs, { type SectionTab } from "../components/SectionTabs";
import Accounts from "./finance/Accounts";
import Budget from "./finance/Budget";
import CashFlow from "./finance/CashFlow";
import Daily from "./finance/Daily";
import Debts from "./finance/Debts";

// day-to-day money first: logging opens straight on Daily
const TABS: SectionTab[] = [
	{ key: "daily", label: "Daily", page: <Daily /> },
	{ key: "budget", label: "Budget", page: <Budget /> },
	{ key: "cashflow", label: "Cash flow", page: <CashFlow /> },
	{ key: "debts", label: "Debts", page: <Debts /> },
	{ key: "accounts", label: "Accounts", page: <Accounts /> },
];

const Finance: React.FC = () => (
	<SectionTabs
		section="finance"
		title="Finance"
		tabs={TABS}
		other={{ to: "/investments", label: "Investments", section: "investments" }}
	/>
);

export default Finance;
