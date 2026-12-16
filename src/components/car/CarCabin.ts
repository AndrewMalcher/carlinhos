import * as T from "three";
import { Parts, lerp, patch, path, pi, sides, type Point } from "./geometry";
import { deck, top } from "./profiles";

const front = -0.944,
  rear = 1.662,
  roofStart = -0.047,
  roofEnd = 0.836;
function roof(u: number, v: number): Point {
  const z = v * (0.597 + 0.021 * Math.sin(pi * u));
  return [
    lerp(roofStart - 0.121 * (1 - v * v), roofEnd + 0.093 * (1 - v * v), u),
    1.307 + 0.043 * Math.sin(pi * u) - 0.036 * v * v - 0.032 * v ** 10,
    z,
  ];
}
// Front and rear glazing share exact curves with the roof and side glass.
function screen(back: boolean, t: number, v: number): Point {
  const x0 = back ? rear - 0.195 * v * v : front + 0.186 * v * v;
  const y0 = deck(x0, 0.772 * v);
  const [x1, y1, z1] = roof(back ? 1 : 0, v);
  // Match the longitudinal roof tangent at both ends. A fixed-height arch
  // causes the edge of the rear screen to overshoot the roof near the pillar.
  const slope =
    (0.043 * pi * Math.abs(x1 - x0)) / (roof(1, v)[0] - roof(0, v)[0]);
  return [
    lerp(x0, x1, t),
    lerp(y0, y1, t) + (y1 - y0 - slope) * t * (1 - t) * (0.72 + 0.28 * t),
    lerp(0.772 * v, z1, t) + v * 0.012 * Math.sin(pi * t),
  ];
}
function windowPoint(s: number, u: number, v: number): Point {
  const a = screen(false, v, s),
    b = screen(true, v, s),
    c = roof(u, s);
  const x = lerp(a[0], b[0], u);
  const z = lerp(a[2], b[2], u) + s * 0.021 * Math.sin(pi * u) * v;
  const bow =
    deck(lerp(-0.758, 1.467, u), 0.772) -
    lerp(deck(-0.758, 0.772), deck(1.467, 0.772), u);
  return [x, lerp(a[1], b[1], u) + bow * (1 - v) + (c[1] - 1.239) * v, z];
}

export function CarRoof(p: Parts) {
  const { paint, black } = p.mat;
  p.add(
    "cabin",
    paint,
    patch(p.compact ? 14 : 25, p.compact ? 20 : 36, roofPoint, true),
  );
  function roofPoint(u: number, v: number) {
    return roof(u, v * 2 - 1);
  }
  for (const s of sides) {
    p.line(
      "cabin",
      black,
      0.002,
      path(24, (t) => roof(t, s * 0.905)),
    );
    p.line(
      "cabin",
      paint,
      0.012,
      path(28, (t) => roof(t, s)),
    );
  }
  // Scuttle and parcel shelf meet the curved bottom of each screen.
  for (const back of [false, true]) {
    p.add(
      back ? "rear" : "hood",
      paint,
      patch(
        6,
        36,
        (u, v) => {
          const k = v * 2 - 1;
          const at = screen(back, 0, k)[0];
          return top(back ? lerp(at, rear, u) : lerp(front, at, u), 0.772 * k);
        },
        true,
      ),
    );
  }
}

export function CarWindows(p: Parts, doors: Parts[]) {
  const { glass, black, paint } = p.mat;
  for (const back of [false, true]) {
    const region = back ? "rear" : "cabin";
    const vertical = p.compact ? 12 : 20;
    const horizontal = p.compact ? 20 : 36;
    const aperture = 0.924;
    // The windshield, trim and posts are adjacent patches of one surface.
    // No glass or trim behind the posts, even at grazing viewing angles.
    for (const [lo, hi] of [
      [0, 0.024],
      [0.024, 0.975],
      [0.975, 1],
    ]) {
      const pane = lo > 0 && hi < 1;
      p.add(
        region,
        pane ? glass : black,
        patch(
          pane ? vertical : 1,
          horizontal,
          (u, v) => screen(back, lerp(lo, hi, u), aperture * (2 * v - 1)),
          !back,
        ),
      );
    }
    for (const t of [0, 1])
      p.line(
        region,
        black,
        0.005,
        path(32, (v) => screen(back, t, 2 * v - 1)),
      );
    for (const s of sides) {
      for (const [lo, hi] of [
        [aperture, 0.944],
        [0.944, 1],
      ]) {
        p.add(
          region,
          hi === 1 ? paint : black,
          patch(
            vertical,
            3,
            (u, v) => screen(back, u, s * lerp(lo, hi, v)),
            back ? s < 0 : s > 0,
          ),
        );
      }
      p.line(
        region,
        paint,
        0.011,
        path(vertical, (t) => screen(back, t, s)),
      );
    }
  }
  for (const s of sides) {
    // The rear quarter tapers into the C pillar. Split the glass into two
    // panels at the B pillar rather than putting trim on top of the glass.
    const base = (u: number) => 0.016 + 0.191 * u ** 4;
    const edge = (v: number) =>
      0.858 - 0.04 * (1 - v) ** 7 - 0.088 * v - 0.075 * v ** 5;
    const point = (u: number, v: number) =>
      windowPoint(s, u, lerp(base(u), 1, v));
    const door = doors[s > 0 ? 1 : 0];
    const pillar = (v: number) => 0.703 - 0.105 * v;
    const sillPoint = (u: number, v: number) => windowPoint(s, u, base(u) * v);
    p.add(
      "cabin",
      paint,
      patch(16, 3, (u, v) => sillPoint(lerp(pillar(0), 1, u), v), s < 0),
    );
    door.add(
      "side",
      paint,
      patch(24, 3, (u, v) => sillPoint(u * pillar(0), v), s < 0),
    );
    door.add(
      "cabin",
      glass,
      patch(24, 20, (u, v) => point(u * pillar(v), v), s < 0),
    );
    door.line(
      "side",
      black,
      0.008,
      path(20, (t) => point(pillar(t), t)),
    );
    p.add(
      "cabin",
      black,
      patch(3, 20, (u, v) => point(pillar(v) + 0.036 * u, v), s < 0),
    );
    p.add(
      "cabin",
      glass,
      patch(
        10,
        20,
        (u, v) => point(lerp(pillar(v) + 0.036, edge(v), u), v),
        s < 0,
      ),
    );
    p.add(
      "cabin",
      paint,
      patch(16, 20, (u, v) => point(lerp(edge(v), 1, u), v), s < 0),
    );
    for (const v of [0, 1]) {
      door.line(
        "side",
        black,
        0.008,
        path(24, (u) => point(pillar(v) * u, v)),
      );
      p.line(
        "cabin",
        black,
        0.008,
        path(12, (u) => point(lerp(pillar(v), edge(v), u), v)),
      );
    }
    door.line(
      "side",
      black,
      0.009,
      path(20, (t) => point(0.012, t)),
    );
    p.line(
      "cabin",
      black,
      0.009,
      path(20, (t) => point(edge(t), t)),
    );
  }
}

export function CarMirrors(doors: Parts[]) {
  for (const s of sides) {
    const p = doors[s > 0 ? 1 : 0];
    const { black, chrome, paint, white } = p.mat;
    p.line("side", black, 0.026, [
      [-0.608, 0.901, 0.762 * s],
      [-0.58, 0.927, 0.847 * s],
      [-0.553, 0.988, 0.917 * s],
    ]);
    p.oval("side", black, [-0.55, 0.996, s * 0.939], [0.094, 0.062, 0.142]);
    p.oval("side", paint, [-0.566, 1.019, s * 0.939], [0.089, 0.047, 0.144]);
    p.oval("side", chrome, [-0.468, 1, s * 0.942], [0.017, 0.047, 0.115]);
    p.line(
      "side",
      black,
      0.005,
      path(30, (t) => [
        -0.464,
        1 + 0.047 * Math.cos(t * 2 * pi),
        s * (0.942 + 0.114 * Math.sin(t * 2 * pi)),
      ]),
    );
    p.line("side", white, 0.004, [
      [-0.624, 0.998, s * 1.012],
      [-0.596, 1.002, s * 1.066],
      [-0.551, 1.003, s * 1.082],
    ]);
  }
}

export function CarInterior(p: Parts) {
  const { black, seat, trim, graphite, amber, dash } = p.mat;
  p.box("cabin", trim, [0.23, 0.248, 0], [2.41, 0.08, 1.48]);
  p.box("cabin", trim, [-0.656, 0.673, 0], [0.417, 0.325, 1.482], 0.093);
  p.box("cabin", black, [0.03, 0.461, 0], [1.04, 0.208, 0.258], 0.069);
  p.box("cabin", graphite, [-0.201, 0.561, 0], [0.322, 0.033, 0.163], 0.015);
  p.box("cabin", black, [-0.15, 0.607, 0], [0.065, 0.12, 0.081], 0.03);
  p.box("cabin", black, [-0.453, 0.79, 0], [0.054, 0.188, 0.312], 0.022);
  p.box(
    "cabin",
    p.mat.screen,
    [-0.424, 0.797, 0],
    [0.009, 0.149, 0.275],
    0.004,
  );
  for (const s of sides) {
    p.line("cabin", dash, 0.006, [
      [-0.462, 0.741, s * 0.178],
      [-0.473, 0.757, s * 0.342],
      [-0.484, 0.748, s * 0.682],
    ]);
    p.add(
      "cabin",
      dash,
      new T.TorusGeometry(0.041, 0.005, 6, 24)
        .rotateY(pi / 2)
        .translate(-0.422, 0.826, 0.385 + 0.061 * s),
    );
    p.line("cabin", amber, 0.002, [
      [-0.42, 0.826, 0.385 + 0.061 * s],
      [-0.42, 0.845, 0.361 + 0.061 * s],
    ]);
  }
  p.oval("cabin", trim, [-0.582, 0.824, 0.384], [0.172, 0.065, 0.214]);
  p.box("cabin", trim, [1.211, 0.762, 0], [0.826, 0.326, 1.478], 0.041);
  for (const s of sides) {
    const z = s * 0.385;
    p.box("cabin", trim, [1.045, 0.6, s * 0.761], [0.45, 0.51, 0.071], 0.034);
    p.line("cabin", dash, 0.007, [
      [-0.38, 0.55, 0.128 * s],
      [0.33, 0.55, 0.128 * s],
    ]);
    for (let i = 0; i < 4; i++)
      p.box(
        "cabin",
        dash,
        [-0.437, 0.68, s * (0.024 + i * 0.038)],
        [0.03, 0.015, 0.026],
        0.004,
      );
    p.box("cabin", seat, [0.217, 0.44, z], [0.564, 0.165, 0.472], 0.08);
    p.box(
      "cabin",
      seat,
      [0.494, 0.734, z],
      [0.151, 0.59, 0.444],
      0.075,
      [0, 0, -0.246],
    );
    p.box(
      "cabin",
      trim,
      [0.561, 1.072, z],
      [0.155, 0.214, 0.29],
      0.062,
      [0, 0, -0.174],
    );
    for (const d of sides) {
      p.box(
        "cabin",
        trim,
        [0.402, 0.744, z + d * 0.194],
        [0.197, 0.451, 0.123],
        0.06,
        [0, 0, -0.261],
      );
      p.line("cabin", graphite, 0.005, [
        [0.288, 0.573, z + d * 0.152],
        [0.338, 0.784, z + d * 0.152],
        [0.409, 0.941, z + d * 0.152],
      ]);
    }
  }
  p.add(
    "cabin",
    black,
    new T.TorusGeometry(0.164, 0.017, 8, 40)
      .rotateY(pi / 2)
      .rotateZ(-0.29)
      .translate(-0.301, 0.775, 0.389),
  );
  p.line("cabin", black, 0.034, [
    [-0.47, 0.721, 0.389],
    [-0.293, 0.768, 0.389],
  ]);
  p.box("cabin", black, [-0.304, 0.768, 0.389], [0.071, 0.091, 0.136], 0.031);
  p.box("cabin", graphite, [-0.304, 0.767, 0.389], [0.018, 0.032, 0.303]);
  p.box("cabin", amber, [-0.253, 0.932, 0.389], [0.016, 0.016, 0.025]);
  p.line("cabin", black, 0.014, [
    [-0.209, 1.259, 0],
    [-0.197, 1.218, 0],
    [-0.227, 1.184, 0],
  ]);
  p.box("cabin", black, [-0.237, 1.184, 0], [0.048, 0.076, 0.23], 0.021);
}
