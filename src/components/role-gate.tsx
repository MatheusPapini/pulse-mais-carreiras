import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { dashboardPathFor, type AppRole } from "@/lib/labels";

export function RoleGate({ role, children }: { role: AppRole; children: ReactNode }) {
  const auth = useAuth();
  if (!auth.ready) {
    return (
      <div className="container-page space-y-4 py-16">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (auth.role !== role) {
    return (
      <div className="container-page flex flex-col items-center gap-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-primary">
          Esta área não é para o seu tipo de conta
        </h1>
        <p className="max-w-md text-muted-foreground">
          {role === "empresa"
            ? "Somente contas de empresa podem publicar e gerenciar vagas."
            : "Somente contas de candidato podem acompanhar candidaturas."}
        </p>
        <Button asChild>
          <Link to={dashboardPathFor(auth.role)}>Ir para o meu painel</Link>
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}
