import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Building2, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHero } from "@/components/page-hero";
import { RoleGate } from "@/components/role-gate";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { APPLICATION_STATUS, type ApplicationStatus } from "@/lib/labels";

export const Route = createFileRoute("/_authenticated/candidato")({
  validateSearch: z.object({ aba: z.enum(["candidaturas", "perfil"]).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "Meu painel — Pulse Mais Vagas" },
      {
        name: "description",
        content: "Acompanhe suas candidaturas e mantenha seu perfil atualizado.",
      },
    ],
  }),
  component: () => (
    <RoleGate role="candidato">
      <CandidateDashboard />
    </RoleGate>
  ),
});

function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

function CandidateDashboard() {
  const { aba } = Route.useSearch();
  const profile = useProfile();
  const firstName = profile.data?.full_name?.split(" ")[0];

  return (
    <>
      <PageHero eyebrow="Meu painel" title={firstName ? `Olá, ${firstName}!` : "Olá!"}>
        <Button asChild variant="hero" size="lg">
          <Link to="/vagas">
            <Search /> Buscar vagas
          </Link>
        </Button>
      </PageHero>
      <div className="container-page py-10">
        <Tabs defaultValue={aba ?? "candidaturas"}>
          <TabsList className="h-12 rounded-full p-1">
            <TabsTrigger value="candidaturas" className="rounded-full px-5">
              Minhas candidaturas
            </TabsTrigger>
            <TabsTrigger value="perfil" className="rounded-full px-5">
              Meu perfil
            </TabsTrigger>
          </TabsList>
          <TabsContent value="candidaturas" className="mt-8">
            <MyApplications />
          </TabsContent>
          <TabsContent value="perfil" className="mt-8">
            {profile.data ? (
              <ProfileForm profile={profile.data} />
            ) : (
              <Skeleton className="h-80 w-full" />
            )}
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

function MyApplications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const apps = useQuery({
    queryKey: ["my-applications", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "id, status, created_at, job_id, jobs(id, title, location, status, companies(name))",
        )
        .eq("candidate_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const withdraw = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("applications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-applications"] });
      queryClient.invalidateQueries({ queryKey: ["my-application"] });
      toast.success("Candidatura retirada");
    },
    onError: () => toast.error("Não foi possível retirar a candidatura"),
  });

  if (apps.isPending) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (apps.isError)
    return <p className="text-destructive">Não foi possível carregar suas candidaturas.</p>;

  if (apps.data.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-primary/25 p-14 text-center">
        <p className="text-lg font-semibold text-primary">Você ainda não se candidatou</p>
        <p className="mt-2 text-muted-foreground">
          Explore as vagas abertas e dê o primeiro passo.
        </p>
        <Button asChild className="mt-6">
          <Link to="/vagas">Ver vagas</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      {apps.data.map((a) => {
        const status = a.status as ApplicationStatus;
        const job = a.jobs;
        return (
          <div
            key={a.id}
            className="flex flex-col gap-3 border-b border-border p-5 last:border-0 md:flex-row md:items-center md:justify-between"
          >
            <div className="space-y-1">
              {job ? (
                <Link
                  to="/vagas/$jobId"
                  params={{ jobId: job.id }}
                  className="text-lg font-semibold text-primary hover:underline"
                >
                  {job.title}
                </Link>
              ) : (
                <p className="text-lg font-semibold text-muted-foreground">Vaga encerrada</p>
              )}
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                {job?.companies?.name && (
                  <>
                    <Building2 className="size-4" /> {job.companies.name} ·
                  </>
                )}{" "}
                Enviada em {format(new Date(a.created_at), "dd/MM/yyyy", { locale: ptBR })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={statusVariant[status]}>{APPLICATION_STATUS[status]}</Badge>
              <Button
                size="sm"
                variant="ghost"
                disabled={withdraw.isPending}
                onClick={() => withdraw.mutate(a.id)}
              >
                Retirar
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  city: string | null;
  headline: string | null;
  about: string | null;
  linkedin_url: string | null;
  resume_url: string | null;
};

const toUrl = (v: string) => {
  const t = v.trim();
  if (!t) return null;
  return /^https?:\/\//.test(t) ? t : `https://${t}`;
};

function ProfileForm({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const initial = () => ({
    full_name: profile.full_name,
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    headline: profile.headline ?? "",
    about: profile.about ?? "",
    linkedin_url: profile.linkedin_url ?? "",
    resume_url: profile.resume_url ?? "",
  });
  const [form, setForm] = useState(initial);
  useEffect(() => setForm(initial()), [profile]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: form.full_name.trim().slice(0, 120),
          phone: form.phone.trim().slice(0, 30) || null,
          city: form.city.trim().slice(0, 80) || null,
          headline: form.headline.trim().slice(0, 120) || null,
          about: form.about.trim().slice(0, 3000) || null,
          linkedin_url: toUrl(form.linkedin_url),
          resume_url: toUrl(form.resume_url),
        })
        .eq("id", profile.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("Perfil salvo");
    },
    onError: () => toast.error("Não foi possível salvar"),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (form.full_name.trim().length < 2) {
      toast.error("Informe seu nome");
      return;
    }
    save.mutate();
  }

  const set =
    (k: keyof ReturnType<typeof initial>) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      onSubmit={submit}
      className="max-w-3xl space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card md:p-8"
    >
      <p className="text-sm text-muted-foreground">
        As empresas veem estas informações quando você se candidata a uma vaga.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="p-name">Nome completo</Label>
          <Input
            id="p-name"
            className="h-11 rounded-xl"
            value={form.full_name}
            onChange={set("full_name")}
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="p-headline">Título profissional</Label>
          <Input
            id="p-headline"
            className="h-11 rounded-xl"
            placeholder="Ex.: Estudante de Análise e Desenvolvimento de Sistemas"
            value={form.headline}
            onChange={set("headline")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-phone">Telefone / WhatsApp</Label>
          <Input
            id="p-phone"
            className="h-11 rounded-xl"
            placeholder="(11) 90000-0000"
            value={form.phone}
            onChange={set("phone")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-city">Cidade</Label>
          <Input
            id="p-city"
            className="h-11 rounded-xl"
            placeholder="Ex.: São Paulo, SP"
            value={form.city}
            onChange={set("city")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-linkedin">LinkedIn</Label>
          <Input
            id="p-linkedin"
            className="h-11 rounded-xl"
            placeholder="linkedin.com/in/seu-perfil"
            value={form.linkedin_url}
            onChange={set("linkedin_url")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-resume">Link do currículo</Label>
          <Input
            id="p-resume"
            className="h-11 rounded-xl"
            placeholder="Google Drive, portfólio..."
            value={form.resume_url}
            onChange={set("resume_url")}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="p-about">Sobre você</Label>
        <Textarea
          id="p-about"
          rows={5}
          className="rounded-xl"
          placeholder="Experiências, cursos, projetos e objetivos."
          value={form.about}
          onChange={set("about")}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Salvando..." : "Salvar perfil"}
        </Button>
      </div>
    </form>
  );
}
