import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Briefcase, FileText, Search, Send, Sparkles, Users } from "lucide-react";
import hero from "@/assets/hero-jovens.jpg";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/components/job-card";
import { JobsUnavailable } from "@/components/jobs-unavailable";
import { PlusDecor } from "@/components/plus-decor";
import { openJobsQuery } from "@/lib/jobs.queries";

const latest = openJobsQuery({ limit: 6 });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pulse Mais Vagas — oportunidades para jovens talentos" },
      {
        name: "description",
        content:
          "Encontre vagas de emprego em tecnologia e se candidate em poucos cliques. Empresas publicam vagas e conhecem jovens talentos Pulse Mais.",
      },
      { property: "og:title", content: "Pulse Mais Vagas — oportunidades para jovens talentos" },
      {
        property: "og:description",
        content:
          "Vagas de emprego que conectam jovens talentos a empresas que acreditam na diversidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData(latest);
    } catch (error) {
      console.error("Não foi possível carregar as vagas recentes:", error);
    }
  },
  component: Home,
});

function Home() {
  const jobsQuery = useQuery({ ...latest, retry: false });
  const jobs = jobsQuery.data ?? [];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={hero}
          alt="Jovens talentos trabalhando juntos em um escritório de tecnologia"
          width={1920}
          height={1088}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="brand-swoosh -right-40 -bottom-56 size-[30rem] opacity-50" />
        <div className="container-page flex min-h-[580px] flex-col justify-center py-20 text-primary-foreground">
          <p className="animate-rise text-lg font-medium text-highlight">Pulse Mais Vagas</p>
          <h1 className="animate-rise mt-3 max-w-2xl text-4xl font-bold leading-[1.1] md:text-6xl [animation-delay:80ms]">
            O começo da sua carreira está aqui
          </h1>
          <p className="animate-rise mt-6 max-w-xl text-lg text-primary-foreground/85 [animation-delay:160ms]">
            Vagas de empresas que apostam em jovens talentos. Crie seu perfil, candidate-se e
            acompanhe cada etapa.
          </p>
          <div className="animate-rise mt-9 flex flex-wrap gap-4 [animation-delay:240ms]">
            <Button asChild variant="hero" size="lg">
              <Link to="/vagas">
                <Search /> Ver vagas abertas
              </Link>
            </Button>
            <Button asChild variant="outlineLight" size="lg">
              <Link to="/auth" search={{ modo: "cadastro", tipo: "empresa" }}>
                Sou empresa, quero publicar
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="relative overflow-hidden py-20 md:py-28">
        <PlusDecor color="amarelo" className="absolute left-6 top-10 w-12 animate-float" />
        <PlusDecor
          color="verde"
          className="absolute bottom-10 right-8 w-14 animate-float [animation-delay:1.5s]"
        />
        <div className="container-page">
          <h2 className="max-w-xl text-3xl font-bold text-primary md:text-5xl">Como funciona</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Uma ponte simples entre quem está começando e quem quer contratar com propósito.
          </p>

          <div className="mt-14 grid gap-8 lg:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-8 shadow-card md:p-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-highlight/25 px-3 py-1 text-sm font-semibold text-highlight-foreground">
                <Sparkles className="size-4" /> Para candidatos
              </span>
              <ol className="mt-8 space-y-6">
                {[
                  {
                    icon: Users,
                    t: "Crie sua conta",
                    d: "Cadastro com e-mail e senha, em menos de um minuto.",
                  },
                  {
                    icon: Search,
                    t: "Encontre sua vaga",
                    d: "Filtre por modalidade, contrato e cidade.",
                  },
                  {
                    icon: Send,
                    t: "Candidate-se",
                    d: "Envie sua mensagem e acompanhe o status no seu painel.",
                  },
                ].map((s, i) => (
                  <li key={s.t} className="flex gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      <s.icon className="size-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-primary">
                        {i + 1}. {s.t}
                      </p>
                      <p className="text-muted-foreground">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Button asChild className="mt-9">
                <Link to="/auth" search={{ modo: "cadastro", tipo: "candidato" }}>
                  Criar perfil de candidato <ArrowRight />
                </Link>
              </Button>
            </div>

            <div className="relative overflow-hidden rounded-3xl bg-navy-gradient p-8 text-primary-foreground shadow-lift md:p-10">
              <div className="brand-swoosh -right-24 -top-24 size-72 opacity-40" />
              <span className="inline-flex items-center gap-2 rounded-full bg-success/20 px-3 py-1 text-sm font-semibold text-success">
                <Briefcase className="size-4" /> Para empresas
              </span>
              <ol className="mt-8 space-y-6">
                {[
                  {
                    icon: Users,
                    t: "Cadastre sua empresa",
                    d: "Acesso exclusivo com login e senha.",
                  },
                  {
                    icon: FileText,
                    t: "Publique vagas",
                    d: "Descreva a oportunidade, requisitos e benefícios.",
                  },
                  {
                    icon: Sparkles,
                    t: "Conheça os talentos",
                    d: "Veja quem se candidatou e atualize cada etapa.",
                  },
                ].map((s, i) => (
                  <li key={s.t} className="flex gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-highlight text-highlight-foreground">
                      <s.icon className="size-5" />
                    </div>
                    <div>
                      <p className="font-semibold">
                        {i + 1}. {s.t}
                      </p>
                      <p className="text-primary-foreground/75">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Button asChild variant="hero" className="mt-9">
                <Link to="/auth" search={{ modo: "cadastro", tipo: "empresa" }}>
                  Cadastrar minha empresa <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Vagas recentes */}
      <section className="bg-muted py-20 md:py-24">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold text-primary md:text-4xl">Vagas recentes</h2>
              <p className="mt-2 text-muted-foreground">
                As oportunidades mais novas da plataforma.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/vagas">
                Ver todas <ArrowRight />
              </Link>
            </Button>
          </div>
          {jobsQuery.isError ? (
            <JobsUnavailable onRetry={() => void jobsQuery.refetch()} />
          ) : jobs.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-dashed border-primary/25 bg-background p-12 text-center">
              <p className="text-lg font-semibold text-primary">Nenhuma vaga publicada ainda</p>
              <p className="mt-2 text-muted-foreground">
                As primeiras oportunidades aparecem aqui assim que as empresas publicarem.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
