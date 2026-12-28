import type React from "react";
import SectionTabs, { type SectionTab } from "../components/SectionTabs";
import Assets from "./investments/Assets";
import FinancialAssets from "./investments/FinancialAssets";
import Portfolio from "./investments/Portfolio";
import Retire from "./investments/Retire";

// the plan first, then holdings, activity, the long view, and the registry
const TABS: SectionTab[] = [
	{ key: "portfolio", label: "Portfolio", page: <Portfolio /> },
	{ key: "assets", label: "Assets", page: <Assets view="assets" /> },
	{ key: "fixed-income", label: "Fixed income", page: <Assets view="fixed-income" /> },
	{ key: "crypto", label: "Crypto", page: <Assets view="crypto" /> },
	{ key: "trades", label: "Trades", page: <Assets view="trades" /> },
	{ key: "earnings", label: "Earnings", page: <Assets view="earnings" /> },
	{ key: "taxes", label: "Taxes", page: <Assets view="taxes" /> },
	{ key: "monthly", label: "Monthly results", page: <Assets view="cashflow" /> },
	{ key: "net-worth", label: "Net worth", page: <FinancialAssets /> },
	{ key: "retire", label: "Retire", page: <Retire /> },
	{ key: "papers", label: "Papers", page: <Assets view="papers" /> },
];

const Investments: React.FC = () => (
	<SectionTabs
		section="investments"
		title="Investments"
		tabs={TABS}
		other={{ to: "/finance", label: "Finance", section: "finance" }}
	/>
);

export default Investments;
