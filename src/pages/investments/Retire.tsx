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
import { COPY } from "../../services/copy";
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

// "R$ 50k/mo" style figure used in the patrimony note
const perMonthShort = (cents: number) => {
	const value = cents / 100;
	return value >= 1000
		? `R$ ${Number((value / 1000).toFixed(1))}k`
		: `R$ ${Math.round(value)}`;
};

const Retire: React.FC = () => {
	const copy = COPY.retire;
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
	const [loaded, setLoaded] = useState(false);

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
		setLoaded(true);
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

	// years until the patrimony target, saving M per month at `rate` real return
	const yearsTo = (target: number, monthly: number, rate: number) => {
		if (totalCurrentAssets >= target) return 0;
		if (monthly <= 0) return null;
		const i = (1 + rate) ** (1 / 12) - 1;
		const n =
			Math.log((target * i + monthly) / (totalCurrentAssets * i + monthly)) /
			Math.log(1 + i);
		return n / 12;
	};
	const fmtYears = (y: number | null) =>
		y === null ? "—" : y === 0 ? "done" : `${y.toFixed(1)}y`;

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

	const yearSettings = (
		salary: string,
		setSalary: (v: string) => void,
		min: string,
		setMin: (v: string) => void,
		max: string,
		setMax: (v: string) => void,
	) => (
		<div className="rt-settings">
			{(
				[
					["Salary", "Monthly salary", salary, setSalary],
					["Min", "Minimum fixed cost", min, setMin],
					["Max", "Maximum fixed cost", max, setMax],
				] as const
			).map(([label, hint, value, set]) => (
				<label key={label} title={hint}>
					<span>{label}:</span>
					<input
						type="number"
						step="0.01"
						value={value}
						onChange={(e) => set(e.target.value)}
						onBlur={handleSaveSettings}
					/>
				</label>
			))}
		</div>
	);

	return (
		<main id="retire-v2">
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

			{/* ══ PARTS 1 / 2 / 3 ══ */}
			<div className="rt-top">
				{/* ── Part 1: Goals + Summary ── */}
				<section className="iv-panel rt-card rt-goals">
					<div className="rt-card-head">
						<h2 className="rt-part">
							<em>Part I</em>
							Lifestyle in retirement
						</h2>
						<button
							type="button"
							className="iv-btn rt-add"
							onClick={() => {
								setEditingGoal(undefined);
								setShowModal(true);
							}}
						>
							<Plus size={14} />
							Add goal
						</button>
					</div>

					{!loaded ? (
						<div className="rt-empty">Reading the goals…</div>
					) : goals.length === 0 ? (
						<div className="rt-empty">No goals yet: add what the retired life should hold.</div>
					) : (
						<div className="rt-goal-list">
							{goals.map((g) => (
								<div key={g.id} className="rt-goal">
									<span>{g.name}</span>
									<b className="iv-leader" />
									<strong>{centsToBrl(g.monthly_cost_cents)}</strong>
									<em>a month</em>
									<span className="rt-tools">
										<button
											type="button"
											onClick={() => {
												setEditingGoal(g);
												setShowModal(true);
											}}
											aria-label={`Edit ${g.name}`}
										>
											<Pencil size={14} />
										</button>
										<button
											type="button"
											className="is-danger"
											onClick={() => handleDeleteGoal(g.id)}
											aria-label={`Delete ${g.name}`}
										>
											<X size={14} />
										</button>
									</span>
								</div>
							))}
						</div>
					)}

					<div className="rt-summary">
						<div className="rt-summary-row">
							<span>Current monthly cost of living</span>
							<label className="rt-money">
								<em>R$</em>
								<input
									type="number"
									step="0.01"
									value={currentMonthlyCost}
									onChange={(e) => setCurrentMonthlyCost(e.target.value)}
									onBlur={handleSaveSettings}
								/>
							</label>
						</div>
						<div className="rt-summary-row is-sub">
							<span>+ the goals, a month</span>
							<strong>{centsToBrl(totalRetireGoalsCost)}</strong>
						</div>
						<div className="rt-summary-row is-total">
							<span>Monthly expense in retirement</span>
							<strong>{centsToBrl(totalMonthlyExpense)}</strong>
						</div>
					</div>
				</section>

				{/* ── Part 2: Simplified ── */}
				<section className="iv-panel rt-card rt-side">
					<h2 className="rt-part">
						<em>Part II</em>
						Simplified need
					</h2>
					<div className="rt-figure">
						<span>Monthly expense × 4</span>
						<strong>{centsToBrl(neededSimple)}</strong>
					</div>
				</section>

				{/* ── Part 3: Patrimony Goal ── */}
				<section className="iv-panel rt-card rt-side">
					<h2 className="rt-part">
						<em>Part III</em>
						Patrimony goal
					</h2>
					<div className="rt-figure is-conservative">
						<span>Conservative <em>annual ÷ 0.04</em></span>
						<strong>{centsToBrl(needed4pct)}</strong>
					</div>
					<div className="rt-figure is-moderate">
						<span>Moderate <em>annual ÷ 0.06</em></span>
						<strong>{centsToBrl(needed6pct)}</strong>
					</div>
					<p className="rt-note">
						{copy.patrimonyNote(perMonthShort(totalMonthlyExpense))}
					</p>
				</section>
			</div>

			{/* ══ PROGRESS TO GOAL ══ */}
			<section className="iv-panel rt-card rt-progress">
				<h2 className="iv-heading">Progress to the patrimony goal</h2>
				{(
					[
						["Conservative (4%)", needed4pct, 0.04],
						["Moderate (6%)", needed6pct, 0.06],
					] as const
				).map(([label, target, rate]) => {
					const pct = target > 0 ? (totalCurrentAssets / target) * 100 : 0;
					// savings range from the annual planning inputs below
					const slowYears = yearsTo(target, tysSalary - tysMaxFixed, rate);
					const fastYears = yearsTo(target, tysSalary - tysMinFixed, rate);
					return (
						<div key={label} className="rt-progress-row">
							<div className="rt-progress-info">
								<span>{label}</span>
								<strong>
									{centsToBrl(totalCurrentAssets)} <small>of</small> {centsToBrl(target)}
								</strong>
								<em>{pct.toFixed(1)}%</em>
							</div>
							<div className="rt-bar" style={{ "--p": Math.min(100, pct) / 100 } as React.CSSProperties}>
								<i />
							</div>
							<div className="rt-progress-eta">
								<span>Missing {centsToBrl(Math.max(0, target - totalCurrentAssets))}</span>
								{tysSalary > 0 && (
									<span>
										At the current savings rate{" "}
										<strong>
											{fmtYears(fastYears)}
											{fastYears !== slowYears && ` – ${fmtYears(slowYears)}`}
										</strong>
									</span>
								)}
							</div>
						</div>
					);
				})}
			</section>

			{/* ══ ANNUAL PLANNING ══ */}
			<h2 className="iv-heading rt-planning-title">Annual planning</h2>

			<div className="rt-years">
				{/* ── This Year ── */}
				<section className="iv-panel rt-card rt-year">
					<div className="rt-year-head">
						<h3>
							This year <em>{currentYear}</em>
						</h3>
						{yearSettings(
							thisYearSalary,
							setThisYearSalary,
							thisYearMinFixed,
							setThisYearMinFixed,
							thisYearMaxFixed,
							setThisYearMaxFixed,
						)}
					</div>

					<div className="rt-table">
						<div className="rt-trow is-head">
							<span>Time</span>
							<span>Min</span>
							<span>Max</span>
						</div>
						<div className="rt-trow is-now">
							<span>Now</span>
							<span>—</span>
							<span>{centsToBrl(totalCurrentAssets)}</span>
						</div>
						{thisYearRows.map((row) => (
							<div key={`ty-${row.month}`} className="rt-trow">
								<span>{row.month}</span>
								<span>{centsToBrl(row.min)}</span>
								<span>{centsToBrl(row.max)}</span>
							</div>
						))}
						<div className="rt-trow is-total">
							<span>Total</span>
							<span>{centsToBrl(thisYearTotal.min)}</span>
							<span>{centsToBrl(thisYearTotal.max)}</span>
						</div>
					</div>
				</section>

				{/* ── Next Year ── */}
				<section className="iv-panel rt-card rt-year">
					<div className="rt-year-head">
						<h3>
							Next year <em>{currentYear + 1}</em>
						</h3>
						{yearSettings(
							nextYearSalary,
							setNextYearSalary,
							nextYearMinFixed,
							setNextYearMinFixed,
							nextYearMaxFixed,
							setNextYearMaxFixed,
						)}
					</div>

					<div className="rt-table">
						<div className="rt-trow is-head">
							<span>Time</span>
							<span>Min</span>
							<span>Max</span>
						</div>
						{nextYearRows.map((row) => (
							<div key={`ny-${row.month}`} className="rt-trow">
								<span>{row.month}</span>
								<span>{centsToBrl(row.min)}</span>
								<span>{centsToBrl(row.max)}</span>
							</div>
						))}
						<div className="rt-trow is-total">
							<span>Total</span>
							<span>{centsToBrl(nextYearTotal.min)}</span>
							<span>{centsToBrl(nextYearTotal.max)}</span>
						</div>
					</div>
				</section>
			</div>
		</main>
	);
};

export default Retire;
