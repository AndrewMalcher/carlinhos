import * as T from "three";
import { Parts, patch, lerp, path, sides, pi, type Point } from "./geometry";
import { hinge, hoodHalf, nose, top, deck } from "./profiles";

export function CarHood(p: Parts, car: T.Group) {
  const { paint, black, shadow, trim, aluminum, brake, graphite, amber } =
    p.mat;
  const pivot: Point = [hinge, deck(hinge, 0), 0];
  const lid = new Parts(p.mat, p.compact, pivot);
  const hood = new T.Group();
  hood.name = "CarHood";
  hood.position.set(...pivot);
  car.add(hood);
  function panel(u: number, v: number, depth = 0): Point {
    const [x, y, z] = top(lerp(nose, hinge, u), lerp(-hoodHalf, hoodHalf, v));
    return [x, y - depth, z];
  }
  lid.add(
    "hood",
    paint,
    patch(p.compact ? 22 : 36, p.compact ? 42 : 70, panel, true),
  );
  lid.add(
    "hood",
    trim,
    patch(14, 38, (u, v) => panel(u, v, 0.023)),
  );
  for (const t of [0, 1]) {
    for (const [i, point] of [
      (k: number) => panel(t, k),
      (k: number) => panel(k, t),
    ].entries()) {
      lid.line("hood", p.mat.seam, 0.0023, path(36, point));
      lid.add(
        "hood",
        trim,
        patch(
          36,
          1,
          (u, v) => {
            const [x, y, z] = point(u);
            return [x, y - 0.023 * v, z];
          },
          i === 0 ? t === 0 : t === 1,
        ),
      );
    }
  }
  for (const s of sides) {
    lid.line(
      "hood",
      black,
      0.013,
      path(14, (t) => panel(t, 0.5 + s * (0.41 - 0.23 * t), 0.023)),
    );
    lid.line(
      "hood",
      black,
      0.012,
      path(14, (t) => panel(t, 0.5 + s * 0.463, 0.023)),
    );
  }
  lid.finish(hood);

  // Engine bay, twin covers, intake hoses, battery and terminals.
  for (const s of sides)
    p.add(
      "hood",
      shadow,
      patch(24, 2, (u, v) => {
        const [x, y, z] = panel(u, s > 0 ? 1 : 0);
        return [x, lerp(y, 0.58, v), z];
      }),
    );
  p.box("hood", trim, [-1.534, 0.53, 0], [1.162, 0.229, 1.29], 0.049);
  for (const x of [-2.057, -1.012])
    p.box("hood", black, [x, 0.65, 0], [0.063, x < -2 ? 0.076 : 0.319, 1.19]);
  p.box("hood", graphite, [-1.484, 0.678, 0], [0.654, 0.104, 0.541], 0.046);
  p.box("hood", black, [-1.486, 0.74, 0], [0.582, 0.057, 0.224], 0.026);
  for (const s of sides) {
    p.box(
      "hood",
      trim,
      [-1.53, 0.663, s * 0.608],
      [1.022, 0.104, 0.066],
      0.024,
    );
    p.box(
      "hood",
      aluminum,
      [-1.474, 0.727, s * 0.187],
      [0.538, 0.044, 0.108],
      0.022,
    );
    p.add(
      "hood",
      graphite,
      new T.CylinderGeometry(0.091, 0.088, 0.074, 24).translate(
        -1.225,
        0.721,
        s * 0.477,
      ),
    );
    p.add(
      "hood",
      aluminum,
      new T.CylinderGeometry(0.04, 0.04, 0.025, 20).translate(
        -1.225,
        0.764,
        s * 0.477,
      ),
    );
    p.line("hood", black, 0.039, [
      [-1.294, 0.709, s * 0.208],
      [-1.3, 0.722, s * 0.324],
      [-1.457, 0.705, s * 0.348],
      [-1.773, 0.685, s * 0.307],
    ]);
    for (let i = 0; i < 5; i++)
      p.box(
        "hood",
        trim,
        [-1.665 + 0.094 * i, 0.749, s * 0.184],
        [0.021, 0.013, 0.103],
        0.004,
      );
  }
  p.box("hood", black, [-1.689, 0.69, 0.459], [0.327, 0.108, 0.221], 0.015);
  p.box(
    "hood",
    p.mat.battery,
    [-1.689, 0.741, 0.459],
    [0.318, 0.023, 0.219],
    0.007,
  );
  p.box("hood", amber, [-1.689, 0.754, 0.459], [0.097, 0.006, 0.077], 0.002);
  p.box("hood", trim, [-1.694, 0.685, -0.46], [0.302, 0.117, 0.219], 0.034);
  for (const s of sides) {
    const x = -1.688 + s * 0.113;
    p.add(
      "hood",
      aluminum,
      new T.CylinderGeometry(0.018, 0.018, 0.022, 12).translate(x, 0.76, 0.512),
    );
    p.line("hood", s > 0 ? brake : black, 0.01, [
      [x, 0.769, 0.512],
      [x + 0.021 * s, 0.765, 0.55],
      [x + 0.075 * s, 0.706, 0.554],
    ]);
  }
  for (let i = 0; i < 7; i++)
    p.box(
      "hood",
      graphite,
      [-1.812 + i * 0.039, 0.745, -0.46],
      [0.018, 0.018, 0.181],
      0.006,
    );
  p.add(
    "hood",
    amber,
    new T.TorusGeometry(0.017, 0.005, 6, 16)
      .rotateX(pi / 2)
      .translate(-1.249, 0.771, 0.012),
  );
  return hood;
}
