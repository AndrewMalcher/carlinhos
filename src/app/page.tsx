import Garage from "../components/Garage";
import Image from "next/image";
import { ArrowDown, ArrowRight, MapPin, Plus } from "lucide-react";
import { db } from "../lib/db";
import { CarHighlights, ServiceStrip } from "../components/Showcase";
import ServiceList from "../components/ServiceList";

const questions = [
  [
    "O que preciso para agendar?",
    "Você só precisa informar seu nome, WhatsApp com DDD, modelo e ano do veículo. A placa e as observações são opcionais.",
  ],
  [
    "Por que alguns horários não aparecem?",
    "A agenda mostra apenas os horários livres em que cabe o serviço inteiro. Se o dia estiver cheio ou a oficina estiver fechada, consulte outra data.",
  ],
  [
    "Como consulto meu agendamento?",
    "Guarde o link que aparece depois da confirmação. Ao abrir esse link, você pode conferir o serviço, o valor, a data e o horário de Manaus.",
  ],
];

export const dynamic = "force-dynamic";
export default async function Home() {
  const list = await db.service.findMany({
    where: { active: true },
    orderBy: { id: "asc" },
  });
  return (
    <>
      <Garage
        services={list}
        fallback={
          <div className="vehicle">
            <Image
              src="/cupe-amarelo.png"
              alt=""
              fill
              sizes="(max-width: 800px) 165vw, (max-width: 1200px) 1200px, 100vw"
              loading="eager"
              fetchPriority="high"
            />
            <CarHighlights services={list} />
          </div>
        }
      >
        {" "}
        <div className="wrap">
          <div className="hero-copy">
            <div className="location">
              <MapPin aria-hidden="true" size={16} /> Manaus, AM
            </div>
            <h1 id="intro">
              Elétrica automotiva <span>e acessórios.</span>
            </h1>
            <p>
              Escolha o serviço e agende seu horário com o Carlinhos.
              Confirmação imediata, sem criar conta.
            </p>
            <div className="hero-actions">
              <a className="btn" href="/agendar">
                Agendar atendimento <ArrowRight aria-hidden="true" size={20} />
              </a>
              <a href="#garagem">
                Explorar garagem <ArrowDown aria-hidden="true" size={17} />
              </a>
            </div>
          </div>
        </div>
      </Garage>
      <ServiceStrip names={list.slice(0, 9).map((service) => service.name)} />
      <div className="wrap">
        <section id="servicos" aria-labelledby="catalog-title">
          <ServiceList services={list} />
        </section>
        <section id="duvidas" className="faq" aria-labelledby="faq-title">
          <h2 id="faq-title" className="section-title">
            Dúvidas frequentes
          </h2>
          <div>
            {questions.map(([question, answer]) => (
              <details name="duvidas" key={question}>
                <summary>
                  {question}
                  <Plus size={20} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
