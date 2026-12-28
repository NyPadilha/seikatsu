import { Pencil, X } from "lucide-react";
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
import { Link } from "react-router-dom";
import { getActiveAccounts } from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import { getMonthlyIncome } from "../../services/settings";
import { COPY } from "../../services/copy";
import type {
	Account,
	MyDebt,
	MyDebtWithDetails,
	OwedToMe,
	OwedToMeWithDetails,
} from "../../types/IFinance";
import { toDateStr } from "../../services/dates";


const diagnosisLabel = (pct: number) => {
	if (pct < 30) return { text: "Under control", cls: "positive" };
	if (pct < 50) return { text: "Caution", cls: "warning" };
	return { text: "Critical", cls: "negative" };
};

const formatDate = (iso: string) =>
	`${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

type Tab = "my-debts" | "owed-to-me";

const Debts: React.FC = () => {
	const copy = COPY.debts;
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

	useEffect(() => {
		fetchAll();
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

	// the app's one monthly income, set on the Budget tab
	const monthlyIncomeCents = getMonthlyIncome();

	const commitmentPct = useMemo(
		() =>
			monthlyIncomeCents > 0 ? (totalMonthly / monthlyIncomeCents) * 100 : 0,
		[totalMonthly, monthlyIncomeCents],
	);

	const diagnosis = diagnosisLabel(commitmentPct);

	// ── Owed to me summary ────────────────────────────────────────────────────
	const pending = owedToMe.filter((o) => o.is_paid === 0);
	const totalPending = pending.reduce((s, o) => s + o.value_cents, 0);
	const totalRecorded = owedToMe.reduce((s, o) => s + o.value_cents, 0);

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
		await markOwedAsPaid(id, toDateStr(), payingAccountId);
		setPayingId(null);
		setPayingAccountId(0);
		fetchAll();
	};

	const handleDeleteOwed = async (id: number) => {
		await deleteOwedToMe(id);
		fetchAll();
	};


	const openAdd = () => {
		if (tab === "my-debts") {
			setEditingDebt(undefined);
			setShowDebtModal(true);
		} else {
			setShowOwedModal(true);
		}
	};

	return (
		<main id="debts-v2">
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

			{/* ── tabs + add ── */}
			<div className="db-top">
				<div className="db-tabs">
					<button
						type="button"
						className={tab === "my-debts" ? "is-active" : ""}
						onClick={() => setTab("my-debts")}
					>
						My debts ({myDebts.length})
					</button>
					<button
						type="button"
						className={tab === "owed-to-me" ? "is-active" : ""}
						onClick={() => setTab("owed-to-me")}
					>
						Owed to me ({owedToMe.length})
					</button>
				</div>
				<button type="button" className="db-add" onClick={openAdd}>
					Add record
				</button>
			</div>

			{/* ══ MY DEBTS TAB ══ */}
			{tab === "my-debts" && (
				<div className="db-layout">
					{myDebts.length === 0 ? (
						<section className="db-card db-clear">
							<p className="db-clear-title">No debts</p>
							<p className="db-clear-note">
								Nothing is owed to anyone. A loan or an instalment plan goes in with “Add record”.
							</p>
						</section>
					) : (
					<section className="db-card db-table">
						<div className="db-row is-head is-debts">
							<span>Origin</span>
							<span>Creditor</span>
							<span className="is-right">Updated value</span>
							<span className="is-right">CET</span>
							<span className="is-right">Monthly</span>
							<span className="is-right">Payments left</span>
							<span />
						</div>

						{myDebts.map((d) => (
							<div key={d.id} className="db-row is-debts">
								<span className="db-person">{d.origin}</span>
								<span className="db-mono">{d.creditor_name ?? "—"}</span>
								<span className="db-amount is-red">
									{centsToBrl(d.value_cents)}
								</span>
								<span className="db-mono is-right">{d.cet.toFixed(2)}%</span>
								<span className="db-mono is-right">
									{centsToBrl(d.monthly_payment_cents)}
								</span>
								<span className="db-mono is-right">
									{d.outstanding_payments}
								</span>
								<span className="db-tools">
									<button
										type="button"
										onClick={() => {
											setEditingDebt(d);
											setShowDebtModal(true);
										}}
										aria-label="Edit debt"
									>
										<Pencil size={12} />
									</button>
									<button
										type="button"
										className="is-danger"
										onClick={() => handleDeleteDebt(d.id)}
										aria-label="Delete debt"
									>
										<X size={12} />
									</button>
								</span>
							</div>
						))}

						<div className="db-foot">
							<span>
								Total recorded debt: <strong>{centsToBrl(totalDebt)}</strong>
							</span>
							<span className={`is-${diagnosis.cls}`}>
								{commitmentPct.toFixed(1)}% of income committed
							</span>
						</div>
					</section>
					)}

					<aside className="db-card db-summary">
						<h2>Summary</h2>
						<div className="db-summary-rows">
							<div>
								<span>Total debt</span>
								<strong>{centsToBrl(totalDebt)}</strong>
							</div>
							<div>
								<span>Weighted CET</span>
								<strong>{weightedCet.toFixed(2)}%</strong>
							</div>
							<div>
								<span>Paid each month</span>
								<strong>{centsToBrl(totalMonthly)}</strong>
							</div>

							<hr />

							<div>
								<span>Monthly income</span>
								<Link
									to="/finance?tab=budget"
									className="db-income"
									title="Change it on the Budget tab"
								>
									{centsToBrl(monthlyIncomeCents)}
								</Link>
							</div>
							<div>
								<span>Income committed</span>
								<strong className={`is-${diagnosis.cls}`}>
									{commitmentPct.toFixed(1)}%
								</strong>
							</div>
							<div>
								<span>Diagnosis</span>
								<strong className={`is-${diagnosis.cls}`}>
									{diagnosis.text}
								</strong>
							</div>
						</div>
					</aside>
				</div>
			)}

			{/* ══ OWED TO ME TAB ══ */}
			{tab === "owed-to-me" && (
				<section className="db-card db-table">
					<div className="db-row is-head is-owed">
						<span>Person</span>
						<span className="is-right">Value</span>
						<span>Description</span>
						<span>From account</span>
						<span>Received in</span>
						<span>Date</span>
						<span>Status</span>
						<span />
					</div>

					{owedToMe.length === 0 && (
						<div className="db-empty">Nobody owes you anything.</div>
					)}

					{/* what is still owed first; what has been paid back steps back below it */}
					{[...owedToMe]
						.sort((a, c) => a.is_paid - c.is_paid)
						.map((o) => (
						<div key={o.id} className={`db-row is-owed${o.is_paid ? " is-settled" : ""}`}>
							<span className="db-person">{o.person_name}</span>
							<span className="db-amount is-accent">
								{centsToBrl(o.value_cents)}
							</span>
							<span className="db-obs">{o.description ?? "—"}</span>
							<span className="db-mono">{o.from_account_name}</span>
							<span className="db-mono">{o.to_account_name ?? "—"}</span>
							<span className="db-mono is-muted">
								{formatDate(o.created_date)}
							</span>
							<span>
								<i className={`db-status ${o.is_paid ? "is-paid" : "is-pending"}`}>
									{o.is_paid ? "Paid" : "Pending"}
								</i>
							</span>
							<span className="db-tools">
								{!o.is_paid &&
									(payingId === o.id ? (
										<span className="db-pay">
											<select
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
												className="is-confirm"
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
										</span>
									) : (
										<button
											type="button"
											className="db-pay-btn"
											onClick={() => {
												setPayingId(o.id);
												setPayingAccountId(accounts[0]?.id ?? 0);
											}}
										>
											Pay
										</button>
									))}
								<button
									type="button"
									className="is-danger"
									onClick={() => handleDeleteOwed(o.id)}
									aria-label="Delete record"
								>
									<X size={12} />
								</button>
							</span>
						</div>
					))}

					<div className="db-foot">
						<span>
							{copy.reimbursable} <strong>{centsToBrl(totalRecorded)}</strong>
						</span>
						{pending.length === 0 ? (
							<span className="is-positive">{copy.settled}</span>
						) : (
							<span className="is-warning">
								{pending.length} pending · {centsToBrl(totalPending)}{" "}
								outstanding
							</span>
						)}
					</div>
				</section>
			)}
		</main>
	);
};

export default Debts;
