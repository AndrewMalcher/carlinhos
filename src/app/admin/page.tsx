import { admin } from "../../lib/auth";
import { db } from "../../lib/db";
import {
  valid,
  today,
  schedule,
  clock,
  money,
  fmt,
} from "../../lib/agenda.mjs";
import { login, logout, update } from "../actions";
import DatePicker from "../../components/DatePicker";
import type { Booking, Service } from "@prisma/client";
export default async function Panel({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const q = await searchParams;
  if (!(await admin()))
    return (
      <article className="max-w-md mx-auto">
        <h2>Área da oficina</h2>
        <form action={login}>
          <label>
            Senha do administrador
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          {q.erro && <p>Confira sua senha.</p>}
          <button>Entrar</button>
        </form>
      </article>
    );
  const day = valid(q.day) ? q.day : today();
  const { jobs, base, custom, hours } = await schedule(db, day);
  const services = await db.service.findMany({ orderBy: { id: "asc" } });
  const hidden = (action: string) => (
    <>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="day" value={day} />
    </>
  );
  const editor = (x?: Service) => (
    <details key={x?.id ?? "new"}>
      <summary>
        {x ? x.name + (x.active ? "" : " (inativo)") : "+ Novo serviço"}
      </summary>
      <form action={update}>
        {hidden("service")}
        <input type="hidden" name="id" value={x?.id ?? ""} />
        <label>
          Serviço
          <input name="name" defaultValue={x?.name} required maxLength={90} />
        </label>
        <label>
          Valor em reais
          <input
            name="price"
            type="number"
            min="0"
            step=".01"
            required
            defaultValue={x ? x.cents / 100 : 0}
          />
        </label>
        <label>
          Minutos
          <input
            name="duration"
            type="number"
            min="1"
            max="720"
            defaultValue={x?.duration || 30}
            required
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="active"
            defaultChecked={x?.active ?? true}
          />{" "}
          Ativo
        </label>
        <button>Salvar serviço</button>
      </form>
    </details>
  );
  return (
    <>
      <div className="flex justify-between">
        <h1>Agenda da oficina</h1>
        <form action={logout}>
          <button>Sair</button>
        </form>
      </div>
      {q.erro && (
        <p role="alert">
          Confira o formato dos horários, o preço e se o nome do serviço já
          existe.
        </p>
      )}
      {q.saved && <p>Alteração salva.</p>}
      <DatePicker day={day} />
      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <h2>
            {fmt(day)} · {jobs.length} reservas
          </h2>
          <p>
            Previsto{" "}
            {money(jobs.reduce((v: number, b: Booking) => v + b.cents, 0))}
          </p>
          {jobs.map((b: Booking) => (
            <article key={b.id}>
              <div className="tag">
                {clock(b.start)} – {clock(b.start + b.duration)}
              </div>
              <h2>{b.customer}</h2>
              <a className="underline" href={"https://wa.me/55" + b.phone}>
                WhatsApp · {b.phone}
              </a>
              <p>
                {b.car} · {b.year} {b.plate}
                <br />
                {b.service} · {money(b.cents)}
                <br />
                {b.notes}
              </p>
              <details>
                <summary>Cancelar reserva</summary>
                <form action={update}>
                  {hidden("cancel")}
                  <input type="hidden" name="id" value={b.id} />
                  <p>Os dados desta reserva serão apagados.</p>
                  <button>Confirmar cancelamento</button>
                </form>
              </details>
            </article>
          ))}
          <a href="/agendar" className="btn">
            + Fazer agendamento
          </a>
        </div>
        <div>
          <article>
            <h2>Disponibilidade</h2>
            <p>
              {custom === undefined ? "Rotina semanal" : "Horário especial"} ·{" "}
              {hours || "Fechado"}
            </p>
            <small>
              Exemplo 08:00-12:00,13:00-18:00. Deixe vazio para fechar. As
              reservas existentes serão mantidas.
            </small>
            {["day", "week"].map((scope) => (
              <form key={scope + day + hours + base} action={update}>
                {hidden("hours")}
                <input type="hidden" name="scope" value={scope} />
                <label>
                  {scope === "day"
                    ? "Exceção para " + fmt(day)
                    : "Rotina semanal de " +
                      new Date(day).toLocaleDateString("pt-BR", {
                        weekday: "long",
                        timeZone: "UTC",
                      })}
                  <input
                    name="ranges"
                    defaultValue={scope === "day" ? hours : base}
                  />
                </label>
                <button>
                  {scope === "day" ? "Salvar exceção" : "Salvar rotina"}
                </button>
              </form>
            ))}
            {custom !== undefined && (
              <form className="mt-3" action={update}>
                {hidden("reset")}
                <button>Remover exceção</button>
              </form>
            )}
          </article>
          <h2>Serviços e preços</h2>
          {editor()}
          {services.map((s) => editor(s))}
        </div>
      </div>
    </>
  );
}
