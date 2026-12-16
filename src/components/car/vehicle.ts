import * as T from "three";
import { Parts } from "./geometry";
import { CarBody, CarDoors } from "./CarBody";
import { CarHood } from "./CarHood";
import { CarInterior, CarMirrors, CarRoof, CarWindows } from "./CarCabin";
import {
  CarBumpers,
  CarExhaust,
  CarHeadlights,
  CarTaillights,
} from "./CarBumpers";
import { doorPanels, fitDoors, trunk } from "./CarPanels";
import { carEffects } from "./CarEffects";
import { CarMaterials } from "./CarMaterials";
import { CarWheels } from "./CarWheels";
import { axle } from "./profiles";

// Baked contact occlusion rotates with the car, without a shadow map pass.
function contactShadow(parent: T.Group) {
  const w = 256,
    h = 128,
    pixels = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const x = Math.abs(((i % w) + 0.5) / w - 0.5) * 5.02,
      z = Math.abs((Math.floor(i / w) + 0.5) / h - 0.5) * 2.5;
    const body = Math.exp(-((x / 2.12) ** 12 + (z / 0.884) ** 8));
    const wheel = Math.exp(
      -(((x - axle) / 0.196) ** 2 + ((z - 0.77) / 0.176) ** 4),
    );
    pixels[4 * i + 3] = 255 * Math.min(0.96, 0.73 * body + 0.94 * wheel);
  }
  const map = new T.DataTexture(pixels, w, h);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.02, 2.5).rotateX(-Math.PI / 2),
    material,
  );
  shadow.position.y = -0.0006;
  shadow.raycast = () => {};
  parent.add(shadow);
}

export function buildVehicle(
  car: T.Group,
  glow: T.MeshBasicMaterial,
  compact = false,
) {
  const p = new Parts(CarMaterials(), compact);
  const doors = doorPanels(p);
  CarBody(p, doors);
  CarDoors(p, doors);
  const hood = CarHood(p, car);
  CarRoof(p);
  CarWindows(p, doors);
  CarInterior(p);
  CarMirrors(doors);
  CarBumpers(p);
  CarHeadlights(p);
  CarTaillights(p);
  const lid = trunk(car, p);
  CarExhaust(p);
  CarWheels(car, p);
  p.finish(car);
  contactShadow(car);
  return carEffects(car, p.mat, glow, hood, lid, fitDoors(car, doors));
}
