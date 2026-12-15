import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { texture, place, type Surfaces } from "./showroomMaterials";

const tau = 2 * Math.PI;
export const floorY = -0.305;
export const mascotHeight = -0.054;
export function platforms(
  scene: T.Scene,
  car: T.Group,
  tech: T.Group,
  s: Surfaces,
  compact: boolean,
) {
  const count = compact ? 96 : 160;
  const face = texture(compact ? 512 : 1024, (ctx, n) => {
    ctx.fillStyle = "#81858b";
    ctx.fillRect(0, 0, n, n);
    ctx.translate(n / 2, n / 2);
    for (let i = 1; i < n / 2; i++) {
      ctx.strokeStyle = i % 3 ? "#00000010" : "#ffffff12";
      ctx.beginPath();
      ctx.arc(0, 0, i, 0.0, tau);
      ctx.stroke();
    }
  });
  const deck = s.alloy(0x868c99, 0.36, 0.58, face);
  const spill = texture(128, (ctx, n) => {
    const g = ctx.createLinearGradient(0, n, 0, 0);
    for (const [t, a] of [
      [0, 0.74],
      [0.09, 0.42],
      [0.35, 0.15],
      [1, 0],
    ])
      g.addColorStop(t, "rgba(255,178,45," + a + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, n, n);
  });
  const emission = new T.MeshBasicMaterial({
    map: spill,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
  });
  emission.forceSinglePass = true;
  const pad = new T.Group();
  scene.add(pad);
  function base(parent: T.Group, r: number, h: number) {
    const steps = r > 1 ? count : 64;
    const lathe = (material: T.Material, profile: number[][]) => {
      place(
        parent,
        new T.LatheGeometry(
          profile.map(([a, b]) => new T.Vector2(r + a, b)),
          steps,
        ),
        material,
      );
    };
    lathe(s.rubber, [
      [-0.085, h],
      [-0.078, h + 0.028],
      [-0.078, -0.109],
    ]);
    lathe(s.charcoal, [
      [-0.065, h + 0.021],
      [-0.028, h + 0.043],
      [-0.028, -0.128],
      [-0.057, -0.109],
      [-0.057, -0.05],
    ]);
    lathe(s.steel, [
      [-0.025, -0.094],
      [-0.004, -0.082],
      [0, -0.069],
      [0, -0.042],
      [-0.013, -0.021],
      [-0.039, -0.007],
      [-0.065, -0.007],
    ]);
    lathe(s.gold, [
      [-0.031, -0.128],
      [-0.031, -0.104],
    ]);
    lathe(emission, [
      [-0.023, -0.108],
      [0.012, -0.019],
    ]);
    lathe(emission, [
      [-0.022, -0.12],
      [-0.021, h + 0.032],
    ]);
    lathe(emission, [
      [-0.072, h + 0.003],
      [0.268, h + 0.003],
    ]);
    lathe(s.dark, [
      [-0.065, -0.007],
      [-0.085, -0.001],
      [-0.109, -0.001],
    ]);
    place(
      parent,
      new T.CircleGeometry(r - 0.109, steps).rotateX(-Math.PI / 2),
      deck,
      0,
      -0.001,
    );
    const footprint = new T.RingGeometry(r - 0.122, r + 0.381, steps).rotateX(
      -Math.PI / 2,
    );
    const pos = footprint.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const radius = Math.hypot(pos.getX(i), pos.getZ(i));
      footprint.attributes.uv.setXY(
        i,
        0.5 + (0.5 * (radius - r + 0.122)) / 0.503,
        0.5,
      );
    }
    const shade = place(parent, footprint, s.occlusion, 0, h + 0.0015);
    shade.renderOrder = -1;
  }
  base(car, 2.606, floorY);
  base(pad, 0.473, floorY - mascotHeight);
  const segments = [];
  for (let i = 0; i < 3; i++) {
    segments.push(
      new T.RingGeometry(
        2.512,
        2.524,
        48,
        1,
        (i * tau) / 3 + 0.085,
        tau / 3 - 0.17,
      ).rotateX(-Math.PI / 2),
    );
  }
  place(car, mergeGeometries(segments)!, s.brass, 0, 0.0005);
  segments.forEach((g) => g.dispose());
  const shadow = new T.PlaneGeometry(0.49, 0.68).rotateX(-Math.PI / 2);
  for (const x of [-0.145, 0.145])
    place(tech, shadow, s.occlusion, x, 0.0005, 0.05);
  tech.position.y = mascotHeight;
  pad.position.copy(tech.position);
  return pad;
}
