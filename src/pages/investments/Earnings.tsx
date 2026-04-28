import { Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import AddEarningModal from "../../components/investments/AddEarningModal";
import {
	getActiveAccounts,
	setAccountBalance,
} from "../../services/db/finance";
import { deleteEarning, getAllEarnings } from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import { formatDate } from "../../services/investmentsHelper";
import type { Account, Earning } from "../../types/IFinance";

const Earnings: React.FC = () => {
	const [earnings, setEarnings] = useState<Earning[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [showAdd, setShowAdd] = useState(false);

	const fetchAll = async () => {
		const [e, accs] = await Promise.all([
			getAllEarnings(),
			getActiveAccounts(),
		]);
		setEarnings(e);
		setAccounts(accs.filter((a) => a.type === "investment"));
	};

	useEffect(() => {
		fetchAll();
	}, []);

	const handleDelete = async (earning: Earning) => {
		const account = accounts.find((a) => a.name === earning.broker);
		await deleteEarning(earning.id);
		// Reverse the balance addition
		if (account) {
			await setAccountBalance(
				account.id,
				account.balance_cents - earning.total_cents,
			);
		}
		fetchAll();
	};

	const totalEarnings = earnings.reduce((s, e) => s + e.total_cents, 0);

	return (
		<main id="earnings">
			{showAdd && (
				<AddEarningModal
					accounts={accounts}
					onSave={fetchAll}
					onClose={() => setShowAdd(false)}
				/>
			)}

			{/* ── header ── */}
			<div className="earn-header">
				<div className="earn-header-left">
					<h1>Earnings</h1>
					{earnings.length > 0 && (
						<span className="earn-total">
							Total: <strong>{centsToBrl(totalEarnings)}</strong>
						</span>
					)}
				</div>
				<button
					type="button"
					className="earn-add-btn"
					onClick={() => setShowAdd(true)}
				>
					<Plus size={13} /> Add Earning
				</button>
			</div>

			{/* ── table ── */}
			<div className="earn-table-wrap">
				{earnings.length === 0 ? (
					<div className="earn-empty">No earnings recorded yet.</div>
				) : (
					<table className="earn-table">
						<thead>
							<tr>
								<th>Date</th>
								<th>Ticker</th>
								<th>Type</th>
								<th>Qty</th>
								<th>Per Share</th>
								<th>Total</th>
								<th>Broker</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{earnings.map((e) => (
								<tr key={e.id}>
									<td>{formatDate(e.date)}</td>
									<td className="earn-ticker">{e.ticker}</td>
									<td>
										<span
											className={`earn-type-badge ${e.type.toLowerCase().replace(" ", "-")}`}
										>
											{e.type}
										</span>
									</td>
									<td>{e.quantity}</td>
									<td>{centsToBrl(e.price_cents)}</td>
									<td className="earn-total-cell">
										{centsToBrl(e.total_cents)}
									</td>
									<td className="earn-broker">{e.broker}</td>
									<td>
										<button
											type="button"
											className="earn-delete"
											onClick={() => handleDelete(e)}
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
		</main>
	);
};

export default Earnings;
