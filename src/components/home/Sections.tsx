import type React from "react";
import { Link } from "react-router-dom";
import type { Theme } from "../../services/theme";
import Frame from "../art/Frame";
import { pointed } from "../art/geometry";
import { Glass, Initial, useSvgId } from "../art/Ornaments";
import { GLASS, PIGMENT, PIGMENT_TEXT } from "../art/palette";
import type { SectionCard } from "./useHomeData";

// the stone plaque under each window, in pixels
const PLAQUE = 132;

const Lines: React.FC<{ card: SectionCard }> = ({ card }) => (
	<>
		<p className="hm-sec-name">{card.name}</p>
		<p className="hm-sec-stat" title={card.stat}>
			{card.stat}
		</p>
		<p className={`hm-sec-gloss${card.tone ? ` is-${card.tone}` : ""}`} title={card.gloss}>
			{card.gloss}
		</p>
		{card.alert && (
			<p className="hm-sec-alert" title={card.alert}>
				<span className="manicule">&#9758;</span> {card.alert}
			</p>
		)}
		{card.reveal && (
			<p className="hm-sec-reveal" title={card.reveal}>
				{card.reveal}
			</p>
		)}
	</>
);

// Cathedral: a lancet window for each part of the app. The glass is dimmed until
// the hand comes near; then it is lit and the plaque says a little more.
const Lancet: React.FC<{ card: SectionCard; seed: number }> = ({ card, seed }) => {
	const id = useSvgId();
	const [glass, light] = GLASS[card.key];
	const draw = (w: number, h: number) => {
		const bottom = h - PLAQUE;
		const outer = pointed(w, h, 1, 0.72);
		const inner = pointed(w, bottom, 11, 0.72);
		return (
			<>
				<defs>
					<clipPath id={id}>
						<path d={inner.d} />
					</clipPath>
				</defs>
				<path d={outer.d} className="lancet-stone" />
				<g clipPath={`url(#${id})`}>
					<Glass w={w} h={bottom} color={glass} seed={seed} />
					<rect x={w / 2 - 4} y={inner.a * 0.78} width="8" height={bottom} className="lancet-mullion" />
					<circle cx={w / 2} cy={inner.a * 0.5} r="24" fill={light} className="lancet-roundel" />
				</g>
				<path d={inner.d} className="lancet-lead" />
				<rect x="11" y={bottom + 2} width={w - 22} height={h - bottom - 14} className="lancet-plaque" />
			</>
		);
	};
	return (
		<Link
			to={card.to}
			className={`hm-lancet${card.alert ? " has-alert" : ""}`}
			style={{ "--light": light } as React.CSSProperties}
		>
			<Frame className="hm-lancet-frame" draw={draw}>
				<div className="hm-plaque" style={{ height: PLAQUE - 14 }}>
					<Lines card={card} />
				</div>
			</Frame>
		</Link>
	);
};

// Scriptorium: each part of the app opens with its own illuminated initial.
const Cell: React.FC<{ card: SectionCard }> = ({ card }) => (
	<Link
		to={card.to}
		className={`hm-cell${card.alert ? " has-alert" : ""}`}
		style={{ "--pigment": PIGMENT_TEXT[card.key] } as React.CSSProperties}
	>
		<Initial letter={card.letter} pigment={PIGMENT[card.key]} size={70} />
		<div>
			<Lines card={card} />
		</div>
	</Link>
);

const Sections: React.FC<{ theme: Theme; cards: SectionCard[] }> = ({ theme, cards }) =>
	theme === "cathedral" ? (
		<nav className="hm-arcade" aria-label="Sections">
			{cards.map((c, k) => (
				<Lancet key={c.key} card={c} seed={k + 1} />
			))}
		</nav>
	) : (
		<nav className="hm-cells" aria-label="Sections">
			{cards.map((c) => (
				<Cell key={c.key} card={c} />
			))}
		</nav>
	);

export default Sections;
