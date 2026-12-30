import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** One piece of the robot. It flies from `from` to its home during its step. */
export type Part = {
  group: THREE.Group;
  step: number;
  /** Delay inside the step, 0 to 1, so pieces land one after another. */
  delay: number;
  from: THREE.Vector3;
  spin: THREE.Vector3;
  solids: THREE.MeshStandardMaterial[];
  edges: THREE.LineBasicMaterial;
};

export type RobotModel = {
  root: THREE.Group;
  parts: Part[];
  wheels: THREE.Group[];
  head: THREE.Group;
  /** Materials that light up when the robot is switched on. */
  lights: THREE.MeshStandardMaterial[];
  beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
};

const BLUE = 0x629bc4;
const DEEP = 0x2f6f9c;
const PLATE = 0x24292d;
const BLACK = 0x101214;
const SILVER = 0xc9d0d5;

export function createRobotModel(): RobotModel {
  const root = new THREE.Group();
  const parts: Part[] = [];
  const wheels: THREE.Group[] = [];
  const lights: THREE.MeshStandardMaterial[] = [];

  const part = (step: number, delay: number, home: number[], from: number[], spin: number[], parent: THREE.Object3D = root) => {
    const group = new THREE.Group();
    group.position.fromArray(home);
    group.userData.home = group.position.clone();
    parent.add(group);
    const edges = new THREE.LineBasicMaterial({ color: BLUE, transparent: true });
    const made: Part = {
      group, step, delay, edges, solids: [],
      from: new THREE.Vector3().fromArray(from),
      spin: new THREE.Vector3().fromArray(spin),
    };
    parts.push(made);

    const add = (
      geometry: THREE.BufferGeometry,
      color: number,
      at: number[] = [0, 0, 0],
      { metal = 0.2, rough = 0.5, turn = [0, 0, 0], line = true, light = false, to = group as THREE.Object3D } = {},
    ) => {
      const material = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, transparent: true });
      if (light) {
        material.emissive.set(0xbfe2ff);
        material.emissiveIntensity = 0;
        lights.push(material);
      }
      made.solids.push(material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.fromArray(at);
      mesh.rotation.set(turn[0], turn[1], turn[2]);
      if (line) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry.userData.outline ?? geometry, 28), edges));
      to.add(mesh);
      return mesh;
    };
    return { group, add };
  };

  const box = (w: number, h: number, d: number, r = 0.03) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
    // Rounded corners have no sharp edges to draw, so outline the plain box instead.
    geometry.userData.outline = new THREE.BoxGeometry(w, h, d);
    return geometry;
  };
  const tube = (r: number, h: number, sides = 28) => new THREE.CylinderGeometry(r, r, h, sides);

  // 1. Chassis: two drilled plates on standoffs.
  const plate = (w: number, d: number) => {
    const x = w / 2, y = d / 2, c = 0.28;
    const shape = new THREE.Shape();
    shape.moveTo(-x + c, -y).lineTo(x - c, -y).lineTo(x, -y + c).lineTo(x, y - c * 1.8).lineTo(x - c * 1.6, y);
    shape.lineTo(-x + c * 1.6, y).lineTo(-x, y - c * 1.8).lineTo(-x, -y + c).closePath();
    const hole = (hx: number, hy: number, r: number) => shape.holes.push(new THREE.Path().absarc(hx, hy, r, 0, Math.PI * 2, true) as THREE.Path);
    for (const sx of [-1, 1]) for (const hy of [-1.25, -0.75, -0.25, 0.25, 0.75, 1.2]) hole(sx * (x - 0.17), hy, 0.06);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 10 });
    return geometry.rotateX(Math.PI / 2);
  };
  const lower = part(0, 0, [0, 0.8, 0], [-0.4, -1.5, 0.4], [0.5, -0.5, 0.2]);
  lower.add(plate(1.75, 3.2), PLATE, [0, 0, 0], { metal: 0.55, rough: 0.38 });
  const upper = part(0, 0.3, [0, 1.32, -0.05], [0.4, 1.9, -0.3], [-0.45, 0.6, -0.25]);
  upper.add(plate(1.75, 3.0), PLATE, [0, 0, 0], { metal: 0.55, rough: 0.38 });
  for (const sx of [-1, 1]) for (const z of [-1.1, 1.0]) upper.add(tube(0.05, 0.44, 8), SILVER, [sx * 0.55, -0.3, z], { metal: 0.9, rough: 0.25 });

  // 2. Drive: a geared motor and a wheel at each corner.
  [[-1, 1.02], [1, 1.02], [-1, -1.02], [1, -1.02]].forEach(([sx, z], i) => {
    const drive = part(1, i * 0.13, [sx * 0.6, 0.6, z], [sx * 2.1, i % 2 ? 0.7 : -0.4, z * 1.1], [sx * 0.6, sx * 0.9, z * 0.4]);
    drive.add(box(0.62, 0.3, 0.46, 0.06), BLUE, [0, 0, 0], { rough: 0.45 });
    drive.add(tube(0.14, 0.3, 18), SILVER, [-sx * 0.38, 0, 0], { metal: 0.9, rough: 0.3, turn: [0, 0, Math.PI / 2] });
    const wheel = new THREE.Group();
    wheel.position.set(sx * 0.62, -0.02, 0);
    drive.group.add(wheel);
    wheels.push(wheel);
    const side = [0, 0, Math.PI / 2];
    drive.add(tube(0.52, 0.4, 36), 0x1b1f22, [0, 0, 0], { rough: 0.9, metal: 0, turn: side, to: wheel });
    drive.add(tube(0.33, 0.42, 28), 0xe4e9ec, [0, 0, 0], { rough: 0.4, turn: side, to: wheel });
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      drive.add(tube(0.07, 0.43, 12), BLACK, [0, Math.cos(a) * 0.2, Math.sin(a) * 0.2], { turn: side, line: false, to: wheel });
    }
    drive.add(tube(0.07, 0.46, 12), BLUE, [0, 0, 0], { turn: side, line: false, to: wheel });
    const treads = Array.from({ length: 18 }, (_, t) =>
      box(0.4, 0.07, 0.09, 0.02).translate(0, 0.54, 0).rotateX((t / 18) * Math.PI * 2));
    drive.add(mergeGeometries(treads), 0x3a4147, [0, 0, 0], { rough: 0.85, metal: 0, line: false, to: wheel });
  });

  // 3. Brain: the microcontroller board.
  const brain = part(2, 0, [0, 1.4, 0.12], [1.3, 2.1, 0.5], [0.7, -0.9, 0.5]);
  brain.add(box(1.0, 0.06, 1.3, 0.02), DEEP, [0, 0, 0], { rough: 0.4 });
  brain.add(box(0.24, 0.1, 0.72), BLACK, [0.12, 0.08, 0.05], { rough: 0.35 });
  brain.add(box(0.3, 0.24, 0.34), SILVER, [-0.24, 0.14, -0.58], { metal: 0.95, rough: 0.25 });
  brain.add(box(0.22, 0.24, 0.36), BLACK, [0.28, 0.14, -0.56]);
  for (const sx of [-1, 1]) brain.add(box(0.09, 0.18, 1.0, 0.01), BLACK, [sx * 0.43, 0.11, 0.08], { rough: 0.7 });
  for (const x of [-0.17, -0.27]) brain.add(tube(0.07, 0.14, 16), SILVER, [x, 0.1, -0.24], { metal: 0.9, rough: 0.3 });
  for (let i = 0; i < 4; i++) brain.add(box(0.05, 0.04, 0.05, 0.01), 0x5c6a73, [-0.24, 0.05, 0.1 + i * 0.12], { line: false, light: true });

  // 4. Power: two cells in a holder, with a level display.
  const power = part(3, 0, [0, 1.52, -1.08], [-1.5, 1.7, -0.9], [-0.6, 0.8, 0.7]);
  power.add(box(1.2, 0.16, 0.62, 0.04), BLACK, [0, -0.06, 0], { rough: 0.7 });
  for (const z of [-0.15, 0.15]) {
    power.add(tube(0.135, 0.98, 24), z > 0 ? BLUE : 0xe4e9ec, [0, 0.1, z], { rough: 0.35, turn: [0, 0, Math.PI / 2] });
    power.add(tube(0.06, 1.06, 12), SILVER, [0, 0.1, z], { metal: 0.9, rough: 0.3, turn: [0, 0, Math.PI / 2], line: false });
  }

  // 5. Senses: ultrasonic eyes on a servo, and the bar that reads the line.
  const eyes = part(4, 0, [0, 1.42, 1.08], [0, 1.25, 1.5], [0.9, 0.5, -0.4]);
  eyes.add(box(0.3, 0.26, 0.3), BLUE, [0, 0.1, 0]);
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0.06);
  eyes.group.add(head);
  eyes.add(box(1.26, 0.56, 0.07, 0.03), DEEP, [0, 0, 0], { rough: 0.4, to: head });
  for (const sx of [-1, 1]) {
    const face = { turn: [Math.PI / 2, 0, 0], to: head };
    eyes.add(tube(0.235, 0.3, 32), SILVER, [sx * 0.34, 0, 0.17], { ...face, metal: 0.95, rough: 0.22 });
    eyes.add(tube(0.185, 0.02, 32), BLACK, [sx * 0.34, 0, 0.322], { ...face, line: false, rough: 0.8 });
    eyes.add(new THREE.TorusGeometry(0.125, 0.028, 10, 32), 0x3a4248, [sx * 0.34, 0, 0.335], { to: head, line: false, light: true });
  }
  const bar = part(4, 0.3, [0, 0.42, 1.78], [2.0, -0.1, 0.3], [-0.7, 0.3, 0.3]);
  bar.add(box(1.35, 0.08, 0.26, 0.02), DEEP);
  bar.add(box(0.16, 0.36, 0.1), SILVER, [0, 0.2, -0.2], { metal: 0.8, rough: 0.35 });
  for (let i = -2; i <= 2; i++) bar.add(box(0.12, 0.06, 0.12, 0.02), 0x5c6a73, [i * 0.27, 0.07, 0], { line: false, light: true });

  // 6. Code: jumper wires carry the signal once everything else is in place.
  const wires = part(4, 0.45, [0, 0, 0], [0, 0.9, 0], [0, 0, 0]);
  const wire = (points: number[][], color: number) =>
    wires.add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3().fromArray(p))), 28, 0.022, 6),
      color, [0, 0, 0], { rough: 0.6, metal: 0, line: false },
    );
  wire([[-0.43, 1.6, 0.4], [-0.62, 2.05, 0.7], [-0.3, 1.95, 1.0], [-0.12, 1.75, 1.04]], 0xe4e9ec);
  wire([[-0.43, 1.6, 0.25], [-0.85, 2.0, 0.6], [-0.45, 2.1, 0.95], [-0.05, 1.75, 1.04]], BLUE);
  wire([[0.43, 1.6, 0.4], [0.72, 2.1, 0.6], [0.4, 2.0, 0.95], [0.08, 1.75, 1.04]], 0x8c969c);
  wire([[0.43, 1.6, -0.2], [0.75, 1.95, -0.5], [0.62, 1.9, -0.9], [0.5, 1.62, -1.0]], BLUE);
  wire([[-0.43, 1.6, -0.2], [-0.72, 1.9, -0.45], [-0.65, 1.85, -0.85], [-0.5, 1.62, -1.0]], 0xe4e9ec);

  // Headlight cone, additive so it only ever brightens.
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 1.9, 5.2, 48, 1, true).translate(0, -2.6, 0).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { power: { value: 0 }, color: { value: new THREE.Color(BLUE) } },
      vertexShader: "varying float d; void main(){ d = position.z / 5.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float power; uniform vec3 color; varying float d; void main(){ gl_FragColor = vec4(color, pow(1.0 - d, 2.0) * 0.22 * power); }",
    }),
  );
  beam.position.set(0, 0, 0.3);
  head.add(beam);

  return { root, parts, wheels, head, lights, beam };
}
