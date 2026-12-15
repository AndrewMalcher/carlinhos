import * as T from "three";

// Tileable procedural surfaces and prefiltered spill maps are created once
// per scene. Emissive trim shares these maps instead of a full-screen blur.
export function texture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, n: number) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function grain(brushed = false) {
  return texture(256, (c, n) => {
    let seed = 203;
    function noise() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    const image = c.createImageData(n, n);
    for (let y = 0; y < n; y++) {
      const row = brushed ? (noise() - 0.5) * 38 : 0;
      for (let x = 0; x < n; x++) {
        const offset = (y * n + x) * 4;
        const value = 211 + row + (noise() - 0.5) * (brushed ? 18 : 39);
        image.data.fill(value, offset, offset + 3);
        image.data[offset + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
  });
}

export function surfaces() {
  const brushed = grain(true),
    concrete = grain();
  for (const map of [brushed, concrete]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(3, 3);
  }
  const alloy = (
    color: number,
    metalness = 0.46,
    roughness = 0.37,
    map: T.Texture | null = brushed,
  ) => new T.MeshStandardMaterial({ color, metalness, roughness, map });
  const led = (color: number) =>
    new T.MeshBasicMaterial({ color, toneMapped: false });
  const falloff = texture(128, (c, n) => {
    const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (const [t, a] of [
      [0, 1],
      [0.24, 0.72],
      [0.52, 0.28],
      [0.83, 0.044],
      [1, 0],
    ])
      g.addColorStop(t, "rgba(255,255,255," + a + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
  const pool = (color: number, opacity: number) =>
    new T.MeshBasicMaterial({
      color,
      map: falloff,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: color ? T.AdditiveBlending : T.NormalBlending,
      toneMapped: false,
    });
  return {
    alloy,
    led,
    brushed,
    concrete,
    steel: alloy(0x78808b),
    charcoal: alloy(0x30333b),
    dark: alloy(0x181b21, 0.19, 0.57),
    rubber: alloy(0x0d1015, 0.04, 0.82, null),
    brass: alloy(0xc48629, 0.55, 0.3),
    gold: led(0xffbd45),
    ice: led(0xfff7da),
    glow: pool(0xffaa2e, 0.42),
    cool: pool(0xf7eece, 0.18),
    occlusion: pool(0, 0.87),
  };
}
export type Surfaces = ReturnType<typeof surfaces>;
export function place(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
