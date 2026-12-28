import "leaflet/dist/leaflet.css";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
	CircleMarker,
	MapContainer,
	Polyline,
	TileLayer,
	Tooltip,
	useMap,
} from "react-leaflet";
import { useTheme } from "../../hooks/useTheme";
import type { Theme } from "../../services/theme";
import type { Travel, TravelStatus } from "../../types/ITravel";
import { STATUS_TONE } from "./status";

// ── tiles and inks per theme ──────────────────────────────────────────────────
// the dark map for the Cathedral; a light one for the Scriptorium, which the
// page's vellum shows through (see travels.scss)
const TILES: Record<Theme, string> = {
	cathedral:
		"https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
	scriptorium:
		"https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
};

/** the dotted route between a travel's stops, and the rim around each pin */
const INK: Record<Theme, { route: string; rim: string }> = {
	cathedral: { route: "#c9a34a", rim: "#0b0b0d" },
	scriptorium: { route: "#2a1f16", rim: "#2a1f16" },
};

// ── geocoding cache ───────────────────────────────────────────────────────────
const GEO_CACHE_KEY = "travels-geo-cache";
const GEO_CACHE_VERSION = 2; // bump to invalidate old caches with bad results
const GEO_CACHE_VER_KEY = "travels-geo-cache-v";
type GeoCache = Record<string, [number, number] | null>;

const loadCache = (): GeoCache => {
	try {
		// If cache was built with an older version, discard it so we re-geocode
		const storedVer = Number(localStorage.getItem(GEO_CACHE_VER_KEY) ?? "0");
		if (storedVer < GEO_CACHE_VERSION) {
			localStorage.removeItem(GEO_CACHE_KEY);
			localStorage.setItem(GEO_CACHE_VER_KEY, String(GEO_CACHE_VERSION));
			return {};
		}
		return JSON.parse(localStorage.getItem(GEO_CACHE_KEY) ?? "{}");
	} catch {
		return {};
	}
};
const saveCache = (c: GeoCache) =>
	localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(c));

const geocode = async (
	place: string,
	cache: GeoCache,
): Promise<[number, number] | null> => {
	const key = place.trim().toLowerCase();
	if (key in cache) return cache[key];

	try {
		// Fetch top 5 results and pick the one with the highest importance score.
		// This ensures "Santiago" resolves to Santiago, Chile (capital, importance ~0.9)
		// rather than a small town of the same name.
		const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=5&addressdetails=0`;
		const res = await fetch(url, {
			headers: { "Accept-Language": "en", "User-Agent": "seikatsu-app" },
		});
		const data: Array<{ lat: string; lon: string; importance: number }> =
			await res.json();
		if (!data.length) {
			cache[key] = null;
			return null;
		}

		// Sort descending by importance and take the best match
		data.sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0));
		const best = data[0];
		const coords: [number, number] = [
			Number.parseFloat(best.lat),
			Number.parseFloat(best.lon),
		];
		cache[key] = coords;
		return coords;
	} catch {
		cache[key] = null;
		return null;
	}
};

// ── types ─────────────────────────────────────────────────────────────────────
interface Pin {
	travelId: number;
	latlng: [number, number];
	name: string;
	status: TravelStatus;
}

/** frames the map on wherever the travels went, whenever the pins change */
const FitPins: React.FC<{ points: [number, number][] }> = ({ points }) => {
	const map = useMap();
	useEffect(() => {
		if (points.length > 0) map.fitBounds(points, { padding: [32, 32], maxZoom: 5 });
	}, [map, points]);
	return null;
};

interface TravelMapProps {
	travels: Travel[];
}

// ── component ─────────────────────────────────────────────────────────────────
const TravelMap: React.FC<TravelMapProps> = ({ travels }) => {
	const [pins, setPins] = useState<Pin[]>([]);
	const points = useMemo(() => pins.map((p) => p.latlng), [pins]);
	const theme = useTheme();
	// useRef so the geocoding loop always sees the latest cache without re-renders
	const cacheRef = useRef<GeoCache>(loadCache());

	useEffect(() => {
		if (travels.length === 0) return;
		let cancelled = false;

		const run = async () => {
			const next: Pin[] = [];

			for (const travel of travels) {
				if (!travel.destinations?.trim()) continue;

				// split on commas or semicolons
				const places = travel.destinations
					.split(/[,;]/)
					.map((p) => p.trim())
					.filter(Boolean);

				for (const place of places) {
					const cached = place.toLowerCase() in cacheRef.current;
					const coords = await geocode(place, cacheRef.current);
					if (cancelled) {
						saveCache(cacheRef.current);
						return;
					}
					if (coords) {
						next.push({
							travelId: travel.id,
							latlng: coords,
							name: travel.name,
							status: travel.status,
						});
					}
					// rate-limit: 1 request / 1.1 s to respect the Nominatim policy
					if (!cached) await new Promise((r) => setTimeout(r, 1100));
				}
			}

			saveCache(cacheRef.current);
			setPins(next);
		};

		run();
		return () => {
			cancelled = true;
		};
	}, [travels]);

	return (
		<MapContainer
			center={[20, 10]}
			zoom={3}
			minZoom={3}
			maxZoom={10}
			scrollWheelZoom
			zoomControl={false}
			attributionControl={false}
			style={{ width: "100%", height: "100%" }}
		>
			<TileLayer
				key={theme}
				url={TILES[theme]}
				attribution="Tiles &copy; Esri"
			/>
			{/* dotted route between the destinations of each travel */}
			{[...new Set(pins.map((p) => p.travelId))].map((id) => {
				const route = pins.filter((p) => p.travelId === id);
				return route.length > 1 ? (
					<Polyline
						key={`route-${id}`}
						positions={route.map((p) => p.latlng)}
						pathOptions={{
							color: INK[theme].route,
							weight: 1.5,
							opacity: 0.7,
							dashArray: "2 6",
						}}
					/>
				) : null;
			})}
			{pins.map((pin, i) => (
				<CircleMarker
					// biome-ignore lint/suspicious/noArrayIndexKey: pins have no stable id
					key={i}
					center={pin.latlng}
					radius={7}
					pathOptions={{
						color: INK[theme].rim,
						weight: 2,
						fillColor: STATUS_TONE[theme][pin.status],
						fillOpacity: 0.95,
					}}
				>
					<Tooltip direction="top" offset={[0, -8]} permanent={false}>
						<span className="tv-tip">{pin.name}</span>
					</Tooltip>
				</CircleMarker>
			))}
			<FitPins points={points} />
		</MapContainer>
	);
};

export default TravelMap;
