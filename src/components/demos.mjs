// The six existing navigation areas can contain different demonstrations.
export function serviceDemo(name = "") {
  const key = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (/alarme/.test(key)) return "alarm";
  if (/som|multimidia|audio|alto.falante/.test(key)) return "audio";
  if (/camera|sensor|traseira|porta.malas/.test(key)) return "rear";
  if (/porta|vidro|trava/.test(key)) return "side";
  if (/lampada|farol|farois|iluminacao|drl/.test(key)) return "front";
  if (/scanner|painel|interna/.test(key)) return "cabin";
  if (/bateria|alternador|motor|eletric/.test(key)) return "hood";
  return "help";
}

export function zone(name = "") {
  if (/multim[ií]dia/i.test(name)) return "cabin";
  const id = serviceDemo(name);
  return id === "audio" || id === "alarm" ? "side" : id;
}

// Yaw, point of interest in vehicle coordinates, desired horizontal span.
const views = {
  hood: [0.94, -1.42, 0.83, 0.26, 4.25],
  front: [1.14, -1.65, 0.52, 0, 5.05],
  cabin: [-0.57, -0.18, 0.83, 0.28, 2.5],
  side: [-0.53, 0, 0.72, 0.22, 5.35],
  rear: [-1.12, 1.71, 0.89, 0, 4.15],
  audio: [-0.75, -0.24, 0.79, 0.28, 2.4],
  alarm: [0.18, 0, 0.64, 0, 6.45],
  help: [0, 0, 0.97, 0, 3.7],
};
const ids = Object.keys(views);
const smooth = (x) => x * x * (3 - 2 * x);
const clamp = (x) => Math.max(0, Math.min(1, x));

const cruise = (2 * Math.PI) / 25;
export function createDemo(mechanic = { x: 3.12, z: 1.49 }) {
  let speed = cruise;
  const levels = {
    hood: 0,
    front: 0,
    cabin: 0,
    side: 0,
    rear: 0,
    audio: 0,
    alarm: 0,
    help: 0,
  };
  const state = {
    levels,
    active: "",
    busy: false,
    elapsed: 0,
    flash: 0,
    wave: 0,
    swing: 0,
    angle: 0.81,
    focus: 0,
    x: 0,
    y: 0,
    z: 0,
    span: 0,
    start(id = "") {
      if (id === state.active || (id && !ids.includes(id))) return;
      state.active = id;
      state.busy = true;
      if (id) state.elapsed = 0;
    },
    update(dt = 0, paused = false, reduced = false, drag = 0) {
      const id = state.active;
      const view = views[id];
      // Integrate the exponential speed change over the whole frame.
      // Never seek back to a pre-interaction or scroll-derived heading.
      const targetSpeed = paused || id || drag ? 0 : cruise;
      const decay = Math.exp(-dt * 8);
      if (reduced || drag) speed = targetSpeed;
      const travel =
        targetSpeed * dt + ((speed - targetSpeed) * (1 - decay)) / 8;
      speed = targetSpeed + (speed - targetSpeed) * decay;
      if (!view || id === "help") state.angle += travel + drag;
      if (!state.busy) return;
      const ease = reduced ? 1 : 1 - Math.exp(-dt * 5.6);
      const diff = view && id !== "help" ? view[0] - state.angle : 0;
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
      state.angle += turn * ease;
      let sum = 0,
        x = 0,
        y = 0,
        z = 0,
        span = 0;
      for (const key of ids) {
        const target = Number(key === id);
        const k = levels[key] + (target - levels[key]) * ease;
        const value = (levels[key] = Math.abs(k - target) < 0.001 ? target : k);
        const v = views[key];
        sum += value;
        x += value * v[1];
        y += value * v[2];
        z += value * v[3];
        span += value * v[4];
      }
      state.focus = Math.min(1, sum);
      if (sum) {
        const c = Math.cos(state.angle),
          s = Math.sin(state.angle);
        const help = levels.help;
        state.x = (x * c + z * s + help * mechanic.x) / sum;
        state.y = y / sum;
        state.z = (z * c - x * s + help * mechanic.z) / sum;
        state.span = span / sum;
      }
      state.busy = !!id || sum > 0 || Math.abs(turn) > 0.001;
      state.elapsed += dt;
      const t = state.elapsed;
      const pulse = t - 0.42;
      const flash =
        id !== "alarm"
          ? 0
          : reduced
            ? 1
            : clamp(Math.sin(Math.max(0, pulse) * 4 * Math.PI) * 2);
      state.flash +=
        (flash - state.flash) * (reduced ? 1 : 1 - Math.exp(-dt * 28));
      if (state.flash < 0.001) state.flash = 0;
      if (id === "help") {
        state.wave = reduced
          ? 1
          : smooth(clamp(t / 0.48)) * smooth(clamp((2.32 - t) / 0.53));
        state.swing = reduced ? 0 : Math.sin(t * 10);
      } else state.wave *= 1 - ease;
      if (!levels.help) state.wave = 0;
    },
  };
  return state;
}
