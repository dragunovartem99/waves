import { describe, expect, it } from "vitest";

import { HOP, RATE } from "@/modules/audio";

import type { Motion } from "../contact";
import type { Hit } from "../judge";
import { judge, START } from "../judge";
import { LANES } from "../project";
import type { Lane } from "../project";
import { track } from "../track";

const HITS: Hit[] = [
	{ time: 1, lane: 0 },
	{ time: 2, lane: 2 },
	{ time: 2, lane: 1 },
];
const line = track({
	speeds: new Float32Array(Math.ceil((6 * RATE) / HOP)).fill(1),
	kicks: new Float32Array(Math.ceil((6 * RATE) / HOP)),
});
const motion = (now: number, lane: Lane): Motion => ({
	track: line,
	from: Math.max(0, now - 1 / 60),
	to: now,
	previousU: LANES[lane],
	nextU: LANES[lane],
});

describe("judge", () => {
	it("waits for a hit still on its way", () => {
		expect(judge({ hits: HITS, state: START, motion: motion(0.5, 0) })).toBe(START);
	});

	it("does not catch a ring before the car reaches it", () => {
		expect(judge({ hits: HITS, state: START, motion: motion(0.95, 0) })).toBe(START);
	});

	it("scores a hit when the car reaches its ring", () => {
		const state = judge({ hits: HITS, state: START, motion: motion(1, 0) });
		expect(state).toEqual({ next: 1, score: 10, streak: 1, caught: 1 });
	});

	it("multiplies points by the streak", () => {
		const state = judge({
			hits: HITS,
			state: { next: 1, score: 10, streak: 1, caught: 1 },
			motion: motion(2, 2),
		});
		expect(state).toEqual({ next: 2, score: 30, streak: 2, caught: 2 });
	});

	it("does not accept a lane switch after the ring has passed", () => {
		const state = judge({ hits: HITS, state: START, motion: motion(1.05, 0) });
		expect(state).toEqual({ next: 1, score: 0, streak: 0, caught: 0 });
	});

	it("misses a hit once its hitbox passes, resetting the streak", () => {
		const state = judge({
			hits: HITS,
			state: { next: 0, score: 40, streak: 3, caught: 3 },
			motion: motion(1.1, 1),
		});
		expect(state).toEqual({ next: 1, score: 40, streak: 0, caught: 3 });
	});

	it("settles every overdue hit at once", () => {
		expect(judge({ hits: HITS, state: START, motion: motion(5, 0) }).next).toBe(3);
	});

	it("stays put after the last hit", () => {
		const done = { next: 3, score: 0, streak: 0, caught: 0 };
		expect(judge({ hits: HITS, state: done, motion: motion(9, 0) })).toBe(done);
	});
});
