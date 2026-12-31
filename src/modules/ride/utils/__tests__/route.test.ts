import { describe, expect, it } from "vitest";

import type { Hit } from "../judge";
import type { Lane } from "../project";
import { route } from "../route";

type Moment = {
	pickups: { lane: Lane; index: number }[];
	blocks: { lane: Lane; index: number }[];
	time: number;
};

function moments({ pickups, blocks }: { pickups: Hit[]; blocks: Hit[] }) {
	const events = [
		...pickups.map(({ time, lane }, index) => ({ time, lane, index, pickup: true })),
		...blocks.map(({ time, lane }, index) => ({ time, lane, index, pickup: false })),
	].toSorted((a, b) => a.time - b.time);
	return events.reduce<Moment[]>((list, event) => {
		let moment = list.at(-1);
		if (!moment || moment.time !== event.time) {
			moment = { time: event.time, pickups: [], blocks: [] };
			list.push(moment);
		}
		(event.pickup ? moment.pickups : moment.blocks).push({
			lane: event.lane,
			index: event.index,
		});
		return list;
	}, []);
}

const penalty = (m: Moment, lane: Lane) =>
	(m.blocks.some((hit) => hit.lane === lane) ? 1000 : 0) +
	(m.pickups.length > 0 && !m.pickups.some((hit) => hit.lane === lane) ? 100 : 0);

// Original recursive memoized DP, kept as a reference to check the iterative rewrite.
function reference(hits: { pickups: Hit[]; blocks: Hit[] }, start: Lane) {
	const order: Lane[] = [0, 1, 2];
	const list = moments(hits);
	const cache = new Map<string, { lane: Lane; cost: number }>();
	const best = (index: number, previous: Lane): { lane: Lane; cost: number } => {
		const moment = list[index];
		if (!moment) return { lane: previous, cost: 0 };
		const key = `${index}:${previous}`;
		const found = cache.get(key);
		if (found) return found;
		const choice = order
			.map((lane) => {
				const movement = Math.abs(previous - lane) + (previous === lane ? 0 : 0.2);
				return {
					lane,
					cost: penalty(moment, lane) + movement + best(index + 1, lane).cost,
				};
			})
			.reduce((top, option) => (option.cost < top.cost ? option : top));
		cache.set(key, choice);
		return choice;
	};
	const result: { pickups: Lane[]; blocks: Lane[] } = { pickups: [], blocks: [] };
	let previous = start;
	list.forEach((moment, index) => {
		const lane = best(index, previous).lane;
		previous = lane;
		moment.pickups.forEach((hit) => (result.pickups[hit.index] = lane));
		moment.blocks.forEach((hit) => (result.blocks[hit.index] = lane));
	});
	return result;
}

const randomHits = (count: number, seed: number) => {
	let state = seed;
	const next = () => (state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32;
	const pickups: Hit[] = [];
	const blocks: Hit[] = [];
	for (let i = 0; i < count; i++) {
		const hit = {
			time: Math.round(next() * count * 0.4 * 100) / 100,
			lane: Math.floor(next() * 3) as Lane,
		};
		(next() < 0.5 ? pickups : blocks).push(hit);
	}
	return { pickups, blocks };
};

describe("route", () => {
	it("matches the original memoized plan", () => {
		for (const seed of [1, 7, 42]) {
			const hits = randomHits(80, seed);
			expect(route(hits)).toEqual(reference(hits, 1));
		}
	});

	it("handles hour-scale moment counts without overflowing the call stack", () => {
		const hits = randomHits(30_000, 9);
		const planned = route(hits);
		expect(planned.pickups.length).toBe(hits.pickups.length);
		expect(planned.blocks.length).toBe(hits.blocks.length);
	});
});
