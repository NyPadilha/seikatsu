import type React from "react";
import { Route, Routes } from "react-router-dom";
import TitleBar from "./components/TitleBar";
import Animelist from "./pages/Animelist";
import Books from "./pages/Books";
import Finance from "./pages/Finance";
import Accounts from "./pages/finance/Accounts";
import Categories from "./pages/finance/Categories";
import Daily from "./pages/finance/Daily";
import Home from "./pages/Home";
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
				<Route path="/finance/accounts" element={<Accounts />} />
				<Route path="/finance/categories" element={<Categories />} />
				<Route path="/finance/daily" element={<Daily />} />
				{/* 
				<Route path="/financial-assets" element={<FinancialAssets />} />
				<Route path="/investments" element={<Investments />} />
				<Route path="/metas" element={<Metas />} />
				<Route path="/training" element={<Training />} />
				<Route path="/first-allocation" element={<FirstAllocation />} />
				<Route path="/monthly-cash-flow" element={<MonthlyCashFlow />} />
				<Route path="/assets" element={<Assets />} />
				<Route path="/trades" element={<Trades />} />
				<Route path="/paper-list" element={<PaperList />} />
				<Route path="/fixed-income" element={<FixedIncome />} />
				<Route path="/earnings" element={<Earnings />} /> */}
			</Routes>
		</main>
	);
};

export default App;
