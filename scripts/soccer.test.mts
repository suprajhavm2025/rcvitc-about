import assert from "node:assert/strict";
import { test } from "node:test";
import { createMatch, FIELD, GOALS_TO_WIN, stepMatch } from "../lib/soccer.ts";

/** A plain player: fetch the ball, carry it to one side, line up with the open half of the goal and kick. */
export function play(seconds: number, wobble = 0, seed = 1) {
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const m = createMatch();
  let side = 1, shots = 0, nx = 0, nz = 0, held = 0;
  for (let i = 0; i < seconds * 60 && m.goals < GOALS_TO_WIN; i++) {
    const { robot: r, ball: b, keeper: k } = m;
    if (i % 20 === 0) { nx = random() * wobble; nz = random() * wobble; }
    let x = b.x - r.x, z = b.z - r.z, kick = false;
    held = r.holding ? held + 1 : 0;
    if (held === 1) side = random() > 0 ? 1 : -1;
    if (r.holding) {
      x = 3.4 - r.x;
      z = side * 1.6 - r.z;
      if (Math.hypot(x, z) < 0.7 || held > 240) {
        x = FIELD.x - r.x;
        z = (k.z > 0 ? -1 : 1) * (FIELD.goal - 0.5) - r.z;
        const off = Math.atan2(z, x) - r.angle;
        if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.08) { kick = true; shots++; }
      }
    }
    const n = Math.hypot(x, z) || 1;
    stepMatch(m, { x: x / n + nx, z: z / n + nz, kick }, 1 / 60);
  }
  return { ...m, shots };
}

test("a careful player can win, but not every shot goes in", () => {
  const games = Array.from({ length: 20 }, (_, i) => play(180, 0.3, i * 7919 + 11));
  const wins = games.filter((g) => g.goals === GOALS_TO_WIN);
  const times = wins.map((g) => g.time).sort((a, b) => a - b);
  const shots = games.reduce((sum, g) => sum + g.shots, 0) / games.length;
  console.log(`won ${wins.length}/20, median ${times[times.length >> 1]?.toFixed(0)}s, best ${times[0]?.toFixed(0)}s, ${shots.toFixed(1)} shots`);
  assert.ok(wins.length >= 18, `won ${wins.length} of 20`);
  assert.ok(times[0] > 6, `fastest ${times[0]}`);
  assert.ok(shots > GOALS_TO_WIN + 0.5, `only ${shots} shots a game`);
});

test("everything stays on the field with random driving", () => {
  const m = createMatch();
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let input = { x: 0, z: 0, kick: false };
  for (let i = 0; i < 60 * 300; i++) {
    if (i % 30 === 0) input = { x: random(), z: random(), kick: random() > 0.5 };
    if (m.goals === GOALS_TO_WIN) m.goals = 0;
    stepMatch(m, input, 1 / 60);
    for (const v of [m.robot.x, m.robot.z, m.ball.x, m.ball.z]) assert.ok(Number.isFinite(v));
    assert.ok(Math.abs(m.robot.x) <= FIELD.x && Math.abs(m.robot.z) <= FIELD.z);
    assert.ok(m.ball.x <= FIELD.x + FIELD.depth && Math.abs(m.ball.z) <= FIELD.z);
  }
});

test("the robot stands still without input", () => {
  const m = createMatch();
  stepMatch(m, { x: 0, z: 0 }, 0.1);
  assert.equal(m.robot.x, -4.4);
});
