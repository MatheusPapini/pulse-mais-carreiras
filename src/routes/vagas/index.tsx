import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { JobCard } from "@/components/job-card";
import { JobsUnavailable } from "@/components/jobs-unavailable";
import { PageHero } from "@/components/page-hero";
import { CONTRACT_TYPES, WORK_MODES } from "@/lib/labels";
import { openJobsQuery } from "@/lib/jobs.queries";

const searchSchema = z.object({
  q: z.string().optional().catch(undefined),
  modalidade: z.enum(["presencial", "remoto", "hibrido"]).optional().catch(undefined),
  contrato: z
    .enum(["clt", "pj", "estagio", "aprendiz", "trainee", "temporario"])
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/vagas/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    try {
      await context.queryClient.ensureQueryData(
        openJobsQuery({ q: deps.q, workMode: deps.modalidade, contractType: deps.contrato }),
      );
    } catch (error) {
      console.error("Não foi possível carregar a lista de vagas:", error);
    }
  },
  head: () => ({
    meta: [
      { title: "Vagas abertas — Pulse Mais Vagas" },
      {
        name: "description",
        content:
          "Explore vagas de emprego para jovens talentos: estágio, júnior, CLT, remoto e mais.",
      },
      { property: "og:title", content: "Vagas abertas — Pulse Mais Vagas" },
      {
        property: "og:description",
        content: "Explore vagas para jovens talentos e candidate-se em poucos cliques.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JobsPage,
});

const ALL = "todas";

function JobsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/vagas/" });
  const jobsQuery = useQuery({
    ...openJobsQuery({ q: search.q, workMode: search.modalidade, contractType: search.contrato }),
    retry: false,
  });
  const jobs = jobsQuery.data ?? [];
  const [q, setQ] = useState(search.q ?? "");

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate({ search: (s) => ({ ...s, q: q.trim() || undefined }) });
  }

  const hasFilters = !!(search.q || search.modalidade || search.contrato);

  return (
    <>
      <PageHero eyebrow="Oportunidades" title="Encontre a vaga certa para você">
        <form
          onSubmit={submit}
          className="grid gap-3 rounded-2xl bg-background p-3 shadow-lift md:grid-cols-[1fr_200px_200px_auto]"
        >
          <div className="relative">
            <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cargo ou cidade"
              aria-label="Buscar por cargo ou cidade"
              className="h-12 rounded-xl border-0 bg-muted pl-12 text-foreground"
            />
          </div>
          <Select
            value={search.modalidade ?? ALL}
            onValueChange={(v) =>
              navigate({
                search: (s) => ({ ...s, modalidade: v === ALL ? undefined : (v as never) }),
              })
            }
          >
            <SelectTrigger
              aria-label="Modalidade"
              className="h-12 rounded-xl border-0 bg-muted text-foreground"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas as modalidades</SelectItem>
              {Object.entries(WORK_MODES).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={search.contrato ?? ALL}
            onValueChange={(v) =>
              navigate({
                search: (s) => ({ ...s, contrato: v === ALL ? undefined : (v as never) }),
              })
            }
          >
            <SelectTrigger
              aria-label="Tipo de contrato"
              className="h-12 rounded-xl border-0 bg-muted text-foreground"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos os contratos</SelectItem>
              {Object.entries(CONTRACT_TYPES).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" size="lg" className="h-12">
            Buscar
          </Button>
        </form>
      </PageHero>

      <section className="container-page py-12 md:py-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">
            <span className="font-semibold text-primary">{jobs.length}</span>{" "}
            {jobs.length === 1 ? "vaga encontrada" : "vagas encontradas"}
          </p>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ("");
                navigate({ search: {} });
              }}
            >
              <X /> Limpar filtros
            </Button>
          )}
        </div>

        {jobsQuery.isError ? (
          <JobsUnavailable onRetry={() => void jobsQuery.refetch()} />
        ) : jobs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-primary/25 p-14 text-center">
            <p className="text-lg font-semibold text-primary">Nenhuma vaga encontrada</p>
            <p className="mt-2 text-muted-foreground">
              Tente outros filtros ou volte em breve — novas vagas chegam toda semana.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
