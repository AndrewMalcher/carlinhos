export const now = () => new Date(Date.now() - 14400000).toISOString();
export const today = () => now().slice(0, 10);
export const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export const money = (c) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const fmt = (d) => d.split("-").reverse().join("/");
export const valid = (d) =>
  /^20\d\d-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().startsWith(d);
export const weekday = (d) => "w" + new Date(d).getUTCDay();
export const defaults = (k) =>
  k === "w0" ? "" : k === "w6" ? "08:00-12:00" : "08:00-12:00,13:00-18:00";
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export function parse(s) {
  if (!s) return [];
  let last = 0;
  return s.split(",").map((r) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(r))
      throw Error("Formato");
    const [a, b] = r.split("-").map(minutes);
    if (a >= b || a < last) throw Error("Intervalo");
    last = b;
    return [a, b];
  });
}
export function slots(day, duration, hours, jobs) {
  const result = [];
  for (const [a, b] of parse(hours))
    for (let t = a; t + duration <= b; t += 15)
      if (
        day + "T" + clock(t) > now() &&
        !jobs.some((j) => t < j.start + j.duration && j.start < t + duration)
      )
        result.push(t);
  return result;
}
export async function schedule(tx, day) {
  const week = weekday(day);
  const rows = await tx.hours.findMany({ where: { key: { in: [day, week] } } });
  const base = rows.find((r) => r.key === week)?.ranges ?? defaults(week);
  const custom = rows.find((r) => r.key === day)?.ranges;
  const jobs = await tx.booking.findMany({
    where: { day },
    orderBy: { start: "asc" },
  });
  return { jobs, base, custom, hours: custom ?? base };
}
// A atualização mantém o bloqueio da linha até o commit. A agenda é relida depois do bloqueio.
export function locked(db, work) {
  return db.$transaction(
    async (tx) => {
      await tx.config.update({
        where: { id: 1 },
        data: { revision: { increment: 1 } },
      });
      return work(tx);
    },
    { isolationLevel: "ReadCommitted" },
  );
}
export function reserve(db, id, expected, data) {
  return locked(db, async (tx) => {
    const s = await tx.service.findUnique({ where: { id } });
    if (
      !s?.active ||
      s.cents !== expected.cents ||
      s.duration !== expected.duration
    )
      return null;
    const { hours, jobs } = await schedule(tx, data.day);
    if (!slots(data.day, s.duration, hours, jobs).includes(data.start))
      return null;
    return tx.booking.create({
      data: { ...data, service: s.name, cents: s.cents, duration: s.duration },
    });
  });
}
