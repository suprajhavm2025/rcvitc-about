import assert from "node:assert/strict";
import { test } from "node:test";
import { createRobot, gainFromSlider, stepRobot } from "../lib/follower.ts";
import { buildTrack } from "../lib/track.ts";

const layouts = {
  desktop: { centre: 120, amp: 70, gap: 300, bend: 300, scale: 1, speed: 500 },
  phone: { centre: 32, amp: 12, gap: 420, bend: 140, scale: 0.6, speed: 300 },
};

function drive(layout: keyof typeof layouts, slider: number) {
  const l = layouts[layout];
  const stops = Array.from({ length: 11 }, (_, i) => ({ x: l.centre + l.amp * (i % 2 ? 1 : -1), y: i * l.gap }));
  const track = buildTrack(stops, l.centre, l.amp, l.bend);
  const robot = createRobot(track);
  let sum = 0, worst = 0, n = 0, flips = 0, last = 0;
  for (let t = 0; t < l.gap * 10 / l.speed + 2; t += 1 / 60) {
    stepRobot(robot, track, t * l.speed, gainFromSlider(slider), l.scale, 1 / 60);
    const off = (robot.x - track.xAt(robot.y)) / l.scale;
    if (robot.speed > 0) { sum += Math.abs(off); worst = Math.max(worst, Math.abs(off)); n++; }
    const s = Math.sign(robot.turnRate);
    if (s && s !== last) { flips++; last = s; }
  }
  return { mean: sum / n, worst, flips, endY: robot.y, bottom: track.bottom };
}

for (const layout of ["desktop", "phone"] as const) {
  test(`${layout}: default gain stays on the line and reaches the end`, () => {
    const r = drive(layout, 50);
    assert.ok(r.mean < 10, `mean offset ${r.mean}`);
    assert.ok(Math.abs(r.endY - r.bottom) < 1, `stopped at ${r.endY} of ${r.bottom}`);
  });
  test(`${layout}: low gain cuts corners, high gain twitches`, () => {
    const low = drive(layout, 0), mid = drive(layout, 50), high = drive(layout, 100);
    assert.ok(low.mean > mid.mean * 1.3, `low ${low.mean} mid ${mid.mean}`);
    assert.ok(high.flips > mid.flips * 2, `high ${high.flips} mid ${mid.flips}`);
  });
}
