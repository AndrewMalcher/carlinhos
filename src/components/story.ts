import type * as T from "three";
export type Mood =
  | "idle"
  | "greeting"
  | "drawingTablet"
  | "holdingTablet"
  | "asking"
  | "listening"
  | "typing"
  | "checkingAvailability"
  | "confirming"
  | "success"
  | "error";
export type Reception = { mood: Mood; label: string; step: number };
export function ramp(t: number, a: number, b: number) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
// Interpolate the target as well as the eye, keeping the attendant inside
// the frame while moving from the showroom to the conversation.
export function frameStory(
  camera: T.PerspectiveCamera,
  w: number,
  h: number,
  t: number,
  demo: ReturnType<typeof import("./demos.mjs").createDemo>,
  span: number,
) {
  const mobile = w <= 800;
  const display = ramp(t, 0.2, 0.32) * (1 - ramp(t, 0.36, 0.46));
  const wave = ramp(t, 0.4, 0.55);
  const close = ramp(t, 0.55, 0.7);
  const seat = ramp(t, 0.85, 1);
  const focus = wave * 0.32 + close * 0.68;
  const view = camera.view!;
  const dx = view.offsetX,
    dy = view.offsetY;
  const target = 3.12 * focus;
  const depth = mobile
    ? Math.max(6.7, (2.84 * h) / w)
    : Math.max(2.91, (3.04 * h) / w);

  camera.position.x = target - 0.46 * focus;
  camera.position.y += (1.48 - camera.position.y) * focus + display * 0.34;
  camera.position.z += (1.49 + depth - camera.position.z) * focus;
  camera.fov = 36 - 4 * display - 5 * focus - 2 * seat;
  const f = demo.focus;
  const tx = target * (1 - f) + demo.x * f;
  const ty = (0.79 + 0.42 * focus + 0.36 * display) * (1 - f) + demo.y * f;
  const tz = (1.49 * focus - 1.16 * display) * (1 - f) + demo.z * f;
  camera.lookAt(tx, ty, tz);
  if (f) {
    const depthRatio = (camera.position.z - tz) / camera.position.z;
    const minHeight =
      2.75 -
      0.66 * (demo.levels.cabin + demo.levels.audio) +
      0.55 * demo.levels.help;
    const zoom = (span * depthRatio) / Math.max(demo.span, (minHeight * w) / h);
    camera.zoom = 1 + f * (Math.max(1, zoom) - 1);
  }
  camera.setViewOffset(
    w,
    h,
    (dx * (1 - focus) + w * (mobile ? 0 : 0.215) * seat) * (1 - f),
    (dy * (1 - focus) + h * (mobile ? 0.267 : 0.012) * seat) * (1 - f) -
      0.034 * h * f,
    w,
    h,
  );
  camera.updateMatrixWorld();
}
