import { type RefObject, useEffect, useState } from "react";

// the title bar's height: a sticky bar comes to rest right under it
const TOP = 36;

/**
 * Whether a `position: sticky` bar (held at `top: 36px`) has come up to the
 * title bar and is staying there while the page runs on beneath it.
 */
export const useStuck = (ref: RefObject<HTMLElement | null>): boolean => {
	const [stuck, setStuck] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		// the watched area starts a pixel below where the bar comes to rest, so a
		// bar held there is never wholly inside it
		const io = new IntersectionObserver(
			([entry]) => setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top <= TOP + 1),
			{ rootMargin: `-${TOP + 1}px 0px 0px 0px`, threshold: 1 },
		);
		io.observe(el);
		return () => io.disconnect();
	}, [ref]);
	return stuck;
};
