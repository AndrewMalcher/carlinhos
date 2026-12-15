import { Parts, lerp, patch, path, pi, sides, type Point } from "./geometry";
import {
  arch,
  axle,
  belt,
  end,
  flank,
  hinge,
  hoodHalf,
  hub,
  nose,
  radius,
  roll,
  side,
  sill,
  top,
  width,
} from "./profiles";

export function CarBody(p: Parts) {
  const { paint, shadow, trim } = p.mat;
  // Leave both the engine bay and the greenhouse open.
  for (const [a, b] of [
    [-end, nose],
    [hinge, -0.944],
    [1.662, end],
  ]) {
    p.add(
      b < 0 ? "hood" : "rear",
      paint,
      patch(
        a > 0 ? 20 : 7,
        26,
        (u, v) => top(lerp(a, b, u), lerp(-0.772, 0.772, v)),
        true,
      ),
    );
  }
  for (const s of sides) {
    p.add(
      "hood",
      paint,
      patch(
        36,
        6,
        (u, v) => top(lerp(nose, hinge, u), s * lerp(hoodHalf, 0.772, v)),
        s > 0,
      ),
    );
    p.add(
      "side",
      paint,
      patch(
        p.compact ? 72 : 110,
        5,
        (u, v) => {
          const x = lerp(-end, end, u);
          return top(x, s * lerp(0.772, width(x) - radius, v));
        },
        s > 0,
      ),
    );
    p.add(
      "side",
      paint,
      patch(
        p.compact ? 72 : 110,
        p.compact ? 5 : 9,
        (u, v) => roll(lerp(-end, end, u), v, s),
        s > 0,
      ),
    );

    // The lower edge follows a semicircle over each wheel. Vertical sections
    // either side continue down to the sill, leaving a real opening in the skin.
    const spans = [
      [-end, -axle - arch],
      [-axle + arch, axle - arch],
      [axle + arch, end],
    ];
    for (const [a, b] of spans) {
      p.add(
        "side",
        paint,
        patch(
          Math.ceil((b - a) * (p.compact ? 22 : 34)),
          p.compact ? 15 : 22,
          (u, v) => {
            const x = lerp(a, b, u);
            return side(x, lerp(sill, belt(x), v), s);
          },
          s < 0,
        ),
      );
      p.add(
        "side",
        trim,
        patch(
          24,
          2,
          (u, v) => {
            const x = lerp(a, b, u);
            return side(x, sill, s, -0.27 * v);
          },
          s > 0,
        ),
      );
    }
    for (const center of [-axle, axle]) {
      p.add(
        "side",
        paint,
        patch(
          p.compact ? 34 : 54,
          p.compact ? 9 : 13,
          (u, v) => {
            const x = center - arch * Math.cos(pi * u);
            return side(x, lerp(hub + arch * Math.sin(pi * u), belt(x), v), s);
          },
          s < 0,
        ),
      );
      const edge = (t: number, depth: number): Point => {
        const a = Math.max(0, Math.min(1, t)) * pi;
        const x = center - arch * Math.cos(a),
          y = hub + arch * Math.sin(a) - Math.max(0, -t, t - 1) * arch;
        return [x, y, s * (flank(x, y) - depth)];
      };
      const extra = (hub - sill) / arch;
      for (const [a, b, n] of [
        [-extra, 0, 6],
        [0, 1, p.compact ? 34 : 54],
        [1, 1 + extra, 6],
      ]) {
        p.add(
          "side",
          paint,
          patch(n, 1, (u, v) => edge(lerp(a, b, u), 0.021 * v), s > 0),
        );
        p.add(
          "side",
          shadow,
          patch(n, 1, (u, v) => edge(lerp(a, b, u), lerp(0.021, 0.36, v))),
        );
        p.line(
          "side",
          paint,
          0.005,
          path(n, (t) => edge(lerp(a, b, t), 0.003)),
          n,
        );
      }
      p.add(
        "side",
        shadow,
        patch(40, 1, (u, v) => [
          center - arch * Math.cos(pi * u),
          lerp(sill, hub + arch * Math.sin(pi * u), v),
          s * 0.59,
        ]),
      );
    }
  }
  p.box("side", trim, [0, 0.193, 0], [4.23, 0.076, 1.23], 0.03);
}

export function CarDoors(p: Parts) {
  const { black, seam: shadow, paint, graphite } = p.mat;
  for (const s of sides) {
    const seam = (x: number, y: number) => side(x, y, s, 0.0017);
    const upper = (x: number) => [
      top(x, 0.772 * s),
      ...path(10, (t) => roll(x, t, s)),
    ];
    p.line(
      "side",
      shadow,
      0.0022,
      [
        ...upper(-0.758),
        ...path(19, (t) =>
          seam(
            lerp(-0.758, -0.718, t * t),
            lerp(belt(-0.758) - 0.006, 0.32, t),
          ),
        ),
        seam(-0.65, 0.257),
        seam(-0.45, 0.25),
        seam(0.43, 0.248),
        seam(0.678, 0.288),
        ...path(22, (t) =>
          seam(
            0.806 - 0.039 * (1 - t) ** 3,
            lerp(0.43, belt(0.806) - 0.006, t),
          ),
        ),
        ...upper(0.806).reverse(),
      ],
      128,
    );
    p.oval("side", black, seam(0.603, 0.742), [0.113, 0.026, 0.012]);
    p.box(
      "side",
      paint,
      side(0.603, 0.745, s, 0.012),
      [0.18, 0.022, 0.024],
      0.01,
      [0, -s * 0.065, 0.035],
    );
    // Rising rocker blade and a narrow vent aft of the front arch.
    p.add(
      "side",
      black,
      patch(
        34,
        6,
        (u, v) => {
          const x = lerp(-axle + arch, axle - arch, u);
          return [
            x,
            0.13 + 0.062 * v + 0.075 * u ** 8 * v,
            s * (0.866 + 0.052 * Math.sin(pi * v) + 0.029 * u ** 4),
          ];
        },
        s < 0,
      ),
    );
    p.line(
      "side",
      graphite,
      0.007,
      path(16, (u) => [
        lerp(-axle + arch, axle - arch, u),
        0.143 + 0.012 * u ** 6,
        s * (0.9 + 0.028 * u ** 4),
      ]),
    );
    p.add(
      "side",
      black,
      patch(
        6,
        16,
        (u, v) => {
          const x = lerp(-0.932 + 0.052 * v, -0.912 + 0.14 * v, u);
          return side(x, 0.345 + 0.31 * v + 0.027 * u, s, 0.004);
        },
        s < 0,
      ),
    );
    for (const u of [0.32, 0.61])
      p.line(
        "side",
        graphite,
        0.0035,
        path(10, (t) => {
          const v = 0.28 + t * 0.69,
            x = lerp(-0.932 + 0.052 * v, -0.912 + 0.14 * v, u);
          return side(x, 0.345 + 0.31 * v + 0.027 * u, s, 0.006);
        }),
      );
    // Side marker, fuel door and the continuation of the splitter.
    if (s < 0)
      p.line(
        "side",
        shadow,
        0.0027,
        path(36, (t) => {
          const a = 2 * pi * t;
          return seam(1.674 + 0.103 * Math.cos(a), 0.771 + 0.093 * Math.sin(a));
        }),
      );
    p.line(
      "front",
      p.mat.amber,
      0.006,
      path(8, (t) =>
        side(lerp(-2.248, -2.059, t), 0.555 + 0.026 * t, s, 0.004),
      ),
    );
    for (const d of sides) {
      p.add(
        d < 0 ? "front" : "rear",
        black,
        patch(
          18,
          5,
          (u, v) => {
            const x = d * lerp(axle + arch, end, u);
            return side(
              x,
              0.157 - 0.027 * Math.cos(pi * v),
              s,
              0.012 * Math.sin(v * pi),
            );
          },
          s * d < 0,
        ),
      );
    }
    for (const x of [-1.93, 1.945]) {
      p.line(
        "side",
        shadow,
        0.003,
        path(14, (t) =>
          seam(x + 0.059 * Math.sin(pi * t), lerp(sill, belt(x), t)),
        ),
      );
      p.line(
        "side",
        shadow,
        0.003,
        path(14, (t) => roll(x + Math.sign(x) * 0.227 * (1 - t) ** 2, t, s)),
      );
    }
  }
}
