import { Button } from "@/components/ui/button";

export function JobsUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mt-8 rounded-2xl border border-highlight/50 bg-highlight/10 p-6 text-center"
    >
      <p className="font-semibold text-primary">Não foi possível carregar as vagas agora</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Verifique sua conexão com o serviço de vagas e tente novamente.
      </p>
      <Button type="button" variant="outline" className="mt-4" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
