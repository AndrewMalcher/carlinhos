import { test } from "node:test";
import assert from "node:assert/strict";
import { createDemo, serviceDemo, zone } from "../src/components/demos.mjs";

const catalog = {
  hood: [
    "Diagnóstico elétrico",
    "Teste de bateria",
    "Avaliação de alternador",
    "Motor de partida",
  ],
  front: ["Troca de lâmpadas", "Faróis auxiliares"],
  cabin: ["Scanner automotivo"],
  side: ["Portas", "Vidros", "Travas"],
  rear: ["Câmera de ré", "Sensor de ré", "Porta-malas"],
  audio: ["Instalação de multimídia", "Som automotivo"],
  alarm: ["Alarme"],
  help: ["Não sei qual é o problema"],
};

test("serviços cadastrados e áreas de navegação", () => {
  for (const [id, names] of Object.entries(catalog))
    for (const name of names) assert.equal(serviceDemo(name), id, name);
  assert.equal(zone("Instalação de multimídia"), "cabin");
  assert.equal(zone("Som automotivo"), "side");
  assert.equal(zone("Alarme"), "side");
});

for (const id of Object.keys(catalog))
  test(id + " reverte e restaura a posição", () => {
    const d = createDemo();
    d.angle = 7.33;
    d.start(id);
    let peaks = 0,
      waving = false,
      lit = false;
    for (let i = 0; i < 180; i++) {
      d.update(1 / 60, true);
      if (d.flash > 0.5 && !lit) peaks++;
      lit = d.flash > 0.5;
      if (d.wave > 0.9) waving = true;
    }
    assert.equal(d.levels[id], 1);
    if (id === "alarm") assert.ok(peaks >= 5);
    else assert.equal(peaks, 0);
    assert.equal(waving, id === "help");
    assert.equal(d.wave, 0);
    const heading = d.angle;
    d.start();
    d.update(1 / 60, true);
    assert.ok(d.levels[id] > 0.8 && d.levels[id] < 1);
    for (let i = 0; i < 120; i++) d.update(1 / 60, true);
    assert.ok(Math.abs(d.angle - heading) < 1e-6);
    assert.equal(d.focus, 0);
    assert.equal(d.busy, false);
    assert.equal(d.flash, 0);
  });

test("alarme continua piscando até outro serviço assumir", () => {
  const demo = createDemo();
  demo.start("alarm");
  for (let second = 0; second < 30; second++) {
    let bright = false,
      dark = false;
    for (let frame = 0; frame < 60; frame++) {
      demo.update(1 / 60);
      bright ||= demo.flash > 0.9;
      dark ||= demo.flash < 0.1;
    }
    assert.ok(bright && dark);
    demo.start("alarm");
  }
  demo.start("audio");
  for (let i = 0; i < 90; i++) demo.update(1 / 60);
  assert.equal(demo.flash, 0);
  assert.equal(demo.levels.audio, 1);
});

test("trocas rápidas não acumulam demonstrações", () => {
  const d = createDemo();
  for (const id of [
    ...Object.keys(catalog),
    "rear",
    "hood",
    "side",
    "help",
    "alarm",
    "audio",
  ]) {
    const previous = d.angle;
    d.start(id);
    d.update(1 / 60);
    assert.ok(Math.abs(d.angle - previous) < 0.3);
    assert.ok(Object.values(d.levels).reduce((a, b) => a + b) <= 1.001);
    assert.equal(d.active, id);
  }
  for (let i = 0; i < 60; i++) d.update(1 / 30);
  assert.equal(d.levels.audio, 1);
  assert.equal(
    Object.values(d.levels).reduce((a, b) => a + b),
    1,
  );
  d.start();
  d.update(0.01, true, true);
  assert.equal(d.focus, 0);
});

test("plataforma completa uma volta em 25 segundos em diferentes taxas de quadros", () => {
  for (const fps of [10, 24, 30, 60, 90, 120, 144]) {
    const d = createDemo();
    const start = d.angle;
    for (let i = 0; i < fps * 25; i++) d.update(1 / fps);
    assert.ok(Math.abs(d.angle - start - Math.PI * 2) < 1e-9);
  }
});

test("retoma do ângulo da demonstração e do arraste sem rebobinar", () => {
  const d = createDemo();
  d.start("rear");
  for (let i = 0; i < 100; i++) d.update(1 / 60);
  const rear = d.angle;
  d.start();
  d.update(1 / 60);
  assert.ok(d.angle >= rear && d.angle - rear < 0.001);
  d.update(0, true, false, 1);
  const manual = d.angle;
  assert.ok(Math.abs(manual - rear - 1) < 0.001);
  for (let i = 0; i < 100; i++) d.update(1 / 60, true);
  assert.equal(d.angle, manual);
  d.update(1 / 60);
  assert.ok(d.angle > manual && d.angle - manual < 0.001);
});

test("movimento reduzido preserva a interação manual sem giro automático", () => {
  const d = createDemo();
  const start = d.angle;
  for (let i = 0; i < 180; i++) d.update(1 / 60, true, true);
  assert.equal(d.angle, start);
  d.update(1 / 60, true, true, -0.5);
  assert.equal(d.angle, start - 0.5);
});
