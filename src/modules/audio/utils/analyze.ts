import { beats } from "./beats";
import { COMPRESSION } from "./flux";
import { HOP } from "./frames";
import { bandIntensity } from "./intensity";
import { BASS, punch } from "./kicks";
import { POINTS, ridge } from "./ridge";
import { spectrum } from "./spectrum";
import { tempo } from "./tempo";

export type Analysis = {
	ridges: Float32Array;
	// Kick punch per frame, 0–1.
	kicks: Float32Array;
	// How loud and bright the music is per frame: what speed and hits follow.
	intensity: Float32Array;
	// Beat frames, tracked so they follow small tempo drifts.
	beats: number[];
};

// Single pass over hops, keeping only flat per-song arrays (~80 MB an hour) plus two spectra
// for flux. Storing every frame's 512-bin spectrum and its log-compressed copy used to peak
// around 1 GB of small Float32Arrays on top of the samples themselves.
export function analyze(samples: Float32Array): Analysis {
	const count = Math.floor(samples.length / HOP);
	const fft = spectrum(HOP);
	const magnitudes = new Float32Array(HOP / 2);
	const ridgeLines = new Float32Array(count * POINTS);
	const intensityValues = new Float32Array(count);
	const bass = new Float32Array(count);
	const fluxValues = new Float32Array(count);
	let previous = new Float32Array(HOP / 2);
	let current = new Float32Array(HOP / 2);
	let top = 0;

	for (let f = 0; f < count; f++) {
		fft(samples.subarray(f * HOP, (f + 1) * HOP), magnitudes);
		const line = ridge(magnitudes);
		ridgeLines.set(line, f * POINTS);
		for (let k = 0; k < line.length; k++) top = Math.max(top, line[k] ?? 0);
		intensityValues[f] = bandIntensity(magnitudes);

		let power = 0;
		for (let k = BASS.from; k < BASS.to; k++) power += (magnitudes[k] ?? 0) ** 2;
		bass[f] = power / (BASS.to - BASS.from);

		let rise = 0;
		for (let k = 0; k < current.length; k++) {
			const value = Math.log1p(COMPRESSION * (magnitudes[k] ?? 0));
			current[k] = value;
			if (f > 0) rise += Math.max(0, value - (previous[k] ?? 0));
		}
		fluxValues[f] = rise;
		[previous, current] = [current, previous];
	}

	const peak = top || 1;
	for (let i = 0; i < ridgeLines.length; i++) ridgeLines[i] = (ridgeLines[i] ?? 0) / peak;

	return {
		ridges: ridgeLines,
		kicks: punch(bass),
		intensity: intensityValues,
		beats: beats({ flux: fluxValues, bpm: tempo(fluxValues) }),
	};
}
