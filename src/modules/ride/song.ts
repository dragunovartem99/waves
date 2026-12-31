import type { Analysis } from "@/modules/audio";

import type { Ridge } from "./utils/grid";
import { grid } from "./utils/grid";
import { hits } from "./utils/hits";
import type { Hit } from "./utils/judge";
import { road } from "./utils/road";
import type { Route } from "./utils/route";
import { route } from "./utils/route";
import { speeds } from "./utils/speed";
import { track } from "./utils/track";

export type Song = {
	file: File;
	duration: number;
	ridges: Float32Array;
	kicks: Float32Array;
	track: Float32Array;
	road: Float32Array;
	grid: Ridge[];
	pickups: Hit[];
	blocks: Hit[];
	route: Route;
	title: string;
};
type Source = { analysis: Analysis; file: File; duration: number; name: string };

// "Artist - Title.mp3" → "ARTIST — TITLE".
const title = (name: string) =>
	name
		.replace(/\.[^.]+$/u, "")
		.replaceAll(" - ", " — ")
		.toUpperCase();

// Everything a ride needs, built once per song from its analysis.
export function prepare({ analysis, file, duration, name }: Source): Song {
	const { ridges, kicks, beats, intensity } = analysis;
	const speed = speeds(intensity);
	const path = track({ speeds: speed, kicks });
	const hitList = hits(speed);
	return {
		file,
		duration,
		ridges,
		kicks,
		track: path,
		road: road({ intensity, track: path }),
		grid: grid({ beats, track: path }),
		...hitList,
		route: route(hitList),
		title: title(name),
	};
}
