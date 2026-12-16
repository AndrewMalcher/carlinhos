import * as T from "three";

// Linear HDR panorama. Long ceiling softboxes and narrow side lights create
// distinct reflections along the hood, glass and flanks without a network fetch.
function studio() {
  const w = 256,
    h = 128,
    data = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const lat = ((j + 0.5) / h - 0.5) * Math.PI,
        lon = ((i + 0.5) / w - 0.5) * 2 * Math.PI;
      const x = Math.cos(lat) * Math.cos(lon),
        y = Math.sin(lat),
        z = Math.cos(lat) * Math.sin(lon);
      let l = y < 0 ? 0.065 : 0.11 + 0.25 * y;
      if (y > 0.01) {
        const u = Math.abs(x / y),
          v = Math.abs(z / y);
        if (u < 2.5 && v > 0.38 && v < 0.7) l = 3.4;
        if (u < 1.8 && v > 1.1 && v < 1.18) l = 4.5;
        if (u > 1.35 && u < 1.9 && v < 0.85) l = 3.1;
        if (y < 0.28 && y > 0.18 && Math.abs(x) < 0.86) l = 2.3;
        if (y < 0.73 && Math.abs(z) > 0.23 && Math.abs(z) < 0.285) l = 4.2;
      }
      data.set(
        [l * 0.96, l, l * 1.1, 1].map(T.DataUtils.toHalfFloat),
        (j * w + i) * 4,
      );
    }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

function tireGrain() {
  const pixels = new Uint8Array(128 * 128);
  let seed = 17;
  for (let i = 0; i < pixels.length; i++) {
    seed = (seed * 16807) % 2147483647;
    pixels[i] = seed % 256;
  }
  const tex = new T.DataTexture(pixels, 128, 128, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function CarMaterials(color = 0xf5a600) {
  const envMap = studio();
  const metal = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, envMap });
  const paint = new T.MeshPhysicalMaterial({
    color,
    metalness: 0.55,
    roughness: 0.245,
    clearcoat: 1,
    clearcoatRoughness: 0.117,
    envMap,
    envMapIntensity: 0.69,
  });
  const glass = new T.MeshPhysicalMaterial({
    color: 0x112132,
    roughness: 0.125,
    metalness: 0,
    ior: 1.5,
    envMap,
    envMapIntensity: 0.42,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: T.DoubleSide,
  });
  // Alpha blending keeps the windows readable without an extra refraction pass.
  glass.forceSinglePass = true;
  const lens = glass.clone();
  lens.color.setHex(0xb7d4ee);
  lens.opacity = 0.24;
  const tire = metal(0x171717, 0, 0.85);
  tire.bumpMap = tireGrain();
  tire.bumpScale = 0.00045;
  const led = (hex: number) =>
    new T.MeshBasicMaterial({ color: hex, toneMapped: false });
  const mat = {
    paint,
    glass,
    lens,
    tire,
    black: metal(0x101217, 0.38, 0.21),
    seam: metal(0x674619, 0.29, 0.53),
    trim: metal(0x15171a, 0.12, 0.59),
    shadow: new T.MeshBasicMaterial({ color: 0x050609, side: T.DoubleSide }),
    aluminum: metal(0xbdc4cd, 0.9, 0.25),
    graphite: metal(0x535a66, 0.86, 0.27),
    rotor: metal(0x86878b, 0.73, 0.4),
    chrome: metal(0xe6e9fa, 1, 0.1),
    brake: metal(0xe21b0d, 0.34, 0.3),
    seat: metal(0x292b32, 0.03, 0.61),
    dash: led(0x243749),
    screen: led(0x101d27),
    signal: led(0x72340b),
    battery: metal(0x292b32, 0.36, 0.36),
    white: led(0xe6f9ff),
    red: led(0xff1328),
    tail: metal(0x9c0414, 0.41, 0.19),
    amber: led(0xff9e1a),
  };
  for (const [name, m] of Object.entries(mat)) m.name = name;
  return mat;
}
