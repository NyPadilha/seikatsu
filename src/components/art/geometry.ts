// Shapes shared by the Cathedral and Scriptorium themes: rings, arches and glass.

/** point on a 24h ring: minute 0 at the top, clockwise */
export const pt = (cx: number, cy: number, r: number, min: number): [number, number] => {
	const a = (min / 1440) * Math.PI * 2 - Math.PI / 2;
	return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

const f = (n: number) => n.toFixed(1);

/** ring band between radii r1 < r2, from minute s to minute e (wraps past midnight) */
export const sector = (cx: number, cy: number, r1: number, r2: number, s: number, e: number): string => {
	let span = e - s;
	if (span <= 0) span += 1440;
	span = Math.min(span, 1439.9);
	const e2 = s + span;
	const large = span > 720 ? 1 : 0;
	const [x1, y1] = pt(cx, cy, r2, s);
	const [x2, y2] = pt(cx, cy, r2, e2);
	const [x3, y3] = pt(cx, cy, r1, e2);
	const [x4, y4] = pt(cx, cy, r1, s);
	return `M${f(x1)} ${f(y1)} A${r2} ${r2} 0 ${large} 1 ${f(x2)} ${f(y2)} L${f(x3)} ${f(y3)} A${r1} ${r1} 0 ${large} 0 ${f(x4)} ${f(y4)} Z`;
};

/** a pie slice between fractions f0 and f1 of the circle */
export const slice = (cx: number, cy: number, r1: number, r2: number, f0: number, f1: number) =>
	sector(cx, cy, r1, r2, f0 * 1440, Math.min(f1, 0.99999) * 1440);

/**
 * A true pointed arch over a w×h box, inset by i: two arcs of radius span×ratio meeting
 * at the apex (ratio 1 is the equilateral Gothic arch). `a` is where the arch springs.
 */
export const pointed = (w: number, h: number, i = 0, ratio = 0.72) => {
	const s = w - 2 * i;
	const r = s * ratio;
	const rise = Math.sqrt(r * r - (s / 2 - r) ** 2);
	const a = i + rise;
	return {
		a,
		d: `M${i} ${h - i} L${i} ${a} A${r} ${r} 0 0 1 ${w / 2} ${i} A${r} ${r} 0 0 1 ${w - i} ${a} L${w - i} ${h - i} Z`,
	};
};

/** a flattened four-centred (Tudor) arch whose curve takes the top `a` pixels */
export const tudor = (w: number, h: number, a: number, i = 0) =>
	`M${i} ${h - i} L${i} ${a} C${i} ${a * 0.35} ${w * 0.38} ${i + 7} ${w / 2} ${i} C${w * 0.62} ${i + 7} ${w - i} ${a * 0.35} ${w - i} ${a} L${w - i} ${h - i} Z`;

/** a rectangle with its corners cut at 45°, like dressed stone */
export const chamfer = (w: number, h: number, c: number, i = 0) =>
	`M${c + i} ${i} H${w - c - i} L${w - i} ${c + i} V${h - c - i} L${w - c - i} ${h - i} H${c + i} L${i} ${h - c - i} V${c + i} Z`;

/** small deterministic random numbers, so the glass looks the same on every render */
export const rng = (seed: number) => {
	let s = (seed * 7919 + 13) % 233280;
	return () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
};

/**
 * Hand-blown glass is never one even colour: each diamond quarry between the
 * leads gets its own slight tint. Cells line up with leadNet() of the same step.
 */
export const quarries = (w: number, h: number, step: number, seed: number) => {
	const rnd = rng(seed);
	const cells: { d: string; fill: string }[] = [];
	const n = Math.ceil((w + 2 * h) / step) + 2;
	const r = step / 2;
	for (let i = -2; i < n; i++) {
		for (let j = -2; j < n; j++) {
			const a = -h + (i + 0.5) * step;
			const b = (j + 0.5) * step;
			const cx = (a + b) / 2;
			const cy = (b - a) / 2;
			if (cx < -step || cx > w + step || cy < -step || cy > h + step) continue;
			const v = rnd();
			cells.push({
				d: `M${f(cx)} ${f(cy - r)} L${f(cx + r)} ${f(cy)} L${f(cx)} ${f(cy + r)} L${f(cx - r)} ${f(cy)} Z`,
				fill: v < 0.5 ? `rgba(0,0,0,${((0.5 - v) * 0.5).toFixed(3)})` : `rgba(255,255,255,${((v - 0.5) * 0.3).toFixed(3)})`,
			});
		}
	}
	return cells;
};

/** the diagonal lead lattice that holds the quarries */
/**
 * The same quarries, merged by tint into a score of paths instead of hundreds:
 * for glass that is drawn often (the rose windows, the year's band).
 */
export const quarryLayers = (w: number, h: number, step: number, seed: number) => {
	const rnd = rng(seed);
	const layers = new Map<string, string>();
	const n = Math.ceil((w + 2 * h) / step) + 2;
	const r = step / 2;
	for (let i = -2; i < n; i++) {
		for (let j = -2; j < n; j++) {
			const a = -h + (i + 0.5) * step;
			const b = (j + 0.5) * step;
			const cx = (a + b) / 2;
			const cy = (b - a) / 2;
			if (cx < -step || cx > w + step || cy < -step || cy > h + step) continue;
			const v = rnd();
			const o = v < 0.5 ? Math.round((0.5 - v) * 25) / 50 : Math.round((v - 0.5) * 15) / 50;
			if (o === 0) continue;
			const fill = v < 0.5 ? `rgba(0,0,0,${o})` : `rgba(255,255,255,${o})`;
			const d = `M${f(cx)} ${f(cy - r)} L${f(cx + r)} ${f(cy)} L${f(cx)} ${f(cy + r)} L${f(cx - r)} ${f(cy)} Z`;
			layers.set(fill, (layers.get(fill) ?? "") + d);
		}
	}
	return [...layers].map(([fill, d]) => ({ fill, d }));
};

export const leadNet = (w: number, h: number, step: number) => {
	let d = "";
	for (let x = -h; x < w + h; x += step) d += `M${x} 0 L${x + h} ${h} M${x} ${h} L${x + h} 0 `;
	return d;
};

// ── colours ──────────────────────────────────────────────────────────────────

const hsl = (hex: string): [number, number, number] => {
	const m = hex.replace("#", "").match(/.{2}/g);
	if (!m || m.length < 3) return [0, 0, 0.5];
	const [r, g, b] = m.slice(0, 3).map((x) => Number.parseInt(x, 16) / 255);
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	if (max === min) return [0, 0, l];
	const d = max - min;
	const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
	let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
	h *= 60;
	return [h, s, l];
};

/**
 * A planner block keeps the colour you gave it, translated into the theme's own
 * materials: the nearest glass (or pigment) by hue, and greys become clear glass (or ink).
 */
export const nearestTone = (hex: string, palette: string[], neutral: string): string => {
	const [h, s] = hsl(hex);
	if (s < 0.18) return neutral;
	let best = palette[0];
	let dist = 999;
	for (const c of palette) {
		const [ph] = hsl(c);
		const dd = Math.min(Math.abs(ph - h), 360 - Math.abs(ph - h));
		if (dd < dist) {
			dist = dd;
			best = c;
		}
	}
	return best;
};
