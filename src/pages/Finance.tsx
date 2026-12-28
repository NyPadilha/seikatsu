import {
	CalendarDays,
	Landmark,
	PieChart,
	Receipt,
	Table2,
	TrendingUp,
} from "lucide-react";
import type React from "react";
import SectionTabs, { type SectionTab } from "../components/SectionTabs";
import Accounts from "./finance/Accounts";
import Budget from "./finance/Budget";
import CashFlow from "./finance/CashFlow";
import Daily from "./finance/Daily";
import Debts from "./finance/Debts";

// day-to-day money first: logging opens straight on Daily
const TABS: SectionTab[] = [
	{ key: "daily", label: "Daily", Icon: CalendarDays, page: <Daily /> },
	{ key: "budget", label: "Budget", Icon: PieChart, page: <Budget /> },
	{ key: "cashflow", label: "Cash Flow", Icon: Table2, page: <CashFlow /> },
	{ key: "debts", label: "Debts", Icon: Receipt, page: <Debts /> },
	{ key: "accounts", label: "Accounts", Icon: Landmark, page: <Accounts /> },
];

const Finance: React.FC = () => (
	<SectionTabs
		tabs={TABS}
		other={{ to: "/investments", label: "Investments", Icon: TrendingUp }}
	/>
);

export default Finance;
