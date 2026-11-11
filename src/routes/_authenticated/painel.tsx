import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { dashboardPathFor, type AppRole } from "@/lib/labels";

export const Route = createFileRoute("/_authenticated/painel")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.user.id)
      .maybeSingle();
    throw redirect({ to: dashboardPathFor((data?.role ?? null) as AppRole | null), replace: true });
  },
  head: () => ({ meta: [{ title: "Meu painel — Pulse Mais Vagas" }] }),
});
