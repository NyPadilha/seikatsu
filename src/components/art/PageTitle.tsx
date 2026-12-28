import type React from "react";
import { useTheme } from "../../hooks/useTheme";
import { pointed } from "./geometry";
import { Glass, Initial, useSvgId } from "./Ornaments";
import { GLASS, PIGMENT, RING, type SectionKey } from "./palette";

const LANCET_W = 24;
const LANCET_H = 38;

/**
 * A page's name. In the Cathedral it stands beside a small lancet of the
 * page's own glass; in the Scriptorium its first letter is illuminated. A page
 * that is no section of its own (Settings) has clear glass, or bistre ink.
 */
const PageTitle: React.FC<{ section?: SectionKey; title: string }> = ({ section, title }) => {
	const theme = useTheme();
	const id = useSvgId();
	const glass = section ? GLASS[section][0] : RING.cathedral.clear;
	const pigment = section ? PIGMENT[section] : RING.scriptorium.clear;

	if (theme === "scriptorium") {
		return (
			<h1 className="page-title" aria-label={title}>
				<Initial letter={title[0]} pigment={pigment} size={56} />
				<span aria-hidden="true">{title.slice(1)}</span>
			</h1>
		);
	}

	const arch = pointed(LANCET_W, LANCET_H, 1, 0.75);
	return (
		<h1 className="page-title">
			<svg
				className="page-lancet"
				width={LANCET_W}
				height={LANCET_H}
				viewBox={`0 0 ${LANCET_W} ${LANCET_H}`}
				aria-hidden="true"
			>
				<defs>
					<clipPath id={id}>
						<path d={arch.d} />
					</clipPath>
				</defs>
				<g clipPath={`url(#${id})`}>
					<Glass w={LANCET_W} h={LANCET_H} color={glass} step={9} seed={title.length} />
				</g>
				<path d={arch.d} className="page-lancet-frame" />
			</svg>
			{title}
		</h1>
	);
};

export default PageTitle;
