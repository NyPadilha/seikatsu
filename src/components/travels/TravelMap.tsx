import "leaflet/dist/leaflet.css";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
	CircleMarker,
	MapContainer,
	Polyline,
	TileLayer,
	Tooltip,
} from "react-leaflet";
import { useTheme } from "../../services/theme";
import type { Travel, TravelStatus } from "../../types/ITravel";

// ── status colours ────────────────────────────────────────────────────────────
// completed trips take the theme accent, the others keep one color per status
const STATUS_COLOR: Record<TravelStatus, string> = {
	completed: "#d4af37",
	upcoming: "#a855f7",
	confirmed: "#3b82f6",
	planning: "#f59e0b",
	cancelled: "#ef4444",
};
const ROUTE_COLOR = { orthodox: "#d4af37", psychedelic: "#f472b6" } as const;
const COMPLETED_COLOR = { orthodox: "#d4af37", psychedelic: "#f4c542" } as const;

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

interface TravelMapProps {
	travels: Travel[];
}

// ── component ─────────────────────────────────────────────────────────────────
const TravelMap: React.FC<TravelMapProps> = ({ travels }) => {
	const theme = useTheme();
	const [pins, setPins] = useState<Pin[]>([]);
	// useRef so the geocoding loop always sees the latest cache without re-renders
	const cacheRef = useRef<GeoCache>(loadCache());

	useEffect(() => {
		if (travels.length === 0) return;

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
					// rate-limit: 1 req / 1.1 s to respect Nominatim policy
					const coords = await geocode(place, cacheRef.current);
					if (coords) {
						next.push({
							travelId: travel.id,
							latlng: coords,
							name: travel.name,
							status: travel.status,
						});
					}
					// small delay between requests
					await new Promise((r) => setTimeout(r, 1100));
				}
			}

			saveCache(cacheRef.current);
			setPins(next);
		};

		run();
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
				url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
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
							color: ROUTE_COLOR[theme],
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
						color: theme === "orthodox" ? "#14120f" : "#0a0814",
						weight: 2,
						fillColor:
							pin.status === "completed"
								? COMPLETED_COLOR[theme]
								: STATUS_COLOR[pin.status],
						fillOpacity: 0.95,
					}}
				>
					<Tooltip direction="top" offset={[0, -8]} permanent={false}>
						<span className="tv-tip">{pin.name}</span>
					</Tooltip>
				</CircleMarker>
			))}
		</MapContainer>
	);
};

export default TravelMap;
