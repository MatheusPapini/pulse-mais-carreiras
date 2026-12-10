import { Link } from "@tanstack/react-router";
import { LogOut, Menu, UserRound } from "lucide-react";
import { useState } from "react";
import logo from "@/assets/pulse-logo-header.svg";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { dashboardPathFor } from "@/lib/labels";

export function SiteHeader() {
  const { user, role, ready, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const navLinkClass =
    "text-[15px] font-medium text-primary transition-colors hover:text-success data-[status=active]:text-success";

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="container-page flex h-20 items-center justify-between gap-6">
        <Link to="/" className="flex shrink-0 items-center" aria-label="Pulse Mais Vagas — início">
          <img src={logo} alt="Pulse Mais" width={160} height={50} className="h-11 w-auto" />
          <span className="ml-3 hidden rounded-full bg-highlight px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-highlight-foreground sm:inline">
            Vagas
          </span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          <Link to="/vagas" className={navLinkClass}>
            Vagas
          </Link>
          <Link to="/auth" search={{ modo: "cadastro", tipo: "empresa" }} className={navLinkClass}>
            Para empresas
          </Link>
          {ready && user ? (
            <div className="flex items-center gap-3">
              <Button asChild variant="outline" size="sm">
                <Link to={dashboardPathFor(role)}>
                  <UserRound /> Meu painel
                </Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={signOut}>
                <LogOut /> Sair
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/auth" className={navLinkClass}>
                Entrar
              </Link>
              <Button asChild size="sm">
                <Link to="/auth" search={{ modo: "cadastro" }}>
                  Cadastre-se
                </Link>
              </Button>
            </div>
          )}
        </nav>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Abrir menu"
          onClick={() => setOpen((v) => !v)}
        >
          <Menu />
        </Button>
      </div>

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <div className="container-page flex flex-col gap-4 py-5" onClick={() => setOpen(false)}>
            <Link to="/vagas" className={navLinkClass}>
              Vagas
            </Link>
            <Link
              to="/auth"
              search={{ modo: "cadastro", tipo: "empresa" }}
              className={navLinkClass}
            >
              Para empresas
            </Link>
            {ready && user ? (
              <>
                <Link to={dashboardPathFor(role)} className={navLinkClass}>
                  Meu painel
                </Link>
                <Button variant="outline" onClick={signOut}>
                  <LogOut /> Sair
                </Button>
              </>
            ) : (
              <>
                <Link to="/auth" className={navLinkClass}>
                  Entrar
                </Link>
                <Button asChild>
                  <Link to="/auth" search={{ modo: "cadastro" }}>
                    Cadastre-se
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
