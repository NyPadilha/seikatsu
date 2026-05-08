import { Smartphone, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { getOpenCreditBills } from "../../services/db/finance";
import {
	importMobileTransaction,
	getMobilePendingTransactions,
	type MobileTransaction,
} from "../../services/db/mobileSync";
import { centsToBrl } from "../../services/formats";
import type { Account, Category, CreditBill } from "../../types/IFinance";

interface MobileImportModalProps {
	accounts:   Account[];
	categories: Category[];
	onImport:   () => void;
	onClose:    () => void;
}

const TYPE_LABEL: Record<string, string> = {
	income:   "Income",
	expense:  "Expense",
	transfer: "Transfer",
	bill:     "Pay Bill",
};
const TYPE_COLOR: Record<string, string> = {
	income:   "#008043",
	expense:  "#ef4444",
	transfer: "#f59e0b",
	bill:     "#a855f7",
};

// Per-row editable state
interface RowState {
	account_id:      number;
	from_account_id: number;
	to_account_id:   number;
	category_id:     number;
	bill_id:         number;
	skip:            boolean;
}

const MobileImportModal: React.FC<MobileImportModalProps> = ({
	accounts,
	categories,
	onImport,
	onClose,
}) => {
	const [pending, setPending]   = useState<MobileTransaction[]>([]);
	const [bills,   setBills]     = useState<CreditBill[]>([]);
	const [rows,    setRows]      = useState<RowState[]>([]);
	const [loading, setLoading]   = useState(false);
	const [status,  setStatus]    = useState<string | null>(null);

	useEffect(() => {
		(async () => {
			const [txs, openBills] = await Promise.all([
				getMobilePendingTransactions(),
				getOpenCreditBills(),
			]);
			setPending(txs);
			setBills(openBills);
			setRows(txs.map((tx) => ({
				account_id:      tx.account_id      ?? accounts[0]?.id ?? 0,
				from_account_id: tx.from_account_id ?? accounts[0]?.id ?? 0,
				to_account_id:   tx.to_account_id   ?? accounts[0]?.id ?? 0,
				category_id:     tx.category_id     ?? categories[0]?.id ?? 0,
				bill_id:         openBills[0]?.id   ?? 0,
				skip:            false,
			})));
		})();
	}, [accounts, categories]);

	const updateRow = (i: number, patch: Partial<RowState>) =>
		setRows((prev) => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));

	const handleImportAll = async () => {
		setLoading(true);
		setStatus(null);
		let imported = 0;
		let failed   = 0;
		for (let i = 0; i < pending.length; i++) {
			if (rows[i].skip) continue;
			try {
				await importMobileTransaction(pending[i], rows[i]);
				imported++;
			} catch (e) {
				failed++;
				console.error(`Failed to import tx ${pending[i].id}:`, e);
			}
		}
		setStatus(`Imported ${imported} transaction${imported !== 1 ? "s" : ""}${failed ? ` (${failed} failed)` : ""}.`);
		onImport();
		setLoading(false);
	};

	const bankAccounts   = accounts.filter((a) => a.type !== "credit" && a.type !== "investment");
	const allAccounts    = accounts;
	const creditAccounts = accounts.filter((a) => a.type === "credit");
	const incomeCategories  = categories.filter((c) => c.type === "income");
	const expenseCategories = categories.filter((c) => c.type === "expense");

	return (
		<div className="daily-modal-backdrop" onClick={onClose}>
			<div
				className="daily-modal mobile-import-modal"
				onClick={(e) => e.stopPropagation()}
			>
				<button type="button" className="modal-close" onClick={onClose}>
					<X size={14} />
				</button>

				<div className="mobile-import-header">
					<Smartphone size={16} />
					<h2>Mobile Import</h2>
					<span className="mobile-import-count">{pending.length} pending</span>
				</div>

				{pending.length === 0 ? (
					<p className="mobile-import-empty">No pending mobile transactions.</p>
				) : (
					<>
						<div className="mobile-import-list">
							{pending.map((tx, i) => {
								const row    = rows[i];
								if (!row) return null;
								const cats   = tx.type === "income" ? incomeCategories : expenseCategories;
								const fmtDate = tx.date.slice(8) + "/" + tx.date.slice(5, 7);

								return (
									<div
										key={tx.id}
										className={`mobile-import-row ${row.skip ? "skipped" : ""}`}
									>
										<div className="mir-top">
											<span
												className="mir-type"
												style={{ color: TYPE_COLOR[tx.type] }}
											>
												{TYPE_LABEL[tx.type]}
											</span>
											<span className="mir-date">{fmtDate}</span>
											<span className="mir-amount">{centsToBrl(tx.value_cents)}</span>
											<label className="mir-skip">
												<input
													type="checkbox"
													checked={row.skip}
													onChange={(e) => updateRow(i, { skip: e.target.checked })}
												/>
												Skip
											</label>
										</div>

										{tx.description && (
											<p className="mir-desc">{tx.description}</p>
										)}

										{!row.skip && (
											<div className="mir-fields">
												{/* income / expense */}
												{(tx.type === "income" || tx.type === "expense") && (
													<>
														<select
															value={row.account_id}
															onChange={(e) => updateRow(i, { account_id: Number(e.target.value) })}
														>
															{(tx.type === "income" ? allAccounts : bankAccounts).map((a) => (
																<option key={a.id} value={a.id}>{a.name}</option>
															))}
														</select>
														<select
															value={row.category_id}
															onChange={(e) => updateRow(i, { category_id: Number(e.target.value) })}
														>
															{cats.map((c) => (
																<option key={c.id} value={c.id}>{c.name}</option>
															))}
														</select>
													</>
												)}

												{/* transfer */}
												{tx.type === "transfer" && (
													<>
														<select
															value={row.from_account_id}
															onChange={(e) => updateRow(i, { from_account_id: Number(e.target.value) })}
														>
															<option value={0} disabled>From…</option>
															{bankAccounts.map((a) => (
																<option key={a.id} value={a.id}>{a.name}</option>
															))}
														</select>
														<span className="mir-arrow">→</span>
														<select
															value={row.to_account_id}
															onChange={(e) => updateRow(i, { to_account_id: Number(e.target.value) })}
														>
															<option value={0} disabled>To…</option>
															{allAccounts.map((a) => (
																<option key={a.id} value={a.id}>{a.name}</option>
															))}
														</select>
													</>
												)}

												{/* pay bill */}
												{tx.type === "bill" && (
													<>
														<select
															value={row.from_account_id}
															onChange={(e) => updateRow(i, { from_account_id: Number(e.target.value) })}
														>
															{bankAccounts.map((a) => (
																<option key={a.id} value={a.id}>{a.name}</option>
															))}
														</select>
														<span className="mir-arrow">→</span>
														<select
															value={row.bill_id}
															onChange={(e) => updateRow(i, { bill_id: Number(e.target.value) })}
														>
															<option value={0} disabled>Select bill…</option>
															{bills.map((b) => (
																<option key={b.id} value={b.id}>
																	{b.due_date} — {centsToBrl(b.total_cents - b.paid_cents)} remaining
																</option>
															))}
														</select>
													</>
												)}
											</div>
										)}
									</div>
								);
							})}
						</div>

						{status && <p className="mobile-import-status">{status}</p>}

						<button
							type="button"
							className="mobile-import-btn"
							onClick={handleImportAll}
							disabled={loading || rows.every((r) => r.skip)}
						>
							{loading ? "Importing…" : `Import ${rows.filter((r) => !r.skip).length} Transactions`}
						</button>
					</>
				)}
			</div>
		</div>
	);
};

export default MobileImportModal;
