import { X } from "lucide-react";
import type React from "react";
import { bmiCategory, fmt, formatDate } from "../../services/healthHelper";
import { COPY } from "../../services/copy";
import type { BodyMetric } from "../../types/IHealth";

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
	const copy = COPY.health;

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
