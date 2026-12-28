import type React from "react";
import { useLayoutEffect, useRef, useState } from "react";

interface FrameProps {
	className?: string;
	style?: React.CSSProperties;
	/** the drawing behind the content, given the frame's size in pixels */
	draw: (w: number, h: number) => React.ReactNode;
	children?: React.ReactNode;
}

/**
 * A box with an SVG drawn behind its content at its exact size: the arches,
 * chamfered stone and glass that CSS alone can't shape. Redraws when resized.
 */
const Frame: React.FC<FrameProps> = ({ className, style, draw, children }) => {
	const ref = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState({ w: 0, h: 0 });

	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const measure = () => {
			const w = el.offsetWidth;
			const h = el.offsetHeight;
			setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	return (
		<div ref={ref} className={`frame${className ? ` ${className}` : ""}`} style={style}>
			{size.w > 0 && (
				<svg
					className="frame-art"
					width={size.w}
					height={size.h}
					viewBox={`0 0 ${size.w} ${size.h}`}
					aria-hidden="true"
				>
					{draw(size.w, size.h)}
				</svg>
			)}
			<div className="frame-body">{children}</div>
		</div>
	);
};

export default Frame;
