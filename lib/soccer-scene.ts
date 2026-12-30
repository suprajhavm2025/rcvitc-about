import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createRobotModel } from "./robot-model";
import { FIELD, RADIUS, type Match } from "./soccer";

export type SoccerScene = {
  render: (match: Match, dt: number) => void;
  resize: () => void;
  /** True when the goal is at the top of the screen instead of the right. */
  portrait: () => boolean;
  dispose: () => void;
};

export function createSoccerScene(canvas: HTMLCanvasElement): SoccerScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 9, 5);
  scene.add(key);

  const solid = (color: number, rough = 0.5, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // Field, markings and walls.
  const { x: X, z: Z, goal: G, depth: D } = FIELD;
  add(new THREE.BoxGeometry(X * 2, 0.1, Z * 2), solid(0x1a1d1f, 0.95), 0, -0.05, 0);
  add(new THREE.BoxGeometry(D, 0.1, G * 2), solid(0x1d3546, 0.9), X + D / 2, -0.05, 0);
  const paint = new THREE.MeshBasicMaterial({ color: 0x50575c });
  add(new THREE.BoxGeometry(0.06, 0.01, Z * 2), paint, 0, 0.006, 0);
  add(new THREE.TorusGeometry(1.3, 0.03, 4, 64).rotateX(Math.PI / 2).scale(1, 0.2, 1), paint, 0, 0.006, 0);
  add(new THREE.BoxGeometry(0.06, 0.01, G * 2 + 1.6), paint, X - 1.9, 0.006, 0);
  for (const side of [-1, 1]) add(new THREE.BoxGeometry(1.9, 0.01, 0.06), paint, X - 0.95, 0.006, side * (G + 0.8));
  const wall = solid(0x3a4147, 0.6);
  const goalPaint = new THREE.MeshStandardMaterial({ color: 0x629bc4, roughness: 0.4, emissive: 0x629bc4, emissiveIntensity: 0.25 });
  const T = 0.16;
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(X * 2 + T * 2, 0.4, T), wall, 0, 0.15, side * (Z + T / 2));
    add(new THREE.BoxGeometry(T, 0.4, Z - G), wall, X + T / 2, 0.15, side * (G + (Z - G) / 2));
    add(new THREE.BoxGeometry(D + T, 0.6, T), goalPaint, X + D / 2 + T / 2, 0.25, side * (G + T / 2));
  }
  add(new THREE.BoxGeometry(T, 0.4, Z * 2), wall, -X - T / 2, 0.15, 0);
  add(new THREE.BoxGeometry(T, 0.6, G * 2), goalPaint, X + D + T / 2, 0.25, 0);

  // The player's robot is the one from the build section, switched on.
  const model = createRobotModel();
  model.root.scale.setScalar(0.42);
  model.lights.forEach((m) => (m.emissiveIntensity = 1.6));
  model.beam.material.uniforms.power.value = 0.7;
  for (const part of model.parts) {
    part.edges.opacity = 0.12;
    part.solids.forEach((m) => (m.transparent = false));
  }
  scene.add(model.root);

  // The keeper is a plain, wide robot, so the two are easy to tell apart.
  const keeper = new THREE.Group();
  scene.add(keeper);
  add(new RoundedBoxGeometry(0.7, 0.55, 1.15, 3, 0.12), solid(0xe4e9ec, 0.4), 0, 0.42, 0, keeper);
  add(new RoundedBoxGeometry(0.1, 0.24, 0.8, 2, 0.04), solid(0x101214, 0.3), -0.34, 0.5, 0, keeper);
  const stare = new THREE.MeshBasicMaterial({ color: 0x9fd4f7 });
  const pupils = [-0.2, 0.2].map((z) => add(new THREE.SphereGeometry(0.07, 16, 12), stare, -0.4, 0.5, z, keeper));
  for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 20).rotateZ(Math.PI / 2), solid(0x101214, 0.8), 0, 0.2, side * 0.45, keeper);

  // A white ball with blue bands, so you can see it roll.
  const ball = add(new THREE.SphereGeometry(RADIUS.ball, 32, 20), solid(0xffffff, 0.35), 0, RADIUS.ball, 0);
  for (const turn of [0, Math.PI / 2]) {
    const band = add(new THREE.TorusGeometry(RADIUS.ball, 0.035, 8, 48), solid(0x2f6f9c, 0.4), 0, 0, 0, ball);
    band.rotation.y = turn;
  }
  // Soft discs under everything that moves, in place of real shadows.
  const shade = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 v; void main(){ v = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 v; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.6 * (1.0 - smoothstep(0.2, 0.5, length(v)))); }",
  });
  const shadow = (size: number) => add(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), shade, 0, 0.015, 0);
  const shadows = { robot: shadow(2.5), keeper: shadow(1.9), ball: shadow(1.1) };

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  let tall = false;
  let lastGoals = 0;
  let cheer = 0;
  let time = 0;
  const axis = new THREE.Vector3();

  const resize = () => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    tall = height > width;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Back away until the whole field fits, whichever way round it is.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const length = X * 2 + D + 0.9;
    const across = Z * 2 + 0.9;
    const middle = D / 2;
    const fit = tall ? Math.max(length / 2 / half, across / 2 / (half * camera.aspect)) : Math.max((across / 2) / half, length / 2 / (half * camera.aspect));
    const lean = fit * (tall ? 0.16 : 0.3);
    camera.position.set(tall ? middle - lean : middle, fit * 1.04, tall ? 0 : lean);
    camera.up.set(tall ? 1 : 0, 0, tall ? 0 : -1);
    camera.lookAt(tall ? middle - 0.1 : middle, 0, 0);
    camera.updateProjectionMatrix();
  };

  const render = (m: Match, dt: number) => {
    time += dt;
    if (m.goals > lastGoals) cheer = 1;
    lastGoals = m.goals;
    cheer = Math.max(0, cheer - dt * 0.9);

    const spin = cheer > 0 ? (1 - cheer) * Math.PI * 4 : 0;
    model.root.position.set(m.robot.x, Math.abs(Math.sin(cheer * Math.PI * 3)) * 0.5 * cheer, m.robot.z);
    model.root.rotation.y = Math.PI / 2 - m.robot.angle + spin;
    model.wheels.forEach((w) => (w.rotation.x += (m.robot.speed * dt) / 0.24));
    // The eyes track the ball.
    const toBall = Math.atan2(m.ball.z - m.robot.z, m.ball.x - m.robot.x) - m.robot.angle;
    const look = Math.atan2(Math.sin(toBall), Math.cos(toBall));
    model.head.rotation.y += (THREE.MathUtils.clamp(-look, -0.8, 0.8) - model.head.rotation.y) * Math.min(1, dt * 10);

    keeper.position.set(m.keeper.x, 0, m.keeper.z);
    pupils.forEach((p, i) => (p.position.z = (i ? 0.2 : -0.2) + THREE.MathUtils.clamp((m.ball.z - m.keeper.z) * 0.08, -0.1, 0.1)));

    ball.position.set(m.ball.x, RADIUS.ball, m.ball.z);
    const speed = Math.hypot(m.ball.vx, m.ball.vz);
    if (speed > 0.01) ball.rotateOnWorldAxis(axis.set(m.ball.vz / speed, 0, -m.ball.vx / speed), (speed * dt) / RADIUS.ball);
    shadows.robot.position.set(m.robot.x, 0.015, m.robot.z);
    shadows.keeper.position.set(m.keeper.x, 0.016, m.keeper.z);
    shadows.ball.position.set(m.ball.x, 0.017, m.ball.z);
    goalPaint.emissiveIntensity = 0.25 + cheer * (1.2 + Math.sin(time * 26));
    renderer.render(scene, camera);
  };

  resize();
  return {
    render,
    resize,
    portrait: () => tall,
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
