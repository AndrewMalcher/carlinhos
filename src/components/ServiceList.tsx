"use client";

import type { Service } from "@prisma/client";
import {
  ArrowUpRight,
  BatteryCharging,
  Camera,
  CircleHelp,
  Clock3,
  Cog,
  Gauge,
  Lightbulb,
  MonitorPlay,
  Play,
  Radio,
  ScanLine,
  Search,
  ShieldCheck,
  Sun,
  Volume2,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { serviceDemo } from "./demos.mjs";
import { money } from "../lib/agenda.mjs";

const icons: [RegExp, LucideIcon][] = [
  [/diagnostico/, Zap],
  [/scanner/, ScanLine],
  [/bateria/, BatteryCharging],
  [/lampada/, Lightbulb],
  [/multimidia/, MonitorPlay],
  [/camera/, Camera],
  [/sensor/, Radio],
  [/alarme/, ShieldCheck],
  [/som/, Volume2],
  [/farois/, Sun],
  [/alternador/, Gauge],
  [/motor/, Cog],
  [/nao sei/, CircleHelp],
];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function ServiceList({
  services,
  booking = false,
}: {
  services: Service[];
  booking?: boolean;
}) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const term = normalize(query);
  const filtered = services.filter(({ name }) =>
    normalize(name).includes(term),
  );

  return (
    <>
      <div className="catalog-header">
        {booking ? (
          <h1>Escolha o serviço</h1>
        ) : (
          <h2 className="section-title" id="catalog-title">
            Serviços da oficina
          </h2>
        )}
        <div className="service-search">
          <Search aria-hidden="true" size={19} />
          <input
            ref={search}
            type="search"
            value={query}
            placeholder="Buscar serviço"
            aria-label="Buscar serviço"
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Limpar busca"
              onClick={() => {
                setQuery("");
                search.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>
      <div
        role="status"
        className={filtered.length ? "sr-only" : "no-services"}
      >
        {!services.length
          ? "Nenhum serviço disponível no momento."
          : !filtered.length
            ? "Nenhum serviço encontrado. Tente outro nome."
            : filtered.length === 1
              ? "1 serviço encontrado"
              : filtered.length + " serviços encontrados"}
      </div>
      <div className="service-grid">
        {filtered.map((service) => {
          const name = normalize(service.name);
          const Icon =
            icons.find(([pattern]) => pattern.test(name))?.[1] ?? Wrench;
          const link = (
            <a
              className="card"
              key={service.id}
              href={"/agendar?id=" + service.id}
            >
              <span className="service-icon">
                <Icon size={24} aria-hidden="true" />
              </span>
              <strong>{service.name}</strong>
              <span className="service-info">
                {money(service.cents)}
                <span>
                  <Clock3 size={14} aria-hidden="true" />
                  {service.duration} min
                </span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="card-arrow"
                size={22}
              />
            </a>
          );
          return booking ? (
            link
          ) : (
            <div
              key={service.id}
              className="catalog-service"
              data-preview={serviceDemo(service.name)}
            >
              {link}
              <button
                type="button"
                data-toggle-demo
                aria-label={"Demonstrar " + service.name}
                aria-pressed="false"
              >
                <Play size={16} fill="currentColor" />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
