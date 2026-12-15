import { bell, lerp, smoothstep, type Point } from "./geometry";

// Metres. X runs from nose to tail, Y is up and Z is lateral.
export const wheelScale = 1.11,
  end = 2.29,
  axle = 1.375,
  hub = 0.352 * wheelScale - 0.001,
  arch = 0.421,
  sill = 0.167;
export const hinge = -0.988,
  nose = -2.075,
  hoodHalf = 0.618;
export const radius = 0.09;

// Cubic Hermite interpolation, with slopes shared between adjacent stations.
function profile(...stations: [number, number, number][]) {
  return (x: number) => {
    const i = stations.findIndex(([at]) => x <= at);
    if (i <= 0) return stations[i === 0 ? 0 : stations.length - 1][1];
    const [a, h, d] = stations[i - 1],
      [b, k, e] = stations[i];
    const t = (x - a) / (b - a);
    return (
      lerp(h, k, t * t * (3 - 2 * t)) +
      (b - a) * t * (1 - t) * ((1 - t) * d - t * e)
    );
  };
}
export const width = profile(
  [-end, 0.879, 0.135],
  [-1.45, 0.94, 0],
  [-0.52, 0.892, -0.012],
  [0.32, 0.893, 0.039],
  [1.39, 0.948, 0],
  [end, 0.891, -0.128],
);
export const shoulder = profile(
  [-end, 0.709, 0.289],
  [-1.39, 0.925, 0.015],
  [-0.63, 0.864, 0.014],
  [0.4, 0.897, 0.056],
  [1.44, 0.969, 0],
  [end, 0.891, -0.184],
);
const center = profile(
  [-end, 0.694, 0.255],
  [-1.66, 0.803, 0.101],
  [-0.97, 0.863, 0.077],
  [0.45, 0.898, 0.048],
  [1.56, 0.956, -0.014],
  [end, 0.892, -0.176],
);

// Bow the bumper corners in plan view. All fascia parts use the same warp.
export function bow(x: number, z: number) {
  return (
    x -
    Math.sign(x) *
      (x < 0 ? 0.28 : 0.252) *
      (Math.abs(z) / 0.91) ** (x < 0 ? 2.22 : 2.65) *
      smoothstep(Math.abs(x), 1.815, 2.36)
  );
}
export function deck(x: number, z: number) {
  const t = Math.abs(z);
  const edge = width(x) - radius;
  const u = Math.min(1, t / edge);
  const power = smoothstep(x, -2.27, -1.94) * (1 - smoothstep(x, -1.18, -0.96));
  const ridge = 0.34 + 0.102 * (x + 1.65);
  return (
    lerp(center(x), shoulder(x), smoothstep(u, 0.52, 1)) +
    0.008 * (1 - u * u) ** 2 +
    power *
      (0.022 * (1 - smoothstep(t, ridge - 0.07, ridge)) -
        0.009 * bell((t - ridge) / 0.035))
  );
}
// The return at the crown gives the ends a rolled edge where they turn
// into the fascia. It fades out at the vertical part of the shoulder.
function returnLip(x: number) {
  return (
    Math.sign(x) * (x < 0 ? 0.066 : 0.052) * smoothstep(Math.abs(x), 1.944, end)
  );
}
export function top(x: number, z: number): Point {
  return [bow(x, z) - returnLip(x), deck(x, z), z];
}
export const belt = (x: number) => shoulder(x) - radius;
export function flank(x: number, y: number) {
  const d = belt(x) - y;
  const waist = 0.502 + 0.069 * x;
  const cut = bell((x - 0.03) / 0.89);
  const well = Math.hypot(Math.abs(x) - axle, Math.max(0, y - hub));
  return (
    width(x) -
    0.042 * smoothstep(d, 0, 0.55) -
    cut *
      (0.042 * bell((y - waist) / 0.124) +
        0.014 * bell((y - waist - 0.096) / 0.026)) *
      smoothstep(d, 0, 0.09) +
    0.019 * bell((well - arch - 0.016) / 0.031) * smoothstep(d, 0, 0.06) +
    0.02 * bell((y - 0.236) / 0.047) * cut
  );
}
export function side(x: number, y: number, s: number, offset = 0): Point {
  const z = s * (flank(x, y) + offset);
  return [bow(x, z), y, z];
}
export function roll(x: number, t: number, s: number): Point {
  const a = (t * Math.PI) / 2,
    z = s * (width(x) - radius + radius * Math.sin(a));
  return [
    bow(x, z) - returnLip(x) * Math.cos(a),
    belt(x) + radius * Math.cos(a),
    z,
  ];
}
