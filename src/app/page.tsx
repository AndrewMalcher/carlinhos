import { db } from "../lib/db";
import { money } from "../lib/agenda.mjs";
export const dynamic = "force-dynamic";
export default async function Home() {
  const list = await db.service.findMany({
    where: { active: true },
    orderBy: { id: "asc" },
  });
  return (
    <>
      <section className="hero">
        <div className="text-yellow-400 tracking-widest text-xs font-bold mb-5">
          MANAUS / AM
        </div>
        <h1>
          Elétrica automotiva
          <br /> <span className="text-yellow-400">e acessórios.</span>
        </h1>
        <p>
          Escolha o serviço e reserve seu horário com o Carlinhos.
          <br />
          Confirmação imediata, sem criar conta.
        </p>
        <a className="btn" href="/agendar">
          Agendar atendimento →
        </a>
      </section>
      <h2>Serviços da oficina</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((s) => (
          <a className="card" key={s.id} href={"/agendar?id=" + s.id}>
            <small className="tag">{s.duration} min</small>
            <b>{s.name}</b>
            <div className="flex justify-between mt-4">
              {money(s.cents)}
              <span>↗</span>
            </div>
          </a>
        ))}
      </div>
    </>
  );
}
