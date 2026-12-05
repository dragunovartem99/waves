import type { Motion } from "./contact";
import { contact } from "./contact";
import type { Hit } from "./judge";

export type Health = { next: number; lives: number };
type Turn = { blocks: Hit[]; state: Health; motion: Motion };

export const LIVES = 3;
export const HEALTHY: Health = { next: 0, lives: LIVES };

// Settles blocks as the swept car hitboxes touch, then once they have passed. Clipping a car
// while changing lanes costs a life just as a centre-on-centre collision does.
export function crash(turn: Turn): Health {
	const { blocks, state, motion } = turn;
	const block = blocks[state.next];
	if (!block) return state;
	const result = contact({ ...motion, hit: block, kind: "block" });
	if (result === "pending") return state;
	const lives = result === "hit" ? state.lives - 1 : state.lives;
	return crash({ ...turn, state: { next: state.next + 1, lives: Math.max(0, lives) } });
}
