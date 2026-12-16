import * as T from "three";
import {
  Parts,
  patch,
  path,
  sides,
  lerp,
  pi,
  bell,
  type Point,
} from "./geometry";
import {
  end,
  radius,
  width,
  bow,
  flank,
  roll,
  belt,
  sill,
  top,
} from "./profiles";

// On each end, a common local coordinate system wraps all trim, lenses and
// recesses around the corners of the body. Positive depth faces outwards.
function face(dir: number, z: number, y: number, depth = 0): Point {
  const edge = flank(dir * end, y);
  const shape =
    (1 - (z / edge) ** 2) *
    (0.014 * bell((y - 0.45) / 0.134) - 0.019 * bell((y - 0.211) / 0.055));
  return [bow(dir * end, z) + dir * (depth + shape), y, z];
}
function opening(
  s: number,
  outer: boolean,
  u: number,
  v: number,
  depth = 0,
): Point {
  const round = (2 * v - 1) ** 8;
  const inner = outer ? 0.564 + 0.065 * v + 0.016 * round : 0;
  const edge = outer
    ? 0.792 - 0.012 * v - 0.014 * round
    : 0.515 - 0.095 * v - 0.032 * round;
  const y = outer
    ? lerp(0.223 + 0.011 * u, 0.45 + 0.048 * u, v)
    : lerp(0.218 + 0.01 * u, 0.524 - 0.034 * u ** 3, v);
  return face(-1, s * lerp(inner, edge, u), y, depth);
}
function grille(p: Parts, s: number, outer: boolean) {
  const { black, trim, shadow, graphite } = p.mat;
  const point = (u: number, v: number, d = 0) => opening(s, outer, u, v, d);
  p.add(
    "front",
    shadow,
    patch(18, 16, (u, v) => point(u, v, -0.074)),
  );
  // Inset walls and rounded leading edge.
  for (const t of [0, 1]) {
    const edges = [(k: number, d: number) => point(k, t, d)];
    if (outer || t) edges.push((k, d) => point(t, k, d));
    for (const [i, edge] of edges.entries()) {
      p.line(
        "front",
        black,
        0.009,
        path(18, (u) => edge(u, 0)),
      );
      p.add(
        "front",
        trim,
        patch(
          18,
          2,
          (u, v) => edge(u, -0.075 * v),
          (i === 0 ? t === 1 : t === 0) === s > 0,
        ),
      );
    }
  }
  if (outer) {
    for (let j = 1; j < 5; j++)
      p.line(
        "front",
        graphite,
        0.011,
        path(6, (u) => point(u, j / 5, -0.024)),
      );
    return;
  }
  // A single indexed mesh for the perforated honeycomb, no individual cells.
  const vertices: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 7; j++) {
      const z = 0.021 + i * 0.04 + 0.02 * (j % 2),
        y = 0.245 + 0.036 * j;
      if (z > 0.485 - (y - 0.22) * 0.34 || y > 0.5 - 0.035 * (z / 0.5) ** 3)
        continue;
      const start = vertices.length / 3;
      for (let k = 0; k < 6; k++) {
        const a = (pi * (k + 0.5)) / 3;
        for (const r of [0.0232, 0.0193])
          vertices.push(
            ...face(-1, s * (z + Math.cos(a) * r), y + Math.sin(a) * r, -0.039),
          );
        const a0 = start + 2 * k,
          b0 = start + ((2 * k + 2) % 12);
        indices.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
  const g = new T.BufferGeometry();
  if (s < 0) indices.reverse();
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(
      new Float32Array((vertices.length / 3) * 2),
      2,
    ),
  );
  g.computeVertexNormals();
  p.add("front", graphite, g);
}
export function CarBumpers(p: Parts) {
  const { paint, black, graphite, trim, seam: shadow } = p.mat;
  for (const s of sides) {
    // Join each aperture to its neighbour, then close up to the shoulder.
    for (const outer of [false, true]) {
      grille(p, s, outer);
      const bound = outer ? 0.815 : 0.531;
      const start = outer ? 0.531 : 0;
      for (const t of [0, 1]) {
        p.add(
          "front",
          paint,
          patch(
            20,
            6,
            (u, v) => {
              const [, y, z] = opening(s, outer, u, t);
              return face(
                -1,
                lerp(z, s * lerp(start, bound, u), v),
                lerp(y, t ? 0.554 : sill, v),
              );
            },
            t ? s < 0 : s > 0,
          ),
        );
      }
    }
    for (const outer of [false, true]) {
      p.add(
        "front",
        paint,
        patch(
          6,
          24,
          (u, v) => {
            const [, y, z] = opening(s, outer, 1, v);
            const [, y2, z2] = outer
              ? [0, y, s * flank(-end, y)]
              : opening(s, true, 0, v);
            return face(-1, lerp(z, z2, u), lerp(y, y2, u));
          },
          s < 0,
        ),
      );
    }
    for (const t of [0, 1]) {
      p.add(
        "front",
        paint,
        patch(
          6,
          6,
          (u, v) => {
            const [, a, b] = opening(s, false, 1, t);
            const [, c, d] = opening(s, true, 0, t);
            return face(
              -1,
              lerp(lerp(b, d, u), s * 0.531, v),
              lerp(lerp(a, c, u), t ? 0.554 : sill, v),
            );
          },
          t ? s < 0 : s > 0,
        ),
      );
      p.add(
        "front",
        paint,
        patch(
          4,
          8,
          (u, v) => {
            const [, y, z] = opening(s, true, 1, t);
            const h = lerp(y, t ? 0.554 : sill, v);
            return face(
              -1,
              lerp(lerp(z, s * 0.815, v), s * flank(-end, h), u),
              h,
            );
          },
          t ? s < 0 : s > 0,
        ),
      );
    }
    for (const dir of sides) {
      const area = dir < 0 ? "front" : "rear";
      const x = end * dir;
      const band = (a: number, b: number, mat: T.Material) => {
        p.add(
          area,
          mat,
          patch(
            36,
            10,
            (u, v) => {
              const y = lerp(a, b, v);
              return face(dir, s * u * flank(x, y), y);
            },
            dir * s > 0,
          ),
        );
      };
      if (dir < 0) band(0.554, belt(x), paint);
      else {
        band(sill, 0.346, black);
        band(0.346, belt(x), paint);
      }
      // Match the three exact vertex rows of the deck, fender and shoulder.
      const steps = p.compact ? 5 : 9;
      p.add(
        area,
        paint,
        patch(
          18 + steps,
          8,
          (u, v) => {
            const i = Math.round(u * (18 + steps));
            const [tx, ty, z] =
              i <= 13
                ? top(x, (s * 0.772 * i) / 13)
                : i <= 18
                  ? top(x, s * lerp(0.772, width(x) - radius, (i - 13) / 5))
                  : roll(x, (i - 18) / steps, s);
            const [bx, by] = face(dir, z, belt(x));
            const a = (v * pi) / 2;
            return [
              lerp(bx, tx, 1 - Math.cos(a)),
              lerp(by, ty, Math.sin(a)),
              z,
            ];
          },
          dir * s > 0,
        ),
      );
      // Lip follows the plan-view curvature of the bumper.
      p.add(
        area,
        black,
        patch(
          52,
          10,
          (u, v) => {
            const a = pi * v;
            const y = 0.157 + 0.027 * Math.cos(a);
            const z = s * u * (flank(x, y) + 0.012 * Math.sin(a));
            return face(
              dir,
              z,
              y,
              (0.004 + 0.043 * Math.sin(a)) * (1 - u ** 18),
            );
          },
          dir * s < 0,
        ),
      );
    }
  }
  // Recessed dark registration surround with a satin plate.
  p.box("rear", black, [2.295, 0.48, 0], [0.048, 0.202, 0.574], 0.023);
  p.box("rear", graphite, [2.319, 0.48, 0], [0.012, 0.135, 0.426], 0.008);
  p.add(
    "rear",
    trim,
    patch(
      36,
      6,
      (u, v) => {
        const z = (u * 2 - 1) * 0.462;
        return face(1, z, 0.17 + v * (0.156 - 0.075 * (z / 0.462) ** 4), 0.012);
      },
      true,
    ),
  );
  for (let i = -2; i <= 2; i++) {
    const z = i * 0.177;
    p.box(
      "rear",
      graphite,
      [bow(end, z) - 0.028, 0.215, z],
      [0.175, 0.139, 0.018],
      0.008,
      [0, 0, 0.174],
    );
  }
  for (const s of sides) {
    p.line(
      "rear",
      shadow,
      0.0025,
      path(22, (t) => face(1, s * 0.64 * t, 0.608 - 0.017 * t * t, 0.003)),
    );
    p.line(
      "rear",
      shadow,
      0.0025,
      path(14, (t) =>
        face(1, s * (0.64 + 0.031 * t), lerp(0.591, belt(end), t), 0.004),
      ),
    );
    p.line(
      "rear",
      shadow,
      0.003,
      path(26, (t) => top(lerp(1.515, end, t), s * 0.671)),
    );
    p.line(
      "rear",
      shadow,
      0.003,
      path(10, (t) => {
        const [bx, by] = face(1, s * 0.671, belt(end));
        const [tx, ty] = top(end, s * 0.671);
        const a = (pi * t) / 2;
        return [
          lerp(bx, tx, 1 - Math.cos(a)),
          lerp(by, ty, Math.sin(a)),
          s * 0.671,
        ];
      }),
    );
  }
}

export function CarHeadlights(p: Parts) {
  const { black, lens, white, aluminum, graphite, signal } = p.mat;
  p.add(
    "front",
    black,
    patch(36, 4, (u, v) => {
      const k = u * 2 - 1;
      return face(
        -1,
        k * (0.397 + 0.031 * v),
        0.552 + 0.058 * v - 0.012 * k * k,
        0.005,
      );
    }),
  );
  for (const s of sides) {
    p.line(
      "front",
      graphite,
      0.003,
      path(12, (u) =>
        face(-1, s * (0.049 + u * 0.349), 0.576 - 0.012 * u * u, 0.009),
      ),
    );
    p.line("front", aluminum, 0.005, [
      face(-1, 0, 0.562, 0.014),
      face(-1, s * 0.048, 0.592, 0.014),
    ]);
  }
  for (const s of sides) {
    const point = (u: number, v: number, d: number) => {
      const z =
        lerp(0.393, 0.835, u) +
        0.033 * v * (1 - u) -
        0.016 * u ** 6 * (2 * v - 1) ** 4;
      const y = 0.529 + 0.093 * u - 0.02 * u * u + v * (0.089 - 0.037 * u ** 4);
      return face(-1, s * z, y, d);
    };
    p.add(
      "front",
      black,
      patch(28, 6, (u, v) => point(u, v, 0.006), s < 0),
    );
    p.add(
      "front",
      lens,
      patch(
        28,
        6,
        (u, v) => point(u, v, 0.035 + 0.009 * Math.sin(pi * v)),
        s < 0,
      ),
    );
    for (const t of [0, 1]) {
      p.add(
        "front",
        black,
        patch(
          22,
          2,
          (u, v) => point(u, t, lerp(-0.018, 0.035, v)),
          (t === 0) === s > 0,
        ),
      );
      p.add(
        "front",
        black,
        patch(
          6,
          2,
          (u, v) => point(t, u, lerp(-0.018, 0.035, v)),
          (t === 0) === s < 0,
        ),
      );
      p.line(
        "front",
        black,
        0.007,
        path(20, (u) => point(u, t, 0.014)),
      );
      p.line(
        "front",
        black,
        0.007,
        path(6, (v) => point(t, v, 0.014)),
      );
    }
    for (const u of [0.39, 0.652]) {
      const projector = (a: number, r: number, d: number) =>
        point(u + 0.075 * r * Math.cos(a), 0.45 + 0.32 * r * Math.sin(a), d);
      p.add(
        "front",
        graphite,
        patch(
          20,
          3,
          (t, r) => projector(2 * pi * t, r, 0.027 - 0.013 * r),
          s > 0,
        ),
      );
      p.line(
        "front",
        aluminum,
        0.003,
        path(20, (t) => projector(2 * pi * t, 1, 0.016)),
      );
      p.oval("front", white, point(u, 0.45, 0.028), [0.008, 0.011, 0.015]);
    }
    p.line("front", white, 0.006, [
      point(0.065, 0.23, 0.029),
      point(0.11, 0.73, 0.029),
      ...path(17, (t) => point(0.15 + 0.803 * t, 0.831, 0.029)),
    ]);
    p.line(
      "front",
      white,
      0.0045,
      path(14, (t) => point(0.18 + 0.585 * t, 0.104, 0.031)),
    );
    p.line(
      "front",
      signal,
      0.008,
      path(5, (t) => point(0.954, t * 0.65, 0.03)),
    );
  }
}

export function CarTaillights(p: Parts) {
  const { black, red, tail, lens } = p.mat;
  for (const s of sides) {
    const point = (u: number, v: number, d: number) =>
      face(
        1,
        s * 0.873 * u,
        0.629 + 0.048 * u ** 3 + v * (0.142 - 0.027 * u),
        d,
      );
    p.add(
      "rear",
      black,
      patch(42, 5, (u, v) => point(u, v, 0.009), s > 0),
    );
    for (const t of [0, 1])
      p.add(
        "rear",
        black,
        patch(
          36,
          2,
          (u, v) => point(u, t, lerp(-0.01, 0.026, v)),
          (t === 1) === s > 0,
        ),
      );
    p.add(
      "rear",
      lens,
      patch(42, 5, (u, v) => point(u, v, 0.027), s > 0),
    );
    p.add(
      "rear",
      tail,
      patch(
        32,
        5,
        (u, v) => point(0.304 + 0.658 * u, 0.151 + 0.728 * v, 0.013),
        s > 0,
      ),
    );
    p.line(
      "rear",
      p.mat.signal,
      0.009,
      path(8, (t) => point(0.72 + 0.22 * t, 0.51, 0.023)),
    );
    for (const v of [0.275, 0.735])
      p.line(
        "rear",
        red,
        0.009,
        path(28, (t) => point(0.333 + 0.602 * t, v, 0.021)),
      );
    p.line(
      "rear",
      red,
      0.01,
      path(5, (t) => point(0.935 - 0.041 * t, 0.735 - 0.46 * t, 0.021)),
    );
    p.line(
      "rear",
      red,
      0.007,
      path(12, (t) =>
        face(1, s * (0.554 + 0.192 * t), 0.383 + 0.04 * t, 0.006),
      ),
    );
  }
  p.line(
    "rear",
    red,
    0.008,
    path(12, (u) => face(1, lerp(-0.183, 0.183, u), 0.817, 0.003)),
  );
}

export function CarSpoiler(p: Parts) {
  const { paint, black } = p.mat;
  for (const s of sides)
    p.box(
      "rear",
      black,
      [2.071, 0.949, s * 0.498],
      [0.113, 0.072, 0.038],
      0.016,
      [0, 0, 0.13],
    );
  p.add(
    "rear",
    paint,
    patch(
      44,
      18,
      (u, v) => {
        const z = 0.814 * Math.sin(pi * (u - 0.5)),
          a = 2 * pi * v;
        const tip = Math.sqrt(Math.max(0, 1 - (z / 0.814) ** 24));
        return [
          2.119 - 0.192 * z * z + tip * 0.094 * Math.cos(a),
          0.975 +
            0.03 * z * z +
            tip * (0.016 * Math.cos(a) + 0.014 * Math.sin(a)),
          z,
        ];
      },
      true,
    ),
  );
}

export function CarExhaust(p: Parts) {
  const { chrome, shadow } = p.mat;
  for (const s of sides)
    for (const z of [0.561, 0.707]) {
      const [x, y] = face(1, z, 0.249, 0.032);
      const endPoint: Point = [x, y, s * z];
      p.add(
        "rear",
        chrome,
        new T.TorusGeometry(0.055, 0.006, 8, 32)
          .rotateY(pi / 2)
          .translate(...endPoint),
      );
      p.add(
        "rear",
        chrome,
        new T.CylinderGeometry(0.056, 0.056, 0.112, 32, 1, true)
          .rotateZ(-pi / 2)
          .translate(x - 0.056, y, s * z),
      );
      p.add(
        "rear",
        shadow,
        new T.CircleGeometry(0.055, 32)
          .rotateY(pi / 2)
          .translate(x - 0.008, y, s * z),
      );
    }
}
