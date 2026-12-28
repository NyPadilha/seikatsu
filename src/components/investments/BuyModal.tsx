import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { adjustAccountBalance } from "../../services/db/finance";
import { createFixedIncome } from "../../services/db/investments";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import { INDEXERS } from "../../services/investmentsHelper";
import type { Account } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface BuyModalProps {
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const BuyModal: React.FC<BuyModalProps> = ({ accounts, onSave, onClose }) => {
	const [name, setName] = useState("");
	const [indexer, setIndexer] = useState("CDI");
	const [rate, setRate] = useState("");
	const [issuance, setIssuance] = useState(toDateStr());
	const [maturity, setMaturity] = useState("");
	const [quantity, setQuantity] = useState(1);
	const [appliedInput, setAppliedInput] = useState("");
	const [grossInput, setGrossInput] = useState("");
	const [netInput, setNetInput] = useState("");
	const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 0);
	const [loading, setLoading] = useState(false);

	const handleSave = async () => {
		const applied = brlInputToCents(appliedInput);
		const gross = brlInputToCents(grossInput) || applied;
		const net = brlInputToCents(netInput) || gross;
		if (!name.trim() || !rate.trim() || !maturity || !applied || quantity < 1)
			return;

		const account = accounts.find((a) => a.id === accountId);
		if (!account) return;

		setLoading(true);
		await createFixedIncome({
			name: name.trim(),
			indexer,
			rate: rate.trim(),
			issuance,
			maturity,
			quantity,
			applied_cents: applied, // total, not per unit
			gross_cents: gross,
			net_cents: net,
			broker: account.name,
		});

		await adjustAccountBalance(account.id, -applied);

		onSave();
		onClose();
		setLoading(false);
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Buy Fixed Income</h2>

				<label>
					<span>Name</span>
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="CDB BANCO XP S.A. - SET/2027"
						autoFocus
					/>
				</label>

				<div className="hd-row">
					<label>
						<span>Indexer</span>
						<select
							value={indexer}
							onChange={(e) => setIndexer(e.target.value)}
						>
							{INDEXERS.map((i) => (
								<option key={i} value={i}>
									{i}
								</option>
							))}
						</select>
					</label>
					<label>
						<span>Rate</span>
						<input
							type="text"
							value={rate}
							onChange={(e) => setRate(e.target.value)}
							placeholder="100% CDI"
						/>
					</label>
				</div>

				<div className="hd-row">
					<label>
						<span>Issuance Date</span>
						<input
							type="date"
							value={issuance}
							onChange={(e) => setIssuance(e.target.value)}
						/>
					</label>
					<label>
						<span>Maturity Date</span>
						<input
							type="date"
							value={maturity}
							onChange={(e) => setMaturity(e.target.value)}
						/>
					</label>
				</div>

				<div className="hd-row">
					<label>
						<span>Quantity</span>
						<input
							type="number"
							min={1}
							step={1}
							value={quantity}
							onChange={(e) =>
								setQuantity(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
							}
						/>
					</label>
					<label>
						<span>Total Applied (R$)</span>
						<input
							type="number"
							step="0.01"
							placeholder="1000.00"
							value={appliedInput}
							onChange={(e) => setAppliedInput(e.target.value)}
						/>
					</label>
				</div>

				<div className="hd-row">
					<label>
						<span>Current Gross Total (R$)</span>
						<input
							type="number"
							step="0.01"
							placeholder="= Applied if empty"
							value={grossInput}
							onChange={(e) => setGrossInput(e.target.value)}
						/>
					</label>
					<label>
						<span>Current Net Total (R$)</span>
						<input
							type="number"
							step="0.01"
							placeholder="= Gross if empty"
							value={netInput}
							onChange={(e) => setNetInput(e.target.value)}
						/>
					</label>
				</div>

				{quantity > 1 && appliedInput && (
					<p className="hd-note">
						Per unit:{" "}
						<strong>
							{centsToBrl(Math.round(brlInputToCents(appliedInput) / quantity))}
						</strong>
					</p>
				)}

				<label>
					<span>Broker Account</span>
					<select
						value={accountId}
						onChange={(e) => setAccountId(Number(e.target.value))}
					>
						{accounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name}
							</option>
						))}
					</select>
				</label>

				<button
					type="button"
					className="dy-modal-save is-income"
					onClick={handleSave}
					disabled={loading}
				>
					{loading ? "Saving..." : "Buy"}
				</button>
			</div>
		</div>
	);
};

export default BuyModal;
