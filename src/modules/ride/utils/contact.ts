import { HOP, RATE } from "@/modules/audio";

import type { Hit } from "./judge";
import { LANES } from "./project";
import { BLOCK_SCALE, CAR, LANE_WIDTH, RING } from "./shapes";
import { distance, frameAt } from "./track";

export type Motion = {
	track: Float32Array;
	from: number;
	to: number;
	previousU: number;
	nextU: number;
};
type Approach = Motion & { hit: Hit; kind: "pickup" | "block" };
export type Contact = "pending" | "hit" | "passed";

const seconds = (frame: number) => (frame * HOP) / RATE;
const lanePosition = (u: number) => (u - LANES[0]) / (LANES[1] - LANES[0]);

// The near edge is the player's front touching the object's back; the far edge is its back
// clearing the object's front. Rings are thin, while blocks use both cars' scaled body lengths.
export function edges({ hit, kind, track }: Pick<Approach, "hit" | "kind" | "track">) {
	const block = kind === "block";
	const front = CAR.front + (block ? CAR.back * BLOCK_SCALE : RING.tube);
	const back = CAR.back + (block ? CAR.front * BLOCK_SCALE : RING.tube);
	const center = distance({ track, frame: (hit.time * RATE) / HOP });
	return {
		entry: seconds(frameAt({ track, distance: center - front })),
		exit: seconds(frameAt({ track, distance: center + back })),
	};
}

// Linearly sweep the eased lateral position through the part of this tick where the longitudinal
// hitboxes overlap. Endpoints alone are insufficient: a car can clip an object between frames.
function lateral({
	hit,
	kind,
	previousU,
	nextU,
	from,
	to,
	entry,
	exit,
}: Approach & {
	entry: number;
	exit: number;
}) {
	const start = Math.max(from, entry);
	const end = Math.min(to, exit);
	if (start > end) return false;
	const before = lanePosition(previousU);
	const after = lanePosition(nextU);
	const duration = to - from;
	const at = (time: number) =>
		before + (after - before) * (duration === 0 ? 1 : (time - from) / duration);
	const closest =
		after === before
			? start
			: Math.max(
					start,
					Math.min(end, from + ((hit.lane - before) / (after - before)) * duration)
				);
	const reach =
		(CAR.halfWidth +
			(kind === "block" ? CAR.halfWidth * BLOCK_SCALE : RING.radius + RING.tube)) /
		LANE_WIDTH;
	return [start, end, closest].some((time) => Math.abs(at(time) - hit.lane) <= reach);
}

export function contact(approach: Approach): Contact {
	const { entry, exit } = edges(approach);
	if (lateral({ ...approach, entry, exit })) return "hit";
	return approach.to >= exit ? "passed" : "pending";
}
