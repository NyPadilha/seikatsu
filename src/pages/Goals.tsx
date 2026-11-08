import type React from "react";
import { useCallback, useEffect, useState } from "react";
import GoalsHeader from "../components/goals/GoalsHeader";
import GoalsSection from "../components/goals/GoalsSection";
import ListSection from "../components/goals/ListSection";
import SetupTable from "../components/goals/SetupTable";
import { getAllSetupItems } from "../services/db/goals";
import type { SetupItem } from "../types/IGoals";

const Goals: React.FC = () => {
	const [items, setItems] = useState<SetupItem[]>([]);

	const loadItems = useCallback(async () => {
		setItems(await getAllSetupItems());
	}, []);

	useEffect(() => {
		loadItems();
	}, [loadItems]);

	return (
		<main id="goals-v2">
			<GoalsHeader items={items} />

			<div className="gl-content">
				<SetupTable items={items} onChange={loadItems} />

				<div className="gl-columns">
					<div className="gl-column">
						<GoalsSection type="short" />
						<GoalsSection type="annual" />
					</div>
					<div className="gl-column">
						<ListSection type="buy" />
						<ListSection type="sell" />
					</div>
				</div>
			</div>
		</main>
	);
};

export default Goals;
