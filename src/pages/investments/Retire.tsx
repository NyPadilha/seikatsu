import { Pencil, Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import RetireGoalModal from "../../components/retire/RetireGoalModal";
import {
	getAllAssets,
	getAllCrypto,
	getAllFixedIncome,
} from "../../services/db/investments";
import {
	createRetireGoal,
	deleteRetireGoal,
	getAllRetireGoals,
	getPlannerSettings,
	updatePlannerSettings,
	updateRetireGoal,
} from "../../services/db/retirePlanning";
import { centsToBrl } from "../../services/formats";
import type { RetireGoal } from "../../types/IFinance";

// Parse a "0.00" string to cents, handles comma or dot decimal
const parseCents = (v: string) => Math.round(Number(v.replace(",", ".")) * 100);

const monthNames = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

const Retire: React.FC = () => {
	const now = new Date();
	const currentYear = now.getFullYear();
	const currentMonth = now.getMonth(); // 0 = January

	const [goals, setGoals] = useState<RetireGoal[]>([]);
	const [showModal, setShowModal] = useState(false);
	const [editingGoal, setEditingGoal] = useState<RetireGoal | undefined>();

	const [currentMonthlyCost, setCurrentMonthlyCost] = useState("0.00");

	const [thisYearSalary, setThisYearSalary] = useState("0.00");
	const [thisYearMinFixed, setThisYearMinFixed] = useState("0.00");
	const [thisYearMaxFixed, setThisYearMaxFixed] = useState("0.00");
	const [nextYearSalary, setNextYearSalary] = useState("0.00");
	const [nextYearMinFixed, setNextYearMinFixed] = useState("0.00");
	const [nextYearMaxFixed, setNextYearMaxFixed] = useState("0.00");

	const [totalCurrentAssets, setTotalCurrentAssets] = useState(0);

	const fetchAll = async () => {
		const [g, settings] = await Promise.all([
			getAllRetireGoals(),
			getPlannerSettings(),
		]);
		setGoals(g);
		setCurrentMonthlyCost(
			(settings.current_monthly_cost_cents / 100).toFixed(2),
		);
		setThisYearSalary((settings.this_year_salary_cents / 100).toFixed(2));
		setThisYearMinFixed((settings.this_year_min_fixed_cents / 100).toFixed(2));
		setThisYearMaxFixed((settings.this_year_max_fixed_cents / 100).toFixed(2));
		setNextYearSalary((settings.next_year_salary_cents / 100).toFixed(2));
		setNextYearMinFixed((settings.next_year_min_fixed_cents / 100).toFixed(2));
		setNextYearMaxFixed((settings.next_year_max_fixed_cents / 100).toFixed(2));
	};

	useEffect(() => {
		const loadAssets = async () => {
			const [assets, fixed, crypto] = await Promise.all([
				getAllAssets(),
				getAllFixedIncome(),
				getAllCrypto(),
			]);
			const total =
				assets.reduce((s, a) => s + a.total_paid_cents, 0) +
				fixed.reduce((s, f) => s + f.net_cents, 0) +
				crypto.reduce(
					(s, c) => s + Math.round(c.quantity * c.avg_price_cents),
					0,
				);
			setTotalCurrentAssets(total);
		};
		loadAssets();
		fetchAll();
	}, []);

	// ── Part 1 derived ─────────────────────────────────────────────────────────
	const totalRetireGoalsCost = useMemo(
		() => goals.reduce((s, g) => s + g.monthly_cost_cents, 0),
		[goals],
	);
	const currentMonthlyCostCents = parseCents(currentMonthlyCost);
	const totalMonthlyExpense = currentMonthlyCostCents + totalRetireGoalsCost;

	// ── Part 2 ─────────────────────────────────────────────────────────────────
	const neededSimple = totalMonthlyExpense * 4;

	// ── Part 3 ─────────────────────────────────────────────────────────────────
	const annualExpense = totalMonthlyExpense * 12;
	const needed4pct = Math.round(annualExpense / 0.04);
	const needed6pct = Math.round(annualExpense / 0.06);

	// ── Part 4: Annual Planning ─────────────────────────────────────────────────
	const tysSalary = parseCents(thisYearSalary);
	const tysMinFixed = parseCents(thisYearMinFixed);
	const tysMaxFixed = parseCents(thisYearMaxFixed);
	const nysSalary = parseCents(nextYearSalary);
	const nysMinFixed = parseCents(nextYearMinFixed);
	const nysMaxFixed = parseCents(nextYearMaxFixed);

	const thisYearFutureMonths = monthNames.slice(currentMonth + 1);

	// Brazil pays a 13th salary in December, so that month's income is doubled
	const salaryIn = (month: string, salary: number) =>
		month === "December" ? salary * 2 : salary;

	// min savings = salary - max fixed (spending the max, saving minimum)
	// max savings = salary - min fixed (spending the minimum, saving maximum)
	const thisYearRows: { month: string; min: number; max: number }[] =
		thisYearFutureMonths.map((month) => ({
			month,
			min: salaryIn(month, tysSalary) - tysMaxFixed,
			max: salaryIn(month, tysSalary) - tysMinFixed,
		}));

	const thisYearMonthsSum = thisYearRows.reduce(
		(s, r) => ({ min: s.min + r.min, max: s.max + r.max }),
		{ min: 0, max: 0 },
	);

	const thisYearTotal = {
		min: totalCurrentAssets + thisYearMonthsSum.min,
		max: totalCurrentAssets + thisYearMonthsSum.max,
	};

	const nextYearRows = monthNames.map((month) => ({
		month,
		min: salaryIn(month, nysSalary) - nysMaxFixed,
		max: salaryIn(month, nysSalary) - nysMinFixed,
	}));

	const nextYearMonthsSum = nextYearRows.reduce(
		(s, r) => ({ min: s.min + r.min, max: s.max + r.max }),
		{ min: 0, max: 0 },
	);

	const nextYearTotal = {
		min: thisYearTotal.min + nextYearMonthsSum.min,
		max: thisYearTotal.max + nextYearMonthsSum.max,
	};

	const handleSaveGoal = async (data: Omit<RetireGoal, "id">) => {
		if (editingGoal) {
			await updateRetireGoal(editingGoal.id, data);
		} else {
			await createRetireGoal(data);
		}
		setEditingGoal(undefined);
		fetchAll();
	};

	const handleDeleteGoal = async (id: number) => {
		await deleteRetireGoal(id);
		fetchAll();
	};

	const handleSaveSettings = async () => {
		await updatePlannerSettings({
			current_monthly_cost_cents: currentMonthlyCostCents,
			this_year_salary_cents: tysSalary,
			this_year_min_fixed_cents: tysMinFixed,
			this_year_max_fixed_cents: tysMaxFixed,
			next_year_salary_cents: nysSalary,
			next_year_min_fixed_cents: nysMinFixed,
			next_year_max_fixed_cents: nysMaxFixed,
		});
	};

	return (
		<main id="retire">
			{showModal && (
				<RetireGoalModal
					goal={editingGoal}
					onSave={handleSaveGoal}
					onClose={() => {
						setShowModal(false);
						setEditingGoal(undefined);
					}}
				/>
			)}

			{/* ══ PARTS 1 / 2 / 3 — horizontal card row ══ */}
			<div className="retire-top">
				{/* ── Part 1: Goals + Summary ── */}
				<div className="retire-card retire-card-goals">
					<p className="card-title">Part 1 | Lifestyle in Retirement</p>

					<div className="table-header">
						<span
							style={{
								fontSize: 11,
								color: "var(--text-neutral-tertiary, #888)",
							}}
						>
							Goals & monthly maintenance cost
						</span>
						<button
							type="button"
							className="retire-add-btn"
							onClick={() => {
								setEditingGoal(undefined);
								setShowModal(true);
							}}
						>
							<Plus size={11} /> Add
						</button>
					</div>

					{goals.length === 0 ? (
						<div className="retire-empty">No goals added yet.</div>
					) : (
						<table className="retire-table">
							<thead>
								<tr>
									<th>Goal</th>
									<th style={{ textAlign: "right" }}>Monthly Cost</th>
									<th />
								</tr>
							</thead>
							<tbody>
								{goals.map((g) => (
									<tr key={g.id}>
										<td>{g.name}</td>
										<td className="retire-value">
											{centsToBrl(g.monthly_cost_cents)}
										</td>
										<td className="retire-actions">
											<button
												type="button"
												onClick={() => {
													setEditingGoal(g);
													setShowModal(true);
												}}
											>
												<Pencil size={11} />
											</button>
											<button
												type="button"
												className="delete-btn"
												onClick={() => handleDeleteGoal(g.id)}
											>
												<X size={11} />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}

					<div className="retire-summary">
						<div className="summary-row">
							<span>Current Monthly Cost of Living</span>
							<div className="input-wrap">
								<span>R$</span>
								<input
									type="number"
									step="0.01"
									value={currentMonthlyCost}
									onChange={(e) => setCurrentMonthlyCost(e.target.value)}
									onBlur={handleSaveSettings}
								/>
							</div>
						</div>
						<div className="summary-row">
							<span>+ Goals Monthly Cost</span>
							<strong>{centsToBrl(totalRetireGoalsCost)}</strong>
						</div>
						<div className="summary-divider" />
						<div className="summary-row">
							<span>Total Monthly Expense in Retirement</span>
							<strong className="highlight">
								{centsToBrl(totalMonthlyExpense)}
							</strong>
						</div>
					</div>
				</div>

				{/* ── Part 2: Simplified ── */}
				<div className="retire-card retire-card-calc">
					<p className="card-title">Part 2 | Simplified Need</p>
					<div className="retirement-calc">
						<div className="calc-row">
							<span className="calc-label">Monthly Expense × 4</span>
							<span className="calc-value">{centsToBrl(neededSimple)}</span>
						</div>
					</div>
				</div>

				{/* ── Part 3: Patrimony Goal ── */}
				<div className="retire-card retire-card-calc">
					<p className="card-title">Part 3 | Patrimony Goal</p>
					<div className="retirement-calc">
						<div className="calc-row">
							<span className="calc-label">
								<strong>Conservative</strong> — annual ÷ 0.04
							</span>
							<span className="calc-value">{centsToBrl(needed4pct)}</span>
						</div>
						<div className="calc-row">
							<span className="calc-label">
								<strong>Moderate</strong> — annual ÷ 0.06
							</span>
							<span className="calc-value">{centsToBrl(needed6pct)}</span>
						</div>
					</div>
				</div>
			</div>

			{/* ══ ANNUAL PLANNING ══ */}
			<div className="retire-planning">
				<h2 className="planning-title">Annual Planning</h2>

				<div className="planning-tables">
					{/* ── This Year ── */}
					<div className="planning-year">
						<h3>This Year ({currentYear})</h3>

						<div className="year-settings">
							<label>
								<span>Monthly Salary</span>
								<div className="input-wrap">
									<span>R$</span>
									<input
										type="number"
										step="0.01"
										value={thisYearSalary}
										onChange={(e) => setThisYearSalary(e.target.value)}
										onBlur={handleSaveSettings}
									/>
								</div>
							</label>
							<label>
								<span>Min Fixed Cost</span>
								<div className="input-wrap">
									<span>R$</span>
									<input
										type="number"
										step="0.01"
										value={thisYearMinFixed}
										onChange={(e) => setThisYearMinFixed(e.target.value)}
										onBlur={handleSaveSettings}
									/>
								</div>
							</label>
							<label>
								<span>Max Fixed Cost</span>
								<div className="input-wrap">
									<span>R$</span>
									<input
										type="number"
										step="0.01"
										value={thisYearMaxFixed}
										onChange={(e) => setThisYearMaxFixed(e.target.value)}
										onBlur={handleSaveSettings}
									/>
								</div>
							</label>
						</div>

						<table className="planning-table">
							<thead>
								<tr>
									<th>Time</th>
									<th>Min</th>
									<th>Max</th>
								</tr>
							</thead>
							<tbody>
								{/* "Now" row — current total assets */}
								<tr className="now-row">
									<td>Now</td>
									<td />
									<td>{centsToBrl(totalCurrentAssets)}</td>
								</tr>
								{thisYearRows.map((row) => (
									<tr key={`ty-${row.month}`}>
										<td>{row.month}</td>
										<td>{centsToBrl(row.min)}</td>
										<td>{centsToBrl(row.max)}</td>
									</tr>
								))}
								<tr className="total-row">
									<td>Total</td>
									<td>{centsToBrl(thisYearTotal.min)}</td>
									<td>{centsToBrl(thisYearTotal.max)}</td>
								</tr>
							</tbody>
						</table>
					</div>

					{/* ── Next Year ── */}
					<div className="planning-year">
						<h3>Next Year ({currentYear + 1})</h3>

						<div className="year-settings">
							<label>
								<span>Monthly Salary</span>
								<div className="input-wrap">
									<span>R$</span>
									<input
										type="number"
										step="0.01"
										value={nextYearSalary}
										onChange={(e) => setNextYearSalary(e.target.value)}
										onBlur={handleSaveSettings}
									/>
								</div>
							</label>
							<label>
								<span>Min Fixed Cost</span>
								<div className="input-wrap">
									<span>R$</span>
									<input
										type="number"
										step="0.01"
										value={nextYearMinFixed}
										onChange={(e) => setNextYearMinFixed(e.target.value)}
										onBlur={handleSaveSettings}
									/>
								</div>
							</label>
							<label>
								<span>Max Fixed Cost</span>
								<div className="input-wrap">
									<span>R$</span>
									<input
										type="number"
										step="0.01"
										value={nextYearMaxFixed}
										onChange={(e) => setNextYearMaxFixed(e.target.value)}
										onBlur={handleSaveSettings}
									/>
								</div>
							</label>
						</div>

						<table className="planning-table">
							<thead>
								<tr>
									<th>Time</th>
									<th>Min</th>
									<th>Max</th>
								</tr>
							</thead>
							<tbody>
								{nextYearRows.map((row) => (
									<tr key={`ny-${row.month}`}>
										<td>{row.month}</td>
										<td>{centsToBrl(row.min)}</td>
										<td>{centsToBrl(row.max)}</td>
									</tr>
								))}
								<tr className="total-row">
									<td>Total</td>
									<td>{centsToBrl(nextYearTotal.min)}</td>
									<td>{centsToBrl(nextYearTotal.max)}</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</main>
	);
};

export default Retire;
