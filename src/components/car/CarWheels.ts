import * as T from "three";
import { Parts, lerp, pi, sides, patch, type Point } from "./geometry";
import { axle, hub, wheelScale } from "./profiles";

const tau = pi * 2;
function ring(p: Parts, mat: T.Material, r: number, tube: number, z: number) {
  p.add(
    "side",
    mat,
    new T.TorusGeometry(
      r,
      tube,
      p.compact ? 4 : 6,
      p.compact ? 36 : 56,
    ).translate(0, 0, z),
  );
}
function disc(
  p: Parts,
  mat: T.Material,
  r: number,
  h: number,
  z: number,
  segments = 56,
) {
  p.add(
    "side",
    mat,
    new T.CylinderGeometry(r, r, h, segments)
      .rotateX(pi / 2)
      .translate(0, 0, z),
  );
}
export function CarBrakes(p: Parts) {
  const { rotor, brake, shadow, graphite, aluminum } = p.mat;
  disc(p, graphite, 0.172, 0.034, 0.036);
  disc(p, rotor, 0.2, 0.013, 0.055);
  disc(p, rotor, 0.2, 0.012, 0.017);
  disc(p, graphite, 0.092, 0.024, 0.064);
  for (const r of [0.107, 0.116, 0.192, 0.195])
    ring(p, aluminum, r, 0.001, 0.062);
  if (!p.compact)
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      p.box(
        "side",
        rotor,
        [0.189 * Math.cos(a), 0.189 * Math.sin(a), 0.036],
        [0.02, 0.008, 0.025],
        0,
        [0, 0, a + 0.3],
      );
      for (let j = 0; j < 3; j++) {
        const r = 0.135 + j * 0.021,
          t = a + j * 0.043;
        p.add(
          "side",
          shadow,
          new T.CircleGeometry(0.005, 7).translate(
            r * Math.cos(t),
            r * Math.sin(t),
            0.063,
          ),
        );
      }
    }
  p.box("side", brake, [0.16, 0, 0.044], [0.083, 0.187, 0.074], 0.028);
  p.box("side", brake, [0.18, 0, 0.055], [0.068, 0.13, 0.066], 0.016);
  p.box("side", aluminum, [0.178, 0, 0.088], [0.011, 0.07, 0.003], 0);
  for (const s of sides)
    p.add(
      "side",
      graphite,
      new T.CircleGeometry(0.006, 10).translate(0.159, s * 0.052, 0.089),
    );
}

// A swept Y spoke has a dished root and two machined edges at the rim.
function spoke(
  p: Parts,
  a: number,
  r0: number,
  r1: number,
  w0: number,
  w1: number,
  angle: number,
) {
  const profile = (u: number, v: number, z: number): Point => {
    const r = lerp(r0, r1, u);
    const t = a + u * angle,
      offset = lerp(w0, w1, u) * v;
    return [
      r * Math.cos(t) - offset * Math.sin(t),
      r * Math.sin(t) + offset * Math.cos(t),
      0.124 - 0.048 * (1 - r / 0.25) ** 2 + z,
    ];
  };
  p.add(
    "side",
    p.mat.aluminum,
    patch(4, 2, (u, v) => profile(u, 2 * v - 1, 0.005 * Math.sin(pi * v))),
  );
  for (const s of sides)
    p.add(
      "side",
      p.mat.graphite,
      patch(4, 1, (u, v) => profile(u, s, -v * 0.022), s < 0),
    );
}

export function CarWheels(parent: T.Group, body: Parts) {
  const p = new Parts(body.mat, body.compact);
  const { tire, black, aluminum, graphite, chrome, shadow } = p.mat;
  // Radial scale is shared with the hub height so the tread stays grounded.
  const section = p.compact
    ? [
        [-0.089, 0.244],
        [-0.129, 0.318],
        [-0.098, 0.348],
        [-0.071, 0.352],
        [0.071, 0.352],
        [0.097, 0.348],
        [0.126, 0.325],
        [0.132, 0.299],
        [0.122, 0.253],
        [0.111, 0.244],
      ]
    : [
        [-0.097, 0.244],
        [-0.123, 0.255],
        [-0.132, 0.288],
        [-0.129, 0.316],
        [-0.117, 0.339],
        [-0.097, 0.348],
        ...[-0.073, -0.026, 0.026, 0.073].flatMap((z) => [
          [z - 0.007, 0.352],
          [z - 0.004, 0.341],
          [z + 0.004, 0.341],
          [z + 0.007, 0.352],
        ]),
        [0.097, 0.348],
        [0.114, 0.342],
        [0.126, 0.325],
        [0.132, 0.299],
        [0.13, 0.279],
        [0.122, 0.253],
        [0.111, 0.244],
      ];
  p.add(
    "side",
    tire,
    patch(p.compact ? 48 : 72, section.length - 1, (u, v) => {
      const [z, r] = section[Math.round(v * (section.length - 1))];
      const angle =
        tau * u + (p.compact ? 0 : Math.max(0, Math.abs(z) - 0.08) * 0.56);
      return [r * Math.cos(angle), r * Math.sin(angle), z];
    }),
  );
  ring(p, black, 0.286, 0.0015, 0.13);
  ring(p, tire, 0.308, 0.002, 0.13);
  ring(p, aluminum, 0.25, 0.0065, 0.12);
  ring(p, graphite, 0.263, 0.002, 0.125);
  ring(p, graphite, 0.24, 0.009, 0.107);
  p.add(
    "side",
    black,
    patch(
      64,
      1,
      (u, v) => [
        0.246 * Math.cos(u * tau),
        0.246 * Math.sin(u * tau),
        lerp(-0.105, 0.11, v),
      ],
      true,
    ),
  );
  disc(p, black, 0.246, 0.014, -0.107);
  CarBrakes(p);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 0.31;
    spoke(p, a, 0.044, 0.129, 0.032, 0.022, 0.145);
    for (const d of sides)
      spoke(
        p,
        a + 0.145 + 0.105 * d,
        0.116,
        0.248,
        0.012,
        0.009,
        0.069 + 0.175 * d,
      );
    const x = 0.043 * Math.cos(a),
      y = 0.043 * Math.sin(a);
    p.add(
      "side",
      shadow,
      new T.CircleGeometry(0.011, 12).translate(x, y, 0.113),
    );
    p.add(
      "side",
      chrome,
      new T.CylinderGeometry(0.007, 0.007, 0.008, 6)
        .rotateX(pi / 2)
        .translate(x, y, 0.115),
    );
  }
  disc(p, graphite, 0.064, 0.044, 0.088);
  disc(p, black, 0.029, 0.012, 0.113);
  ring(p, chrome, 0.03, 0.002, 0.119);
  const transforms: T.Matrix4[] = [];
  for (const s of sides)
    for (const x of [-axle, axle]) {
      transforms.push(
        new T.Matrix4()
          .makeRotationX(s < 0 ? pi : 0)
          .scale(new T.Vector3(wheelScale, wheelScale, 1))
          .setPosition(x, hub, 0.77 * s),
      );
    }
  p.finish(parent, transforms);
}
