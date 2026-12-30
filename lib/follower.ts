import type { Track } from "./track";

/**
 * A line follower. A sensor bar ahead of the wheels measures how far the line
 * is from the centre, and the robot steers in proportion to that error.
 * It only reads the sensor every LOOP_TIME seconds, like a real control loop,
 * so with too much gain it overshoots between readings and twitches.
 */
export type Robot = {
  x: number;
  y: number;
  /** Heading away from straight ahead, in radians. Positive leans right. */
  heading: number;
  turnRate: number;
  /** 1 drives down the page, -1 drives back up. */
  dir: 1 | -1;
  speed: number;
  /** Distance from the sensor bar's centre to the line, in px. */
  error: number;
  /** Turn rate chosen at the last sensor reading, and time until the next one. */
  command: number;
  nextRead: number;
};

const LOOP_TIME = 0.03;
const MOTOR_LAG = 0.015;
const MAX_SPEED = 1400;
const MAX_HEADING = 1.05;
const MAX_JUMP = 900;
const STEP = 1 / 240;

export const createRobot = (track: Track): Robot => ({
  x: track.xAt(track.top),
  y: track.top,
  heading: 0,
  turnRate: 0,
  dir: 1,
  speed: 0,
  error: 0,
  command: 0,
  nextRead: 0,
});

/** Slider position (0 to 100) to steering gain. 50 is well tuned. */
export const gainFromSlider = (value: number) => 0.0018 * Math.pow(7, (value - 50) / 50);

export function stepRobot(r: Robot, track: Track, targetY: number, gain: number, scale: number, dt: number) {
  const target = Math.min(track.bottom, Math.max(track.top, targetY));
  const reach = 34 * scale;
  const maxDrift = 36 * scale;

  // After a long jump, such as an anchor link, pick the line up closer to the target.
  if (Math.abs(target - r.y) > MAX_JUMP) {
    r.y = target - Math.sign(target - r.y) * MAX_JUMP * 0.5;
    r.x = track.xAt(r.y);
    r.heading = 0;
    r.turnRate = 0;
  }

  for (let left = Math.min(dt, 0.05); left > 0; left -= STEP) {
    const h = Math.min(STEP, left);
    const gap = target - r.y;
    if (Math.abs(gap) < 0.6) {
      r.speed = 0;
      break;
    }
    const dir = gap > 0 ? 1 : -1;
    if (dir !== r.dir) {
      r.dir = dir;
      r.heading = 0;
      r.turnRate = 0;
      r.command = 0;
    }
    r.speed = Math.min(MAX_SPEED, Math.abs(gap) * 5 + 12);
    r.nextRead -= h;
    if (r.nextRead <= 0) {
      r.nextRead = LOOP_TIME;
      r.error = track.xAt(r.y + dir * reach) - (r.x + reach * Math.sin(r.heading));
      r.command = (gain / (scale * scale)) * r.error * r.speed;
    }
    r.turnRate += (r.command - r.turnRate) * Math.min(1, h / MOTOR_LAG);
    r.heading = Math.max(-MAX_HEADING, Math.min(MAX_HEADING, r.heading + r.turnRate * h));
    r.x += r.speed * Math.sin(r.heading) * h;
    r.y += dir * Math.min(Math.abs(gap), r.speed * Math.cos(r.heading) * h);

    const line = track.xAt(r.y);
    r.x = Math.max(line - maxDrift, Math.min(line + maxDrift, r.x));
  }
}
