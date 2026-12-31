import { BufferGeometry, Float32BufferAttribute, Group, Line, LineBasicMaterial } from "three";

import { POINTS } from "@/modules/audio";

import type { Song } from "../song";
import { shift } from "./path";
import { WIDTH } from "./road";

const LAYERS = 18;
// Frames per Line segment, so frustum culling drops segments off screen on long songs.
const CHUNK = 4096;

function value(song: Song, frame: number, layer: number) {
	const f = Math.max(0, Math.min(song.ridges.length / POINTS - 1, frame));
	const from = f * POINTS + Math.floor((layer * POINTS) / LAYERS);
	const to = f * POINTS + Math.floor(((layer + 1) * POINTS) / LAYERS);
	let sum = 0;
	for (let i = from; i < to; i++) sum += song.ridges[i] ?? 0;
	return sum / (to - from);
}

function energy(song: Song, frame: number, layer: number) {
	return (
		(value(song, frame - 1, layer) +
			2 * value(song, frame, layer) +
			value(song, frame + 1, layer)) /
		4
	);
}

export function waves(song: Song) {
	const group = new Group();
	const centers = song.road;
	const frames = centers.length / 3;
	[-1, 1].forEach((direction) => {
		for (let layer = 0; layer < LAYERS; layer++) {
			const material = new LineBasicMaterial({
				color: 0xd8d5ce,
				transparent: true,
				opacity: 0.22 * (1 - (layer / LAYERS) * 0.65),
			});
			const offset = direction * (WIDTH / 2 + 0.65 + layer * 0.32);
			const scale = 2.7 + layer * 0.1;
			const base = 0.08 + layer * 0.075;
			for (let start = 0; start < frames; start += CHUNK) {
				const end = Math.min(frames, start + CHUNK + 1);
				const positions = new Float32Array((end - start) * 3);
				for (let frame = start; frame < end; frame++) {
					const lift = base + energy(song, frame, layer) * scale;
					shift({
						centers,
						frame,
						offset,
						lift,
						out: positions,
						to: (frame - start) * 3,
					});
				}
				group.add(
					new Line(
						new BufferGeometry().setAttribute(
							"position",
							new Float32BufferAttribute(positions, 3)
						),
						material
					)
				);
			}
		}
	});
	return group;
}
