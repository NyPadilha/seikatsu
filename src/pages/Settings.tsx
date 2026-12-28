import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { save } from "@tauri-apps/plugin-dialog";
import type React from "react";
import { useEffect, useState } from "react";
import PageTitle from "../components/art/PageTitle";
import { MONTHS, toDateStr } from "../services/dates";
import { getAppSetting, setAppSetting } from "../services/db/appSettings";
import { getAllTransactionsForExport } from "../services/db/finance";
import { syncGcal } from "../services/gcalSync";
import { getBrapiToken, setBrapiToken } from "../services/investmentsHelper";

const mb = (bytes: number) => `${(bytes / 1_048_576).toFixed(2)} MB`;

const csvCell = (v: string | number | null) => {
	const s = String(v ?? "");
	return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** "28 Dec 2026, 14:05", the same in any system language */
const stamp = (d: Date) =>
	`${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

type Note = { text: string; tone: "ok" | "warn" | "wait" };

/** what the last action came to, said under the tools that started it */
const Notice: React.FC<{ note: Note | null }> = ({ note }) =>
	note ? (
		<p className={`st-note is-${note.tone}`} role="status">
			{note.text}
		</p>
	) : null;

// what the calendar mirrors, and as what
const MIRRORS: [string, string][] = [
	["Trips", "events"],
	["Goal deadlines", "events"],
	["DARF due dates", "events"],
	["Week planner workouts", "events"],
	["Daily reading pace", "tasks to tick off"],
];

const Settings: React.FC = () => {
	const [info, setInfo] = useState<{ path: string; size_bytes: number } | null>(null);
	const [version, setVersion] = useState("");
	const [token, setToken] = useState(getBrapiToken());
	const [fileNote, setFileNote] = useState<Note | null>(null);
	const [calNote, setCalNote] = useState<Note | null>(null);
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
		getAppSetting("gcal_last_sync").then((v) => v && setLastSync(stamp(new Date(v))));
	}, []);

	const backup = async () => {
		const dest = await save({
			defaultPath: `seikatsu-backup-${toDateStr()}.db`,
			filters: [{ name: "SQLite database", extensions: ["db"] }],
		});
		if (!dest) return;
		try {
			const bytes = await invoke<number>("backup_db", { dest });
			setFileNote({ text: `Backup saved (${mb(bytes)}).`, tone: "ok" });
		} catch (e) {
			setFileNote({ text: `Backup failed: ${e}`, tone: "warn" });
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
			setFileNote({ text: `Exported ${rows.length} transactions.`, tone: "ok" });
		} catch (e) {
			setFileNote({ text: `Export failed: ${e}`, tone: "warn" });
		}
	};

	const saveGcalCreds = async (id: string, secret: string) => {
		await setAppSetting("gcal_client_id", id.trim());
		await setAppSetting("gcal_client_secret", secret.trim());
	};

	const connect = async () => {
		if (!gcalId.trim() || !gcalSecret.trim()) {
			setCalNote({ text: "Fill in the OAuth client ID and secret first.", tone: "warn" });
			return;
		}
		setBusy(true);
		setCalNote({ text: "Waiting for Google in your browser…", tone: "wait" });
		try {
			await saveGcalCreds(gcalId, gcalSecret);
			const refresh = await invoke<string>("gcal_connect", {
				clientId: gcalId.trim(),
				clientSecret: gcalSecret.trim(),
			});
			await setAppSetting("gcal_refresh_token", refresh);
			setGcalConnected(true);
			setCalNote({ text: "Google Calendar connected.", tone: "ok" });
		} catch (e) {
			setCalNote({ text: `Connection failed: ${e}`, tone: "warn" });
		} finally {
			setBusy(false);
		}
	};

	const sync = async () => {
		setBusy(true);
		setCalNote({ text: "Building and syncing events…", tone: "wait" });
		try {
			const r = await syncGcal();
			if (r === null) throw new Error("not connected");
			setLastSync(stamp(new Date()));
			setCalNote({
				text: `Synced ${r.events} events and ${r.tasks} tasks. If you don't see them, tick "Seikatsu" and "Tasks" in Google Calendar's sidebar.`,
				tone: "ok",
			});
		} catch (e) {
			setCalNote({ text: `Sync failed: ${e}`, tone: "warn" });
		} finally {
			setBusy(false);
		}
	};

	return (
		<main id="settings-v2">
			<header className="st-header">
				<PageTitle title="Settings" />
				<div className="st-stats">
					<div>
						<span>Database</span>
						<strong>{info ? mb(info.size_bytes) : "—"}</strong>
					</div>
					<div>
						<span>Version</span>
						<strong>{version ? `v${version}` : "—"}</strong>
					</div>
				</div>
			</header>

			<div className="st-columns">
				<div className="st-column">
					<section className="st-card">
						<h2 className="st-heading">Backup</h2>
						<p className="st-lede">
							Everything lives in one SQLite file. Copy it somewhere safe now and then: there is no
							cloud behind it.
						</p>
						<p className="st-path" title={info?.path}>
							{info ? info.path : "Reading where the file is…"}
						</p>
						<div className="st-actions">
							<button type="button" className="st-btn is-primary" onClick={backup}>
								Back up the database…
							</button>
							<button type="button" className="st-btn" onClick={exportCsv}>
								Export transactions as CSV…
							</button>
						</div>
						<Notice note={fileNote} />
					</section>

					<section className="st-card">
						<h2 className="st-heading">Live prices</h2>
						<p className="st-lede">
							The investment pages take their prices from brapi.dev, where a token is free.
						</p>
						<label className="st-field">
							<span>Token</span>
							<input
								type="password"
								placeholder="paste your token"
								value={token}
								onChange={(e) => {
									setToken(e.target.value);
									setBrapiToken(e.target.value.trim());
								}}
							/>
						</label>
						<p className="st-hint">{token.trim() ? "Saved as you type." : "No token saved yet."}</p>
					</section>
				</div>

				<section className="st-card st-calendar">
					<div className="st-card-head">
						<h2 className="st-heading">Google Calendar</h2>
						<span className={`st-seal${gcalConnected ? " is-on" : ""}`}>
							{gcalConnected ? "Connected" : "Not connected"}
						</span>
					</div>
					<p className="st-lede">
						Mirrors the app into a “Seikatsu” calendar and a “Seikatsu” task list. Money stays out
						of it. Every sync updates and removes entries, so the calendar always matches the app.
					</p>
					<ul className="st-mirrors">
						{MIRRORS.map(([what, as]) => (
							<li key={what}>
								<span>{what}</span>
								<em>{as}</em>
							</li>
						))}
					</ul>
					<div className="st-grid">
						<label className="st-field">
							<span>OAuth client ID</span>
							<input
								type="text"
								placeholder="…apps.googleusercontent.com"
								value={gcalId}
								onChange={(e) => setGcalId(e.target.value)}
								onBlur={() => saveGcalCreds(gcalId, gcalSecret)}
							/>
						</label>
						<label className="st-field">
							<span>OAuth client secret</span>
							<input
								type="password"
								placeholder="the client secret"
								value={gcalSecret}
								onChange={(e) => setGcalSecret(e.target.value)}
								onBlur={() => saveGcalCreds(gcalId, gcalSecret)}
							/>
						</label>
					</div>
					<div className="st-actions">
						<button
							type="button"
							className={`st-btn${gcalConnected ? "" : " is-primary"}`}
							onClick={connect}
							disabled={busy}
						>
							{gcalConnected ? "Reconnect…" : "Connect Google Calendar…"}
						</button>
						{gcalConnected && (
							<button type="button" className="st-btn is-primary" onClick={sync} disabled={busy}>
								Sync now
							</button>
						)}
						<button
							type="button"
							className="st-link"
							onClick={() => setShowHowTo(!showHowTo)}
							aria-expanded={showHowTo}
						>
							{showHowTo ? "Hide the setup" : "How do I set this up?"}
						</button>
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
							<span>Sync by itself when the app opens</span>
						</label>
					)}
					{lastSync && <p className="st-last">Last synced {lastSync}</p>}
					<Notice note={calNote} />
					{showHowTo && (
						<ol className="st-steps">
							<li>Open console.cloud.google.com and create a project (any name).</li>
							<li>
								APIs &amp; Services → Library → enable "Google Calendar API" and "Google Tasks
								API" (the reading pace syncs as checkable tasks).
							</li>
							<li>
								APIs &amp; Services → OAuth consent screen → External → fill the app name and your
								email → add yourself under Test users.
							</li>
							<li>
								Credentials → Create credentials → OAuth client ID → type <strong>Desktop app</strong>{" "}
								→ copy the Client ID and Client Secret above.
							</li>
							<li>
								Got "Access blocked / app not verified"? Your Gmail is missing from the testers: OAuth
								consent screen (or Audience) → <strong>Test users → Add users</strong> → add your own
								Gmail, then Connect again.
							</li>
							<li>
								In Testing mode Google expires the connection every 7 days. To stop that, set
								Publishing status to <strong>In production</strong> (Audience page). On the next
								Connect, click "Advanced → Go to Seikatsu (unsafe)" once. It's your own app, there is
								nothing unsafe about it.
							</li>
						</ol>
					)}
				</section>
			</div>
		</main>
	);
};

export default Settings;
