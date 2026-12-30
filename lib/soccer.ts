/**
 * Robo soccer, without any drawing. The field lies on x (towards the goal) and z.
 * All sizes are in field units and all speeds are per second.
 */
export const FIELD = { x: 7, z: 4.4, goal: 2.1, depth: 1.1 };
export const GOALS_TO_WIN = 3;
export const RADIUS = { robot: 0.72, ball: 0.36, keeper: 0.55 };

type Body = { x: number; z: number; vx: number; vz: number };
export type Match = {
  robot: Body & { angle: number; speed: number; holding: boolean; cooldown: number };
  ball: Body & { inGoal: boolean };
  keeper: Body;
  goals: number;
  time: number;
  /** Counts down after a goal, before the ball returns to the centre. */
  pause: number;
};

const TOP_SPEED = 5.4;
const TURN = 7;
const KICK = 10.5;
const SCOOP = Math.cos(0.75);
const KEEPER_SPEED = 2.4;
const SLOPE = 1.5;
const STEP = 1 / 120;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const createMatch = (): Match => ({
  robot: { x: -4.4, z: 0, vx: 0, vz: 0, angle: 0, speed: 0, holding: false, cooldown: 0 },
  ball: { x: 0, z: 0, vx: 0, vz: 0, inGoal: false },
  keeper: { x: FIELD.x - 0.85, z: 0, vx: 0, vz: 0 },
  goals: 0,
  time: 0,
  pause: 0,
});

/** Pushes the ball out of a robot and passes on some of its speed. */
function hit(ball: Body, other: Body, radius: number, kick: number) {
  const dx = ball.x - other.x;
  const dz = ball.z - other.z;
  const gap = Math.hypot(dx, dz) || 0.001;
  const reach = radius + RADIUS.ball;
  if (gap >= reach) return;
  const nx = dx / gap;
  const nz = dz / gap;
  ball.x = other.x + nx * reach;
  ball.z = other.z + nz * reach;
  const closing = (ball.vx - other.vx) * nx + (ball.vz - other.vz) * nz;
  if (closing < 0) {
    ball.vx -= closing * kick * nx;
    ball.vz -= closing * kick * nz;
  }
}

/** Moves the match on. `input` points where the player wants to go, with a length of 0 to 1. `kick` shoots a held ball. */
export function stepMatch(m: Match, input: { x: number; z: number; kick?: boolean }, dt: number) {
  for (let left = Math.min(dt, 0.1); left > 1e-6 && m.goals < GOALS_TO_WIN; left -= STEP) {
    const h = Math.min(STEP, left);
    const { robot, ball, keeper } = m;
    m.time += h;

    // Turn towards the stick, and drive only as fast as the robot is already facing that way.
    const push = Math.min(1, Math.hypot(input.x, input.z));
    let wanted = 0;
    if (push > 0.12) {
      const to = Math.atan2(input.z, input.x);
      const off = Math.atan2(Math.sin(to - robot.angle), Math.cos(to - robot.angle));
      robot.angle += clamp(off, -TURN * h, TURN * h);
      wanted = push * TOP_SPEED * Math.max(0, Math.cos(off));
    }
    robot.speed += (wanted - robot.speed) * Math.min(1, h * 7);
    robot.vx = Math.cos(robot.angle) * robot.speed;
    robot.vz = Math.sin(robot.angle) * robot.speed;
    robot.x = clamp(robot.x + robot.vx * h, -FIELD.x + RADIUS.robot, FIELD.x - RADIUS.robot);
    robot.z = clamp(robot.z + robot.vz * h, -FIELD.z + RADIUS.robot, FIELD.z - RADIUS.robot);
    const kx = robot.x - keeper.x;
    const kz = robot.z - keeper.z;
    const apart = Math.hypot(kx, kz) || 0.001;
    const touch = RADIUS.robot + RADIUS.keeper;
    if (apart < touch) {
      robot.x = keeper.x + (kx / apart) * touch;
      robot.z = keeper.z + (kz / apart) * touch;
    }

    // The keeper steers in proportion to its error, like the robot in the story, up to a top speed.
    keeper.vz = clamp((clamp(ball.z, -FIELD.goal + 0.3, FIELD.goal - 0.3) - keeper.z) * 4, -KEEPER_SPEED, KEEPER_SPEED);
    keeper.z += keeper.vz * h;

    const drag = Math.exp(-0.75 * h);
    ball.vx *= drag;
    ball.vz *= drag;
    ball.x += ball.vx * h;
    ball.z += ball.vz * h;

    if (ball.inGoal) {
      ball.x = Math.min(ball.x, FIELD.x + FIELD.depth - RADIUS.ball);
      ball.z = clamp(ball.z, -FIELD.goal + RADIUS.ball, FIELD.goal - RADIUS.ball);
      ball.vx *= Math.exp(-5 * h);
      ball.vz *= Math.exp(-5 * h);
      m.pause -= h;
      if (m.pause <= 0) Object.assign(ball, { x: 0, z: 0, vx: 0, vz: 0, inGoal: false });
      continue;
    }

    // The scoop holds a ball that is close and in front. Kicking sends it straight ahead.
    const fx = Math.cos(robot.angle);
    const fz = Math.sin(robot.angle);
    const bx = ball.x - robot.x;
    const bz = ball.z - robot.z;
    const away = Math.hypot(bx, bz) || 0.001;
    const hold = RADIUS.robot + RADIUS.ball;
    robot.cooldown = Math.max(0, robot.cooldown - h);
    robot.holding = robot.cooldown === 0 && away < hold + 0.25 && (bx * fx + bz * fz) / away > SCOOP;
    if (robot.holding && input.kick) {
      robot.holding = false;
      robot.cooldown = 0.45;
      ball.vx = fx * KICK;
      ball.vz = fz * KICK;
    } else if (robot.holding) {
      ball.vx = robot.vx + (robot.x + fx * (hold + 0.02) - ball.x) * 14;
      ball.vz = robot.vz + (robot.z + fz * (hold + 0.02) - ball.z) * 14;
    }
    hit(ball, robot, RADIUS.robot, 1.4);
    hit(ball, keeper, RADIUS.keeper, 1.7);

    const inMouth = Math.abs(ball.z) < FIELD.goal - RADIUS.ball * 0.6;
    const edgeX = FIELD.x - RADIUS.ball;
    const edgeZ = FIELD.z - RADIUS.ball;
    if (ball.x > FIELD.x + RADIUS.ball * 0.5 && inMouth) {
      ball.inGoal = true;
      m.goals += 1;
      m.pause = 1.1;
      continue;
    }
    if (ball.x < -edgeX) { ball.x = -edgeX; ball.vx = Math.abs(ball.vx) * 0.75; }
    if (ball.x > edgeX && !inMouth) { ball.x = edgeX; ball.vx = -Math.abs(ball.vx) * 0.75; }
    if (Math.abs(ball.z) > edgeZ) {
      ball.vz = -Math.sign(ball.z) * Math.abs(ball.vz) * 0.75;
      ball.z = Math.sign(ball.z) * edgeZ;
    }
    // Pinned against the keeper or a wall: push the robot back and squeeze the ball out sideways.
    const px = ball.x - robot.x;
    const pz = ball.z - robot.z;
    const near = Math.hypot(px, pz) || 0.001;
    const reach = RADIUS.robot + RADIUS.ball;
    if (near < reach - 0.001) {
      const nx = px / near;
      const nz = pz / near;
      robot.x = clamp(ball.x - nx * reach, -FIELD.x + RADIUS.robot, FIELD.x - RADIUS.robot);
      robot.z = clamp(ball.z - nz * reach, -FIELD.z + RADIUS.robot, FIELD.z - RADIUS.robot);
      const side = ball.vx * -nz + ball.vz * nx || (keeper.z > 0 ? -1 : 1) * nx;
      const along = Math.sign(side) * 3.2;
      ball.vx = -nz * along;
      ball.vz = nx * along;
    }
    // The edges slope inwards, so the ball never rests where the robot can't get behind it.
    if (Math.abs(ball.z) > edgeZ - SLOPE) ball.vz -= Math.sign(ball.z) * 4 * h;
    if (ball.x < SLOPE - edgeX || (ball.x > edgeX - SLOPE && !inMouth)) ball.vx -= Math.sign(ball.x) * 4 * h;
  }
}
