import { Database, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	getTursoToken,
	getTursoUrl,
	initTursoHabits,
	setTursoCredentials,
} from "../services/db/turso";

interface TursoSetupModalProps {
	onSave: () => void;
	onClose: () => void;
}

const TursoSetupModal: React.FC<TursoSetupModalProps> = ({ onSave, onClose }) => {
	const [url,   setUrl]   = useState(getTursoUrl());
	const [token, setToken] = useState(getTursoToken());
	const [status, setStatus] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const handleSave = async () => {
		if (!url.trim()) return;
		setLoading(true);
		setStatus(null);
		try {
			setTursoCredentials(url.trim(), token.trim());
			await initTursoHabits();
			setStatus("✓ Connected and tables ready.");
			onSave();
		} catch (e) {
			setStatus(`Error: ${e}`);
		}
		setLoading(false);
	};

	return (
		<div className="daily-modal-backdrop" onClick={onClose}>
			<div className="daily-modal turso-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="modal-close" onClick={onClose}>
					<X size={14} />
				</button>

				<div className="turso-modal-header">
					<Database size={18} />
					<h2>Turso Cloud Sync</h2>
				</div>
				<p className="turso-modal-desc">
					Connects habits to the cloud so your iPhone app reads the same data.
					One-time setup — credentials persist, no need to re-enter after rebuilding.
				</p>
				<ol className="turso-modal-steps">
					<li>Go to <strong>app.turso.tech</strong> → create a free account</li>
					<li>Click <strong>Create Database</strong> → name it (e.g. <em>seikatsu</em>)</li>
					<li>Open the database → copy the <strong>URL</strong> (starts with <code>libsql://</code>)</li>
					<li>Go to <strong>Generate Token</strong> → copy the token</li>
					<li>Paste both below and hit <strong>Save & Connect</strong></li>
				</ol>

				<label>
					<span>Database URL</span>
					<input
						type="text"
						value={url}
						onChange={(e) => setUrl(e.target.value)}
						placeholder="libsql://seikatsu-[org].turso.io"
					/>
				</label>
				<label>
					<span>Auth Token</span>
					<input
						type="password"
						value={token}
						onChange={(e) => setToken(e.target.value)}
						placeholder="eyJ..."
					/>
				</label>

				{status && (
					<p className={`turso-modal-status ${status.startsWith("Error") ? "error" : "ok"}`}>
						{status}
					</p>
				)}

				<div className="turso-modal-actions">
					<button
						type="button"
						className="cf-modal-save"
						onClick={handleSave}
						disabled={loading || !url.trim()}
					>
						{loading ? "Connecting…" : "Save & Connect"}
					</button>
				</div>
			</div>
		</div>
	);
};

export default TursoSetupModal;
