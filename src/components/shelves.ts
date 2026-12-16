import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { patch, sides } from "./car/geometry";

const demos = [
  "headlights",
  "taillights",
  "speakers",
  "screen",
  "battery",
  "rgb",
];

export function buildShelves(
  scene: T.Scene,
  compact: boolean,
  glow?: T.MeshBasicMaterial,
) {
  const targets: T.Object3D[] = [];
  const levels = new Float32Array(demos.length);
  const clocks = new Float32Array(demos.length);
  const metal = (color: number, metalness = 0.3) =>
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.42 });
  const led = (color: number) =>
    new T.MeshBasicMaterial({ color, toneMapped: false });
  const frame = metal(0x51565e, 0.65),
    charcoal = metal(0x1d2229),
    silver = metal(0xb4b9c3, 0.6);
  const accent = led(0xcca64c),
    rail = led(0xffe4ac),
    screen = led(0x102636);
  const headlight = led(0x6697aa),
    rgb = led(0xe09a37);
  const off = new T.Color(0x6697aa),
    on = new T.Color(0xe8faff);
  const hitMaterial = new T.MeshBasicMaterial({ visible: false });
  const hitGeometry = new T.BoxGeometry(1.23, 0.75, 0.6);

  // Each rack keeps one static mesh per finish. Animated strips and controls
  // use instances so an entire row can be changed with one draw call.
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function add(
    m: T.Material,
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) {
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    if (!batches.has(m)) batches.set(m, []);
    batches.get(m)!.push(g.translate(x, y, z));
  }
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    angle = 0,
  ) {
    const g = r
      ? new RoundedBoxGeometry(w, h, d, 1, r)
      : new T.BoxGeometry(w, h, d);
    add(m, g.rotateZ(angle), x, y, z);
  }
  const bottom = 0.53,
    pitch = 0.78;
  function rack(side: number) {
    const root = new T.Group();
    root.position.set(side * 3.64, 0, -2.75);
    scene.add(root);
    box(charcoal, 0, 1.31, -0.271, 1.22, 3.23, 0.045);
    box(frame, 0, 0.08, 0, 1.235, 0.766, 0.524, 0.019);
    for (const s of sides) {
      box(charcoal, s * 0.295, 0.077, 0.261, 0.569, 0.69, 0.027, 0.009);
      box(silver, s * 0.068, 0.272, 0.28, 0.021, 0.168, 0.025);
      box(frame, s * 0.619, 1.31, 0, 0.042, 3.23, 0.568, 0.016);
    }
    for (let i = 0; i <= 3; i++) {
      const h = bottom + i * pitch;
      box(frame, 0, h - 0.035, 0, 1.28, 0.07, 0.584, 0.012);
      if (!i) continue;
      box(rail, 0, h - 0.063, 0.281, 1.124, 0.018, 0.026);
      const id = (side < 0 ? 0 : 3) + 3 - i;
      const hit = new T.Mesh(hitGeometry, hitMaterial);
      hit.position.set(0, h - 0.425, 0.03);
      hit.userData.demo = demos[id];
      root.add(hit);
      targets.push(hit);
    }
    return root;
  }
  function finish(root: T.Group) {
    for (const [material, parts] of batches) {
      root.add(new T.Mesh(mergeGeometries(parts)!, material));
      for (const part of parts) part.dispose();
    }
    batches.clear();
  }
  const left = rack(-1);
  const low = bottom + 0.271,
    mid = low + pitch,
    high = mid + pitch;
  const segments = compact ? 18 : 32;
  const lamps = new T.InstancedMesh(
    new T.BoxGeometry(0.067, 0.147, 0.022),
    led(0xffffff),
    10,
  );
  const transform = new T.Object3D();
  left.add(lamps);
  // Two projector assemblies with running lights. The diffusers brighten
  // progressively, while the rear light segments sweep out from the centre.
  for (const s of sides) {
    const x = s * 0.286;
    box(frame, x, high - 0.192, 0, 0.177, 0.158, 0.181);
    box(charcoal, x, high, 0.03, 0.547, 0.281, 0.244, 0.062, s * 0.162);
    box(
      headlight,
      x,
      high + 0.098,
      0.151,
      0.454,
      0.026,
      0.027,
      0.01,
      s * 0.162,
    );
    for (const d of sides) {
      const y = high - 0.022 + s * d * 0.016;
      add(
        silver,
        new T.TorusGeometry(0.077, 0.012, 5, segments),
        x + 0.103 * d,
        y,
        0.161,
      );
      add(
        headlight,
        new T.CircleGeometry(0.069, segments),
        x + 0.103 * d,
        y,
        0.162,
      );
    }
    box(charcoal, x, mid - 0.105, 0, 0.537, 0.332, 0.236, 0.044);
    for (let j = 0; j < 5; j++) {
      transform.position.set(
        s * (0.103 + 0.091 * j),
        mid - 0.063 + 0.012 * j,
        0.129,
      );
      transform.rotation.z = -s * 0.312;
      transform.updateMatrix();
      lamps.setMatrixAt(j + (s > 0 ? 5 : 0), transform.matrix);
    }
  }
  const coneMat = metal(0x484e59, 0.2);
  const cones = new T.Group();
  left.add(cones);
  for (const s of sides) {
    const x = s * 0.287;
    box(charcoal, x, low, 0.015, 0.53, 0.542, 0.258, 0.043);
    add(frame, new T.TorusGeometry(0.205, 0.03, 8, segments), x, low, 0.161);
    add(silver, new T.TorusGeometry(0.231, 0.008, 6, segments), x, low, 0.163);
    const g = patch(
      segments,
      2,
      (u, v) => [
        x + 0.192 * v * Math.cos(u * Math.PI * 2),
        low + 0.192 * v * Math.sin(u * Math.PI * 2),
        0.15 + 0.047 * v,
      ],
      true,
    );
    cones.add(new T.Mesh(g, coneMat));
    const dome = new T.Mesh(new T.SphereGeometry(0.072, segments, 8), charcoal);
    dome.position.set(x, low, 0.168);
    cones.add(dome);
  }
  finish(left);

  const right = rack(1);
  box(charcoal, 0, high, 0, 0.954, 0.542, 0.232, 0.028);
  box(screen, 0, high, 0.117, 0.852, 0.441, 0.014);
  box(rail, -0.22, high + 0.146, 0.13, 0.305, 0.025, 0.008);
  box(frame, 0, high - 0.161, 0.13, 0.732, 0.014, 0.01);
  const bars = new T.InstancedMesh(
    new T.BoxGeometry(0.032, 1, 0.009),
    accent,
    16,
  );
  const cursor = new T.Mesh(new T.BoxGeometry(0.062, 0.024, 0.012), accent);
  right.add(bars, cursor);
  cursor.position.set(-0.335, high - 0.161, 0.141);
  box(charcoal, 0, mid - 0.045, 0, 0.766, 0.45, 0.397, 0.036);
  box(frame, 0, mid + 0.152, 0, 0.804, 0.081, 0.419, 0.017);
  for (const s of sides) {
    box(
      s < 0 ? metal(0xb22d20) : silver,
      0.259 * s,
      mid + 0.22,
      0.08,
      0.121,
      0.061,
      0.119,
      0.018,
    );
  }
  box(frame, 0, mid - 0.055, 0.201, 0.544, 0.217, 0.021);
  const charge = new T.InstancedMesh(
    new T.BoxGeometry(0.094, 0.164, 0.017),
    led(0xffffff),
    4,
  );
  right.add(charge);
  transform.rotation.z = 0;
  for (let i = 0; i < 4; i++) {
    transform.position.set(-0.18 + i * 0.12, mid - 0.055, 0.222);
    transform.updateMatrix();
    charge.setMatrixAt(i, transform.matrix);
  }
  // Flexible strip on a reel, with a short demonstration length beside it.
  box(charcoal, 0, low - 0.236, 0.024, 1, 0.07, 0.36, 0.016);
  for (const radius of [0.147, 0.198]) {
    add(
      rgb,
      new T.TorusGeometry(radius, 0.016, 6, segments),
      -0.269,
      low,
      0.132,
    );
  }
  add(
    frame,
    new T.CylinderGeometry(0.214, 0.214, 0.211, segments).rotateX(Math.PI / 2),
    -0.269,
    low,
    0.016,
  );
  add(charcoal, new T.CircleGeometry(0.091, segments), -0.269, low, 0.13);
  for (const s of sides) {
    box(frame, 0.223, low + 0.076 * s, 0.022, 0.493, 0.094, 0.158, 0.021);
    box(rgb, 0.223, low + 0.076 * s, 0.108, 0.444, 0.034, 0.021, 0.01);
  }
  finish(right);

  const color = new T.Color(),
    darkRed = new T.Color(0x620d12),
    red = new T.Color(0xff3022);
  const neutral = new T.Color(0x212326),
    green = new T.Color(0x5fe890),
    gold = new T.Color(0xe09a37);
  // Share the workshop's soft falloff. Only active products render a halo.
  const colors = [on, red, gold, gold, green, rgb.color];
  const halos: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  if (glow) {
    const plane = new T.PlaneGeometry(1.33, 0.755);
    for (let i = 0; i < demos.length; i++) {
      const halo = new T.Mesh(plane, glow.clone());
      halo.position.set(0, high - (i % 3) * pitch, 0.276);
      (i < 3 ? left : right).add(halo);
      halos.push(halo);
    }
  }
  let active = -1,
    idle = false;
  function update(timeSeconds: number, dt: number) {
    // Keep the equalizer moving without rebuilding the other idle displays.
    const play = timeSeconds - clocks[3];
    for (let i = 0; i < 16; i++) {
      const h =
        0.098 +
        0.06 * Math.cos(i * 1.1 + 6 * play) * levels[3] +
        0.06 * Math.cos(i * 1.1 + timeSeconds * 1.5) * (1 - levels[3]) +
        0.026 * Math.sin(i + 10 * play) * levels[3];
      transform.position.set(-0.345 + i * 0.046, high - 0.012, 0.136);
      transform.scale.y = h;
      transform.updateMatrix();
      bars.setMatrixAt(i, transform.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
    if (idle) return;
    idle = active < 0;
    for (let i = 0; i < levels.length; i++) {
      const target = active === i ? 1 : 0;
      if (target && levels[i] === 0) clocks[i] = timeSeconds;
      levels[i] = T.MathUtils.damp(levels[i], target, 6, dt);
      if (levels[i] < 0.002 && target === 0) {
        levels[i] = 0;
        clocks[i] = timeSeconds;
      } else idle = false;
    }
    headlight.color.lerpColors(off, on, levels[0]);
    const sweep = ((timeSeconds - clocks[1]) * 1.1) % 1;
    const pulse = 1 - T.MathUtils.smoothstep(sweep, 0.82, 1);
    for (let i = 0; i < 10; i++) {
      const t = T.MathUtils.smoothstep(sweep - (i % 5) * 0.14, 0, 0.1);
      lamps.setColorAt(
        i,
        color.lerpColors(darkRed, red, levels[1] * t * pulse),
      );
    }
    lamps.instanceColor!.needsUpdate = true;
    const bass = 0.5 + 0.5 * Math.sin(timeSeconds * 26);
    cones.position.z = 0.037 * levels[2] * bass;
    cursor.position.x = -0.335 + 0.67 * ((play * 0.32) % 1) * levels[3];
    for (let i = 0; i < 4; i++) {
      const t = T.MathUtils.smoothstep(
        (((timeSeconds - clocks[4]) * 0.48) % 1) - i * 0.188,
        0,
        0.138,
      );
      charge.setColorAt(
        i,
        color.lerpColors(
          neutral,
          green,
          i === 0 ? 0.45 + 0.55 * levels[4] : levels[4] * t,
        ),
      );
    }
    charge.instanceColor!.needsUpdate = true;
    color.setHSL(((timeSeconds - clocks[5]) * 0.32) % 1, 0.85, 0.54);
    rgb.color.lerpColors(gold, color, levels[5]);
    for (let i = 0; i < halos.length; i++) {
      const halo = halos[i];
      halo.visible = levels[i] > 0;
      halo.material.color.copy(colors[i]);
      const brightness =
        i === 0 ? 0.36 : i === 1 ? 0.23 * pulse : i === 2 ? 0.17 * bass : 0.14;
      halo.material.opacity = levels[i] * brightness;
    }
  }
  update(0, 0);
  return {
    left,
    right,
    targets,
    activate(id: string | null) {
      active = id ? demos.indexOf(id) : -1;
      idle = false;
    },
    update,
  };
}
