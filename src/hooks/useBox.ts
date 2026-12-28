import { useLayoutEffect, useRef, useState } from "react";

/** an element's inner size, kept current as it resizes: charts draw to it */
export const useBox = () => {
	const ref = useRef<HTMLDivElement>(null);
	const [box, setBox] = useState({ w: 0, h: 0 });
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const measure = () => {
			const w = el.clientWidth;
			const h = el.clientHeight;
			setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	return { ref, ...box };
};
