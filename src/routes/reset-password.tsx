import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — Pulse Mais Vagas" },
      { name: "description", content: "Crie uma nova senha para sua conta Pulse Mais Vagas." },
      { property: "og:title", content: "Redefinir senha — Pulse Mais Vagas" },
      {
        property: "og:description",
        content: "Crie uma nova senha para sua conta Pulse Mais Vagas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      toast.error("As senhas não conferem.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error("O link expirou ou é inválido. Solicite um novo.");
      return;
    }
    toast.success("Senha atualizada!");
    navigate({ to: "/painel", replace: true });
  }

  return (
    <div className="container-page flex justify-center py-20">
      <form
        onSubmit={submit}
        className="w-full max-w-md space-y-5 rounded-3xl border border-border bg-card p-8 shadow-card"
      >
        <div className="flex size-14 items-center justify-center rounded-2xl bg-highlight/25">
          <KeyRound className="size-7 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-primary">Crie uma nova senha</h1>
        <div className="space-y-2">
          <Label htmlFor="pw">Nova senha</Label>
          <Input
            id="pw"
            type="password"
            className="h-12 rounded-xl"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw2">Confirmar senha</Label>
          <Input
            id="pw2"
            type="password"
            className="h-12 rounded-xl"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Salvando..." : "Salvar nova senha"}
        </Button>
      </form>
    </div>
  );
}
