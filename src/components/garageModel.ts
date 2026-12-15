import { buildVehicle } from "./car/vehicle";
import * as T from "three";
import { platforms, floorY } from "./platforms";
import { surfaces } from "./showroomMaterials";
import { workshop } from "./workshop";
import { buildMascot } from "./mascot";
import { buildShelves } from "./shelves";

export function buildGarage(scene: T.Scene, compact = false) {
  const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const car = group(scene),
    tech = group(scene, 2.9, 0, 0);
  const finishes = surfaces();
  const hood = buildVehicle(car, compact);
  const sign = workshop(scene, finishes);
  const pad = platforms(scene, car, tech, finishes, compact);
  const animateMascot = buildMascot(tech, compact);
  const shelves = buildShelves(scene, compact, finishes.glow);
  // The same floor falloff follows both displays at all aspect ratios.
  const contact = new T.PlaneGeometry(2.59, 1.76).rotateX(-Math.PI / 2);
  for (const rack of [shelves.left, shelves.right]) {
    const shade = new T.Mesh(contact, finishes.occlusion);
    shade.position.set(0, floorY + 0.003, 0.16);
    rack.add(shade);
  }
  tech.rotation.y = -0.32;
  scene.add(new T.HemisphereLight(0xf4f7ff, 0x9e9389, 1.15));
  for (const [x, y, z, color, power] of [
    [-4, 6, 4, 0xfff3e2, 2.05],
    [4, 3, 5, 0xe3edff, 0.82],
    [4.8, 3.8, -4.2, 0xfff6df, 2.2],
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const lamps = new T.PointLight(0xffedba, 0, 3);
  lamps.position.set(-2.83, 0.75, 0);
  const tail = new T.PointLight(0xff1e14, 0, 3);
  tail.position.set(2.7, 0.74, 0);
  car.add(lamps, tail);
  return { car, hood, tech, lamps, tail, pad, sign, animateMascot, shelves };
}
