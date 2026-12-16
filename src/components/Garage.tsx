"use client";
import Reception from "./Reception";
import Circuit from "./Circuit";
import type { Reception as Pose } from "./story";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Service } from "@prisma/client";
import { ArrowUpRight, Pause, Play, X } from "lucide-react";
import { money } from "../lib/agenda.mjs";
import type { Area, startGarage } from "./garageScene";
import "./garage.css";

const labels = {
  hood: "Capô",
  front: "Faróis",
  cabin: "Painel",
  side: "Portas",
  rear: "Traseira",
  help: "Mecânico",
};
function zone(name: string): Area {
  const key = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (/bateria|alternador|motor/.test(key)) return "hood";
  if (/lampada|farol|farois/.test(key)) return "front";
  if (/scanner|multimidia/.test(key)) return "cabin";
  if (/som|alarme/.test(key)) return "side";
  if (/camera|sensor/.test(key)) return "rear";
  return "help";
}
export default function Garage({
  services,
  children,
  fallback,
}: {
  services: Service[];
  children: ReactNode;
  fallback: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof startGarage> | null>(null);
  const [open, setOpen] = useState(false);
  const respond = useCallback((data: Pose) => api.current?.respond(data), []);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const ready = status === "ready";
  const [rendered, setRendered] = useState(false);
  const [area, setArea] = useState<Area | null>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    let alive = true;
    function fail() {
      if (alive) {
        api.current?.dispose();
        api.current = null;
        setOpen(false);
        setStatus("failed");
      }
    }
    import("./garageScene")
      .then(({ startGarage }) => {
        if (!alive || !stage.current) return;
        api.current = startGarage(
          stage.current,
          (key) => {
            if (!key || services.some((s) => zone(s.name) === key))
              setArea(key);
          },
          fail,
          setOpen,
          () => setRendered(true),
        );
        setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches);
        setStatus("ready");
      })
      .catch(fail);
    return () => {
      alive = false;
      api.current?.dispose();
      api.current = null;
    };
  }, [services]);
  useEffect(() => {
    api.current?.choose(area);
  }, [area]);
  useEffect(() => {
    if (ready && ["#garagem", "#atendimento"].includes(location.hash)) {
      stage.current?.parentElement
        ?.querySelector(location.hash)
        ?.scrollIntoView({ behavior: "instant" });
    }
  }, [ready]);
  const items = services.filter((s) => zone(s.name) === area);
  return (
    <>
    <Circuit done={rendered || status === "failed"} />
    <section
      className={"hero garage" + (ready ? " live" : "")}
      aria-labelledby="intro"
      onKeyDown={(e) => {
        if (e.key === "Escape") setArea(null);
      }}
    >
      <div ref={stage} className="garage-stage">
        <canvas aria-hidden="true" />
        <div
          className="garage-intro"
          onClick={(e) => {
            if (
              ready &&
              (e.target as HTMLElement).closest("a[href='/agendar']") &&
              !e.ctrlKey &&
              !e.metaKey
            ) {
              e.preventDefault();
              location.hash = "atendimento";
              document.getElementById("atendimento")?.scrollIntoView();
            }
          }}
        >
          {children}
        </div>
        {status === "failed" && fallback}
        <div className="garage-controls">
          <svg
            aria-hidden="true"
            style={{ visibility: area ? "visible" : "hidden" }}
          >
            <line x1="50%" y1="16%" stroke="#ffca05" strokeWidth="2" />
            <circle r="7" fill="#ffca05" stroke="white" strokeWidth="2" />
          </svg>
          {area ? (
            <div className="garage-offer" key={area}>
              <button
                aria-label="Fechar serviços"
                onClick={() => setArea(null)}
              >
                <X size={19} />
              </button>
              <strong>
                {area === "help"
                  ? "Não sabe qual é o problema?"
                  : area === "hood" &&
                      items.some((s) => /teste de bateria/i.test(s.name))
                    ? "Precisa trocar a bateria?"
                    : labels[area]}
              </strong>
              {items.map((s) => (
                <a key={s.id} href={"/agendar?id=" + s.id}>
                  {s.name}
                  <small>
                    {money(s.cents)} · {s.duration} min
                  </small>
                  <ArrowUpRight size={16} />
                </a>
              ))}
            </div>
          ) : (
            <div className="garage-title">
              <h2>Explore os serviços</h2>
              <p>
                Toque no carro ou escolha uma área. Na dúvida, toque no
                mecânico.
              </p>
            </div>
          )}
          <div className="garage-menu">
            <div>
              {(Object.keys(labels) as Area[]).map(
                (key) =>
                  services.some((s) => zone(s.name) === key) && (
                    <button
                      key={key}
                      aria-pressed={area === key}
                      onClick={() => setArea(area === key ? null : key)}
                    >
                      {labels[key]}
                    </button>
                  ),
              )}
              <button
                aria-label={paused ? "Girar carro" : "Pausar rotação"}
                onClick={() => {
                  api.current?.pause(!paused);
                  setPaused(!paused);
                  setArea(null);
                }}
              >
                {paused ? <Play size={17} /> : <Pause size={17} />}
              </button>
            </div>
            <a href="#atendimento" className="jump-visit">
              Agendar agora
            </a>
            <a href="#servicos">Ver lista completa ↓</a>
          </div>
        </div>
        <Reception services={services} respond={respond} open={open} />
      </div>
      <div id="garagem" />
      <div id="atendimento" />
    </section>
    </>
  );
}
