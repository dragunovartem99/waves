import type { Hit } from "./judge";
import type { Lane } from "./project";

type Hits = { pickups: Hit[]; blocks: Hit[] };
export type Route = { pickups: Lane[]; blocks: Lane[] };
type Scheduled = { lane: Lane; index: number };
type Moment = { time: number; pickups: Scheduled[]; blocks: Scheduled[] };
const ORDER: Lane[] = [0, 1, 2];
const SWITCH = 0.2;
const MISS = 100;
const CRASH = 1000;

// Merge simultaneous hits into moments, retaining each hit's index for the finished route.
function moments({ pickups, blocks }: Hits): Moment[] {
	const events = [
		...pickups.map(({ time, lane }, index) => ({ time, lane, index, pickup: true })),
		...blocks.map(({ time, lane }, index) => ({ time, lane, index, pickup: false })),
	].toSorted((a, b) => a.time - b.time);
	return events.reduce<Moment[]>((planned, { time, lane, index, pickup }) => {
		let moment = planned.at(-1);
		if (!moment || moment.time !== time) {
			moment = { time, pickups: [], blocks: [] };
			planned.push(moment);
		}
		(pickup ? moment.pickups : moment.blocks).push({ lane, index });
		return planned;
	}, []);
}

const penalty = ({ pickups, blocks }: Moment, lane: Lane) =>
	(blocks.some((hit) => hit.lane === lane) ? CRASH : 0) +
	(pickups.length > 0 && !pickups.some((hit) => hit.lane === lane) ? MISS : 0);

// Simply minimize distance across the road, with a small switch charge to prevent zigzags.
const movement = (from: Lane, to: Lane) => Math.abs(from - to) + (from === to ? 0 : SWITCH);

// Cheapest lane to move to from `previous` for one moment, given the cost of the rest of
// the song from each next lane. Bottom-up, so long songs never hit the recursion limit.
function cheapest(moment: Moment, previous: Lane, rest: Float64Array) {
	let best: { lane: Lane; cost: number } = { lane: 0, cost: Infinity };
	for (const lane of ORDER) {
		const cost = penalty(moment, lane) + movement(previous, lane) + (rest[lane] ?? 0);
		if (cost < best.cost) best = { lane, cost };
	}
	return best;
}

function plan(list: Moment[], start: Lane): Lane[] {
	const rows = new Float64Array((list.length + 1) * ORDER.length);
	for (let i = list.length - 1; i >= 0; i--) {
		const moment = list[i];
		if (!moment) continue;
		const row = rows.subarray(i * ORDER.length, (i + 1) * ORDER.length);
		const rest = rows.subarray((i + 1) * ORDER.length, (i + 2) * ORDER.length);
		for (let p = 0; p < ORDER.length; p++) {
			row[p] = cheapest(moment, ORDER[p] ?? 0, rest).cost;
		}
	}
	let previous = start;
	return list.map((_, index) => {
		const moment = list[index];
		if (!moment) return previous;
		const rest = rows.subarray((index + 1) * ORDER.length, (index + 2) * ORDER.length);
		const lane = cheapest(moment, previous, rest).lane;
		previous = lane;
		return lane;
	});
}

// One global plan for the whole song, aligned with the original pickup and block arrays.
export function route(hits: Hits, start: Lane = 1): Route {
	const list = moments(hits);
	const lanes = plan(list, start);
	const planned: Route = { pickups: [], blocks: [] };
	list.forEach(({ pickups, blocks }, index) => {
		const lane = lanes[index] ?? start;
		pickups.forEach((hit) => (planned.pickups[hit.index] = lane));
		blocks.forEach((hit) => (planned.blocks[hit.index] = lane));
	});
	return planned;
}
