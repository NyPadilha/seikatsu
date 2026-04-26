import type React from "react";
import { Route, Routes } from "react-router-dom";
import TitleBar from "./components/TitleBar";
import Animelist from "./pages/Animelist";
import Books from "./pages/Books";
import Finance from "./pages/Finance";
import Accounts from "./pages/finance/Accounts";
import Categories from "./pages/finance/Categories";
import Daily from "./pages/finance/Daily";
import FinancialAssets from "./pages/finance/FinancialAssets";
import Investments from "./pages/finance/Investments";
import Assets from "./pages/finance/investments/Assets";
import Earnings from "./pages/finance/investments/Earnings";
import FixedIncome from "./pages/finance/investments/FixedIncome";
import MonthlyCashFlow from "./pages/finance/investments/MonthlyCashFlow";
import Home from "./pages/Home";
import Metas from "./pages/Metas";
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
				<Route path="/financial-assets" element={<FinancialAssets />} />
				<Route path="/investments" element={<Investments />} />
				<Route path="/monthly-cash-flow" element={<MonthlyCashFlow />} />
				<Route path="/assets" element={<Assets />} />
				<Route path="/fixed-income" element={<FixedIncome />} />
				<Route path="/earnings" element={<Earnings />} />
				<Route path="/metas" element={<Metas />} />
				<Route path="/training" element={<Trainings />} />
				<Route path="/travels" element={<Travels />} />
			</Routes>
		</main>
	);
};

export default App;
