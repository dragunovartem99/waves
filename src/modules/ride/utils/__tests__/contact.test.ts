import { describe, expect, it } from "vitest";

import { HOP, RATE } from "@/modules/audio";

import { contact } from "../contact";
import type { Motion } from "../contact";
import { LANES } from "../project";
import { BLOCK_SCALE, CAR, RING } from "../shapes";
import { PACE, track } from "../track";

const line = track({
	speeds: new Float32Array(Math.ceil((4 * RATE) / HOP)).fill(1),
	kicks: new Float32Array(Math.ceil((4 * RATE) / HOP)),
});
const still = (from: number, to = from): Motion => ({
	track: line,
	from,
	to,
	previousU: LANES[1],
	nextU: LANES[1],
});
const hit = { time: 1, lane: 1 as const };

describe("contact", () => {
	it("starts a car collision at the front bumper, not at its centre", () => {
		const entry = 1 - (CAR.front + CAR.back * BLOCK_SCALE) / ((PACE * RATE) / HOP);
		expect(contact({ ...still(entry - 0.001), hit, kind: "block" })).toBe("pending");
		expect(contact({ ...still(entry), hit, kind: "block" })).toBe("hit");
	});

	it("ends ring collection as soon as the ring clears the back bumper", () => {
		const exit = 1 + (CAR.back + RING.tube) / ((PACE * RATE) / HOP);
		expect(contact({ ...still(exit), hit, kind: "pickup" })).toBe("hit");
		expect(contact({ ...still(exit + 0.001), hit, kind: "pickup" })).toBe("passed");
	});

	it("sweeps through a whole collision between frames", () => {
		expect(contact({ ...still(0.98, 1.02), hit, kind: "block" })).toBe("hit");
	});

	it("detects a side swipe while easing across a lane", () => {
		const motion = { ...still(0.98, 1.02), previousU: LANES[0], nextU: LANES[1] };
		expect(contact({ ...motion, hit, kind: "block" })).toBe("hit");
	});

	it("does not overlap a car fully inside the adjacent lane", () => {
		expect(contact({ ...still(1), hit: { time: 1, lane: 0 }, kind: "block" })).toBe("pending");
	});
});
