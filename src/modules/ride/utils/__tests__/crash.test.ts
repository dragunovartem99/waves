import { describe, expect, it } from "vitest";

import { HOP, RATE } from "@/modules/audio";

import type { Motion } from "../contact";
import { crash, HEALTHY } from "../crash";
import type { Hit } from "../judge";
import { LANES } from "../project";
import type { Lane } from "../project";
import { track } from "../track";

const BLOCKS: Hit[] = [
	{ time: 1, lane: 0 },
	{ time: 2, lane: 2 },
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

describe("crash", () => {
	it("waits for a block still on its way", () => {
		expect(crash({ blocks: BLOCKS, state: HEALTHY, motion: motion(0.95, 0) })).toBe(HEALTHY);
	});

	it("costs a life when the front bumper reaches a block", () => {
		expect(crash({ blocks: BLOCKS, state: HEALTHY, motion: motion(0.99, 0) })).toEqual({
			next: 1,
			lives: 2,
		});
	});

	it("lets a block pass in another lane", () => {
		expect(crash({ blocks: BLOCKS, state: HEALTHY, motion: motion(1.05, 1) })).toEqual({
			next: 1,
			lives: 3,
		});
	});

	it("settles every overdue block at once", () => {
		expect(crash({ blocks: BLOCKS, state: HEALTHY, motion: motion(5, 1) }).next).toBe(2);
	});

	it("never drops below 0 lives", () => {
		expect(
			crash({ blocks: BLOCKS, state: { next: 0, lives: 0 }, motion: motion(1, 0) }).lives
		).toBe(0);
	});
});
