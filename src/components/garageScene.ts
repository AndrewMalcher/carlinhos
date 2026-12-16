import { frameStory, ramp, type Reception } from "./story";
import * as T from "three";
import { buildGarage } from "./garageModel";

const points = {
  hood: [-1.68, 0.77, 0.46, 0.74],
  front: [-2.23, 0.629, 0.62, 1.05],
  cabin: [-0.32, 1.12, 0.62, 0.37],
  side: [0.6, 0.74, 0.9, 0.04],
  rear: [2.256, 0.72, 0.51, -0.97],
  help: [0, 0.945, 0.371, 0],
};
export type Area = keyof typeof points;
export function startGarage(
  stage: HTMLElement,
  select: (area: Area | null) => void,
  fail: () => void,
  onVisit: (open: boolean) => void,
  onFirstFrame?: () => void,
) {
  const canvas = stage.querySelector("canvas")!;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.45, 78);
  scene.background = new T.Color(0x11151e);
  const fog = new T.Fog(0x080b11, 1, 10);
  scene.fog = fog;
  const indicator = new T.Vector3();
  const { car, hood, tech, lamps, tail, sign, pad, animateMascot, shelves } =
    buildGarage(scene, stage.clientWidth <= 800);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ray = new T.Raycaster();
  const line = stage.querySelector("line")!,
    dot = stage.querySelector("circle")!;
  const intro = stage.querySelector<HTMLElement>(".garage-intro")!;
  const controls = stage.querySelector<HTMLElement>(".garage-controls")!;
  let selected: Area | null = null,
    paused = reduced.matches,
    angle = 0.81,
    progress = 0,
    visible = true,
    last = 0,
    frame = 0;
  const anchor = stage.parentElement!.querySelector<HTMLElement>("#garagem")!;
  const track = stage.parentElement!;
  const reception = stage.querySelector<HTMLElement>(".reception")!;
  const finish = track.querySelector<HTMLElement>("#atendimento")!;
  let story = -1,
    visiting = false;
  let response: Reception = { mood: "idle", label: "Boas-vindas", step: 0 };
  let w = 1,
    h = 1;
  let dirty = true,
    settle = 0;
  function resize() {
    dirty = true;
    w = stage.clientWidth;
    h = stage.clientHeight;
    renderer.setSize(w, h, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  intersection.observe(stage);
  const interactive = [car, tech, ...shelves.targets];
  let demo: string | null = null,
    highlight: string | null = null;
  let reset = 0;
  function activate(id: string | null) {
    window.clearTimeout(reset);
    demo = id;
    shelves.activate(id ?? highlight);
    settle = performance.now() + 1500;
    if (id) reset = window.setTimeout(() => activate(null), 4300);
  }
  function hit(e: MouseEvent) {
    if (progress < 0.96 || story > 0.4) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / w - 1,
        1 - (2 * (e.clientY - rect.top)) / h,
      ),
      camera,
    );
    const obj = ray.intersectObjects(interactive)[0]?.object;
    if (obj?.userData.demo) {
      canvas.style.cursor = "pointer";
      activate(obj.userData.demo);
      return;
    }
    if (demo) activate(null);
    let part = obj;
    while (part && part !== tech && part !== car && part.parent)
      part = part.parent;
    const area = part === tech ? "help" : obj?.userData.area;
    canvas.style.cursor = area ? "pointer" : "default";
    if (area) select(area);
    else if (e.type === "click") select(null);
  }
  let timer = 0;
  function cancelHover() {
    window.clearTimeout(timer);
  }
  function hover(e: PointerEvent) {
    cancelHover();
    if (e.pointerType === "mouse") timer = window.setTimeout(() => hit(e), 120);
  }
  function leave(e: PointerEvent) {
    cancelHover();
    if (e.pointerType === "mouse" && demo) activate(null);
  }
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointermove", hover);
  canvas.addEventListener("click", hit);
  canvas.addEventListener("webglcontextlost", fail);
  const mix = (a: number, b: number) => T.MathUtils.lerp(a, b, progress);
  function animate(now: number) {
    frame = requestAnimationFrame(animate);
    if (!visible && !onFirstFrame) return;

    const offset = -track.getBoundingClientRect().top;
    const raw = T.MathUtils.clamp(
      (offset - anchor.offsetTop) /
        Math.max(1, finish.offsetTop - anchor.offsetTop),
      0,
      1,
    );
    const phase = reduced.matches ? Number(raw >= 0.9) : raw;
    if (phase !== story) {
      dirty = true;
      story = phase;
      const accent =
        story > 0.2 && story < 0.4
          ? story < 0.3
            ? "headlights"
            : "screen"
          : null;
      if (highlight !== accent) {
        highlight = accent;
        if (!demo) shelves.activate(highlight);
        settle = now + 1250;
      }
      if (story > 0.4 && demo) activate(null);
    }
    const p = T.MathUtils.clamp(offset / Math.max(1, anchor.offsetTop), 0, 1);
    const next = reduced.matches ? Number(p > 0.5) : p * p * (3 - 2 * p);
    if (
      !dirty &&
      next === progress &&
      now > settle &&
      !demo &&
      (progress < 0.96 ||
        (story < 0.4 && paused && !highlight) ||
        ((selected || story >= 0.4) && now - last < 32) ||
        (reduced.matches && story === 1))
    )
      return;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    const updateView = dirty || progress !== next;
    progress = next;
    dirty = false;
    if (updateView) {
      intro.style.opacity = String(Math.max(0, 1 - progress * 2.4));
      intro.inert = progress > 0.42;
      controls.style.opacity = String(
        Math.max(0, progress * 5 - 4) * (1 - ramp(story, 0.34, 0.44)),
      );
      controls.inert = progress < 0.96 || story > 0.4;
      if (story > 0.4 && selected) select(null);
      const open = story >= 0.92;
      reception.style.opacity = String(ramp(story, 0.88, 0.98));
      reception.inert = !open;
      if (open !== visiting) {
        visiting = open;
        onVisit(open);
      }
      if (progress < 0.5 && selected) select(null);
      const mobile = w <= 800;
      const span = mix(
        mobile ? 5.9 : Math.max(6, (w / h) * 3.75),
        Math.max(8.05, (w / h) * 6.15),
      );
      const distance = (span * h) / w / (2 * Math.tan(Math.PI / 10));
      camera.aspect = w / h;
      const tilt = mix(0.193, 0.353);
      camera.position.set(
        0,
        0.79 + distance * Math.sin(tilt),
        distance * Math.cos(tilt),
      );
      camera.lookAt(0, 0.79, 0);
      camera.setViewOffset(
        w,
        h,
        w * mix(mobile ? 0 : -0.264, 0.062),
        h * mix(mobile ? -0.236 : -0.023, 0.018),
        w,
        h,
      );
      frameStory(camera, w, h, story);
      fog.near = camera.position.z + 1;
      fog.far = fog.near + 10;
      tech.position.x = mix(5.7, 3.12);
      tech.position.z = 1.49;
      pad.position.copy(tech.position);
      const spacing = T.MathUtils.smoothstep(span, 8.05, 10.6);
      shelves.left.position.x = -3.09 - 0.89 * spacing;
      shelves.right.position.x = 3.64 + 0.34 * spacing;
      sign.position.y = mobile ? 1.72 : 1.51;
      if (progress < 0.96 && demo) activate(null);
    }
    const ease = reduced.matches ? 1 : 1 - Math.exp(-dt * 6);
    if (progress < 0.96) angle = mix(0.81, 0.57);
    else if (selected && selected !== "help") {
      const diff = points[selected][3] - angle;
      angle += Math.atan2(Math.sin(diff), Math.cos(diff)) * ease;
    } else if (!paused && !selected && story < 0.55) angle += dt * 0.26;
    car.rotation.y = angle;
    hood.rotation.z = T.MathUtils.lerp(
      hood.rotation.z,
      selected === "hood" ? -0.99 : 0,
      ease,
    );
    tech.rotation.y =
      selected === "help" ? -0.08 : -0.32 + 0.23 * ramp(story, 0.4, 0.55);
    lamps.intensity = selected === "front" ? 5 : 0;
    tail.intensity = selected === "rear" ? 4 : 0;
    animateMascot(
      reduced.matches ? 0 : now * 0.001,
      selected === "help",
      story,
      response,
    );
    shelves.update(now * 0.001, dt);
    renderer.render(scene, camera);
    if (onFirstFrame) {
      onFirstFrame();
      onFirstFrame = undefined;
    }
    if (selected) {
      const [x, y, z] = points[selected];
      const pos = (selected === "help" ? tech : car)
        .localToWorld(indicator.set(x, y, z))
        .project(camera);
      const px = String(((pos.x + 1) * w) / 2),
        py = String(((1 - pos.y) * h) / 2);
      line.setAttribute("x2", px);
      line.setAttribute("y2", py);
      dot.setAttribute("cx", px);
      dot.setAttribute("cy", py);
    }
  }
  frame = requestAnimationFrame(animate);
  return {
    respond(data: Reception) {
      response = data;
      dirty = true;
      settle = performance.now() + 600;
    },
    choose(area: Area | null) {
      if (demo) activate(null);
      selected = area;
      settle = performance.now() + 1700;
      dirty = true;
    },
    pause(value: boolean) {
      paused = value;
    },
    dispose() {
      cancelAnimationFrame(frame);
      cancelHover();
      window.clearTimeout(reset);
      canvas.removeEventListener("pointerleave", leave);
      reception.inert = true;
      intro.inert = false;
      intro.style.opacity = "";
      observer.disconnect();
      intersection.disconnect();
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("click", hit);
      canvas.removeEventListener("webglcontextlost", fail);
      const materials = new Set<T.Material>();
      const textures = new Set<T.Texture>();
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material))
            obj.material.forEach((m) => materials.add(m));
          else materials.add(obj.material);
          if (obj instanceof T.InstancedMesh) obj.dispose();
        }
      });
      for (const material of materials) {
        for (const value of Object.values(material))
          if (value instanceof T.Texture) textures.add(value);
        material.dispose();
      }
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
    },
  };
}
