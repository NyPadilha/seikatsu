import type React from "react";
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import TitleBar from "./components/TitleBar";
import Home from "./pages/Home";

// Each page (and heavy libraries like recharts / leaflet) is split into its own
// chunk, so starting the app only parses what the home screen needs.
const Animelist = lazy(() => import("./pages/Animelist"));
const Books = lazy(() => import("./pages/Books"));
const Finance = lazy(() => import("./pages/Finance"));
const Investments = lazy(() => import("./pages/finance/Investments"));
const PersonalFinance = lazy(() => import("./pages/finance/PersonalFinance"));
const Goals = lazy(() => import("./pages/Goals"));
const Health = lazy(() => import("./pages/Health"));
const Assets = lazy(() => import("./pages/investments/Assets"));
const FirstAllocation = lazy(() => import("./pages/investments/FirstAllocation"));
const Trainings = lazy(() => import("./pages/Trainings"));
const Travels = lazy(() => import("./pages/Travels"));
const Settings = lazy(() => import("./pages/Settings"));

const App: React.FC = () => {
	return (
		<main>
			<TitleBar />
			<Suspense fallback={null}>
				<Routes>
					<Route path="/" element={<Home />} />
					<Route path="/animelist" element={<Animelist />} />
					<Route path="/books" element={<Books />} />
					<Route path="/finance" element={<Finance />} />
					<Route path="/investments" element={<Investments />} />
					<Route path="/personal-finance" element={<PersonalFinance />} />
					<Route path="/assets" element={<Assets />} />
					<Route path="/first-allocation" element={<FirstAllocation />} />
					<Route path="/goals" element={<Goals />} />
					<Route path="/training" element={<Trainings />} />
					<Route path="/travels" element={<Travels />} />
					<Route path="/health" element={<Health />} />
					<Route path="/settings" element={<Settings />} />
				</Routes>
			</Suspense>
		</main>
	);
};

export default App;
