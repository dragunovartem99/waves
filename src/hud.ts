import type { Run, Song } from "@/modules/ride";

import { $ } from "./dom";

type Frame = { song: Song; run: Run; now: number };

const panel = $<HTMLElement>("#hud");
const pause = $<HTMLButtonElement>("#pause");
const points = $("#hud-score");
const streak = $("#hud-streak");
const title = $("#hud-title");
const time = $("#hud-time");
const progress = $<HTMLElement>("#hud-progress");
const dots = Array.from(document.querySelectorAll<HTMLElement>("#hud .dots span"));

const clock = (seconds: number) =>
	`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;

function write(element: Element, value: string) {
	if (element.textContent !== value) element.textContent = value;
}

export function hud({ song, run, now }: Frame) {
	const { duration } = song.buffer;
	panel.hidden = false;
	write(points, String(run.score.score).padStart(5, "0"));
	write(streak, `×${run.score.streak}`);
	write(title, song.title);
	write(time, `${clock(now)} / ${clock(duration)}`);
	progress.style.transform = `scaleX(${Math.min(1, now / duration)})`;

	dots.forEach((dot, index) => {
		dot.classList.toggle("lost", dots.length - index > run.health.lives);
	});
}

export function hideHud() {
	panel.hidden = true;
	pause.hidden = true;
}
