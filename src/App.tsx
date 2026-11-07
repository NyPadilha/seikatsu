import type React from "react";
import { Route, Routes } from "react-router-dom";
import TitleBar from "./components/TitleBar";
import Animelist from "./pages/Animelist";
import Books from "./pages/Books";
import Finance from "./pages/Finance";
import Categories from "./pages/finance/Categories";
import Investments from "./pages/finance/Investments";
import PersonalFinance from "./pages/finance/PersonalFinance";
import Goals from "./pages/Goals";
import Health from "./pages/Health";
import Home from "./pages/Home";
import Assets from "./pages/investments/Assets";
import Earnings from "./pages/investments/Earnings";
import FirstAllocation from "./pages/investments/FirstAllocation";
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
				<Route path="/categories" element={<Categories />} />
				<Route path="/investments" element={<Investments />} />
				<Route path="/personal-finance" element={<PersonalFinance />} />
				<Route path="/assets" element={<Assets />} />
				<Route path="/earnings" element={<Earnings />} />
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
