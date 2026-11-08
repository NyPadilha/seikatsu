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
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Brapi Token</h2>
				<p className="as-note">
					Get your free token at{" "}
					<a
						href="https://brapi.dev"
						target="_blank"
						rel="noreferrer"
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
					className="dy-modal-save"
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
