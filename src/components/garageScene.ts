import { frameStory, ramp, type Reception } from "./story";
import * as T from "three";
import { createDemo } from "./demos.mjs";
import { demoControls } from "./demoControls";
import { buildGarage } from "./garageModel";

const points = {
  hood: [-1.68, 0.77, 0.46],
  front: [-2.23, 0.629, 0.62],
  cabin: [-0.32, 1.12, 0.62],
  side: [0.6, 0.74, 0.9],
  rear: [2.256, 0.72, 0.51],
  help: [0, 0.945, 0.371],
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
  const { car, animateCar, tech, sign, pad, animateMascot, shelves } =
    buildGarage(scene, stage.clientWidth <= 800);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia(
    "(max-width: 599px), (max-width: 800px) and (min-height: 761px)",
  );
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const line = stage.querySelector("line")!,
    dot = stage.querySelector("circle")!;
  const intro = stage.querySelector<HTMLElement>(".garage-intro")!;
  const controls = stage.querySelector<HTMLElement>(".garage-controls")!;
  let selected: Area | null = null,
    paused = reduced.matches,
    revealed = false,
    progress = 0,
    visible = true,
    elapsed = 0,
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
  const motion = createDemo(tech.position);
  let floating = false,
    hideTimer = 0;
  function syncLoop() {
    if (document.hidden || (!visible && !floating && !onFirstFrame)) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    } else if (!frame && (revealed || onFirstFrame || dirty)) {
      frame = requestAnimationFrame(animate);
    }
  }
  document.addEventListener("visibilitychange", syncLoop);
  function resize() {
    dirty = true;
    w = floating ? canvas.clientWidth : stage.clientWidth;
    h = floating ? canvas.clientHeight : stage.clientHeight;
    renderer.setSize(w, h, false);
    syncLoop();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncLoop();
  });
  intersection.observe(stage);
  const previews = demoControls(stage, (id, position) => {
    cancelHover();
    if (demo) activate(null);
    motion.start(id);
    shelves.activate(id ? null : highlight);
    dirty = true;
    settle = performance.now() + 1600;
    if (position) {
      window.clearTimeout(hideTimer);
      canvas.dataset.floating = position;
      delete canvas.dataset.leaving;
      if (!floating) {
        floating = true;
        resize();
      }
    } else if (floating && !canvas.hasAttribute("data-leaving")) {
      canvas.dataset.leaving = "";
      hideTimer = window.setTimeout(() => {
        delete canvas.dataset.floating;
        delete canvas.dataset.leaving;
        floating = false;
        resize();
      }, 240);
    }
  });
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
  function pick(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      pointer.set(
        (2 * (e.clientX - rect.left)) / w - 1,
        1 - (2 * (e.clientY - rect.top)) / h,
      ),
      camera,
    );
    return ray.intersectObjects(interactive)[0]?.object;
  }
  function hit(e: MouseEvent) {
    if (!revealed || story > 0.4 || floating || (e.type === "click" && dragged))
      return;
    const obj = pick(e);
    if (obj?.userData.demo) {
      if (motion.active) previews.play();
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
    if (area) {
      const touch = e instanceof PointerEvent && e.pointerType !== "mouse";
      const next =
        touch &&
        e.type === "click" &&
        area === selected &&
        motion.active === area
          ? null
          : area;
      previews.play(next ?? "");
      select(next);
    } else {
      if (motion.active) previews.release();
      if (e.type === "click") select(null);
    }
  }
  let timer = 0;
  function cancelHover() {
    window.clearTimeout(timer);
  }
  let pointerId = -1,
    startX = 0,
    startY = 0,
    dragged = false,
    drag = 0;
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    cancelHover();
    dragged = false;
    if (!revealed || story > 0.4 || floating) return;
    let part = pick(e);
    while (part && part !== car && part.parent) part = part.parent;
    if (part !== car) return;
    pointerId = e.pointerId;
    canvas.setPointerCapture(pointerId);
    startX = e.clientX;
    startY = e.clientY;
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;
    cancelHover();
    startX = e.clientX;
    startY = e.clientY;
    pointerId = -1;
    canvas.style.cursor = "default";
    dirty = true;
  }
  function hover(e: PointerEvent) {
    cancelHover();
    if (pointerId === e.pointerId) {
      const dx = e.clientX - startX;
      if (!dragged) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - startY))
          return;
        dragged = true;
        canvas.style.cursor = "grabbing";
        previews.play();
        select(null);
      }
      drag += (dx * Math.PI * 2) / w;
      startX = e.clientX;
      dirty = true;
      return;
    }
    // Capture release can generate a final move over the rotating body.
    if (dragged && Math.hypot(e.clientX - startX, e.clientY - startY) < 10)
      return;
    if (e.pointerType === "mouse" && !e.buttons)
      timer = window.setTimeout(() => hit(e), 120);
  }
  function leave(e: PointerEvent) {
    cancelHover();
    if (canvas.hasPointerCapture(e.pointerId)) return;
    if (e.pointerId === pointerId) up(e);
    if (e.pointerType === "mouse") {
      if (demo) activate(null);
      if (motion.active) previews.release();
    }
  }
  function closeOffer(e: KeyboardEvent) {
    if (e.key === "Escape" && selected) select(null);
  }
  document.addEventListener("keydown", closeOffer);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointermove", hover);
  canvas.addEventListener("click", hit);
  canvas.addEventListener("webglcontextlost", fail);
  const mix = (a: number, b: number) => T.MathUtils.lerp(a, b, progress);
  function animate(now: number) {
    frame = 0;
    if (revealed) syncLoop();
    if (document.hidden || (!visible && !floating && !onFirstFrame)) return;
    if (!dirty && motion.busy && now - last < 1000 / 60 - 1) return;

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
        if (!demo && !motion.active) shelves.activate(highlight);
        settle = now + 1250;
      }
      if (story > 0.4 && demo) activate(null);
    }
    const p = T.MathUtils.clamp(offset / Math.max(1, anchor.offsetTop), 0, 1);
    const next = reduced.matches ? Number(p > 0.5) : p * p * (3 - 2 * p);
    if (
      !dirty &&
      (!motion.busy || (reduced.matches && motion.active)) &&
      next === progress &&
      now > settle &&
      !demo &&
      ((reduced.matches && paused && !highlight) ||
        (story >= 0.4 && now - last < 32))
    )
      return;
    const dt = last && revealed ? Math.min(0.15, (now - last) / 1000) : 0;
    last = now;
    if (!reduced.matches) elapsed += dt;
    const updateView = dirty || progress !== next;
    const returning = progress >= 0.96 && next < 0.96;
    progress = next;
    dirty = false;
    if (updateView) {
      controls.style.opacity = String(1 - ramp(story, 0.34, 0.44));
      controls.inert = story > 0.4;
      controls.classList.toggle("opening", progress < 0.96);
      // Move around the rim, keeping the mechanic on his own platform.
      tech.position.z = mix(-1.75, 1.49);
      const radius = mix(3.16, Math.hypot(3.12, 1.49));
      tech.position.x = Math.sqrt(radius * radius - tech.position.z ** 2);
      pad.position.copy(tech.position);
      if ((returning || story > 0.4) && selected) select(null);
      const open = story >= 0.92;
      reception.style.opacity = String(ramp(story, 0.88, 0.98));
      reception.inert = !open;
      if (open !== visiting) {
        visiting = open;
        onVisit(open);
      }
      if (!floating && (returning || story > 0.4) && motion.active)
        previews.play();
    }
    const moving = motion.busy;
    motion.update(
      dt,
      paused || !!demo || pointerId !== -1,
      reduced.matches,
      drag,
    );
    drag = 0;
    car.rotation.y = motion.angle;
    if (updateView || moving) {
      const fade = selected ? 1 : motion.focus;
      intro.style.opacity = String(
        Math.max(0, 1 - progress * 2.4) * (1 - fade),
      );
      intro.inert = progress > 0.42 || fade > 0.5;
      const mobile = stacked.matches;
      const span = mix(
        mobile ? Math.max(7.2, (w / h) * 9.7) : Math.max(8.65, (w / h) * 3.95),
        Math.max(8.05, (w / h) * 6.15),
      );
      const distance = (span * h) / w / (2 * Math.tan(Math.PI / 10));
      camera.aspect = w / h;
      camera.zoom = 1;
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
        w * mix(mobile ? 0.04 : -0.16, 0.062),
        h * mix(mobile ? -0.17 : h <= 680 ? 0.055 : -0.023, 0.018),
        w,
        h,
      );
      frameStory(camera, w, h, floating ? 0 : story, motion, span);
      fog.near = camera.position.z + 1;
      fog.far = fog.near + 10;
      const spacing = T.MathUtils.smoothstep(span, 8.05, 10.6);
      shelves.left.position.x = -3.09 - 0.89 * spacing;
      shelves.right.position.x = 3.64 + 0.34 * spacing;
      sign.position.y = w <= 800 ? 1.72 : 1.51;
    }
    const time = elapsed;
    if (moving || updateView) animateCar(motion, time);
    const phaseTime = floating ? 0 : story;
    tech.rotation.y =
      -0.32 + 0.23 * ramp(phaseTime, 0.4, 0.55) + 0.24 * motion.levels.help;
    animateMascot(time, motion.wave, motion.swing, phaseTime, response);
    shelves.update(time, dt);
    renderer.render(scene, camera);
    if (onFirstFrame) {
      onFirstFrame();
      onFirstFrame = undefined;
    }
    if (selected) {
      const current = motion.active;
      const related =
        !current ||
        selected === current ||
        (current === "audio" &&
          (selected === "cabin" || selected === "side")) ||
        (current === "alarm" && selected === "side");
      const display = related ? "" : "none";
      if (line.style.display !== display)
        line.style.display = dot.style.display = display;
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
  return {
    reveal() {
      revealed = true;
      last = 0;
      dirty = true;
      syncLoop();
    },
    respond(data: Reception) {
      response = data;
      dirty = true;
      settle = performance.now() + 600;
    },
    choose(area: Area | null) {
      if (demo) activate(null);
      selected = area;
      if (!floating && (area ?? "") !== motion.active)
        previews.play(area ?? "");
      settle = performance.now() + 1700;
      dirty = true;
    },
    pause(value: boolean) {
      paused = value;
      dirty = true;
      settle = performance.now() + 1200;
    },
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", syncLoop);
      document.removeEventListener("keydown", closeOffer);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      previews.dispose();
      window.clearTimeout(hideTimer);
      delete canvas.dataset.floating;
      delete canvas.dataset.leaving;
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
