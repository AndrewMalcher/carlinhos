import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { floorY } from "./platforms";
import { grain, place, type Surfaces } from "./showroomMaterials";

function signature() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 224;
  const c = canvas.getContext("2d")!;
  c.translate(18, 8);
  c.shadowColor = "#ffb42c";
  c.shadowBlur = 7;
  c.fillStyle = "#ffbe36";
  c.beginPath();
  for (const [x, y] of [
    [94, 14],
    [182, 14],
    [119, 78],
    [169, 78],
    [33, 192],
    [78, 105],
    [25, 105],
  ])
    c.lineTo(x, y);
  c.fill();
  c.fillStyle = "#fff5d7";
  c.font = 'italic 900 145px "Arial Black", Arial, sans-serif';
  c.fillText("CARLINHOS", 181, 158, 780);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.minFilter = T.LinearFilter;
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
}

export function workshop(scene: T.Scene, s: Surfaces) {
  // One static batch per finish, including the tools and drawer hardware.
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function add(
    mat: T.Material,
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) {
    let list = batches.get(mat);
    if (!list) batches.set(mat, (list = []));
    list.push(geo.translate(x, y, z));
  }
  function box(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    add(mat, new T.BoxGeometry(w, h, d).rotateZ(a), x, y, z);
  }
  function lightPool(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    onFloor = false,
  ) {
    const g = new T.PlaneGeometry(w, h);
    if (onFloor) g.rotateX(-Math.PI / 2);
    add(mat, g, x, y, z);
  }
  const floor = grain();
  floor.wrapS = floor.wrapT = T.RepeatWrapping;
  floor.repeat.set(12, 12);
  const floorMat = s.alloy(0x40434b, 0.18, 0.73, floor);
  const seam = s.alloy(0x373942, 0.19, 0.74, null);
  place(
    scene,
    new T.PlaneGeometry(36, 36).rotateX(-Math.PI / 2),
    floorMat,
    0,
    floorY,
    0,
  );
  for (let i = -6; i <= 6; i++) {
    box(seam, i * 1.65, floorY, -0.5, 0.012, 0.001, 14);
    box(seam, 0, floorY - 0.0002, 1.65 * i, 26, 0.001, 0.012);
  }
  const wall = s.alloy(0x373c44, 0.22, 0.63, s.concrete);
  box(wall, 0, 4, -4.36, 34, 8.64, 0.2);
  box(s.dark, 0, -0.167, -4.185, 32, 0.274, 0.16);
  // Rolling shutter and inset jambs
  box(s.rubber, 0, 1.326, -4.16, 3.62, 3.26, 0.15);
  const shutter = s.alloy(0x3a3e44, 0.4, 0.48);
  for (let i = 0; i < 22; i++) {
    const y = floorY + 0.071 + i * 0.146;
    box(shutter, 0, y, -4.05, 3.25, 0.142, 0.075);
    box(s.charcoal, 0, y - 0.065, -4, 3.24, 0.01, 0.026);
  }
  box(s.dark, 0, 3.035, -4, 3.72, 0.295, 0.362);
  const sign = place(
    scene,
    new T.PlaneGeometry(2.08, 0.455),
    signature(),
    0,
    1.387,
    -3.94,
  );
  lightPool(s.glow, 0, 1.4, -3.968, 3.1, 0.87);
  const ochre = s.alloy(0xe69d24, 0.3, 0.41);
  for (const d of [-1, 1]) {
    const x = d * 2.374;
    box(s.charcoal, d * 1.719, 1.31, -3.982, 0.171, 3.21, 0.216);
    box(s.gold, d * 1.7, 1.38, -3.866, 0.019, 2.81, 0.014);
    lightPool(s.glow, d * 1.7, 1.37, -3.85, 0.22, 4.72);
    for (const k of [4.582, 6.15, 7.72, 9.3, 10.9]) {
      box(s.dark, d * k, 2.71, -4.08, 0.18, 6.06, 0.3);
      box(s.ice, d * k, 1.68, -3.917, 0.034, 3.46, 0.03);
      lightPool(s.cool, d * k, 1.68, -3.89, 0.56, 5.9);
      lightPool(s.cool, d * k, floorY + 0.002, -2.9, 0.68, 4.62, true);
    }
    // Bench with under-cabinet light, drivers, leads and meter.
    box(s.charcoal, x, 0.142, -3.697, 1.067, 0.89, 0.557);
    box(s.steel, x, 0.612, -3.674, 1.127, 0.075, 0.652);
    for (let i = 0; i < 5; i++) {
      box(s.dark, x, 0.452 - i * 0.139, -3.402, 0.969, 0.13, 0.041);
      box(s.steel, x, 0.497 - i * 0.139, -3.369, 0.768, 0.019, 0.04);
    }
    box(s.dark, x, 1.186, -4.055, 1.044, 1.035, 0.103);
    for (const y of [0.891, 1.178, 1.465])
      box(s.charcoal, x, y, -3.988, 1.002, 0.037, 0.036);
    for (let i = 0; i < 5; i++) {
      const tx = x - 0.401 + i * 0.088;
      box(s.steel, tx, 1.313, -3.963, 0.025, 0.292 - i * 0.019, 0.022);
      box(
        i % 2 ? s.rubber : ochre,
        tx,
        1.2 + i * 0.013,
        -3.945,
        0.047,
        0.118,
        0.047,
      );
      add(
        s.steel,
        new T.TorusGeometry(0.027, 0.007, 5, 12),
        tx,
        1.469 - i * 0.009,
        -3.945,
      );
    }
    for (let i = 0; i < 3; i++)
      add(
        i === 0 ? ochre : s.rubber,
        new T.TorusGeometry(0.136 + i * 0.012, 0.011, 5, 28),
        x + 0.24,
        1.337,
        -3.943,
      );
    box(ochre, x + 0.19, 0.811, -3.591, 0.207, 0.308, 0.097);
    box(s.rubber, x + 0.19, 0.812, -3.531, 0.176, 0.271, 0.026);
    box(s.steel, x + 0.19, 0.891, -3.511, 0.142, 0.061, 0.015);
    add(
      s.charcoal,
      new T.CylinderGeometry(0.044, 0.044, 0.039, 12).rotateX(Math.PI / 2),
      x + 0.19,
      0.772,
      -3.501,
    );
    box(s.dark, x, 1.981, -3.946, 1.082, 0.493, 0.491);
    for (const u of [-0.258, 0.258]) {
      box(s.charcoal, x + u, 1.98, -3.68, 0.503, 0.455, 0.05);
      box(s.steel, x + u, 1.816, -3.644, 0.268, 0.019, 0.03);
    }
    box(s.ice, x, 1.719, -3.733, 0.944, 0.021, 0.042);
    lightPool(s.cool, x, 1.51, -3.891, 1.52, 1.02);
    lightPool(s.occlusion, x, floorY + 0.005, -3.442, 2, 1.28, true);
    box(s.charcoal, 3.05 * d, 3.19, -4.09, 2.6, 0.16, 0.22);
    box(s.ice, 3.05 * d, 3.115, -3.968, 2.53, 0.018, 0.023);
    lightPool(s.cool, 3.05 * d, 3.057, -3.958, 3.4, 0.392);
  }

  for (const [mat, parts] of batches) {
    place(scene, mergeGeometries(parts)!, mat);
    for (const g of parts) g.dispose();
  }
  return sign;
}
