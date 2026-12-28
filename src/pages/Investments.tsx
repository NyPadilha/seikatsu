import {
	Banknote,
	Bitcoin,
	BookMarked,
	CalendarRange,
	Coins,
	DollarSign,
	List,
	PersonStanding,
	PieChart,
	Receipt,
	Scale,
	Wallet,
} from "lucide-react";
import type React from "react";
import SectionTabs, { type SectionTab } from "../components/SectionTabs";
import Assets from "./investments/Assets";
import FinancialAssets from "./investments/FinancialAssets";
import Portfolio from "./investments/Portfolio";
import Retire from "./investments/Retire";

// the plan first, then holdings, activity, the long view, and the registry
const TABS: SectionTab[] = [
	{ key: "portfolio", label: "Portfolio", Icon: PieChart, page: <Portfolio /> },
	{ key: "assets", label: "Assets", Icon: Wallet, page: <Assets view="assets" /> },
	{
		key: "fixed-income",
		label: "Fixed Income",
		Icon: Banknote,
		page: <Assets view="fixed-income" />,
	},
	{ key: "crypto", label: "Crypto", Icon: Bitcoin, page: <Assets view="crypto" /> },
	{ key: "trades", label: "Trades", Icon: List, page: <Assets view="trades" /> },
	{ key: "earnings", label: "Earnings", Icon: Coins, page: <Assets view="earnings" /> },
	{ key: "taxes", label: "Taxes", Icon: Receipt, page: <Assets view="taxes" /> },
	{
		key: "monthly",
		label: "Monthly Results",
		Icon: CalendarRange,
		page: <Assets view="cashflow" />,
	},
	{ key: "net-worth", label: "Net Worth", Icon: Scale, page: <FinancialAssets /> },
	{ key: "retire", label: "Retire", Icon: PersonStanding, page: <Retire /> },
	{ key: "papers", label: "Papers", Icon: BookMarked, page: <Assets view="papers" /> },
];

const Investments: React.FC = () => (
	<SectionTabs
		tabs={TABS}
		other={{ to: "/finance", label: "Finance", Icon: DollarSign }}
	/>
);

export default Investments;
