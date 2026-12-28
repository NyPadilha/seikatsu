import type React from "react";
import { useEffect, useState } from "react";
import HealthCharts from "../components/health/HealthCharts";
import HealthHeader from "../components/health/HealthHeader";
import HealthStats from "../components/health/HealthStats";
import { MetricsTable } from "../components/health/HealthTables";
import MetricsModal from "../components/health/MetricsModal";
import { deleteBodyMetric, getAllBodyMetrics } from "../services/db/health";
import type { BodyMetric } from "../types/IHealth";

const Health: React.FC = () => {
	const [metrics, setMetrics] = useState<BodyMetric[]>([]);
	const [showMetrics, setShowMetrics] = useState(false);

	const load = async () => setMetrics(await getAllBodyMetrics());

	useEffect(() => {
		load();
	}, []);

	const latest = metrics[0] ?? null;

	return (
		<main id="health-v2">
			{showMetrics && (
				<MetricsModal
					latest={latest}
					onSave={load}
					onClose={() => setShowMetrics(false)}
				/>
			)}

			<HealthHeader onMetrics={() => setShowMetrics(true)} />

			<div className="hl-content">
				<HealthStats latest={latest} />

				<div className="hl-charts">
					<HealthCharts metrics={metrics} />
					<MetricsTable
						metrics={metrics}
						onDelete={async (id) => {
							await deleteBodyMetric(id);
							load();
						}}
					/>
				</div>
			</div>
		</main>
	);
};

export default Health;
