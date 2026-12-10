import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Globe,
  MapPin,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PlusDecor } from "@/components/plus-decor";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { APPLICATION_STATUS, CONTRACT_TYPES, LEVELS, WORK_MODES, label } from "@/lib/labels";
import { openJobQuery } from "@/lib/jobs.queries";

export const Route = createFileRoute("/vagas/$jobId")({
  loader: async ({ context, params }) => {
    const job = await context.queryClient.ensureQueryData(openJobQuery(params.jobId));
    if (!job) throw notFound();
    return { title: job.title, company: job.companies?.name ?? "" };
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.title} · ${loaderData.company} — Pulse Mais Vagas`
      : "Vaga — Pulse Mais Vagas";
    const description = loaderData
      ? `Candidate-se à vaga ${loaderData.title} na ${loaderData.company} pela Pulse Mais Vagas.`
      : "Detalhes da vaga na Pulse Mais Vagas.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-bold text-primary">Vaga não encontrada</h1>
      <p className="mt-3 text-muted-foreground">Ela pode ter sido encerrada pela empresa.</p>
      <Button asChild className="mt-6">
        <Link to="/vagas">Ver outras vagas</Link>
      </Button>
    </div>
  ),
  component: JobPage,
});

function TextBlock({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  const lines = text
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  const isList = lines.length > 1 && lines.every((l) => l.length < 160);
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-primary">{title}</h2>
      {isList ? (
        <ul className="space-y-2">
          {lines.map((l, i) => (
            <li key={i} className="flex gap-3 text-muted-foreground">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
              <span>{l}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{text}</p>
      )}
    </section>
  );
}

function JobPage() {
  const { jobId } = Route.useParams();
  const { data: job } = useSuspenseQuery(openJobQuery(jobId));
  if (!job) return null;

  return (
    <>
      <section className="relative overflow-hidden bg-navy-gradient text-primary-foreground">
        <PlusDecor color="amarelo" className="absolute right-10 top-8 w-12 animate-float" />
        <div className="container-page relative py-12 md:py-16">
          <Link
            to="/vagas"
            className="inline-flex items-center gap-2 text-sm text-primary-foreground/80 hover:text-primary-foreground"
          >
            <ArrowLeft className="size-4" /> Todas as vagas
          </Link>
          <h1 className="mt-5 max-w-3xl text-3xl font-bold md:text-5xl">{job.title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-primary-foreground/85">
            <span className="flex items-center gap-2">
              <Building2 className="size-4" /> {job.companies?.name}
            </span>
            {job.location && (
              <span className="flex items-center gap-2">
                <MapPin className="size-4" /> {job.location}
              </span>
            )}
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4" /> Publicada em{" "}
              {format(new Date(job.created_at), "d 'de' MMMM", { locale: ptBR })}
            </span>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge variant="highlight" className="bg-highlight text-highlight-foreground">
              {label(LEVELS, job.level)}
            </Badge>
            <Badge variant="success" className="bg-success text-success-foreground">
              {label(CONTRACT_TYPES, job.contract_type)}
            </Badge>
            <Badge
              variant="outline"
              className="border-primary-foreground/40 text-primary-foreground"
            >
              {label(WORK_MODES, job.work_mode)}
            </Badge>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <TextBlock title="Sobre a vaga" text={job.description} />
          <TextBlock title="Requisitos" text={job.requirements} />
          <TextBlock title="Benefícios" text={job.benefits} />
          {job.companies?.description && (
            <section className="rounded-2xl bg-muted p-6">
              <h2 className="text-lg font-semibold text-primary">Sobre a {job.companies.name}</h2>
              <p className="mt-2 whitespace-pre-line text-muted-foreground">
                {job.companies.description}
              </p>
              {job.companies.website && (
                <a
                  href={job.companies.website}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  <Globe className="size-4" /> Site da empresa
                </a>
              )}
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card">
            {job.salary_range && (
              <div className="flex items-center gap-3 rounded-2xl bg-secondary p-4">
                <Wallet className="size-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Faixa salarial</p>
                  <p className="font-semibold text-primary">{job.salary_range}</p>
                </div>
              </div>
            )}
            <ApplyBox jobId={job.id} />
          </div>
        </aside>
      </div>
    </>
  );
}

function ApplyBox({ jobId }: { jobId: string }) {
  const { user, role, ready } = useAuth();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");

  const existing = useQuery({
    queryKey: ["my-application", jobId, user?.id],
    enabled: !!user && role === "candidato",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("id, status, created_at")
        .eq("job_id", jobId)
        .eq("candidate_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const apply = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("applications").insert({
        job_id: jobId,
        candidate_id: user!.id,
        cover_letter: message.trim().slice(0, 3000),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Candidatura enviada! Acompanhe pelo seu painel.");
      queryClient.invalidateQueries({ queryKey: ["my-application", jobId] });
      queryClient.invalidateQueries({ queryKey: ["my-applications"] });
    },
    onError: (e: { code?: string; message?: string }) => {
      toast.error(
        e.code === "23505"
          ? "Você já se candidatou a esta vaga."
          : "Não foi possível enviar sua candidatura.",
      );
    },
  });

  if (!ready) return <Skeleton className="h-28 w-full rounded-2xl" />;

  if (!user) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-primary">Gostou da vaga?</h2>
        <p className="text-sm text-muted-foreground">
          Entre ou crie sua conta de candidato para se candidatar e acompanhar o processo.
        </p>
        <Button asChild size="lg" className="w-full">
          <Link to="/auth" search={{ redirect: `/vagas/${jobId}`, tipo: "candidato" }}>
            Entrar para se candidatar
          </Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link
            to="/auth"
            search={{ redirect: `/vagas/${jobId}`, tipo: "candidato", modo: "cadastro" }}
          >
            Criar conta grátis
          </Link>
        </Button>
      </div>
    );
  }

  if (role !== "candidato") {
    return (
      <p className="text-sm text-muted-foreground">
        Você está usando uma conta de empresa. Para se candidatar, entre com uma conta de candidato.
      </p>
    );
  }

  if (existing.isPending) return <Skeleton className="h-28 w-full rounded-2xl" />;

  if (existing.data) {
    return (
      <div className="space-y-3 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <p className="font-semibold text-primary">Você já se candidatou</p>
        <Badge variant="soft">{label(APPLICATION_STATUS, existing.data.status)}</Badge>
        <Button asChild variant="outline" className="mt-2 w-full">
          <Link to="/candidato">Ver minhas candidaturas</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        apply.mutate();
      }}
    >
      <h2 className="text-lg font-semibold text-primary">Candidatar-se</h2>
      <div className="space-y-2">
        <Label htmlFor="cover">Mensagem para a empresa (opcional)</Label>
        <Textarea
          id="cover"
          rows={5}
          maxLength={3000}
          className="rounded-xl"
          placeholder="Conte por que você tem interesse nesta vaga."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        A empresa verá os dados do seu perfil.{" "}
        <Link
          to="/candidato"
          search={{ aba: "perfil" }}
          className="font-medium text-primary underline"
        >
          Revisar perfil
        </Link>
      </p>
      <Button
        type="submit"
        size="lg"
        variant="success"
        className="w-full"
        disabled={apply.isPending}
      >
        {apply.isPending ? "Enviando..." : "Enviar candidatura"}
      </Button>
    </form>
  );
}
