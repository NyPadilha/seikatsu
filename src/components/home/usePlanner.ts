import { useEffect, useState } from "react";
import {
	createPlannerBlock,
	deletePlannerBlock,
	getAllPlannerBlocks,
	getPlannerSettings,
	type PlannerBlock,
	type PlannerMode,
	type PlannerSettings,
	savePlannerSettings,
} from "../../services/db/planner";
import { duration, hhmm } from "./words";

export const modeFor = (date: Date): PlannerMode =>
	date.getDay() === 0 || date.getDay() === 6 ? "weekend" : "weekday";

const DEFAULT_SETTINGS: PlannerSettings = {
	sleep_start: 1380,
	sleep_minutes: 480,
	fasting_start: 1200,
	fasting_minutes: 960,
};

/**
 * The planner of one mode (weekday or weekend), with what edits it. It is read
 * again whenever `reloadKey` changes.
 */
export const usePlanner = (mode: PlannerMode, reloadKey?: string) => {
	const [settings, setSettings] = useState<PlannerSettings>(DEFAULT_SETTINGS);
	const [blocks, setBlocks] = useState<PlannerBlock[]>([]);
	const [ready, setReady] = useState(false);

	const load = async (m: PlannerMode) => {
		const [s, b] = await Promise.all([getPlannerSettings(m), getAllPlannerBlocks(m)]);
		setSettings(s);
		setBlocks([...b].sort((x, y) => x.start_minutes - y.start_minutes));
		setReady(true);
	};

	useEffect(() => {
		load(mode);
	}, [mode, reloadKey]);

	return {
		settings,
		blocks,
		ready,
		saveSettings: async (next: PlannerSettings) => {
			setSettings(next);
			await savePlannerSettings(mode, next);
		},
		addBlock: async (block: Omit<PlannerBlock, "id" | "mode">) => {
			await createPlannerBlock({ ...block, mode });
			await load(mode);
		},
		removeBlock: async (id: number) => {
			await deletePlannerBlock(id);
			await load(mode);
		},
	};
};

// ── reading the day ──────────────────────────────────────────────────────────

/** is minute m inside the span that starts at `start` and lasts `len` (may cross midnight)? */
const within = (m: number, start: number, len: number) => (m - start + 1440) % 1440 < len;

/** minutes from a to b going forward round the clock */
const ahead = (a: number, b: number) => (b - a + 1440) % 1440;

export interface Moment {
	/** what is happening now, if anything */
	current: { label: string; end: number; sleep: boolean } | null;
	/** what comes next, when nothing is happening */
	next: { label: string; start: number; sleep: boolean } | null;
}

export const momentAt = (
	nowMin: number,
	settings: PlannerSettings,
	blocks: PlannerBlock[],
): Moment => {
	const sleepEnd = (settings.sleep_start + settings.sleep_minutes) % 1440;
	if (within(nowMin, settings.sleep_start, settings.sleep_minutes))
		return { current: { label: "Sleep", end: sleepEnd, sleep: true }, next: null };
	const block = blocks.find((b) => nowMin >= b.start_minutes && nowMin < b.end_minutes);
	if (block) return { current: { label: block.label, end: block.end_minutes, sleep: false }, next: null };

	const upcoming = [
		...blocks.map((b) => ({ label: b.label, start: b.start_minutes, sleep: false })),
		{ label: "sleep", start: settings.sleep_start, sleep: true },
	].sort((a, b) => ahead(nowMin, a.start) - ahead(nowMin, b.start));
	return { current: null, next: upcoming[0] ?? null };
};

/** the header's two lines: what now is, and how long it lasts */
export const describeMoment = (nowMin: number, m: Moment): { head: string; left: string } => {
	if (m.current) {
		return {
			head: `${m.current.label} until ${hhmm(m.current.end)}`,
			left: `${duration(ahead(nowMin, m.current.end))} left`,
		};
	}
	if (m.next) {
		return {
			head: `Free until ${m.next.label} at ${hhmm(m.next.start)}`,
			left: `${duration(ahead(nowMin, m.next.start))} left`,
		};
	}
	return { head: "Free", left: "nothing planned" };
};

export type HourKind = "block" | "sleep" | "fast-start" | "fast-end" | "now";

export interface HourRow {
	key: string;
	min: number;
	kind: HourKind;
	label: string;
	note: string;
	color?: string;
	blockId?: number;
	past: boolean;
	now: boolean;
}

/**
 * The day as a list of hours: each activity, the fast's two ends and sleep. When
 * `nowMin` is given the hours already gone are marked, and where nothing is
 * happening a "now" line is set in its place.
 */
export const hoursOf = (
	settings: PlannerSettings,
	blocks: PlannerBlock[],
	nowMin: number | null,
): HourRow[] => {
	const fastEnd = (settings.fasting_start + settings.fasting_minutes) % 1440;
	const live = nowMin !== null;
	const n = nowMin ?? -1;
	const moment = live ? momentAt(n, settings, blocks) : null;

	const rows: HourRow[] = blocks.map((b) => ({
		key: `b${b.id}`,
		min: b.start_minutes,
		kind: "block",
		label: b.label,
		note: duration(b.end_minutes - b.start_minutes),
		color: b.color,
		blockId: b.id,
		past: live && b.end_minutes <= n,
		now: live && n >= b.start_minutes && n < b.end_minutes,
	}));
	rows.push(
		{
			key: "fast-end",
			min: fastEnd,
			kind: "fast-end",
			label: "The fast ends",
			note: "",
			past: live && fastEnd <= n,
			now: false,
		},
		{
			key: "fast-start",
			min: settings.fasting_start,
			kind: "fast-start",
			label: "The fast begins",
			note: "",
			past: live && settings.fasting_start <= n,
			now: false,
		},
		{
			key: "sleep",
			min: settings.sleep_start,
			kind: "sleep",
			label: "Sleep",
			note: duration(settings.sleep_minutes),
			past: false,
			now: live && moment?.current?.sleep === true && settings.sleep_start <= n,
		},
	);

	// nothing on the list is happening now (or it is the small hours, still asleep): say so in place
	if (live && !rows.some((r) => r.now)) {
		rows.push({
			key: "now",
			min: n,
			kind: "now",
			label: moment?.current?.sleep ? "Now — asleep" : "Now — free",
			note: moment?.current?.sleep ? `until ${hhmm(moment.current.end)}` : "",
			past: false,
			now: true,
		});
	}

	const order: Record<HourKind, number> = { "fast-end": 0, block: 1, now: 2, "fast-start": 3, sleep: 4 };
	return rows.sort((a, b) => a.min - b.min || order[a.kind] - order[b.kind]);
};
