import "./style.css";
export const metadata = {
  title: "Carlinhos | Elétrica e acessórios automotivos",
  icons: { icon: "/logo.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <nav className="flex justify-between items-center">
            <a href="/" className="flex items-center gap-2">
              <img width="54" src="/logo.png" alt="" />
              <span className="font-black italic text-xl sm:text-2xl leading-tight">
                CARLINHOS
                <small className="block text-[8px] sm:text-[10px] text-yellow-400 not-italic">
                  ELETRICISTA E ACESSORISTA DE AUTOS
                </small>
              </span>
            </a>
            <a className="text-sm" href="/admin">
              Área da oficina
            </a>
          </nav>
        </header>
        <main>{children}</main>
        <footer>CARLINHOS • Manaus, AM • Horários locais</footer>
      </body>
    </html>
  );
}
