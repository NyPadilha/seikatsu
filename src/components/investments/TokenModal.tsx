import { X } from "lucide-react";
import { useState } from "react";
import { getBrapiToken, setBrapiToken } from "../../services/investmentsHelper";

interface TokenModalProps {
	onSave: (token: string) => void;
	onClose: () => void;
}

const TokenModal: React.FC<TokenModalProps> = ({ onSave, onClose }) => {
	const [value, setValue] = useState(getBrapiToken());

	return (
		<div className="inv-modal-backdrop" onClick={onClose}>
			<div className="inv-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="inv-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2>Brapi Token</h2>
				<p style={{ fontSize: 11, color: "#B2B2B2", margin: 0 }}>
					Get your free token at{" "}
					<a
						href="https://brapi.dev"
						target="_blank"
						rel="noreferrer"
						style={{ color: "#E8B931" }}
					>
						brapi.dev
					</a>
				</p>
				<label>
					<span>API Token</span>
					<input
						type="text"
						value={value}
						onChange={(e) => setValue(e.target.value)}
						placeholder="your-token-here"
						autoFocus
					/>
				</label>
				<button
					type="button"
					className="inv-modal-save"
					onClick={() => {
						setBrapiToken(value);
						onSave(value);
						onClose();
					}}
				>
					Save Token
				</button>
			</div>
		</div>
	);
};

export default TokenModal;
