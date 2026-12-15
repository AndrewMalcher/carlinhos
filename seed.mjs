import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const services = [
  ["Diagnóstico elétrico", 60, 100],
  ["Scanner automotivo", 30, 80],
  ["Teste de bateria", 15, 20],
  ["Troca de lâmpadas", 30, 40],
  ["Instalação de multimídia", 120, 200],
  ["Câmera de ré", 60, 120],
  ["Sensor de ré", 90, 150],
  ["Alarme", 120, 180],
  ["Som automotivo", 120, 200],
  ["Faróis auxiliares", 90, 150],
  ["Avaliação de alternador", 60, 80],
  ["Motor de partida", 60, 80],
  ["Não sei qual é o problema", 60, 100],
];
try {
  await db.$transaction(async (tx) => {
    await tx.config.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
    for (const [index, [name, duration, price]] of services.entries()) {
      const id = index + 1;
      await tx.service.upsert({
        where: { id },
        create: { id, name, duration, cents: price * 100 },
        update: {},
      });
    }
  });
} finally {
  await db.$disconnect();
}
