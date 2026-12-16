import * as T from "three";
import type { createDemo } from "../demos.mjs";
import { floorY } from "../platforms";
import { sides, type Finish } from "./geometry";
import type { fitDoors } from "./CarPanels";

export function carEffects(
  car: T.Group,
  mat: Finish,
  glow: T.MeshBasicMaterial,
  hood: T.Group,
  trunk: T.Group,
  doors: ReturnType<typeof fitDoors>,
) {
  const lamps = new T.PointLight(0xe3f4ff, 0, 3.8);
  lamps.position.set(-2.83, 0.73, 0);
  const tail = new T.PointLight(0xff1e14, 0, 3);
  tail.position.set(2.7, 0.74, 0);
  const inside = new T.PointLight(0xffebc8, 0, 1.6);
  inside.position.set(-0.05, 1.13, 0);
  const cargo = new T.PointLight(0xffe5bb, 0, 1.02);
  cargo.position.set(1.96, 0.86, 0);
  car.add(lamps, tail, inside, cargo);

  // The same falloff as the showroom lights, with no extra render pass.
  const plane = new T.PlaneGeometry();
  function pool(color: number) {
    const m = glow.clone();
    m.color.setHex(color);
    m.visible = false;
    return m;
  }
  const beam = pool(0xe6f6ff),
    halo = pool(0xc5e9ff),
    flash = pool(0xff8205),
    gold = pool(0xffb519);
  function light(
    m: T.MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ground = false,
  ) {
    const mesh = new T.Mesh(plane, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    if (ground) mesh.rotation.x = -Math.PI / 2;
    else mesh.rotation.y = (Math.sign(x) * Math.PI) / 2;
    mesh.raycast = () => {};
    car.add(mesh);
    return mesh;
  }
  for (const s of sides) {
    light(beam, -3.68, floorY + 0.012, s * 0.77, 3.1, 1.43, true);
    light(beam, -2.39, 0.005, s * 0.62, 0.69, 0.67, true);
    light(halo, -2.272, 0.615, s * 0.64, 1.06, 0.59);
    light(halo, -2.28, 0.615, s * 0.64, 0.69, 0.18);
    for (const d of sides) {
      const marker = light(
        flash,
        d * 2.105,
        d < 0 ? 0.626 : 0.716,
        s * 0.883,
        0.78,
        0.48,
      );
      marker.rotation.y = d * s * 0.87;
      marker.material.side = T.DoubleSide;
    }
  }
  light(gold, -1.69, 0.785, 0.458, 0.58, 0.43, true);
  const display = new T.InstancedMesh(
    new T.BoxGeometry(0.006, 1, 0.013),
    mat.dash,
    12,
  );
  display.userData.area = "cabin";
  display.position.set(-0.414, 0.735, 0);
  display.visible = false;
  display.frustumCulled = false;
  car.add(display);
  const matrix = new T.Matrix4();
  const fade = (material: T.MeshBasicMaterial, hex: number) => {
    const off = material.color.clone(),
      on = new T.Color(hex);
    return (strength: number) => material.color.lerpColors(off, on, strength);
  };
  const dash = fade(mat.dash, 0x40edff),
    screen = fade(mat.screen, 0x137acc);
  const signal = fade(mat.signal, 0xffcc36);
  mat.white.color.setHex(0x91aabb);
  mat.red.color.setHex(0x981021);
  const drl = fade(mat.white, 0xffffff),
    red = fade(mat.red, 0xff3943);
  mat.tail.emissive.setHex(0xff0711);
  mat.battery.emissive.setHex(0xffad05);
  function show(m: T.MeshBasicMaterial, value: number) {
    m.visible = value > 0.002;
    m.opacity = value;
  }
  const smooth = (n: number) => T.MathUtils.smoothstep(n, 0, 1);
  return (demo: ReturnType<typeof createDemo>, time: number) => {
    const { levels: l, flash: blink } = demo;
    const cabin = Math.min(1, l.cabin + l.audio + l.side);
    const frontLight = Math.max(l.front, blink);
    const rearLight = Math.max(l.rear, blink);
    const cabinLight = Math.max(cabin, blink);
    const open = smooth(
      (l.side + 0.81 * l.audio + 0.68 * l.cabin - 0.18) / 0.82,
    );
    const battery = l.hood * (0.72 + 0.27 * Math.sin(time * 4.6));
    hood.rotation.z = -1.03 * smooth(l.hood);
    trunk.rotation.z = 1.16 * smooth(l.rear);
    for (let i = 0; i < doors.length; i++) {
      const { pivot, s, speaker, lock, lockY, coneZ } = doors[i];
      pivot.rotation.y = -s * 1.08 * open;
      lock.position.y = lockY + 0.041 * smooth(cabin * 3) - 0.034 * l.alarm;
      speaker.position.z =
        coneZ - s * 0.014 * l.audio * (1 + Math.sin(time * 35));
    }
    lamps.intensity = 10 * frontLight;
    tail.intensity = 3.8 * rearLight;
    inside.intensity = 0.74 * cabinLight;
    cargo.intensity = 0.63 * rearLight;
    mat.tail.emissiveIntensity = rearLight * 1.6;
    mat.battery.emissiveIntensity = battery * 1.28;
    mat.glass.opacity = 0.62 - 0.45 * cabin;
    drl(frontLight);
    red(rearLight);
    dash(cabinLight);
    screen(cabinLight);
    signal(blink);
    show(beam, frontLight * 0.95);
    show(halo, frontLight * 0.94);
    show(flash, blink * 1.65);
    show(gold, battery * 0.59);
    display.visible = l.audio > 0.005;
    if (display.visible) {
      for (let i = 0; i < display.count; i++) {
        const h =
          (0.024 +
            0.088 *
              Math.abs(Math.sin(time * 6 + i * 0.7) * Math.cos(time * 3 - i))) *
          l.audio;
        matrix.makeScale(1, h, 1).setPosition(0, h * 0.5, (i - 5.5) * 0.021);
        display.setMatrixAt(i, matrix);
      }
      display.instanceMatrix.needsUpdate = true;
    }
  };
}
