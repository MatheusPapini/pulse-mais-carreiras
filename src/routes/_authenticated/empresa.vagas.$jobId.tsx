import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, ExternalLink, FileText, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { JobForm, type JobFormValues } from "@/components/job-form";
import { PageHero } from "@/components/page-hero";
import { RoleGate } from "@/components/role-gate";
import { supabase } from "@/integrations/supabase/client";
import { APPLICATION_STATUS, type ApplicationStatus } from "@/lib/labels";

export const Route = createFileRoute("/_authenticated/empresa/vagas/$jobId")({
  head: () => ({
    meta: [
      { title: "Gerenciar vaga — Pulse Mais Vagas" },
      { name: "description", content: "Veja candidatos e edite sua vaga." },
    ],
  }),
  component: () => (
    <RoleGate role="empresa">
      <ManageJob />
    </RoleGate>
  ),
});

function ManageJob() {
  const { jobId } = Route.useParams();
  const queryClient = useQueryClient();

  const job = useQuery({
    queryKey: ["my-job", jobId],
    queryFn: async () => {
      const { data, error } = await supabase.from("jobs").select("*").eq("id", jobId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (job.isPending) {
    return (
      <div className="container-page space-y-4 py-16">
        <Skeleton className="h-10 w-96" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (!job.data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-bold text-primary">Vaga não encontrada</h1>
        <Button asChild className="mt-6">
          <Link to="/empresa">Voltar ao painel</Link>
        </Button>
      </div>
    );
  }

  const j = job.data;
  const initial: JobFormValues = {
    title: j.title,
    location: j.location,
    work_mode: j.work_mode as JobFormValues["work_mode"],
    contract_type: j.contract_type as JobFormValues["contract_type"],
    level: j.level as JobFormValues["level"],
    salary_range: j.salary_range ?? "",
    description: j.description,
    requirements: j.requirements,
    benefits: j.benefits,
    status: j.status as JobFormValues["status"],
  };

  return (
    <>
      <PageHero eyebrow={j.status === "aberta" ? "Vaga aberta" : "Vaga encerrada"} title={j.title}>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/empresa"
            className="inline-flex items-center gap-2 text-sm text-primary-foreground/80 hover:text-primary-foreground"
          >
            <ArrowLeft className="size-4" /> Voltar ao painel
          </Link>
          {j.status === "aberta" && (
            <Link
              to="/vagas/$jobId"
              params={{ jobId: j.id }}
              className="inline-flex items-center gap-2 text-sm text-highlight hover:underline"
            >
              <ExternalLink className="size-4" /> Ver página pública
            </Link>
          )}
        </div>
      </PageHero>
      <div className="container-page py-10">
        <Tabs defaultValue="candidatos">
          <TabsList className="h-12 rounded-full p-1">
            <TabsTrigger value="candidatos" className="rounded-full px-5">
              Candidatos
            </TabsTrigger>
            <TabsTrigger value="editar" className="rounded-full px-5">
              Editar vaga
            </TabsTrigger>
          </TabsList>
          <TabsContent value="candidatos" className="mt-8">
            <Applicants jobId={j.id} />
          </TabsContent>
          <TabsContent value="editar" className="mt-8">
            <div className="max-w-4xl rounded-3xl border border-border bg-card p-6 shadow-card md:p-10">
              <JobForm
                key={j.updated_at}
                initial={initial}
                showStatus
                submitLabel="Salvar alterações"
                onSubmit={async (values) => {
                  const { error } = await supabase
                    .from("jobs")
                    .update({ ...values, salary_range: values.salary_range || null })
                    .eq("id", j.id);
                  if (error) {
                    toast.error("Não foi possível salvar");
                    return;
                  }
                  queryClient.invalidateQueries({ queryKey: ["my-job", jobId] });
                  queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
                  queryClient.invalidateQueries({ queryKey: ["open-jobs"] });
                  queryClient.invalidateQueries({ queryKey: ["open-job", jobId] });
                  toast.success("Vaga atualizada");
                }}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

const statusVariant: Record<ApplicationStatus, "soft" | "highlight" | "success" | "muted"> = {
  enviada: "soft",
  em_analise: "highlight",
  aprovada: "success",
  recusada: "muted",
};

function Applicants({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const apps = useQuery({
    queryKey: ["job-applications", jobId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "id, status, cover_letter, created_at, profiles(full_name, email, phone, city, headline, about, linkedin_url, resume_url)",
        )
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ApplicationStatus }) => {
      const { error } = await supabase.from("applications").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-applications", jobId] });
      toast.success("Status atualizado");
    },
    onError: () => toast.error("Não foi possível atualizar o status"),
  });

  if (apps.isPending) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (apps.isError)
    return <p className="text-destructive">Não foi possível carregar as candidaturas.</p>;

  if (apps.data.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-primary/25 p-14 text-center">
        <p className="text-lg font-semibold text-primary">Nenhuma candidatura ainda</p>
        <p className="mt-2 text-muted-foreground">
          Assim que alguém se candidatar, aparecerá aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {apps.data.map((a) => {
        const p = a.profiles;
        const status = a.status as ApplicationStatus;
        return (
          <article
            key={a.id}
            className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-card"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {p?.full_name?.charAt(0).toUpperCase() ?? "?"}
                </div>
                <div>
                  <h3 className="font-semibold text-primary">{p?.full_name || "Candidato(a)"}</h3>
                  {p?.headline && <p className="text-sm text-muted-foreground">{p.headline}</p>}
                </div>
              </div>
              <Badge variant={statusVariant[status]}>{APPLICATION_STATUS[status]}</Badge>
            </div>

            <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {p?.email && (
                <a
                  href={`mailto:${p.email}`}
                  className="flex items-center gap-2 hover:text-primary"
                >
                  <Mail className="size-4" /> {p.email}
                </a>
              )}
              {p?.phone && (
                <span className="flex items-center gap-2">
                  <Phone className="size-4" /> {p.phone}
                </span>
              )}
              {p?.city && (
                <span className="flex items-center gap-2">
                  <MapPin className="size-4" /> {p.city}
                </span>
              )}
              {p?.linkedin_url && (
                <a
                  href={p.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 hover:text-primary"
                >
                  <Linkedin className="size-4" /> LinkedIn
                </a>
              )}
              {p?.resume_url && (
                <a
                  href={p.resume_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 hover:text-primary"
                >
                  <FileText className="size-4" /> Currículo
                </a>
              )}
            </div>

            {p?.about && <p className="line-clamp-4 text-sm text-muted-foreground">{p.about}</p>}
            {a.cover_letter && (
              <blockquote className="rounded-xl border-l-4 border-highlight bg-muted p-4 text-sm text-foreground">
                {a.cover_letter}
              </blockquote>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-xs text-muted-foreground">
                Candidatou-se em {format(new Date(a.created_at), "dd/MM/yyyy", { locale: ptBR })}
              </span>
              <Select
                value={status}
                onValueChange={(v) =>
                  setStatus.mutate({ id: a.id, status: v as ApplicationStatus })
                }
              >
                <SelectTrigger className="h-9 w-48 rounded-full" aria-label="Alterar status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(APPLICATION_STATUS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </article>
        );
      })}
    </div>
  );
}
