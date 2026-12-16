import * as T from "three";
import { Parts, lerp, patch, path, sides, type Point } from "./geometry";
import { deck, end, top } from "./profiles";
import { CarSpoiler } from "./CarBumpers";
import { doorStart } from "./CarBody";

function hinge(car: T.Group, panel: Parts, name: string) {
  const pivot = new T.Group();
  pivot.name = name;
  pivot.position.set(...panel.origin);
  car.add(pivot);
  panel.finish(pivot);
  return pivot;
}

export function trunk(car: T.Group, p: Parts) {
  const { paint, trim, black, graphite, seam } = p.mat;
  const x0 = 1.69,
    half = 0.59;
  const lid = new Parts(p.mat, p.compact, [x0, deck(x0, 0), 0]);
  function skin(u: number, v: number, depth = 0): Point {
    const [x, y, z] = top(lerp(x0, end, u), lerp(-half, half, v));
    return [x, y - depth, z];
  }
  lid.add("rear", paint, patch(20, 24, skin, true));
  lid.add(
    "rear",
    trim,
    patch(20, 24, (u, v) => skin(u, v, 0.027)),
  );
  for (const k of [0, 1]) {
    const s = k ? 1 : -1;
    p.add(
      "rear",
      paint,
      patch(
        20,
        6,
        (u, v) => top(lerp(x0, end, u), s * lerp(half, 0.772, v)),
        s > 0,
      ),
    );
    for (const edge of [(t: number) => skin(k, t), (t: number) => skin(t, k)]) {
      lid.line("rear", seam, 0.0026, path(20, edge));
      lid.add(
        "rear",
        p.mat.shadow,
        patch(20, 1, (u, v) => {
          const [x, y, z] = edge(u);
          return [x, y - 0.027 * v, z];
        }),
      );
    }
    lid.line(
      "rear",
      black,
      0.018,
      path(12, (u) => skin(u, 0.5 + s * (0.39 - 0.15 * u), 0.03)),
    );
    p.box("rear", trim, [1.93, 0.665, s * 0.581], [0.52, 0.425, 0.04], 0.012);
    p.line(
      "rear",
      black,
      0.014,
      path(18, (u) => skin(u, k, 0.044)),
    );
  }
  p.box("rear", trim, [1.93, 0.47, 0], [0.61, 0.052, 1.19]);
  p.box("rear", trim, [1.659, 0.7, 0], [0.065, 0.44, 1.18]);
  p.box("rear", black, [2.197, 0.672, 0], [0.051, 0.38, 1.1]);
  for (let i = -4; i <= 4; i++)
    p.box(
      "rear",
      graphite,
      [1.94, 0.498, i * 0.12],
      [0.41, 0.008, 0.012],
      0.003,
    );
  lid.box("rear", graphite, [2.178, 0.853, 0], [0.034, 0.042, 0.095]);
  CarSpoiler(lid);
  return hinge(car, lid, "Trunk");
}

export function doorPanels(p: Parts) {
  return sides.map(
    (s) => new Parts(p.mat, p.compact, [doorStart, 0.55, s * 0.884]),
  );
}

export function fitDoors(car: T.Group, panels: Parts[]) {
  const cone = new T.CylinderGeometry(0.074, 0.061, 0.024, 20).rotateX(
    Math.PI / 2,
  );
  const pin = new T.CylinderGeometry(0.013, 0.014, 0.057, 10);
  return sides.map((s, i) => {
    const part = panels[i];
    const { trim, black, dash, graphite, chrome } = part.mat;
    part.box(
      "side",
      trim,
      [0.024, 0.535, 0.776 * s],
      [1.558, 0.557, 0.08],
      0.033,
    );
    part.box(
      "side",
      black,
      [0.024, 0.798, 0.768 * s],
      [1.55, 0.065, 0.064],
      0.018,
    );
    part.box(
      "side",
      black,
      [0.055, 0.51, 0.717 * s],
      [0.78, 0.072, 0.077],
      0.026,
    );
    part.box(
      "side",
      graphite,
      [0.024, 0.348, 0.733 * s],
      [1.22, 0.098, 0.056],
      0.025,
    );
    part.box(
      "side",
      chrome,
      [-0.176, 0.667, 0.728 * s],
      [0.194, 0.025, 0.027],
      0.01,
    );
    part.line("side", dash, 0.009, [
      [-0.695, 0.691, 0.73 * s],
      [0.113, 0.697, 0.73 * s],
      [0.355, 0.607, 0.73 * s],
      [0.738, 0.599, 0.73 * s],
    ]);
    part.add(
      "side",
      dash,
      new T.TorusGeometry(0.092, 0.01, 6, 24).translate(-0.53, 0.47, s * 0.728),
    );
    const pivot = hinge(car, part, s > 0 ? "DriverDoor" : "PassengerDoor");
    const speaker = new T.Mesh(cone, black);
    const lock = new T.Mesh(pin, chrome);
    speaker.position.set(-0.53, 0.47, s * 0.726).sub(pivot.position);
    lock.position.set(0.546, 0.841, s * 0.75).sub(pivot.position);
    speaker.userData.area = lock.userData.area = "side";
    pivot.add(speaker, lock);
    return {
      s,
      pivot,
      speaker,
      lock,
      lockY: lock.position.y,
      coneZ: speaker.position.z,
    };
  });
}
