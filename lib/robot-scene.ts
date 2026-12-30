import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createRobotModel } from "./robot-model";

export const STEPS = 6;
/** Share of the scroll spent building. The rest is the move to the overhead view. */
export const BUILD_END = 0.88;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
/** Overshoots a little, so parts click into place. */
const snap = (v: number) => 1 + 2.1 * Math.pow(v - 1, 3) + 1.1 * Math.pow(v - 1, 2);

export type RobotScene = {
  setProgress: (p: number) => void;
  setPointer: (x: number, y: number) => void;
  drag: (dx: number) => void;
  pop: () => void;
  resize: () => void;
  frame: (dt: number) => void;
  /** Jump straight to the target, used for tests and the first paint. */
  settle: () => void;
  dispose: () => void;
};

export function createRobotScene(canvas: HTMLCanvasElement): RobotScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 7, 5);
  const rim = new THREE.DirectionalLight(0x8cc6f0, 3);
  rim.position.set(-5, 3, -5);
  scene.add(key, rim);

  const robot = createRobotModel();
  scene.add(robot.root);

  // The line it will follow, lying on the ground and fading at both ends.
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 26).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { lit: { value: 0 }, show: { value: 0 } },
      vertexShader: "varying float z; void main(){ z = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float lit; uniform float show; varying float z;
        void main(){ vec3 c = mix(vec3(0.17,0.18,0.19), vec3(0.384,0.608,0.769), lit * step(z, 0.0));
        gl_FragColor = vec4(c, show * (1.0 - smoothstep(5.0, 13.0, abs(z)))); }`,
    }),
  );
  scene.add(line);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  let width = 1, height = 1, wide = false;
  let target = 0, p = 0, time = 0;
  let turn = 0, turnSpeed = 0, kick = 0, kickSpeed = 0, hop = 1;
  const pointer = new THREE.Vector2(), look = new THREE.Vector2();
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3();

  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    wide = width >= 900;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const draw = () => {
    const build = clamp(p / BUILD_END) * STEPS;
    const power = smooth(clamp((build - 5) / 0.45));
    const over = smooth(clamp((p - BUILD_END) / (1 - BUILD_END)));
    // A quick flicker as it boots.
    const glow = power * (power < 0.9 ? 0.5 + 0.5 * Math.sin(power * 40) : 1);

    for (const part of robot.parts) {
      const raw = clamp((build - part.step - part.delay * 0.9) / 0.5);
      const placed = raw <= 0 ? 0 : raw >= 1 ? 1 : snap(raw);
      const away = 1 - placed;
      const float = Math.sin(time * 0.9 + part.from.x * 3 + part.from.z * 2) * 0.09 * (1 - raw);
      const out = (away + kick * 0.42) * 0.8;
      const home = part.group.userData.home as THREE.Vector3;
      part.group.position.set(home.x + part.from.x * out, home.y + part.from.y * out + float, home.z + part.from.z * out);
      part.group.rotation.set(part.spin.x * out, part.spin.y * out, part.spin.z * out);
      const solid = smooth(clamp(raw * 1.6));
      for (const m of part.solids) {
        m.opacity = solid;
        m.transparent = solid < 1;
        m.depthWrite = solid > 0.5;
        m.visible = solid > 0.01;
      }
      // Blueprint lines flash white as the part lands, then fade out.
      const flash = raw > 0 && raw < 1 ? Math.sin(raw * Math.PI) : 0;
      part.edges.opacity = Math.max(0.75 * (1 - solid), flash * 0.9, 0.12);
      part.edges.color.set(0x629bc4).lerp(new THREE.Color(0xffffff), flash);
    }
    for (const m of robot.lights) m.emissiveIntensity = glow * 1.7;
    robot.beam.material.uniforms.power.value = glow * (1 - over * 0.35);
    robot.head.rotation.set(-look.y * 0.35 * power, look.x * 0.75 * power, 0);
    robot.wheels.forEach((w) => (w.rotation.x = Math.max(0, build - 5) * 9 + time * 2.4 * power));

    const jump = Math.sin(Math.PI * clamp(hop));
    robot.root.position.y = jump * 0.9 + Math.sin(time * 30) * 0.008 * power * (1 - over);
    robot.root.rotation.y = (-0.62 + turn + build * 0.16) * (1 - over) + smooth(clamp(hop)) * Math.PI * 2;
    line.material.uniforms.show.value = smooth(clamp((build - 4.2) / 0.8));
    line.material.uniforms.lit.value = power;
    line.rotation.y = robot.root.rotation.y;

    // Three-quarter view while building, straight down at the end.
    const narrow = clamp(1.25 / camera.aspect);
    // Start further back so the loose parts fit, then move in.
    const back = 1.3 - 0.3 * smooth(clamp(build / 4));
    const far = (wide ? 10.2 : 10.2 + narrow * 3.2) * (1 + (back - 1) * (1 - over));
    eye.set(0, 3.9 * back, far).lerp(new THREE.Vector3(0, far * 1.15, 0.02), over);
    aim.set(0, 1.15 + (back - 1) * 1.6, 0).lerp(new THREE.Vector3(0, 0, 0), over);
    up.set(0, 1, 0).lerp(new THREE.Vector3(0, 0, -1), over).normalize();
    camera.position.copy(eye);
    camera.up.copy(up);
    camera.lookAt(aim);
    // Leave room for the captions: beside the robot on wide screens, below it on phones.
    const settle = 1 - over;
    camera.setViewOffset(width, height, wide ? -width * 0.17 * settle : 0, wide ? 0 : height * 0.08 * settle, width, height);
    renderer.render(scene, camera);
  };

  const frame = (dt: number) => {
    const step = Math.min(dt, 0.05);
    time += step;
    p += (target - p) * (1 - Math.exp(-step * 7));
    look.lerp(pointer, 1 - Math.exp(-step * 8));
    turn += turnSpeed * step;
    turnSpeed *= Math.exp(-step * 3);
    // Drift back to the best angle once nobody is spinning it.
    if (Math.abs(turnSpeed) < 0.2) turn += (Math.round(turn / (Math.PI * 2)) * Math.PI * 2 - turn) * (1 - Math.exp(-step * 1.1));
    kickSpeed += (-kick * 130 - kickSpeed * 13) * step;
    kick += kickSpeed * step;
    if (hop < 1) hop = Math.min(1, hop + step * 1.5);
    draw();
  };

  resize();
  return {
    setProgress: (value) => (target = clamp(value)),
    setPointer: (x, y) => pointer.set(x, y),
    drag: (dx) => {
      turn += dx * 0.009;
      turnSpeed = dx * 0.35;
    },
    pop: () => {
      kickSpeed = 15;
      if (p > (BUILD_END * 5.4) / STEPS && hop >= 1) hop = 0;
    },
    resize,
    frame,
    settle: () => {
      p = target;
      look.copy(pointer);
      draw();
    },
    dispose: () => {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        if (mesh.material) [mesh.material].flat().forEach((m) => m.dispose());
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
