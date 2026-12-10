import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Briefcase, Eye, Plus, Trash2, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { CONTRACT_TYPES, WORK_MODES, label } from "@/lib/labels";

export const Route = createFileRoute("/_authenticated/empresa/")({
  validateSearch: z.object({ aba: z.enum(["vagas", "perfil"]).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "Painel da empresa — Pulse Mais Vagas" },
      { name: "description", content: "Gerencie suas vagas e candidaturas." },
    ],
  }),
  component: () => (
    <RoleGate role="empresa">
      <CompanyDashboard />
    </RoleGate>
  ),
});

function useCompany() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-company", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("companies")
        .select("*")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

function CompanyDashboard() {
  const { aba } = Route.useSearch();
  const company = useCompany();

  return (
    <>
      <PageHero eyebrow="Painel da empresa" title={company.data?.name ?? "Minha empresa"}>
        <Button asChild variant="hero" size="lg">
          <Link to="/empresa/vagas/nova">
            <Plus /> Publicar nova vaga
          </Link>
        </Button>
      </PageHero>
      <div className="container-page py-10">
        <Tabs defaultValue={aba ?? "vagas"}>
          <TabsList className="h-12 rounded-full p-1">
            <TabsTrigger value="vagas" className="rounded-full px-5">
              Minhas vagas
            </TabsTrigger>
            <TabsTrigger value="perfil" className="rounded-full px-5">
              Perfil da empresa
            </TabsTrigger>
          </TabsList>
          <TabsContent value="vagas" className="mt-8">
            <JobsList />
          </TabsContent>
          <TabsContent value="perfil" className="mt-8">
            {company.data ? (
              <CompanyProfileForm company={company.data} />
            ) : (
              <Skeleton className="h-80 w-full" />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function JobsList() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const jobs = useQuery({
    queryKey: ["my-jobs", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select(
          "id, title, status, work_mode, contract_type, location, created_at, applications(count)",
        )
        .eq("company_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "aberta" | "encerrada" }) => {
      const { error } = await supabase.from("jobs").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["open-jobs"] });
      toast.success("Vaga atualizada");
    },
    onError: () => toast.error("Não foi possível atualizar a vaga"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("jobs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["open-jobs"] });
      toast.success("Vaga excluída");
    },
    onError: () => toast.error("Não foi possível excluir a vaga"),
  });

  if (jobs.isPending) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (jobs.isError)
    return <p className="text-destructive">Não foi possível carregar suas vagas.</p>;

  const total = jobs.data.length;
  const open = jobs.data.filter((j) => j.status === "aberta").length;
  const applicants = jobs.data.reduce((acc, j) => acc + (j.applications?.[0]?.count ?? 0), 0);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<Briefcase />} label="Vagas publicadas" value={total} />
        <Stat icon={<Eye />} label="Vagas abertas" value={open} accent="success" />
        <Stat
          icon={<Users />}
          label="Candidaturas recebidas"
          value={applicants}
          accent="highlight"
        />
      </div>

      {total === 0 ? (
        <div className="rounded-3xl border border-dashed border-primary/25 p-14 text-center">
          <p className="text-lg font-semibold text-primary">Você ainda não publicou vagas</p>
          <p className="mt-2 text-muted-foreground">
            Publique a primeira e comece a receber candidaturas.
          </p>
          <Button asChild className="mt-6">
            <Link to="/empresa/vagas/nova">
              <Plus /> Publicar vaga
            </Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          {jobs.data.map((job) => {
            const count = job.applications?.[0]?.count ?? 0;
            return (
              <div
                key={job.id}
                className="flex flex-col gap-4 border-b border-border p-5 last:border-0 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/empresa/vagas/$jobId"
                      params={{ jobId: job.id }}
                      className="truncate text-lg font-semibold text-primary hover:underline"
                    >
                      {job.title}
                    </Link>
                    <Badge variant={job.status === "aberta" ? "success" : "muted"}>
                      {job.status === "aberta" ? "Aberta" : "Encerrada"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {job.location} · {label(WORK_MODES, job.work_mode)} ·{" "}
                    {label(CONTRACT_TYPES, job.contract_type)} ·{" "}
                    {formatDistanceToNow(new Date(job.created_at), {
                      addSuffix: true,
                      locale: ptBR,
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm">
                    <Link to="/empresa/vagas/$jobId" params={{ jobId: job.id }}>
                      <Users /> {count} {count === 1 ? "candidato" : "candidatos"}
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={toggle.isPending}
                    onClick={() =>
                      toggle.mutate({
                        id: job.id,
                        status: job.status === "aberta" ? "encerrada" : "aberta",
                      })
                    }
                  >
                    {job.status === "aberta" ? "Encerrar" : "Reabrir"}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="icon" variant="ghost" aria-label="Excluir vaga">
                        <Trash2 className="text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir esta vaga?</AlertDialogTitle>
                        <AlertDialogDescription>
                          A vaga e todas as candidaturas recebidas serão apagadas. Prefira
                          "Encerrar" se quiser manter o histórico.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate(job.id)}>
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent?: "success" | "highlight";
}) {
  const iconClass =
    accent === "success"
      ? "bg-success/15 text-success"
      : accent === "highlight"
        ? "bg-highlight/25 text-highlight-foreground"
        : "bg-secondary text-primary";
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <div
        className={`flex size-12 items-center justify-center rounded-xl [&_svg]:size-6 ${iconClass}`}
      >
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-primary">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

type Company = {
  id: string;
  name: string;
  sector: string | null;
  city: string | null;
  website: string | null;
  description: string | null;
};

function CompanyProfileForm({ company }: { company: Company }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: company.name,
    sector: company.sector ?? "",
    city: company.city ?? "",
    website: company.website ?? "",
    description: company.description ?? "",
  });
  useEffect(() => {
    setForm({
      name: company.name,
      sector: company.sector ?? "",
      city: company.city ?? "",
      website: company.website ?? "",
      description: company.description ?? "",
    });
  }, [company]);

  const save = useMutation({
    mutationFn: async () => {
      const website = form.website.trim();
      const { error } = await supabase
        .from("companies")
        .update({
          name: form.name.trim().slice(0, 120),
          sector: form.sector.trim().slice(0, 80) || null,
          city: form.city.trim().slice(0, 80) || null,
          website: website ? (/^https?:\/\//.test(website) ? website : `https://${website}`) : null,
          description: form.description.trim().slice(0, 3000) || null,
        })
        .eq("id", company.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-company"] });
      toast.success("Perfil da empresa salvo");
    },
    onError: () => toast.error("Não foi possível salvar"),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Informe o nome da empresa");
      return;
    }
    save.mutate();
  }

  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      onSubmit={submit}
      className="max-w-3xl space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card md:p-8"
    >
      <p className="text-sm text-muted-foreground">
        Essas informações aparecem para os candidatos nas suas vagas.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="c-name">Nome da empresa</Label>
          <Input id="c-name" className="h-11 rounded-xl" value={form.name} onChange={set("name")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="c-sector">Setor</Label>
          <Input
            id="c-sector"
            className="h-11 rounded-xl"
            placeholder="Ex.: Tecnologia"
            value={form.sector}
            onChange={set("sector")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="c-city">Cidade</Label>
          <Input
            id="c-city"
            className="h-11 rounded-xl"
            placeholder="Ex.: São Paulo, SP"
            value={form.city}
            onChange={set("city")}
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="c-site">Site</Label>
          <Input
            id="c-site"
            className="h-11 rounded-xl"
            placeholder="www.suaempresa.com.br"
            value={form.website}
            onChange={set("website")}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="c-desc">Sobre a empresa</Label>
        <Textarea
          id="c-desc"
          rows={5}
          className="rounded-xl"
          value={form.description}
          onChange={set("description")}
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
