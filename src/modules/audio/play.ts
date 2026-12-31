export type Playback = {
	position: () => number;
	slow: (down: boolean) => void;
	muffle: () => void;
	pause: () => void;
	resume: () => void;
	stop: () => void;
};

const SLOW = 2 ** (-7 / 12);
const GLIDE = 200;

// Smooth 0.2 s rate change like the old playbackRate ramp, cancellable on stop or new glide.
function rateGlide(audio: HTMLAudioElement) {
	let frame = 0;
	let stopped = false;
	function slow(down: boolean) {
		cancelAnimationFrame(frame);
		const from = audio.playbackRate;
		const to = down ? SLOW : 1;
		const started = performance.now();
		const step = () => {
			const progress = Math.min(1, (performance.now() - started) / GLIDE);
			audio.playbackRate = from + (to - from) * progress;
			if (progress < 1 && !stopped) frame = requestAnimationFrame(step);
		};
		step();
	}
	const stop = () => {
		stopped = true;
		cancelAnimationFrame(frame);
	};
	return { slow, stop };
}

// Streams from the File handle through an <audio> element instead of keeping a decoded
// AudioBuffer alive: for an hour of stereo that frees ~1.3 GB of PCM during the whole ride.
export function play({ context, file }: { context: AudioContext; file: File }): Playback {
	const url = URL.createObjectURL(file);
	const audio = new Audio(url);
	// Like AudioBufferSourceNode.playbackRate, slowing down drops the pitch too.
	audio.preservesPitch = false;
	const source = context.createMediaElementSource(audio);
	const filter = new BiquadFilterNode(context, {
		type: "lowpass",
		frequency: context.sampleRate / 2,
		Q: 0.5,
	});
	source.connect(filter).connect(context.destination);
	void audio.play().catch(() => undefined);
	const rate = rateGlide(audio);

	function muffle() {
		const now = context.currentTime;
		filter.frequency.cancelScheduledValues(now);
		filter.frequency.setValueAtTime(filter.frequency.value, now);
		filter.frequency.exponentialRampToValueAtTime(550, now + 1.2);
	}

	function stop() {
		rate.stop();
		audio.pause();
		source.disconnect();
		filter.disconnect();
		URL.revokeObjectURL(url);
	}

	return {
		// Clamping `ended` lets a file whose tag duration differs from decoded length finish.
		position: () => (audio.ended ? Number.POSITIVE_INFINITY : audio.currentTime),
		slow: rate.slow,
		muffle,
		pause: () => audio.pause(),
		resume: () => void audio.play(),
		stop,
	};
}
