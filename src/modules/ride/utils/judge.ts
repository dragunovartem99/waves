import type { Motion } from "./contact";
import { contact } from "./contact";
import type { Lane } from "./project";

export type Hit = { time: number; lane: Lane };
// `caught` counts pickups caught, for the rating.
export type Score = { next: number; score: number; streak: number; caught: number };
type Turn = { hits: Hit[]; state: Score; motion: Motion };

const POINTS = 10;

export const START: Score = { next: 0, score: 0, streak: 0, caught: 0 };

const caught = (state: Score) => ({
	next: state.next + 1,
	score: state.score + POINTS * (state.streak + 1),
	streak: state.streak + 1,
	caught: state.caught + 1,
});

const missed = (state: Score) => ({ ...state, next: state.next + 1, streak: 0 });

// Settles hits in order as the swept player hitbox reaches them. A pickup scores on contact and
// misses once its ring is behind the car; a miss only resets the streak.
export function judge(turn: Turn): Score {
	const { hits, state, motion } = turn;
	const hit = hits[state.next];
	if (!hit) return state;
	const result = contact({ ...motion, hit, kind: "pickup" });
	if (result === "pending") return state;
	return judge({ ...turn, state: result === "hit" ? caught(state) : missed(state) });
}
