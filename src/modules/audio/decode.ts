import { mono } from "./utils/mono";

export const decode = async ({ context, file }: { context: AudioContext; file: File }) =>
	context.decodeAudioData(await file.arrayBuffer());

export const samples = (buffer: AudioBuffer) =>
	mono(Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)));

// Decodes and downmixes to mono in one call, letting the stereo AudioBuffer be freed as soon
// as the mono copy exists instead of keeping it for the whole ride.
export const decodeMono = async ({
	context,
	file,
}: {
	context: Pick<AudioContext, "decodeAudioData">;
	file: File;
}) => {
	const buffer = await context.decodeAudioData(await file.arrayBuffer());
	return { duration: buffer.duration, data: samples(buffer) };
};
