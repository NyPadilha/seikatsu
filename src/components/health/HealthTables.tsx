import { Table2, X } from "lucide-react";
import type React from "react";
import {
	AGE_BRACKETS,
	bmiCategory,
	fmt,
	formatDate,
} from "../../services/healthHelper";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { BioAgeLog, BodyMetric } from "../../types/IHealth";

const REFERENCE_ROWS = [
	{ age: "Teen", wh: "0.40–0.50", sit: "48.26–50.80", react: "100–180", push: "35–40" },
	{ age: "20s", wh: "0.50–0.51", sit: "43.18–45.72", react: "180–200", push: "30–35" },
	{ age: "30s", wh: "0.51–0.52", sit: "38.10–40.64", react: "200–220", push: "25–30" },
	{ age: "40s", wh: "0.52–0.53", sit: "33.02–35.56", react: "220–260", push: "20–25" },
	{ age: "50s", wh: "0.53–0.54", sit: "27.94–30.48", react: "260–320", push: "15–20" },
	{ age: "60s", wh: "0.54–0.55", sit: "22.86–25.40", react: "320–400", push: "10–15" },
	{ age: "70s", wh: "—", sit: "—", react: "400+", push: "—" },
];

interface DeleteButtonProps {
	label: string;
	onClick: () => void;
}

const DeleteButton: React.FC<DeleteButtonProps> = ({ label, onClick }) => (
	<button
		type="button"
		className="hl-delete"
		onClick={onClick}
		aria-label={label}
	>
		<X size={11} />
	</button>
);

interface MetricsTableProps {
	metrics: BodyMetric[];
	onDelete: (id: number) => void;
}

export const MetricsTable: React.FC<MetricsTableProps> = ({
	metrics,
	onDelete,
}) => {
	const theme = useTheme();
	const copy = themeCopy(theme).health;

	return (
		<section className="hl-card hl-table-card">
			<div className="hl-table-head">
				<h2>{copy.metricsTitle}</h2>
				<span>{copy.metricsCount(metrics.length)}</span>
			</div>
			{metrics.length === 0 ? (
				<p className="hl-empty">No metrics logged yet.</p>
			) : (
				<table className="hl-table">
					<thead>
						<tr>
							<th>Date</th>
							<th>Weight</th>
							<th>Height</th>
							<th>Waist</th>
							<th className="num">BMI</th>
							<th />
						</tr>
					</thead>
					<tbody>
						{metrics.map((m) => (
							<tr key={m.id}>
								<td className="is-date">{formatDate(m.date)}</td>
								<td>{fmt(m.weight_kg, " kg")}</td>
								<td>{fmt(m.height_cm, " cm")}</td>
								<td>{fmt(m.waist_cm, " cm")}</td>
								<td
									className={`num is-value is-${m.bmi ? bmiCategory(m.bmi).label.toLowerCase() : "none"}`}
								>
									{m.bmi ?? "—"}
								</td>
								<td className="is-del">
									<DeleteButton
										label={`Delete ${formatDate(m.date)}`}
										onClick={() => onDelete(m.id)}
									/>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</section>
	);
};

interface BioAgeTableProps {
	logs: BioAgeLog[];
	onDelete: (id: number) => void;
}

export const BioAgeTable: React.FC<BioAgeTableProps> = ({ logs, onDelete }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).health;

	return (
		<section className="hl-card hl-table-card">
			<div className="hl-table-head">
				<h2>{copy.bioHistoryTitle}</h2>
				<span>{copy.bioHistoryCount(logs.length)}</span>
			</div>
			{logs.length === 0 ? (
				<p className="hl-empty">No BioAge tests yet.</p>
			) : (
				<table className="hl-table">
					<thead>
						<tr>
							<th>Date</th>
							<th>W/H</th>
							<th>Sit&Reach</th>
							<th>Reaction</th>
							<th>Push Ups</th>
							<th className="num">BioAge</th>
							<th />
						</tr>
					</thead>
					<tbody>
						{logs.map((b) => (
							<tr key={b.id}>
								<td className="is-date">{formatDate(b.date)}</td>
								<td>{fmt(b.wh_ratio)}</td>
								<td>{fmt(b.sit_reach_cm, " cm")}</td>
								<td>{fmt(b.reaction_ms, " ms")}</td>
								<td>{fmt(b.push_ups)}</td>
								<td className="num is-value is-normal">
									{b.estimated_age ? `${b.estimated_age}y` : "—"}
								</td>
								<td className="is-del">
									<DeleteButton
										label={`Delete ${formatDate(b.date)}`}
										onClick={() => onDelete(b.id)}
									/>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</section>
	);
};

interface ReferenceTableProps {
	currentAge: number | null;
}

export const ReferenceTable: React.FC<ReferenceTableProps> = ({
	currentAge,
}) => {
	const theme = useTheme();
	const copy = themeCopy(theme).health;
	const current = AGE_BRACKETS.find((b) => b.midpoint === currentAge)?.label;

	return (
		<section className="hl-card hl-table-card hl-reference">
			<div className="hl-table-head">
				<div className="hl-card-title">
					<Table2 size={13} />
					<h2>{copy.refTitle}</h2>
				</div>
				<span>{copy.refSub}</span>
			</div>
			<table className="hl-table">
				<thead>
					<tr>
						<th>Age Bracket</th>
						<th>Waist/Height Ratio</th>
						<th>Sit & Reach (cm)</th>
						<th>Reaction Time (ms)</th>
						<th className="num">Push Ups</th>
					</tr>
				</thead>
				<tbody>
					{REFERENCE_ROWS.map((row) => (
						<tr key={row.age} className={row.age === current ? "is-current" : ""}>
							<td className="is-age">
								{row.age}
								{row.age === current ? " (Current BioAge)" : ""}
							</td>
							<td>{row.wh}</td>
							<td>{row.sit}</td>
							<td>{row.react}</td>
							<td className="num is-push">{row.push}</td>
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
};
