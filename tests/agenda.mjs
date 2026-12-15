import test from "node:test";
import assert from "node:assert/strict";
import { valid, parse, slots, defaults } from "../src/lib/agenda.mjs";
const date = "2099-01-05";
test("bloqueia sobreposição e permite encostar nos limites", () =>
  assert.deepEqual(
    slots(date, 60, "08:00-12:00", [{ start: 540, duration: 120 }]),
    [480, 660],
  ));
test("não atravessa almoço nem fechamento", () =>
  assert.deepEqual(slots(date, 60, "11:00-12:00,13:00-14:00", []), [660, 780]));
test("dia fechado", () =>
  assert.deepEqual(slots(date, 30, defaults("w0"), []), []));
test("recusa intervalos inválidos", () => {
  for (const s of ["08:00-10:00,09:00-11:00", "12:00-11:00", "28:00-29:00"])
    assert.throws(() => parse(s));
});
test("data inválida e horário passado", () => {
  assert.equal(valid("2026-02-30"), false);
  assert.deepEqual(slots("2001-01-01", 30, "08:00-18:00", []), []);
});
