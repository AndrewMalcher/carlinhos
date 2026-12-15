"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Service } from "@prisma/client";
import { availableTimes, confirmBooking } from "../app/actions";
import { clock, fmt, money, today } from "../lib/agenda.mjs";
import type { Mood, Reception as Pose } from "./story";
import "./reception.css";

const labels = [
  "Boas-vindas",
  "Nome",
  "WhatsApp",
  "Serviço",
  "Veículo",
  "Observações",
  "Data",
  "Horário",
  "Resumo",
  "Confirmar",
  "Confirmado",
];
const empty = {
  customer: "",
  phone: "",
  id: "",
  car: "",
  year: "",
  plate: "",
  notes: "",
  day: "",
  start: "",
};
export default function Reception({
  services,
  open,
  respond,
}: {
  services: Service[];
  open: boolean;
  respond: (pose: Pose) => void;
}) {
  const [step, setStep] = useState(0),
    [answers, set] = useState(empty);
  const [catalog, setCatalog] = useState(services);
  const [times, setTimes] = useState<number[]>([]);
  const [receipt, setReceipt] = useState("");
  const [error, alert] = useState("");
  const [busy, wait] = useState(false);
  const [typing, type] = useState(false);
  const [chars, reveal] = useState(0);
  const [editing, edit] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const host = title.current?.closest<HTMLElement>(".reception");
    if (!open || !viewport || !host) return;
    function fit() {
      if (!viewport || !host) return;
      const bottom = viewport.offsetTop + viewport.height;
      host.style.setProperty(
        "--keyboard",
        Math.max(0, host.getBoundingClientRect().bottom - bottom + 10) + "px",
      );
      host.style.setProperty("--visible-height", viewport.height + "px");
    }
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, [open]);
  const timer = useRef(0);
  const lock = useRef(false);
  const service = catalog.find((s) => String(s.id) === answers.id);
  const name = answers.customer.trim().split(/\s+/)[0];
  const question = [
    "Olá! Sou o Carlinhos. Vamos agendar sua visita?",
    "Como você se chama?",
    name + ", qual é seu WhatsApp com DDD?",
    "Qual serviço você procura?",
    "Qual é o seu veículo?",
    "Quer me contar mais algum detalhe?",
    "Qual dia funciona para você, " + name + "?",
    "Qual horário você prefere?",
    "Está tudo certo, " + name + "?",
    "Posso confirmar esse horário?",
    "Tudo certo, " + name + "! Sua visita está confirmada.",
  ][step];
  const mood: Mood = error
    ? "error"
    : busy
      ? step === 9
        ? "confirming"
        : "checkingAvailability"
      : step === 10
        ? "success"
        : typing
          ? "typing"
          : chars < question.length
            ? "asking"
            : step === 9
              ? "confirming"
              : "listening";
  useEffect(() => {
    if (open) respond({ mood, label: labels[step], step });
  }, [open, mood, step, respond]);
  useEffect(() => {
    if (!open) return;
    title.current?.focus({ preventScroll: true });
    title.current?.closest("form")?.scrollTo(0, 0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      reveal(question.length);
      return;
    }
    reveal(0);
    let i = 0;
    timer.current = window.setInterval(() => {
      reveal(++i);
      if (i >= question.length) clearInterval(timer.current);
    }, 24);
    return () => clearInterval(timer.current);
  }, [question, open, step]);
  useEffect(() => {
    if (!typing) return;
    const id = setTimeout(() => type(false), 800);
    return () => clearTimeout(id);
  }, [typing, answers]);
  function go(next: number) {
    alert("");
    type(false);
    setStep(next);
  }
  function field(key: keyof typeof empty) {
    return {
      name: key,
      value: answers[key],
      onChange: (
        e: FormEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => {
        const value = e.currentTarget.value;
        type(true);
        alert("");
        set({
          ...answers,
          [key]: value,
          ...((key === "id" || key === "day") && value !== answers[key]
            ? { start: "" }
            : {}),
        });
      },
    };
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || receipt) return;
    if (
      (step === 1 && !answers.customer.trim()) ||
      (step === 4 && !answers.car.trim())
    ) {
      alert("Preencha o campo antes de continuar.");
      return;
    }
    if (step === 2 && !/^\d{10,11}$/.test(answers.phone.replace(/\D/g, ""))) {
      alert("Informe o DDD e o número com 10 ou 11 dígitos.");
      return;
    }
    if (step === 6 || step === 9) {
      if (!service) {
        go(3);
        return;
      }
      lock.current = true;
      wait(true);
      alert("");
      try {
        if (step === 9) {
          const data = new FormData();
          for (const [key, v] of Object.entries({
            ...answers,
            cents: String(service.cents),
            duration: String(service.duration),
          }))
            data.set(key, v);
          const result = await confirmBooking(data);
          if (!result.error) {
            setReceipt(result.id);
            go(10);
            return;
          }
          if (result.error === "dados") {
            go(8);
            alert("Confira os dados da reserva.");
            return;
          }
        }
        const list = await availableTimes(service.id, answers.day);
        set({ ...answers, start: "" });
        if (!list) {
          go(3);
          alert("Confira o serviço e a data escolhida.");
          return;
        }
        setCatalog(
          catalog.map((s) => (s.id === service.id ? list.service : s)),
        );
        setTimes(list.times);
        if (!list.times.length) {
          go(6);
          alert("Sem horários disponíveis. Escolha outro dia.");
          return;
        }
        go(7);
        if (
          step === 9 ||
          service.duration !== list.service.duration ||
          service.cents !== list.service.cents
        )
          alert(
            "A disponibilidade ou o serviço mudou. Confira os horários e o valor atualizado.",
          );
      } catch {
        alert(
          "Não consegui verificar a reserva. Confira sua conexão e tente novamente.",
        );
      } finally {
        lock.current = false;
        wait(false);
      }
      return;
    }
    if (editing && step < 8 && answers.start) {
      edit(false);
      go(8);
    } else {
      if (step === 7) edit(false);
      go(step + 1);
    }
  }
  const summary = [
    answers.customer,
    answers.phone,
    service?.name,
    [answers.car, answers.year, answers.plate].filter(Boolean).join(" · "),
    answers.notes || "Sem observações",
    fmt(answers.day),
    answers.start ? clock(+answers.start) : "",
  ];
  return (
    <div className="reception" inert={!open}>
      <form onSubmit={submit} aria-labelledby="question">
        <div className="desk-label">
          <span>Carlinhos • Atendimento</span>
          <span>{step + 1} / 11</span>
        </div>
        <progress
          value={step + 1}
          max={11}
          aria-label="Progresso do atendimento"
        />
        <h2 id="question" tabIndex={-1} aria-label={question}>
          <span aria-hidden>
            {question.slice(0, chars)}
            <span style={{ visibility: "hidden" }}>
              {question.slice(chars)}
            </span>
          </span>
        </h2>
        {
          <button
            style={{
              visibility: chars < question.length ? "visible" : "hidden",
            }}
            type="button"
            className="skip-message"
            onClick={() => {
              clearInterval(timer.current);
              reveal(question.length);
            }}
          >
            Pular digitação
          </button>
        }
        <fieldset disabled={busy} key={step}>
          {step === 1 && (
            <label>
              Nome completo
              <input
                {...field("customer")}
                required
                autoComplete="name"
                maxLength={120}
              />
            </label>
          )}
          {step === 2 && (
            <label>
              WhatsApp
              <input
                {...field("phone")}
                required
                type="tel"
                maxLength={20}
                autoComplete="tel-national"
                placeholder="(92) 99999-9999"
              />
            </label>
          )}
          {step === 3 && (
            <label>
              Serviço
              <select {...field("id")} required>
                <option value="">Selecione um serviço</option>
                {catalog.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {money(s.cents)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {step === 4 && (
            <>
              <label>
                Marca e modelo
                <input {...field("car")} required maxLength={120} />
              </label>
              <div className="desk-car">
                <label>
                  Ano
                  <input
                    {...field("year")}
                    required
                    type="number"
                    min="1900"
                    max="2100"
                  />
                </label>
                <label>
                  Placa (opcional)
                  <input {...field("plate")} maxLength={10} />
                </label>
              </div>
            </>
          )}
          {step === 5 && (
            <label>
              Observações (opcional)
              <textarea {...field("notes")} rows={3} maxLength={500} />
            </label>
          )}
          {step === 6 && (
            <label>
              Data da visita
              <input
                {...field("day")}
                type="date"
                min={today()}
                max="2099-12-31"
                required
              />
            </label>
          )}
          {step === 7 && (
            <label>
              Horários de Manaus · {fmt(answers.day)}
              <select {...field("start")} required>
                <option value="">Selecione um horário</option>
                {times.map((t) => (
                  <option key={t} value={t}>
                    {clock(t)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {step === 8 &&
            summary.map((value, i) => (
              <button
                type="button"
                className="review-row"
                key={i}
                onClick={() => {
                  edit(true);
                  go(i + 1);
                }}
              >
                <span>{value}</span> <small>Editar {labels[i + 1]}</small>
              </button>
            ))}
          {step >= 9 && (
            <div>
              {service?.name} · {fmt(answers.day)} às {clock(+answers.start)}{" "}
              (Manaus)
            </div>
          )}
          {service && step >= 3 && (
            <div className="desk-price">
              {money(service.cents)} · {service.duration} min
            </div>
          )}
        </fieldset>
        {error && <div role="alert">{error}</div>}
        {step === 10 ? (
          <a className="desk-action" href={"/agendar?ok=" + receipt}>
            Ver comprovante
          </a>
        ) : (
          <div className="desk-actions">
            {step > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  edit(false);
                  go(step - 1);
                }}
              >
                Voltar
              </button>
            )}
            <button className="desk-action" disabled={busy} type="submit">
              {busy
                ? "Aguarde…"
                : step === 0
                  ? "Começar"
                  : step === 9
                    ? "Confirmar reserva"
                    : step === 8
                      ? "Continuar"
                      : step === 6
                        ? "Consultar horários"
                        : editing && answers.start
                          ? "Salvar"
                          : "Avançar"}
            </button>
          </div>
        )}
        {step === 0 && <a href="/agendar">Usar formulário simples</a>}
      </form>
    </div>
  );
}
