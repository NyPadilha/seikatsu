import type React from "react";
import GoalsSection from "../components/goals/GoalsSection";
import ListSection from "../components/goals/ListSection";
import SetupTable from "../components/goals/SetupTable";

const Goals: React.FC = () => {
	return (
		<main id="goals">
			<div className="goals-header">
				<h1>Goals</h1>
			</div>

			<div className="goals-content">
				{/* Setup table — full width */}
				<SetupTable />

				{/* Goals — two columns */}
				<div className="goals-columns">
					<div className="goals-section">
						<GoalsSection type="short" title="Short Term Goals" />
						<GoalsSection type="annual" title="Annual Goals" />
					</div>

					{/* Buy & Sell lists */}
					<div className="goals-section">
						<ListSection type="buy" />
						<ListSection type="sell" />
					</div>
				</div>
			</div>
		</main>
	);
};

export default Goals;
