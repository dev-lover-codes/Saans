/** Single floating ember/smog particle rendered on the CTA canvas. */
export interface Mote {
  x: number;
  y: number;
  readonly radius: number;
  readonly speed: number;
}

const DEFAULT_MOTE_COUNT = 50;
const MOTE_RADIUS_SPAN = 2;
const MOTE_RADIUS_MIN = 0.6;
const MOTE_SPEED_SPAN = 0.4;
const MOTE_SPEED_MIN = 0.15;
const MOTE_RESET_Y = -4;
const FULL_CIRCLE_RAD = Math.PI * 2;
const MOTE_FILL_STYLE = "rgba(255,197,138,.55)";

/** Creates randomized falling mote particles within `(width, height)`. */
export function createMotes(
  width: number,
  height: number,
  count = DEFAULT_MOTE_COUNT,
  random: () => number = Math.random
): Mote[] {
  return Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * height,
    radius: random() * MOTE_RADIUS_SPAN + MOTE_RADIUS_MIN,
    speed: random() * MOTE_SPEED_SPAN + MOTE_SPEED_MIN,
  }));
}

/** Advances each mote downward by one step and wraps particles past `height`. */
export function stepMotes(
  motes: Mote[],
  width: number,
  height: number,
  random: () => number = Math.random
): void {
  for (const mote of motes) {
    mote.y += mote.speed;
    if (mote.y > height) {
      mote.y = MOTE_RESET_Y;
      mote.x = random() * width;
    }
  }
}

/** Clears `ctx` and paints all motes onto the 2D canvas. */
export function drawMotes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  motes: readonly Mote[]
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = MOTE_FILL_STYLE;
  for (const mote of motes) {
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.radius, 0, FULL_CIRCLE_RAD);
    ctx.fill();
  }
}
