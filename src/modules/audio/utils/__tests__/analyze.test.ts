import { describe, expect, it } from "vitest";

import { analyze } from "../analyze";
import { beats } from "../beats";
import { flux } from "../flux";
import { frames, HOP } from "../frames";
import { intensity } from "../intensity";
import { kicks } from "../kicks";
import { POINTS } from "../ridge";
import { ridges } from "../ridges";
import { spectrum } from "../spectrum";
import { tempo } from "../tempo";

const RATE = 44_100;
const BURSTS = [1, 1.5, 2, 3];

// Quiet hum with short loud noise bursts.
const song = Float32Array.from({ length: RATE * 4 }, (_, i) => {
	const burst = BURSTS.some((at) => i >= at * RATE && i < at * RATE + 2000);
	return burst ? Math.sin(i * i * 0.37) : 0.01 * Math.sin(i * 0.05);
});

describe("analyze", () => {
	const { ridges: lines, kicks: punch, intensity: loudness } = analyze(song);
	const hops = Math.floor(song.length / HOP);
	const loudest = (from: number) => Math.max(...loudness.subarray(from, from + 4));

	it("gives an intensity and a kick per hop", () => {
		expect([loudness.length, punch.length]).toEqual([hops, hops]);
	});

	it("gives a ridge per hop", () => {
		expect(lines).toHaveLength(hops * POINTS);
	});

	it("is loudest at a burst", () => {
		expect(loudest(Math.round(RATE / HOP))).toBeGreaterThan(5 * loudest(10));
	});

	it("matches the per-stage batch pipeline", () => {
		const spectra = frames(song).map((frame) => spectrum(HOP)(frame));
		const rises = flux(spectra);
		const got = analyze(song);
		expect(got.ridges).toEqual(ridges(spectra));
		expect(got.kicks).toEqual(kicks(spectra));
		expect(got.intensity).toEqual(intensity(spectra));
		expect(got.beats).toEqual(beats({ flux: rises, bpm: tempo(rises) }));
	});
});
