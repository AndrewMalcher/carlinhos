import "@fontsource-variable/manrope";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import { LockKeyhole } from "lucide-react";
import "./style.css";
import "./services.css";
import "./showcase.css";
import ThemeToggle from "../components/ThemeToggle";

export const metadata = {
  title: "Carlinhos | Elétrica e acessórios automotivos",
  icons: { icon: "/logo.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <header>
          <nav className="wrap" aria-label="Principal">
            <a href="/" className="brand">
              <img width="54" height="41" src="/logo.png" alt="" />
              <span>
                CARLINHOS
                <small>ELETRICISTA E ACESSORISTA DE AUTOS</small>
              </span>
            </a>
            <div className="nav-links">
              <a href="/#servicos">Serviços</a>
              <a href="/agendar">Agendamento</a>
              <a href="/#duvidas">Dúvidas</a>
            </div>
            <div className="nav-actions">
              <a className="admin-link" href="/admin">
                <LockKeyhole size={16} aria-hidden="true" />
                <span>Área da oficina</span>
              </a>
              <ThemeToggle />
            </div>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="wrap">
          <a href="/">Carlinhos</a>
          <span>Manaus, AM · Horários locais</span>
        </footer>
      </body>
    </html>
  );
}
