// 12 bands of 42 bins from bin 1, ~1.8 kHz each at HOP 1024 and 44.1 kHz.
const GROUPS = 12;
const WIDTH = 42;

// How loud one frame is: square-rooted bins averaged into 12 equal bands and summed, so
// brightness counts as much as bass.
export function bandIntensity(magnitudes: Float32Array) {
	let total = 0;
	for (let g = 0; g < GROUPS; g++) {
		let band = 0;
		const from = 1 + g * WIDTH;
		for (let k = from; k < from + WIDTH; k++) band += Math.sqrt(magnitudes[k] ?? 0);
		total += band / WIDTH;
	}
	return total;
}

// How loud the music is per frame.
export const intensity = (spectra: Float32Array[]) => Float32Array.from(spectra, bandIntensity);
