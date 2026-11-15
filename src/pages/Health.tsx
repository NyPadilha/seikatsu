import type React from "react";
import { useEffect, useState } from "react";
import BioAgeModal from "../components/health/BioAgeModal";
import HealthCharts from "../components/health/HealthCharts";
import HealthHeader from "../components/health/HealthHeader";
import HealthStats from "../components/health/HealthStats";
import {
	BioAgeTable,
	MetricsTable,
	ReferenceTable,
} from "../components/health/HealthTables";
import MedsPanel from "../components/health/MedsPanel";
import MetricsModal from "../components/health/MetricsModal";
import {
	deleteBioAgeLog,
	deleteBodyMetric,
	getAllBioAgeLogs,
	getAllBodyMetrics,
} from "../services/db/health";
import type { BioAgeLog, BodyMetric } from "../types/IHealth";

const Health: React.FC = () => {
	const [metrics, setMetrics] = useState<BodyMetric[]>([]);
	const [bioLogs, setBioLogs] = useState<BioAgeLog[]>([]);
	const [showMetrics, setShowMetrics] = useState(false);
	const [showBioAge, setShowBioAge] = useState(false);

	const load = async () => {
		const [m, b] = await Promise.all([getAllBodyMetrics(), getAllBioAgeLogs()]);
		setMetrics(m);
		setBioLogs(b);
	};

	useEffect(() => {
		load();
	}, []);

	const latest = metrics[0] ?? null;
	const latestBio = bioLogs[0] ?? null;

	return (
		<main id="health-v2">
			{showMetrics && (
				<MetricsModal
					latest={latest}
					onSave={load}
					onClose={() => setShowMetrics(false)}
				/>
			)}
			{showBioAge && (
				<BioAgeModal onSave={load} onClose={() => setShowBioAge(false)} />
			)}

			<HealthHeader
				onBioAge={() => setShowBioAge(true)}
				onMetrics={() => setShowMetrics(true)}
			/>

			<div className="hl-content">
				<HealthStats latest={latest} latestBio={latestBio} />
			<MedsPanel />
				<HealthCharts metrics={metrics} bioLogs={bioLogs} />

				<div className="hl-tables">
					<MetricsTable
						metrics={metrics}
						onDelete={async (id) => {
							await deleteBodyMetric(id);
							load();
						}}
					/>
					<BioAgeTable
						logs={bioLogs}
						onDelete={async (id) => {
							await deleteBioAgeLog(id);
							load();
						}}
					/>
				</div>

				<ReferenceTable currentAge={latestBio?.estimated_age ?? null} />
			</div>
		</main>
	);
};

export default Health;
