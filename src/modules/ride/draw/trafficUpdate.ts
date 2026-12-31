import type { MeshStandardMaterial, Object3D } from "three";

import type { Run } from "../utils/advance";
import type { Lane } from "../utils/project";

export type Traffic = {
	distance: number;
	kind: "pickup" | "block";
	index: number;
	lane: Lane;
	frame: number;
	gone: boolean;
	collectedAt?: number;
	object?: Object3D;
	material?: MeshStandardMaterial;
};

const COLLECT = 0.1;

export function updateTraffic(item: Traffic, run: Run, now: number) {
	const caught = item.kind === "pickup" && item.index < run.score.next;
	const crashed = item.kind === "block" && item.index < run.health.next && run.crashed === now;
	if (caught && item.collectedAt === undefined) item.collectedAt = now;
	if (crashed) item.gone = true;
	if (item.collectedAt === undefined || !item.object) return;
	const progress = Math.min(1, (now - item.collectedAt) / COLLECT);
	const wobble = Math.sin(progress * Math.PI) * 0.06;
	item.object.scale.set(1 + progress * 0.35 + wobble, 1 + progress * 0.2 - wobble, 1);
	if (item.material) item.material.opacity = (1 - progress) ** 2;
	if (progress === 1) item.gone = true;
}
