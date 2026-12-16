"use client";

import { serviceDemo } from "./demos.mjs";
import type { Service } from "@prisma/client";
import { ArrowUpRight, Pause, Play, Plus, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { money } from "../lib/agenda.mjs";

// Só exibe um ponto se o catálogo ativo tiver um serviço para essa parte do carro.
const parts = [
  { part: "hood", match: /bateria/i },
  { part: "lamp", match: /l[âa]mpada/i },
  { part: "bumper", match: /far[oó]is auxiliares/i },
];

export function CarHighlights({ services }: { services: Service[] }) {
  const [active, setActive] = useState<string | null>(null);
  const group = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    function closeOutside(event: Event) {
      if (!group.current?.contains(event.target as Node)) setActive(null);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [active]);

  return (
    <div
      ref={group}
      role="group"
      aria-label="Explore os serviços no carro"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          group.current
            ?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')
            ?.focus();
          setActive(null);
        }
      }}
    >
      {parts.map(({ part, match }) => {
        const service = services.find((item) => match.test(item.name));
        if (!service) return null;
        const open = part === active;
        return (
          <div
            key={part}
            className={"marker " + part}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setActive(null);
            }}
          >
            <button
              type="button"
              className="pin"
              aria-label={service.name}
              aria-expanded={open}
              onClick={() => setActive(open ? null : part)}
            >
              <Plus size={19} strokeWidth={2.6} aria-hidden="true" />
            </button>
            {open && (
              <a className="pin-offer" href={"/agendar?id=" + service.id}>
                <strong>{service.name}</strong>
                <span>
                  {money(service.cents)} · {service.duration} min
                </span>
                <b>
                  Agendar <ArrowUpRight size={16} aria-hidden="true" />
                </b>
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ServiceStrip({ names }: { names: string[] }) {
  const [paused, setPaused] = useState(false);
  if (names.length < 2) return null;
  return (
    <div className="service-strip">
      <div
        className="strip-track"
        aria-hidden="true"
        style={{ animationPlayState: paused ? "paused" : "running" }}
      >
        {[0, 1].map((copy) => (
          <div key={copy}>
            {names.map((name) => (
              <span key={name} data-preview={serviceDemo(name)}>
                <Zap size={17} fill="currentColor" />
                {name}
              </span>
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={
          paused ? "Reproduzir faixa de serviços" : "Pausar faixa de serviços"
        }
      >
        {paused ? (
          <Play size={16} fill="currentColor" />
        ) : (
          <Pause size={16} fill="currentColor" />
        )}
      </button>
    </div>
  );
}
