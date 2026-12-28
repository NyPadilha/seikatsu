import type React from "react";
import { useState } from "react";
import { useTheme } from "../../hooks/useTheme";
import type { PieData } from "../../types/IFinance";
import AllocationPie from "../finance/AllocationPie";
import { paneTone, reais } from "./tones";

interface PieCardProps {
	title: string;
	caption?: string;
	data: PieData[];
}

// One of the portfolio's wheels: a rose window in the Cathedral, a volvelle on
// vellum. Under it the key; pointing at a line lights its pane, and the middle
// of the wheel names what it holds.
const PieCard: React.FC<PieCardProps> = ({ title, caption, data }) => {
	const theme = useTheme();
	const [lit, setLit] = useState<number | null>(null);

	const parts = data
		.filter((d) => d.value > 0)
		.map((d, i) => ({ ...d, ...paneTone(theme, d.name, i) }));
	const total = parts.reduce((s, p) => s + p.value, 0);

	return (
		<section className="iv-pie">
			<AllocationPie
				title={title}
				note={caption}
				data={parts.map((p) => ({ name: p.name, value: p.value, tone: p.pane }))}
				hub={total > 0 ? reais(total) : "—"}
				hubNote={total > 0 ? "held" : "nothing yet"}
				lit={lit}
				onLight={setLit}
			/>
			{parts.length > 0 ? (
				<ul className="iv-key">
					{parts.map((p, k) => (
						<li
							key={p.name}
							className={lit === k ? "is-lit" : undefined}
							style={{ "--tone": p.mark } as React.CSSProperties}
							onMouseEnter={() => setLit(k)}
							onMouseLeave={() => setLit(null)}
						>
							<i />
							<span>{p.name}</span>
							<em>{Math.round((p.value / total) * 100)}%</em>
						</li>
					))}
				</ul>
			) : (
				<p className="iv-pie-empty">Nothing held here yet.</p>
			)}
		</section>
	);
};

export default PieCard;
