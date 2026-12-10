import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { JobForm } from "@/components/job-form";
import { PageHero } from "@/components/page-hero";
import { RoleGate } from "@/components/role-gate";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/empresa/vagas/nova")({
  head: () => ({
    meta: [
      { title: "Publicar vaga — Pulse Mais Vagas" },
      { name: "description", content: "Publique uma nova vaga de emprego." },
    ],
  }),
  component: () => (
    <RoleGate role="empresa">
      <NewJob />
    </RoleGate>
  ),
});

function NewJob() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return (
    <>
      <PageHero eyebrow="Nova vaga" title="Publicar uma oportunidade">
        <Link
          to="/empresa"
          className="inline-flex items-center gap-2 text-sm text-primary-foreground/80 hover:text-primary-foreground"
        >
          <ArrowLeft className="size-4" /> Voltar ao painel
        </Link>
      </PageHero>
      <div className="container-page py-10">
        <div className="max-w-4xl rounded-3xl border border-border bg-card p-6 shadow-card md:p-10">
          <JobForm
            submitLabel="Publicar vaga"
            onSubmit={async (values) => {
              const { data, error } = await supabase
                .from("jobs")
                .insert({
                  ...values,
                  salary_range: values.salary_range || null,
                  company_id: user!.id,
                })
                .select("id")
                .single();
              if (error) {
                toast.error("Não foi possível publicar a vaga");
                return;
              }
              queryClient.invalidateQueries({ queryKey: ["my-jobs"] });
              queryClient.invalidateQueries({ queryKey: ["open-jobs"] });
              toast.success("Vaga publicada!");
              navigate({ to: "/empresa/vagas/$jobId", params: { jobId: data.id } });
            }}
          />
        </div>
      </div>
    </>
  );
}
