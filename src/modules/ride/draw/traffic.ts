import { Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import type { Object3D } from "three";

import { HOP, RATE } from "@/modules/audio";

import type { Song } from "../song";
import type { Run } from "../utils/advance";
import type { Hit } from "../utils/judge";
import { BLOCK_SCALE, RING } from "../utils/shapes";
import { distance } from "../utils/track";
import { car } from "./car";
import { pose } from "./path";
import { LANE } from "./road";
import type { Traffic } from "./trafficUpdate";
import { updateTraffic } from "./trafficUpdate";

// Attach objects a margin outside the visible distance so nothing pops into view.
const MARGIN = 20;

export type TrafficSystem = ReturnType<typeof traffic>;
type Window = { run: Run; travelled: number; view: number; now: number };
type Attach = { item: Traffic; centers: Float32Array; ring: TorusGeometry; obstacle: Object3D };

function attach({ item, centers, ring, obstacle }: Attach) {
	if (item.kind === "pickup") {
		item.material = new MeshStandardMaterial({
			color: 0xf1efe9,
			emissive: 0xf1efe9,
			emissiveIntensity: 0.35,
			metalness: 0.2,
			roughness: 0.35,
			transparent: true,
		});
		const group = new Group();
		group.add(new Mesh(ring, item.material));
		item.object = group;
	} else {
		item.object = obstacle.clone();
	}
	const lift = item.kind === "pickup" ? 0.85 : 0.03;
	pose(item.object, centers, item.frame, (item.lane - 1) * LANE, lift);
}

// Only lightweight descriptors up front; `sync` attaches meshes just around the car.
export function traffic(song: Song) {
	const group = new Group();
	const ring = new TorusGeometry(RING.radius, RING.tube, 8, 32);
	const obstacle = car(0xd9342b);
	obstacle.scale.setScalar(BLOCK_SCALE);
	const items: Traffic[] = [];
	const add = (kind: Traffic["kind"], hit: Hit, index: number) => {
		const frame = (hit.time * RATE) / HOP;
		items.push({
			distance: distance({ track: song.track, frame }),
			kind,
			index,
			lane: hit.lane,
			frame,
			gone: false,
		});
	};
	song.pickups.forEach((hit, index) => add("pickup", hit, index));
	song.blocks.forEach((hit, index) => add("block", hit, index));

	function sync({ run, travelled, view, now }: Window) {
		for (const item of items) {
			const ahead = item.distance - travelled;
			if (ahead <= -5 - MARGIN || ahead >= view + MARGIN) {
				item.object?.removeFromParent();
				item.material?.dispose();
				item.object = undefined;
				item.material = undefined;
				continue;
			}
			if (!item.object) {
				attach({ item, centers: song.road, ring, obstacle });
				if (item.object) group.add(item.object);
			}
			updateTraffic(item, run, now);
			if (!item.object) continue;
			item.object.visible =
				!item.gone && (item.collectedAt !== undefined || (ahead > -5 && ahead < view));
		}
	}

	return { group, sync };
}
