import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createPaper } from "../../services/db/investments";
import { CATEGORIES } from "../../services/investmentsHelper";
import type { AssetCategory } from "../../types/IFinance";

interface AddPaperModalProps {
	onAdd: () => void;
	onClose: () => void;
}

const AddPaperModal: React.FC<AddPaperModalProps> = ({ onAdd, onClose }) => {
	const [ticker, setTicker] = useState("");
	const [name, setName] = useState("");
	const [category, setCategory] = useState<AssetCategory>("BR Stocks");
	const [sector, setSector] = useState("");
	const [subCategory, setSubCategory] = useState("");

	const handleSave = async () => {
		if (!ticker.trim() || !name.trim()) return;
		await createPaper({
			ticker: ticker.toUpperCase().trim(),
			name: name.trim(),
			category,
			sector: sector.trim(),
			sub_category: subCategory.trim(),
		});
		onAdd();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Add Paper</h2>
				<label>
					<span>Ticker</span>
					<input
						type="text"
						value={ticker}
						onChange={(e) => setTicker(e.target.value)}
						placeholder="VALE3"
					/>
				</label>
				<label>
					<span>Name</span>
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Vale S.A."
					/>
				</label>
				<label>
					<span>Category</span>
					<select
						value={category}
						onChange={(e) => setCategory(e.target.value as AssetCategory)}
					>
						{CATEGORIES.map((c) => (
							<option key={c} value={c}>
								{c}
							</option>
						))}
					</select>
				</label>
				<label>
					<span>Sector</span>
					<input
						type="text"
						value={sector}
						onChange={(e) => setSector(e.target.value)}
						placeholder="Mining"
					/>
				</label>
				<label>
					<span>Sub Category</span>
					<input
						type="text"
						value={subCategory}
						onChange={(e) => setSubCategory(e.target.value)}
						placeholder="Iron Ore"
					/>
				</label>
				<button type="button" className="dy-modal-save" onClick={handleSave}>
					Add Paper
				</button>
			</div>
		</div>
	);
};

export default AddPaperModal;
