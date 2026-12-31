import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	Line,
	LineBasicMaterial,
	LineSegments,
	Mesh,
	MeshStandardMaterial,
} from "three";

import type { Song } from "../song";
import { LANE_WIDTH } from "../utils/shapes";
import { at, forward, shift, side, UP } from "./path";

export const WIDTH = 9;
export const LANE = LANE_WIDTH;

// Frames per Line segment. Short segments let frustum culling skip the 95% of an hour-long
// track that is behind or far ahead of the camera.
const CHUNK = 4096;

function surface(centers: Float32Array) {
	const frames = centers.length / 3;
	const positions = new Float32Array(frames * 6);
	const Indices = frames * 2 > 65535 ? Uint32Array : Uint16Array;
	const indices = new Indices(Math.max(0, frames - 1) * 6);
	for (let frame = 0; frame < frames; frame++) {
		shift({ centers, frame, offset: -WIDTH / 2, lift: 0, out: positions, to: frame * 6 });
		shift({ centers, frame, offset: WIDTH / 2, lift: 0, out: positions, to: frame * 6 + 3 });
		if (frame === 0) continue;
		const a = (frame - 1) * 2;
		const i = (frame - 1) * 6;
		indices[i] = a;
		indices[i + 1] = a + 1;
		indices[i + 2] = a + 2;
		indices[i + 3] = a + 1;
		indices[i + 4] = a + 3;
		indices[i + 5] = a + 2;
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
	geometry.setIndex(new BufferAttribute(indices, 1));
	geometry.computeVertexNormals();
	return geometry;
}

function stripe(centers: Float32Array, offset: number, opacity: number) {
	const frames = centers.length / 3;
	const material = new LineBasicMaterial({ color: 0x8a8883, transparent: true, opacity });
	const group = new Group();
	for (let start = 0; start < frames; start += CHUNK) {
		const end = Math.min(frames, start + CHUNK + 1);
		const positions = new Float32Array((end - start) * 3);
		for (let frame = start; frame < end; frame++) {
			shift({ centers, frame, offset, lift: 0.035, out: positions, to: (frame - start) * 3 });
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
	return group;
}

function beats(song: Song) {
	const points: number[] = [];
	song.grid.forEach(({ frame, beat }) => {
		if (!beat) return;
		const center = at(song.road, frame).addScaledVector(UP, 0.045);
		const edge = side(forward(song.road, frame)).multiplyScalar(WIDTH / 2);
		const left = center.clone().sub(edge);
		const right = center.clone().add(edge);
		points.push(left.x, left.y, left.z, right.x, right.y, right.z);
	});
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
	const material = new LineBasicMaterial({ color: 0x8a8883, transparent: true, opacity: 0.09 });
	return new LineSegments(geometry, material);
}

export function road(song: Song) {
	const group = new Group();
	const material = new MeshStandardMaterial({
		color: 0x121316,
		roughness: 0.92,
		metalness: 0,
		side: DoubleSide,
	});
	group.add(new Mesh(surface(song.road), material));
	[-WIDTH / 2, -LANE / 2, LANE / 2, WIDTH / 2].forEach((offset) => {
		group.add(stripe(song.road, offset, Math.abs(offset) === WIDTH / 2 ? 0.4 : 0.18));
	});
	group.add(beats(song));
	return group;
}
