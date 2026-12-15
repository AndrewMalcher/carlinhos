import { db } from "../../lib/db";
import {
  today,
  clock,
  valid,
  fmt,
  money,
  slots,
  schedule,
} from "../../lib/agenda.mjs";
import { book } from "../actions";
import DatePicker from "../../components/DatePicker";
import ServiceList from "../../components/ServiceList";
import BookingSubmit from "../../components/BookingSubmit";
import { Check, CircleCheck } from "lucide-react";

function Progress({ step }: { step: number }) {
  return (
    <ol className="progress" aria-label="Etapas do agendamento">
      {["Serviço", "Horário", "Dados"].map((label, index) => (
        <li
          key={label}
          aria-current={step === index + 1 ? "step" : undefined}
          className={index < step ? "reached" : ""}
        >
          <span>
            {index + 1 < step ? (
              <Check size={15} aria-label="Concluído" />
            ) : (
              index + 1
            )}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}

export default async function Booking({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const q = await searchParams;
  if (q.ok && typeof q.ok === "string") {
    const b = await db.booking.findUnique({
      where: { id: q.ok },
      select: { service: true, day: true, start: true, cents: true },
    });
    if (b)
      return (
        <article className="booking-success">
          <CircleCheck size={56} aria-hidden="true" />
          <div className="tag">Reserva registrada</div>
          <h1>Horário confirmado</h1>
          <h2>{b.service}</h2>
          <p>
            {fmt(b.day)} às {clock(b.start)} · {money(b.cents)}
          </p>
          <p>Guarde este link para consultar sua reserva.</p>
          <a className="btn" href="/">
            Início
          </a>
        </article>
      );
  }
  const list = await db.service.findMany({
    where: { active: true },
    orderBy: { id: "asc" },
  });
  const s = list.find((x) => String(x.id) === q.id);
  if (!s)
    return (
      <>
        <Progress step={1} />
        {q.erro && (
          <p role="alert">Confira seus dados, incluindo WhatsApp com DDD.</p>
        )}
        {q.ok && <p role="alert">Reserva não encontrada ou cancelada.</p>}
        <ServiceList services={list} booking />
      </>
    );
  const day = valid(q.day) && q.day >= today() ? q.day : today();
  const { jobs, hours } = await schedule(db, day);
  const times = slots(day, s.duration, hours, jobs);
  const start = Number(q.start);
  const base = "?id=" + s.id + "&day=" + day;
  const summary = (
    <article>
      <h2>{s.name}</h2>
      {money(s.cents)} · {s.duration} min
    </article>
  );
  if (!times.includes(start))
    return (
      <>
        <Progress step={2} />
        <h1>Escolha o horário</h1>
        {summary}
        {(q.erro || q.start) && (
          <p role="alert">
            A disponibilidade ou o serviço mudou. Confira as opções atualizadas.
          </p>
        )}
        <DatePicker id={s.id} day={day} min={today()} />
        <p>Horários de {fmt(day)} em Manaus</p>
        <div className="slots">
          {times.map((t) => (
            <a className="slot" key={t} href={base + "&start=" + t}>
              {clock(t)}
            </a>
          ))}
          {!times.length && (
            <span>Sem horários disponíveis. Consulte outra data.</span>
          )}
        </div>
        <a className="back-link" href="/agendar">
          ← Trocar serviço
        </a>
      </>
    );
  return (
    <>
      <Progress step={3} />
      <h1>Confirme seus dados</h1>
      <div className="grid md:grid-cols-2 gap-5">
        <aside>
          {summary}
          <h2>
            {fmt(day)} · {clock(start)} às {clock(start + s.duration)}
          </h2>
          <a className="back-link" href={base}>
            ← Trocar horário
          </a>
        </aside>
        <article>
          <form action={book}>
            {Object.entries({
              id: s.id,
              duration: s.duration,
              cents: s.cents,
              day,
              start,
            }).map(([name, v]) => (
              <input key={name} type="hidden" name={name} value={v} />
            ))}
            <label>
              Nome completo
              <input name="customer" required maxLength={120} />
            </label>
            <label>
              WhatsApp com DDD
              <input
                type="tel"
                name="phone"
                pattern="[0-9]{10,11}"
                placeholder="Somente números"
                required
              />
            </label>
            <label>
              Modelo do veículo
              <input name="car" required maxLength={120} />
            </label>
            <label>
              Ano
              <input type="number" min="1900" max="2100" name="year" required />
            </label>
            <label>
              Placa (opcional)
              <input name="plate" maxLength={10} />
            </label>
            <label>
              Observações (opcional)
              <input name="notes" maxLength={500} />
            </label>
            <BookingSubmit />
          </form>
        </article>
      </div>
    </>
  );
}
