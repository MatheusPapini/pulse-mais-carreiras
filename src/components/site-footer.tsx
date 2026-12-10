import { Link } from "@tanstack/react-router";
import logo from "@/assets/pulse-logo-footer.svg";

export function SiteFooter() {
  return (
    <footer className="bg-navy-gradient text-primary-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <img
            src={logo}
            alt="Pulse Mais"
            width={180}
            height={56}
            className="h-12 w-auto"
            loading="lazy"
          />
          <p className="max-w-sm text-sm leading-relaxed text-primary-foreground/75">
            Conectamos jovens talentos de baixa renda a empresas que acreditam no poder da
            diversidade e da tecnologia.
          </p>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-highlight">
            Candidatos
          </h3>
          <ul className="space-y-2.5 text-sm text-primary-foreground/80">
            <li>
              <Link to="/vagas" className="hover:text-primary-foreground">
                Ver vagas abertas
              </Link>
            </li>
            <li>
              <Link
                to="/auth"
                search={{ modo: "cadastro", tipo: "candidato" }}
                className="hover:text-primary-foreground"
              >
                Criar meu perfil
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-success">
            Empresas
          </h3>
          <ul className="space-y-2.5 text-sm text-primary-foreground/80">
            <li>
              <Link
                to="/auth"
                search={{ modo: "cadastro", tipo: "empresa" }}
                className="hover:text-primary-foreground"
              >
                Cadastrar empresa
              </Link>
            </li>
            <li>
              <Link to="/auth" className="hover:text-primary-foreground">
                Acessar painel
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10">
        <div className="container-page py-5 text-xs text-primary-foreground/60">
          © {new Date().getFullYear()} Pulse Mais · Impulsionando carreiras de jovens talentos.
        </div>
      </div>
    </footer>
  );
}
