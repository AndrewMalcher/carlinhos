import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CarMaterials } from "./CarMaterials";

export type Point = [number, number, number];
export type Surface = (u: number, v: number) => Point;
export type Finish = ReturnType<typeof CarMaterials>;
type Region = "front" | "rear" | "hood" | "side" | "cabin";
export const sides = [-1, 1] as const;
export const { lerp, smoothstep } = T.MathUtils;
export const bell = (x: number) => Math.exp(-x * x);
export const pi = Math.PI;

// The order of the two parameters defines the winding. Reverse it for the
// opposite side, so that mirrored panels have outward facing normals too.
export function patch(n: number, m: number, sample: Surface, flip = false) {
  const pos: number[] = [],
    idx: number[] = [],
    uv: number[] = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m;
      pos.push(...sample(u, v));
      uv.push(u, v);
      if (i && j) {
        const d = j * (n + 1) + i,
          c = d - 1,
          b = d - n - 1,
          a = b - 1;
        if (flip) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Batch stationary details by finish and hit region. The hinged hood and
// wheels have their own transforms, independent of the main body.
export class Parts {
  private batches = new Map<Region, Map<T.Material, T.BufferGeometry[]>>();
  constructor(
    readonly mat: Finish,
    readonly compact = false,
    readonly origin: Point = [0, 0, 0],
  ) {}
  add(region: Region, mat: T.Material, geometry: T.BufferGeometry) {
    let batch = this.batches.get(region);
    if (!batch) this.batches.set(region, (batch = new Map()));
    let list = batch.get(mat);
    if (!list) batch.set(mat, (list = []));
    if (!geometry.index)
      geometry.setIndex(
        Array.from({ length: geometry.attributes.position.count }, (_, i) => i),
      );
    list.push(geometry);
  }
  box(
    region: Region,
    m: T.Material,
    p: Point,
    d: Point,
    r = 0.01,
    rotation: Point = [0, 0, 0],
  ) {
    const g = r ? new RoundedBoxGeometry(...d, 1, r) : new T.BoxGeometry(...d);
    this.add(
      region,
      m,
      g
        .rotateX(rotation[0])
        .rotateY(rotation[1])
        .rotateZ(rotation[2])
        .translate(...p),
    );
  }
  oval(region: Region, m: T.Material, p: Point, d: Point) {
    this.add(
      region,
      m,
      new T.SphereGeometry(1, this.compact ? 12 : 18, this.compact ? 7 : 10)
        .scale(...d)
        .translate(...p),
    );
  }
  line(
    region: Region,
    m: T.Material,
    r: number,
    points: Point[],
    segments = points.length + 1,
  ) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    this.add(
      region,
      m,
      new T.TubeGeometry(
        path,
        this.compact ? Math.max(3, Math.ceil(segments * 0.66)) : segments,
        r,
        this.compact ? 4 : 6,
        false,
      ),
    );
  }
  finish(parent: T.Group, instances?: T.Matrix4[]) {
    for (const [area, materials] of this.batches) {
      for (const [material, parts] of materials) {
        const geometry = mergeGeometries(parts)!;
        geometry.translate(-this.origin[0], -this.origin[1], -this.origin[2]);
        const obj = instances
          ? new T.InstancedMesh(geometry, material, instances.length)
          : new T.Mesh(geometry, material);
        if (obj instanceof T.InstancedMesh)
          instances?.forEach((matrix, i) => obj.setMatrixAt(i, matrix));
        obj.userData.area = area;
        obj.name = area + " / " + material.name;
        parent.add(obj);
        for (const part of parts) part.dispose();
      }
    }
    this.batches.clear();
  }
}

export function path(n: number, sample: (t: number) => Point) {
  return Array.from({ length: n + 1 }, (_, i) => sample(i / n));
}
