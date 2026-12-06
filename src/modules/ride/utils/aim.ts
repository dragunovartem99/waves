import type { Run } from "./advance";
import { edges } from "./contact";
import type { Hit } from "./judge";
import type { Lane } from "./project";
import type { Route } from "./route";

type Sight = {
	run: Run;
	pickups: Hit[];
	blocks: Hit[];
	route: Route;
	track: Float32Array;
	now: number;
};

const BASE = 0.55;
const PER_LANE = 0.25;
const REST = 0.2;
const MIN_LEAD = 0.15;

// Follow the route calculated for the whole song. After a hit, settle briefly before turning; on
// tightly spaced hits, MIN_LEAD before hitbox entry overrides that rest so the maneuver starts in time.
export function aim({ run, pickups, blocks, route, track, now }: Sight): Lane {
	const pickup = pickups[run.score.next];
	const block = blocks[run.health.next];
	const toPickup = !!pickup && (!block || pickup.time <= block.time);
	const next = toPickup ? pickup : block;
	const goal = toPickup ? route.pickups[run.score.next] : route.blocks[run.health.next];
	if (!next || goal === undefined) return run.lane;
	const lead = BASE + Math.abs(goal - run.lane) * PER_LANE;
	const { entry } = edges({ hit: next, kind: toPickup ? "pickup" : "block", track });
	const settled = Math.max(
		pickups[run.score.next - 1]?.time ?? -Infinity,
		blocks[run.health.next - 1]?.time ?? -Infinity
	);
	const ready = Math.min(settled + REST, entry - MIN_LEAD);
	return now >= Math.max(entry - lead, ready) ? goal : run.lane;
}
