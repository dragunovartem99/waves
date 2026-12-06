import type { Song } from "../song";
import type { Run } from "../utils/advance";
import type { Pen } from "./canvas";
import { ACCENT } from "./canvas";
import type { World } from "./scene";

type Frame = { pen: Pen; world: World; song: Song; run: Run; now: number };

// Seconds the red flash takes to fade after a crash.
const FLASH = 0.4;
const OPACITY = 0.35;

// One frame of a ride: the 3D road, then a transparent red crash flash over it.
export function show({ pen, world, song, run, now }: Frame) {
	const { crashed, ended } = run;
	world.show({ song, run, now });
	pen.context.clearRect(0, 0, pen.width, pen.height);
	// The loop stops when the ride ends, so a flash there would freeze on screen.
	const flash = ended ? 0 : Math.max(0, 1 - (now - crashed) / FLASH);
	pen.context.globalAlpha = OPACITY * flash;
	pen.context.fillStyle = ACCENT;
	pen.context.fillRect(0, 0, pen.width, pen.height);
	pen.context.globalAlpha = 1;
}
