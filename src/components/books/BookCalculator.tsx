import { BookMarked, Table2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { type CalcState, project, readCalc, writeCalc } from "../../services/bookCalc";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { Book } from "../../types/IBooks";

interface Props {
	id?: "1" | "2";
	books?: Book[];
}

const BookCalculator: React.FC<Props> = ({ id = "1", books = [] }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).books.calc;
	const n = Number(id);
	const [state, setState] = useState<CalcState>(() => readCalc(id));
	const { daysAtPace, pagesNeeded, paceDate, targetDate } = project(state);

	const set =
		(field: keyof CalcState) => (e: React.ChangeEvent<HTMLInputElement>) => {
			const value = Number(e.target.value);
			setState((prev) => ({ ...prev, [field]: value }));
			writeCalc(id, field, value);
		};

	const fmt = (d: Date | null) => (d ? d.toLocaleDateString("pt-BR") : "-");

	return (
		<section className="bk-card bk-calc">
			<div className="bk-card-head">
				<div className="bk-card-title">
					{n === 1 ? <Table2 size={14} /> : <BookMarked size={14} />}
					<h2>Pacing Calculator {n === 1 ? "I" : "II"}</h2>
				</div>
				<span className="bk-tag">{copy.tag(n)}</span>
			</div>

			<div className="bk-fields">
				<label>
					<span>{copy.codex}</span>
					<select
						value={state.bookId}
						onChange={(e) => {
							const value = Number(e.target.value);
							setState((prev) => ({ ...prev, bookId: value }));
							writeCalc(id, "bookId", value);
						}}
					>
						<option value={0}>—</option>
						{books.map((b) => (
							<option key={b.id} value={b.id}>
								{b.title}
							</option>
						))}
					</select>
				</label>
				<label>
					<span>Total Pages</span>
					<input
						type="number"
						value={state.totalPages}
						onChange={set("totalPages")}
					/>
				</label>
				<label>
					<span>Current Page</span>
					<input
						type="number"
						value={state.currentPage}
						onChange={set("currentPage")}
					/>
				</label>
				<label>
					<span>{n === 1 ? "Pages / Day (Pace)" : "Pages / Day"}</span>
					<input
						type="number"
						value={state.pagesPerDay}
						onChange={set("pagesPerDay")}
					/>
				</label>
				<label>
					<span>Target Days</span>
					<input type="number" value={state.days} onChange={set("days")} />
				</label>
			</div>

			<dl className="bk-results">
				<div>
					<dt>Days at my pace:</dt>
					<dd className="is-gold">{daysAtPace}</dd>
				</div>
				<div>
					<dt>Finish at my pace:</dt>
					<dd className="is-gold">{fmt(paceDate)}</dd>
				</div>
				<div>
					<dt>Pages/day needed:</dt>
					<dd>{pagesNeeded}</dd>
				</div>
				<div>
					<dt>Finish at target:</dt>
					<dd className="is-green">{fmt(targetDate)}</dd>
				</div>
			</dl>
		</section>
	);
};

export default BookCalculator;
