import type React from "react";
import { Route, Routes } from "react-router-dom";
import TitleBar from "./components/TitleBar";
import Animelist from "./pages/Animelist";
import Books from "./pages/Books";
import Finance from "./pages/Finance";
import Accounts from "./pages/finance/Accounts";
import Categories from "./pages/finance/Categories";
import Daily from "./pages/finance/Daily";
import Debts from "./pages/finance/Debts";
import FinancialAssets from "./pages/finance/FinancialAssets";
import Investments from "./pages/finance/Investments";
import Goals from "./pages/Goals";
import Health from "./pages/Health";
import Home from "./pages/Home";
import Assets from "./pages/investments/Assets";
import Crypto from "./pages/investments/Crypto";
import Earnings from "./pages/investments/Earnings";
import FirstAllocation from "./pages/investments/FirstAllocation";
import FixedIncome from "./pages/investments/FixedIncome";
import MonthlyCashFlow from "./pages/investments/MonthlyCashFlow";
import Retire from "./pages/investments/Retire";
import Trainings from "./pages/Trainings";
import Travels from "./pages/Travels";
import "./App.scss";

const App: React.FC = () => {
	return (
		<main>
			<TitleBar />
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/animelist" element={<Animelist />} />
				<Route path="/books" element={<Books />} />
				<Route path="/finance" element={<Finance />} />
				<Route path="/accounts" element={<Accounts />} />
				<Route path="/categories" element={<Categories />} />
				<Route path="/daily" element={<Daily />} />
				<Route path="/debts" element={<Debts />} />
				<Route path="/financial-assets" element={<FinancialAssets />} />
				<Route path="/investments" element={<Investments />} />
				<Route path="/monthly-cash-flow" element={<MonthlyCashFlow />} />
				<Route path="/assets" element={<Assets />} />
				<Route path="/fixed-income" element={<FixedIncome />} />
				<Route path="/earnings" element={<Earnings />} />
				<Route path="/crypto" element={<Crypto />} />
				<Route path="/retire" element={<Retire />} />
				<Route path="/first-allocation" element={<FirstAllocation />} />
				<Route path="/goals" element={<Goals />} />
				<Route path="/training" element={<Trainings />} />
				<Route path="/travels" element={<Travels />} />
				<Route path="/health" element={<Health />} />
			</Routes>
		</main>
	);
};

export default App;
