import { Pencil, Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import DebtModal from "../../components/finance/DebtModal";
import OwedToMeModal from "../../components/finance/OwedToMeModal";
import {
	createMyDebt,
	createOwedToMe,
	deleteMyDebt,
	deleteOwedToMe,
	getAllMyDebts,
	getAllOwedToMe,
	markOwedAsPaid,
	updateMyDebt,
} from "../../services/db/debts";
import { getActiveAccounts, getLatestMonthIncome } from "../../services/db/finance";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import { today } from "../../services/investmentsHelper";
import type {
	Account,
	MyDebt,
	MyDebtWithDetails,
	OwedToMe,
	OwedToMeWithDetails,
} from "../../types/IFinance";

const MONTHLY_INCOME_KEY = "debts-monthly-income";
const DEFAULT_INCOME_CENTS = 200000; // R$ 2 000,00 fallback

const diagnosisLabel = (pct: number) => {
	if (pct < 30) return { text: "Under Control", cls: "positive" };
	if (pct < 50) return { text: "Caution", cls: "warning" };
	return { text: "Critical", cls: "negative" };
};

type Tab = "my-debts" | "owed-to-me";

const Debts: React.FC = () => {
	const [tab, setTab] = useState<Tab>("my-debts");
	const [myDebts, setMyDebts] = useState<MyDebtWithDetails[]>([]);
	const [owedToMe, setOwedToMe] = useState<OwedToMeWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);

	const [showDebtModal, setShowDebtModal] = useState(false);
	const [editingDebt, setEditingDebt] = useState<
		MyDebtWithDetails | undefined
	>();
	const [showOwedModal, setShowOwedModal] = useState(false);
	const [payingId, setPayingId] = useState<number | null>(null);
	const [payingAccountId, setPayingAccountId] = useState<number>(0);

	const [monthlyIncomeInput, setMonthlyIncomeInput] = useState(
		(Number(localStorage.getItem(MONTHLY_INCOME_KEY) ?? 0) / 100).toFixed(2),
	);

	const fetchAll = async () => {
		const [debts, owed, accs] = await Promise.all([
			getAllMyDebts(),
			getAllOwedToMe(),
			getActiveAccounts(),
		]);
		setMyDebts(debts);
		setOwedToMe(owed);
		setAccounts(accs);
	};

	// Seed monthly income from DB on first load if nothing is saved yet
	useEffect(() => {
		fetchAll();
		if (!localStorage.getItem(MONTHLY_INCOME_KEY)) {
			getLatestMonthIncome().then((income) => {
				const cents = income ?? DEFAULT_INCOME_CENTS;
				localStorage.setItem(MONTHLY_INCOME_KEY, String(cents));
				setMonthlyIncomeInput((cents / 100).toFixed(2));
			});
		}
	}, []);

	// ── My Debts summary ──────────────────────────────────────────────────────
	const totalDebt = useMemo(
		() => myDebts.reduce((s, d) => s + d.value_cents, 0),
		[myDebts],
	);

	const weightedCet = useMemo(() => {
		if (totalDebt === 0) return 0;
		return myDebts.reduce((s, d) => s + d.cet * d.value_cents, 0) / totalDebt;
	}, [myDebts, totalDebt]);

	const totalMonthly = useMemo(
		() => myDebts.reduce((s, d) => s + d.monthly_payment_cents, 0),
		[myDebts],
	);

	const monthlyIncomeCents = useMemo(
		() => Math.round(Number(monthlyIncomeInput.replace(",", ".")) * 100),
		[monthlyIncomeInput],
	);

	const commitmentPct = useMemo(
		() =>
			monthlyIncomeCents > 0 ? (totalMonthly / monthlyIncomeCents) * 100 : 0,
		[totalMonthly, monthlyIncomeCents],
	);

	const diagnosis = diagnosisLabel(commitmentPct);

	// ── Owed to me summary ────────────────────────────────────────────────────
	const totalOwed = useMemo(
		() =>
			owedToMe
				.filter((o) => o.is_paid === 0)
				.reduce((s, o) => s + o.value_cents, 0),
		[owedToMe],
	);

	// ── Handlers ──────────────────────────────────────────────────────────────
	const handleSaveDebt = async (data: Omit<MyDebt, "id">) => {
		if (editingDebt) {
			await updateMyDebt(editingDebt.id, data);
		} else {
			await createMyDebt(data);
		}
		setEditingDebt(undefined);
		await fetchAll();
	};

	const handleDeleteDebt = async (id: number) => {
		await deleteMyDebt(id);
		fetchAll();
	};

	const handleSaveOwed = async (
		data: Omit<OwedToMe, "id" | "is_paid" | "paid_date" | "to_account_id">,
	) => {
		await createOwedToMe(data);
		await fetchAll();
	};

	const handleMarkPaid = async (id: number) => {
		if (!payingAccountId) return;
		await markOwedAsPaid(id, today(), payingAccountId);
		setPayingId(null);
		setPayingAccountId(0);
		fetchAll();
	};

	const handleDeleteOwed = async (id: number) => {
		await deleteOwedToMe(id);
		fetchAll();
	};

	const handleIncomeBlur = (val: string) => {
		const cents = brlInputToCents(val);
		localStorage.setItem(MONTHLY_INCOME_KEY, String(isNaN(cents) ? 0 : cents));
		setMonthlyIncomeInput(((isNaN(cents) ? 0 : cents) / 100).toFixed(2));
	};

	return (
		<main id="debts">
			{showDebtModal && (
				<DebtModal
					debt={editingDebt}
					accounts={accounts}
					onSave={handleSaveDebt}
					onClose={() => {
						setShowDebtModal(false);
						setEditingDebt(undefined);
					}}
				/>
			)}

			{showOwedModal && (
				<OwedToMeModal
					accounts={accounts}
					onSave={handleSaveOwed}
					onClose={() => setShowOwedModal(false)}
				/>
			)}

			{/* ── tabs ── */}
			<div className="debts-tabs">
				<button
					type="button"
					className={tab === "my-debts" ? "active" : ""}
					onClick={() => setTab("my-debts")}
				>
					My Debts
				</button>
				<button
					type="button"
					className={tab === "owed-to-me" ? "active" : ""}
					onClick={() => setTab("owed-to-me")}
				>
					Owed to Me
				</button>
			</div>

			{/* ══ MY DEBTS TAB ══ */}
			{tab === "my-debts" && (
				<div className="debts-layout">
					{/* left: table */}
					<div className="debts-table-wrap">
						<div className="debts-table-header">
							<h2>My Debts</h2>
							<button
								type="button"
								className="debts-add-btn"
								onClick={() => {
									setEditingDebt(undefined);
									setShowDebtModal(true);
								}}
							>
								<Plus size={13} /> Add Debt
							</button>
						</div>

						{myDebts.length === 0 ? (
							<div className="debts-empty">No debts recorded.</div>
						) : (
							<table className="debts-table">
								<thead>
									<tr>
										<th>Origin</th>
										<th>Creditor</th>
										<th>Updated Value</th>
										<th>CET</th>
										<th>Monthly Payment</th>
										<th>Outstanding</th>
										<th />
									</tr>
								</thead>
								<tbody>
									{myDebts.map((d) => (
										<tr key={d.id}>
											<td>{d.origin}</td>
											<td>{d.creditor_name ?? "—"}</td>
											<td className="debt-value">
												{centsToBrl(d.value_cents)}
											</td>
											<td>{d.cet.toFixed(2)}%</td>
											<td>{centsToBrl(d.monthly_payment_cents)}</td>
											<td className="debt-outstanding">
												{d.outstanding_payments}
											</td>
											<td className="debt-actions">
												<button
													type="button"
													onClick={() => {
														setEditingDebt(d);
														setShowDebtModal(true);
													}}
												>
													<Pencil size={12} />
												</button>
												<button
													type="button"
													className="delete-btn"
													onClick={() => handleDeleteDebt(d.id)}
												>
													<X size={12} />
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>

					{/* right: summary */}
					<div className="debts-summary-card">
						<h3>Summary</h3>
						<div className="summary-rows">
							<div className="summary-row">
								<span>Total Debt</span>
								<strong>{centsToBrl(totalDebt)}</strong>
							</div>
							<div className="summary-row">
								<span>Weighted CET</span>
								<strong>{weightedCet.toFixed(2)}%</strong>
							</div>
							<div className="summary-row">
								<span>Total Monthly Payment</span>
								<strong>{centsToBrl(totalMonthly)}</strong>
							</div>

							<div className="summary-divider" />

							<div className="summary-row summary-income-row">
								<span>Avg Monthly Income</span>
								<div className="income-input-wrap">
									<span className="income-prefix">R$</span>
									<input
										type="number"
										step="0.01"
										value={monthlyIncomeInput}
										onChange={(e) => setMonthlyIncomeInput(e.target.value)}
										onBlur={(e) => handleIncomeBlur(e.target.value)}
									/>
								</div>
							</div>

							<div className="summary-row">
								<span>% Income Committed</span>
								<strong
									className={
										commitmentPct >= 50
											? "negative"
											: commitmentPct >= 30
												? "warning"
												: "positive"
									}
								>
									{commitmentPct.toFixed(1)}%
								</strong>
							</div>

							<div className="summary-row summary-diagnosis">
								<span>Diagnosis</span>
								<strong className={diagnosis.cls}>{diagnosis.text}</strong>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* ══ OWED TO ME TAB ══ */}
			{tab === "owed-to-me" && (
				<div className="debts-table-wrap owed-wrap">
					<div className="debts-table-header">
						<div className="owed-header-left">
							<h2>Owed to Me</h2>
							{totalOwed > 0 && (
								<span className="owed-total">
									Total outstanding: <strong>{centsToBrl(totalOwed)}</strong>
								</span>
							)}
						</div>
						<button
							type="button"
							className="debts-add-btn income-btn"
							onClick={() => setShowOwedModal(true)}
						>
							<Plus size={13} /> Add
						</button>
					</div>

					{owedToMe.length === 0 ? (
						<div className="debts-empty">Nobody owes you anything.</div>
					) : (
						<table className="debts-table">
							<thead>
								<tr>
									<th>Person</th>
									<th>Value</th>
									<th>Description</th>
									<th>From Account</th>
									<th>Received In</th>
									<th>Date</th>
									<th>Status</th>
									<th />
								</tr>
							</thead>
							<tbody>
								{owedToMe.map((o) => (
									<tr key={o.id} className={o.is_paid ? "owed-paid-row" : ""}>
										<td className="owed-person">{o.person_name}</td>
										<td className="debt-value positive">
											{centsToBrl(o.value_cents)}
										</td>
										<td>{o.description ?? "—"}</td>
										<td>{o.from_account_name}</td>
										<td>{o.to_account_name ?? "—"}</td>
										<td>
											{o.created_date.slice(8)}/{o.created_date.slice(5, 7)}/
											{o.created_date.slice(0, 4)}
										</td>
										<td>
											{o.is_paid ? (
												<span className="owed-status paid">Paid</span>
											) : (
												<span className="owed-status pending">Pending</span>
											)}
										</td>
										<td className="debt-actions">
											{!o.is_paid && (
												<>
													{payingId === o.id ? (
														<div className="pay-confirm">
															<select
																className="pay-account-select"
																value={payingAccountId}
																onChange={(e) =>
																	setPayingAccountId(Number(e.target.value))
																}
															>
																<option value={0} disabled>
																	Receive in…
																</option>
																{accounts.map((a) => (
																	<option key={a.id} value={a.id}>
																		{a.name}
																	</option>
																))}
															</select>
															<button
																type="button"
																className="pay-confirm-yes"
																disabled={!payingAccountId}
																onClick={() => handleMarkPaid(o.id)}
															>
																Confirm
															</button>
															<button
																type="button"
																onClick={() => {
																	setPayingId(null);
																	setPayingAccountId(0);
																}}
															>
																Cancel
															</button>
														</div>
													) : (
														<button
															type="button"
															className="pay-btn"
															onClick={() => {
																setPayingId(o.id);
																setPayingAccountId(accounts[0]?.id ?? 0);
															}}
														>
															Pay
														</button>
													)}
												</>
											)}
											<button
												type="button"
												className="delete-btn"
												onClick={() => handleDeleteOwed(o.id)}
											>
												<X size={12} />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>
			)}
		</main>
	);
};

export default Debts;
