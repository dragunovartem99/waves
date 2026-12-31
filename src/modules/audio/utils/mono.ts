// Always a fresh array: the result is transferred to a worker, which would detach a channel's
// own buffer and silence playback. Channel-outer loops keep memory sequential and avoid
// 160M per-sample closures on an hour of stereo.
export function mono(channels: Float32Array[]) {
	const out = new Float32Array(channels[0]?.length ?? 0);

	for (let c = 0; c < channels.length; c++) {
		const channel = channels[c];
		if (!channel) continue;
		for (let i = 0; i < out.length; i++) out[i] = (out[i] ?? 0) + (channel[i] ?? 0);
	}

	const count = channels.length || 1;
	for (let i = 0; i < out.length; i++) out[i] = (out[i] ?? 0) / count;
	return out;
}
