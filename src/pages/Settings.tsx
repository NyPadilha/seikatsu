import { invoke } from "@tauri-apps/api/core";
import { getVersion } from "@tauri-apps/api/app";
import { save } from "@tauri-apps/plugin-dialog";
import {
	CalendarDays,
	Database,
	FileDown,
	KeyRound,
	Settings as Gear,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { getAppSetting, setAppSetting } from "../services/db/appSettings";
import { getAllTransactionsForExport } from "../services/db/finance";
import { getBrapiToken, setBrapiToken } from "../services/investmentsHelper";
import { syncGcal } from "../services/gcalSync";
import { toDateStr } from "../services/dates";

const mb = (bytes: number) => `${(bytes / 1_048_576).toFixed(2)} MB`;

const csvCell = (v: string | number | null) => {
	const s = String(v ?? "");
	return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const Settings: React.FC = () => {
	const [info, setInfo] = useState<{ path: string; size_bytes: number } | null>(
		null,
	);
	const [version, setVersion] = useState("");
	const [token, setToken] = useState(getBrapiToken());
	const [status, setStatus] = useState("");
	const [gcalId, setGcalId] = useState("");
	const [gcalSecret, setGcalSecret] = useState("");
	const [gcalConnected, setGcalConnected] = useState(false);
	const [busy, setBusy] = useState(false);
	const [showHowTo, setShowHowTo] = useState(false);
	const [autoSync, setAutoSync] = useState(true);
	const [lastSync, setLastSync] = useState("");

	useEffect(() => {
		invoke<{ path: string; size_bytes: number }>("db_info")
			.then(setInfo)
			.catch(() => setInfo(null));
		getVersion().then(setVersion);
		getAppSetting("gcal_client_id").then((v) => setGcalId(v ?? ""));
		getAppSetting("gcal_client_secret").then((v) => setGcalSecret(v ?? ""));
		getAppSetting("gcal_refresh_token").then((v) => setGcalConnected(!!v));
		getAppSetting("gcal_auto_sync").then((v) => setAutoSync(v !== "0"));
		getAppSetting("gcal_last_sync").then(
			(v) => v && setLastSync(new Date(v).toLocaleString()),
		);
	}, []);

	const backup = async () => {
		const dest = await save({
			defaultPath: `seikatsu-backup-${toDateStr()}.db`,
			filters: [{ name: "SQLite database", extensions: ["db"] }],
		});
		if (!dest) return;
		try {
			const bytes = await invoke<number>("backup_db", { dest });
			setStatus(`Backup saved (${mb(bytes)}).`);
		} catch (e) {
			setStatus(`Backup failed: ${e}`);
		}
	};

	const exportCsv = async () => {
		const dest = await save({
			defaultPath: `seikatsu-transactions-${toDateStr()}.csv`,
			filters: [{ name: "CSV", extensions: ["csv"] }],
		});
		if (!dest) return;
		try {
			const rows = await getAllTransactionsForExport();
			const header = "date,type,value,category,group,account,fixed,obs";
			const body = rows.map((r) =>
				[
					r.date,
					r.type,
					(r.value_cents / 100).toFixed(2),
					csvCell(r.category_name),
					csvCell(r.group_name),
					csvCell(r.account_name),
					r.fixed ? "fixed" : "variable",
					csvCell(r.obs ?? ""),
				].join(","),
			);
			await invoke("save_text_file", {
				dest,
				content: [header, ...body].join("\n"),
			});
			setStatus(`Exported ${rows.length} transactions.`);
		} catch (e) {
			setStatus(`Export failed: ${e}`);
		}
	};

	const saveGcalCreds = async (id: string, secret: string) => {
		await setAppSetting("gcal_client_id", id.trim());
		await setAppSetting("gcal_client_secret", secret.trim());
	};

	const connect = async () => {
		if (!gcalId.trim() || !gcalSecret.trim()) {
			setStatus("Fill in the OAuth client id and secret first.");
			return;
		}
		setBusy(true);
		setStatus("Waiting for Google in your browser…");
		try {
			await saveGcalCreds(gcalId, gcalSecret);
			const refresh = await invoke<string>("gcal_connect", {
				clientId: gcalId.trim(),
				clientSecret: gcalSecret.trim(),
			});
			await setAppSetting("gcal_refresh_token", refresh);
			setGcalConnected(true);
			setStatus("Google Calendar connected.");
		} catch (e) {
			setStatus(`Connection failed: ${e}`);
		} finally {
			setBusy(false);
		}
	};

	const sync = async () => {
		setBusy(true);
		setStatus("Building and syncing events…");
		try {
			const r = await syncGcal();
			if (r === null) throw new Error("not connected");
			setLastSync(new Date().toLocaleString());
			setStatus(
				`Synced ${r.events} events and ${r.tasks} tasks. If you don't see them, tick "Seikatsu" and "Tasks" in Google Calendar's sidebar.`,
			);
		} catch (e) {
			setStatus(`Sync failed: ${e}`);
		} finally {
			setBusy(false);
		}
	};

	return (
		<main id="settings-v2">
			<h1>
				<Gear size={16} />
				Settings
			</h1>

			<section className="st-card">
				<h2>
					<Database size={13} />
					Backup
				</h2>
				<p>
					Everything lives in one SQLite file
					{info ? ` (${mb(info.size_bytes)})` : ""}. Copy it somewhere safe
					regularly — there is no cloud behind it.
				</p>
				{info && <code>{info.path}</code>}
				<div className="st-actions">
					<button type="button" className="is-primary" onClick={backup}>
						Backup database…
					</button>
					<button type="button" onClick={exportCsv}>
						<FileDown size={12} />
						Export transactions CSV…
					</button>
				</div>
			</section>

			<section className="st-card">
				<h2>
					<CalendarDays size={13} />
					Google Calendar
				</h2>
				<p>
					Mirrors trips, goal deadlines, DARF due dates and the week planner
					workouts into a "Seikatsu" calendar, and medicines &amp; supplements
					plus your daily reading pace into a "Seikatsu" Google Tasks list you
					can tick off right in Google Calendar. Money stays out of the
					calendar. Re-syncing updates and removes entries so everything
					always matches the app, and the app also syncs itself when it
					opens.{" "}
					<button
						type="button"
						className="st-link"
						onClick={() => setShowHowTo(!showHowTo)}
					>
						{showHowTo ? "Hide setup" : "How do I set this up?"}
					</button>
				</p>
				{showHowTo && (
					<ol className="st-steps">
						<li>Open console.cloud.google.com and create a project (any name).</li>
						<li>
							APIs &amp; Services → Library → enable "Google Calendar API"
							and "Google Tasks API" (medicines sync as checkable tasks).
						</li>
						<li>
							APIs &amp; Services → OAuth consent screen → External → fill the
							app name and your email → add yourself under Test users.
						</li>
						<li>
							Credentials → Create credentials → OAuth client ID → type{" "}
							<strong>Desktop app</strong> → copy the Client ID and Client
							Secret below.
						</li>
						<li>
							Got "Access blocked / app not verified"? Your Gmail is missing
							from the testers: OAuth consent screen (or Audience) →{" "}
							<strong>Test users → Add users</strong> → add your own Gmail,
							then Connect again.
						</li>
						<li>
							In Testing mode Google expires the connection every 7 days. To
							stop that, set Publishing status to{" "}
							<strong>In production</strong> (Audience page) — on the next
							Connect, click "Advanced → Go to Seikatsu (unsafe)" once. It's
							your own app, there is nothing unsafe about it.
						</li>
					</ol>
				)}
				<div className="st-grid">
					<input
						type="text"
						placeholder="OAuth Client ID (…apps.googleusercontent.com)"
						value={gcalId}
						onChange={(e) => setGcalId(e.target.value)}
						onBlur={() => saveGcalCreds(gcalId, gcalSecret)}
					/>
					<input
						type="password"
						placeholder="OAuth Client Secret"
						value={gcalSecret}
						onChange={(e) => setGcalSecret(e.target.value)}
						onBlur={() => saveGcalCreds(gcalId, gcalSecret)}
					/>
				</div>
				<div className="st-actions">
					<button
						type="button"
						className={gcalConnected ? "" : "is-primary"}
						onClick={connect}
						disabled={busy}
					>
						{gcalConnected ? "Reconnect…" : "Connect Google Calendar…"}
					</button>
					{gcalConnected && (
						<button
							type="button"
							className="is-primary"
							onClick={sync}
							disabled={busy}
						>
							Sync now
						</button>
					)}
				</div>
				{gcalConnected && (
					<label className="st-check">
						<input
							type="checkbox"
							checked={autoSync}
							onChange={(e) => {
								setAutoSync(e.target.checked);
								setAppSetting("gcal_auto_sync", e.target.checked ? "1" : "0");
							}}
						/>
						Sync automatically when the app opens
					</label>
				)}
				{lastSync && <p className="st-last">Last synced {lastSync}</p>}
			</section>

			<section className="st-card">
				<h2>
					<KeyRound size={13} />
					brapi token
				</h2>
				<p>
					Used for live prices on the investment pages. Get one free at
					brapi.dev.
				</p>
				<input
					type="password"
					placeholder="paste your token"
					value={token}
					onChange={(e) => {
						setToken(e.target.value);
						setBrapiToken(e.target.value.trim());
					}}
				/>
			</section>

			{status && <p className="st-status">{status}</p>}
			<p className="st-version">seikatsu v{version}</p>
		</main>
	);
};

export default Settings;
