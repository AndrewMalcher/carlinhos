import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type XYZ = [number, number, number];
type Section = [height: number, width: number, depth: number, centerZ?: number];

const ink = 0x111a28,
  uniform = 0x293952,
  panel = 0x384f6a,
  gold = 0xffb615,
  rubber = 0x131822,
  stitch = 0x8292a3,
  skin = 0xc57e52,
  hair = 0x301e1c;

// Each independently animated part is a single vertex-coloured draw.
function sculpt(target: T.Group, material: T.Material, compact: boolean) {
  const shapes: T.BufferGeometry[] = [];
  const count = compact ? 12 : 20;
  function add(
    g: T.BufferGeometry,
    color: number,
    position: XYZ,
    rotation: XYZ = [0, 0, 0],
  ) {
    const rgb = new T.Color(color);
    const length = g.attributes.position.count;
    if (!g.index) g.setIndex(Array.from({ length }, (_, i) => i));
    const colors = new T.BufferAttribute(new Float32Array(length * 3), 3);
    for (let i = 0; i < length; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b);
    g.setAttribute("color", colors);
    g.deleteAttribute("uv");
    g.rotateX(rotation[0])
      .rotateY(rotation[1])
      .rotateZ(rotation[2])
      .translate(...position);
    shapes.push(g);
  }
  function oval(color: number, p: XYZ, r: XYZ, rotation?: XYZ) {
    add(
      new T.SphereGeometry(1, count, count / 2).scale(...r),
      color,
      p,
      rotation,
    );
  }
  function pad(color: number, p: XYZ, size: XYZ, r = 0.008, rotation?: XYZ) {
    add(new RoundedBoxGeometry(...size, 1, r), color, p, rotation);
  }
  function cord(color: number, r: number, points: XYZ[]) {
    const curve = new T.CatmullRomCurve3(
      points.map((v) => new T.Vector3(...v)),
    );
    add(
      new T.TubeGeometry(
        curve,
        points.length * (compact ? 2 : 3),
        r,
        compact ? 4 : 6,
      ),
      color,
      [0, 0, 0],
    );
  }
  function loft(color: number, p: XYZ, profile: Section[], rotation?: XYZ) {
    const vertices: number[] = [],
      faces: number[] = [];
    for (const [y, w, d, z = 0] of profile) {
      const start = vertices.length / 3;
      for (let i = 0; i < count; i++) {
        const t = (2 * Math.PI * i) / count;
        vertices.push(w * Math.sin(t), y, z + d * Math.cos(t));
        const a = start + i,
          b = start + ((i + 1) % count);
        if (start) faces.push(a - count, b - count, a, a, b - count, b);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    add(g, color, p, rotation);
  }
  function finish() {
    const geometry = mergeGeometries(shapes)!;
    target.add(new T.Mesh(geometry, material));
    for (const shape of shapes) shape.dispose();
  }
  return { oval, pad, cord, loft, finish };
}

// Single atlas for the embroidered cap, name badge and tablet.
function decals(head: T.Group, chest: T.Group, tablet: T.Group) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0e192a";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#ffca28";
  ctx.font = "italic 900 78px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CARLINHOS", 256, 91, 470);
  ctx.textAlign = "left";
  ctx.font = "bold 32px Arial, sans-serif";
  ctx.fillText("DIAGNÓSTICO", 36, 211);
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#fff5da";
  ctx.strokeRect(46, 278, 162, 94);
  ctx.fillRect(214, 302, 15, 46);
  for (let i = 0; i < 3; i++) ctx.fillRect(62 + i * 46, 293, 37, 64);
  ctx.strokeStyle = "#65e0cf";
  ctx.beginPath();
  for (const [x, y] of [
    [264, 333],
    [312, 333],
    [339, 270],
    [379, 388],
    [407, 333],
    [476, 333],
  ])
    ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = "#476079";
  ctx.fillRect(35, 440, 442, 9);
  ctx.fillStyle = "#ffca28";
  ctx.fillRect(35, 440, 345, 9);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map, toneMapped: false });
  function label(
    parent: T.Group,
    p: XYZ,
    w: number,
    h: number,
    screen = false,
  ) {
    const plane = new T.PlaneGeometry(w, h);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setY(i, screen ? uv.getY(i) * 0.75 : 0.75 + uv.getY(i) * 0.25);
    const mesh = new T.Mesh(plane, material);
    mesh.position.set(...p);
    parent.add(mesh);
  }
  label(head, [0, 0.198, 0.27], 0.224, 0.056);
  label(chest, [0.116, 1.15, 0.18], 0.13, 0.033);
  label(tablet, [0, 0, 0.022], 0.352, 0.236, true);
}

export function buildMascot(tech: T.Group, compact: boolean) {
  const chest = new T.Group(),
    head = new T.Group(),
    eyes = new T.Group(),
    tablet = new T.Group();
  tech.add(chest);
  chest.add(head, tablet);
  head.add(eyes);
  head.position.set(0, 1.557, 0.008);
  eyes.position.set(0, 0.008, 0);
  tablet.position.set(0, 0.945, 0.344);
  const fabric = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.79,
  });
  const satin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.49,
  });
  const legs = sculpt(tech, fabric, compact),
    coat = sculpt(chest, fabric, compact),
    face = sculpt(head, fabric, compact),
    gaze = sculpt(eyes, satin, compact),
    board = sculpt(tablet, satin, compact);

  for (const s of [-1, 1]) {
    const x = s * 0.145,
      turn: XYZ = [0, s * 0.135, 0];
    legs.loft(
      rubber,
      [x, 0, 0.048],
      [
        [0, 0, 0],
        [0, 0.102, 0.16],
        [0.012, 0.115, 0.18],
        [0.047, 0.115, 0.18],
        [0.054, 0.106, 0.175],
      ],
      turn,
    );
    legs.loft(
      ink,
      [x, 0, 0.048],
      [
        [0.042, 0.113, 0.178],
        [0.08, 0.108, 0.173],
        [0.114, 0.102, 0.158],
        [0.164, 0.098, 0.123, -0.036],
        [0.192, 0.088, 0.095, -0.05],
        [0.19, 0, 0, -0.05],
      ],
      turn,
    );
    legs.cord(panel, 0.006, [
      [x - 0.067, 0.101, 0.163],
      [x, 0.125, 0.172],
      [x + 0.067, 0.101, 0.163],
    ]);
    for (let i = 0; i < 3; i++)
      legs.pad(
        0x516276,
        [x, 0.14 + i * 0.012, 0.17 - i * 0.016],
        [0.103, 0.009, 0.013],
        0.004,
      );
    legs.loft(
      uniform,
      [x, 0, 0],
      [
        [0.138, 0.091, 0.094],
        [0.173, 0.109, 0.115],
        [0.214, 0.101, 0.104],
        [0.321, 0.104, 0.113],
        [0.384, 0.112, 0.124, 0.014],
        [0.423, 0.11, 0.122],
        [0.579, 0.129, 0.145],
        [0.68, 0.13, 0.149],
        [0.725, 0.08, 0.12],
      ],
      [0, 0, s * 0.058],
    );
    legs.pad(ink, [s * 0.143, 0.368, 0.114], [0.151, 0.122, 0.043], 0.02);
    legs.pad(panel, [s * 0.234, 0.54, 0.01], [0.052, 0.153, 0.16], 0.016);
    legs.pad(ink, [s * 0.242, 0.591, 0.014], [0.05, 0.046, 0.163]);
    legs.cord(stitch, 0.0035, [
      [s * 0.244, 0.217, 0],
      [s * 0.233, 0.397, 0],
      [s * 0.245, 0.537, 0],
    ]);
  }
  legs.oval(uniform, [0, 0.651, 0], [0.248, 0.133, 0.164]);
  legs.loft(
    ink,
    [0, 0, 0],
    [
      [0.658, 0.242, 0.158],
      [0.673, 0.248, 0.17],
      [0.731, 0.247, 0.172],
    ],
  );
  legs.pad(stitch, [0, 0.69, 0.174], [0.092, 0.056, 0.017]);
  legs.pad(ink, [0, 0.69, 0.182], [0.065, 0.036, 0.008]);
  legs.finish();

  coat.loft(
    uniform,
    [0, 0, 0],
    [
      [0.697, 0.23, 0.156],
      [0.735, 0.256, 0.172],
      [0.793, 0.248, 0.171],
      [1.05, 0.264, 0.19],
      [1.151, 0.283, 0.169],
      [1.196, 0.264, 0.14],
      [1.253, 0.116, 0.111],
      [1.254, 0, 0],
    ],
  );
  coat.oval(skin, [0, 1.265, 0], [0.106, 0.14, 0.106]);
  coat.cord(ink, 0.012, [
    [0, 0.735, 0.171],
    [0, 1.033, 0.187],
    [0, 1.174, 0.16],
  ]);
  for (const s of [-1, 1]) {
    coat.pad(panel, [s * 0.074, 1.208, 0.126], [0.111, 0.09, 0.035], 0.014, [
      0.1,
      0,
      s * 0.59,
    ]);
    coat.cord(gold, 0.01, [
      [s * 0.015, 1.161, 0.17],
      [s * 0.08, 1.209, 0.144],
      [s * 0.115, 1.232, 0.122],
    ]);
    coat.pad(panel, [s * 0.128, 1.069, 0.156], [0.137, 0.114, 0.028], 0.013);
    coat.pad(ink, [s * 0.128, 1.109, 0.168], [0.142, 0.035, 0.024]);
    coat.pad(gold, [s * 0.128, 1.108, 0.182], [0.014, 0.012, 0.006]);
    coat.loft(
      uniform,
      [s * 0.302, 0.897, 0.062],
      [
        [0, 0.085, 0.11],
        [0.053, 0.096, 0.109],
        [0.145, 0.11, 0.128, -0.028],
        [0.22, 0.104, 0.111, -0.04],
        [0.278, 0.076, 0.084, -0.05],
        [0.295, 0, 0, -0.05],
      ],
      [0, 0, s * 0.203],
    );
    coat.loft(
      gold,
      [s * 0.302, 0.897, 0.062],
      [
        [0.04, 0.098, 0.116],
        [0.068, 0.101, 0.12, -0.004],
      ],
      [0, 0, s * 0.203],
    );
    coat.cord(skin, 0.073, [
      [s * 0.31, 0.954, 0.082],
      [s * 0.32, 0.89, 0.14],
      [s * 0.281, 0.922, 0.265],
      [s * 0.237, 0.933, 0.32],
    ]);
    coat.oval(skin, [s * 0.317, 0.901, 0.137], [0.075, 0.08, 0.084]);
  }
  coat.pad(ink, [0.116, 1.15, 0.164], [0.145, 0.044, 0.026]);
  coat.finish();

  board.pad(ink, [0, 0, 0], [0.422, 0.297, 0.04], 0.018);
  board.pad(stitch, [0, 0.143, 0.006], [0.112, 0.036, 0.044], 0.01);
  board.pad(rubber, [0, 0.148, 0.029], [0.067, 0.013, 0.009]);
  for (const s of [-1, 1]) {
    board.oval(skin, [s * 0.221, -0.016, -0.006], [0.061, 0.077, 0.057]);
    for (let i = 0; i < 3; i++)
      board.oval(
        skin,
        [s * (0.213 + 0.004 * i), -0.064 + i * 0.029, 0.025],
        [0.036, 0.017, 0.025],
      );
    board.oval(
      skin,
      [s * 0.211, 0.041, 0.031],
      [0.025, 0.043, 0.024],
      [0, 0, -s * 0.54],
    );
  }
  board.finish();

  face.oval(skin, [0, 0, 0], [0.262, 0.28, 0.246]);
  face.oval(hair, [0, 0.05, -0.06], [0.267, 0.239, 0.222]);
  face.oval(hair, [0, -0.144, 0.022], [0.232, 0.147, 0.218]);
  for (const s of [-1, 1]) {
    face.oval(skin, [s * 0.252, -0.029, 0], [0.052, 0.078, 0.055]);
    face.oval(0x984735, [s * 0.27, -0.028, 0.041], [0.023, 0.044, 0.012]);
    face.oval(
      hair,
      [s * 0.226, -0.018, 0.081],
      [0.033, 0.131, 0.066],
      [0, 0, -s * 0.123],
    );
    face.oval(
      hair,
      [s * 0.167, -0.127, 0.148],
      [0.056, 0.107, 0.055],
      [0, 0, -s * 0.477],
    );
    face.cord(hair, 0.014, [
      [s * 0.045, 0.067, 0.234],
      [s * 0.102, 0.083, 0.214],
      [s * 0.151, 0.069, 0.188],
    ]);
    const x = s * 0.097;
    gaze.oval(0xfff5e4, [x, 0, 0.224], [0.05, 0.056, 0.023], [0, s * 0.311, 0]);
    gaze.oval(0x432b1c, [x, -0.001, 0.239], [0.035, 0.046, 0.018]);
    gaze.oval(0x130f17, [x, -0.004, 0.244], [0.028, 0.035, 0.017]);
    gaze.oval(0xffffff, [x - 0.01, 0.016, 0.26], [0.01, 0.01, 0.005]);
    face.oval(
      hair,
      [s * 0.04, -0.093, 0.252],
      [0.058, 0.017, 0.013],
      [0, 0, -s * 0.261],
    );
  }
  face.oval(0xd6875d, [0, -0.046, 0.249], [0.047, 0.039, 0.045]);
  face.cord(0x582923, 0.016, [
    [-0.077, -0.116, 0.244],
    [0, -0.143, 0.248],
    [0.077, -0.116, 0.244],
  ]);
  face.cord(0xfff2e2, 0.008, [
    [-0.067, -0.114, 0.255],
    [0, -0.132, 0.26],
    [0.067, -0.114, 0.255],
  ]);

  face.loft(
    gold,
    [0, 0, 0],
    [
      [0.112, 0.272, 0.26],
      [0.139, 0.284, 0.272],
      [0.218, 0.27, 0.248],
      [0.284, 0.231, 0.207],
      [0.324, 0.151, 0.145],
      [0.343, 0, 0],
    ],
  );
  face.oval(ink, [0, 0.117, 0.202], [0.273, 0.019, 0.198], [0.098, 0, 0]);
  face.oval(gold, [0, 0.131, 0.2], [0.274, 0.02, 0.203], [0.098, 0, 0]);
  face.oval(ink, [0, 0.343, 0], [0.031, 0.016, 0.032]);
  face.pad(ink, [0, 0.198, 0.253], [0.236, 0.07, 0.028], 0.012);
  for (const s of [-1, 1])
    face.cord(0xcd7f12, 0.003, [
      [s * 0.194, 0.131, 0.192],
      [s * 0.182, 0.231, 0.178],
      [s * 0.119, 0.316, 0.106],
      [0, 0.344, 0],
    ]);
  face.finish();
  gaze.finish();
  decals(head, chest, tablet);

  return (time: number, help: boolean) => {
    const breath = Math.sin(time * 2.45);
    chest.position.y = 0.005 * breath;
    chest.rotation.z = 0.012 * Math.sin(time * 0.94);
    head.rotation.y = 0.069 * Math.sin(time * 0.83);
    head.rotation.x = (help ? -0.112 : -0.046) + 0.033 * Math.sin(time * 1.52);
    head.rotation.z = 0.025 * Math.sin(time * 0.77);
    tablet.rotation.x = -0.16 + 0.025 * breath;
    tablet.position.y = 0.945 + 0.004 * Math.sin(time * 1.43);
    const blink = Math.abs((time % 4.38) - 3.75);
    eyes.scale.y = 0.07 + 0.93 * T.MathUtils.smoothstep(blink, 0, 0.108);
  };
}
