import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Briefcase, GraduationCap, MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import hero from "@/assets/hero-jovens.jpg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusDecor } from "@/components/plus-decor";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { dashboardPathFor, safeRedirect, type AppRole } from "@/lib/labels";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
  tipo: z.enum(["empresa", "candidato"]).optional().catch(undefined),
  modo: z.enum(["entrar", "cadastro"]).optional().catch(undefined),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Pulse Mais Vagas" },
      {
        name: "description",
        content: "Acesse sua conta de candidato ou de empresa na Pulse Mais Vagas.",
      },
      { property: "og:title", content: "Entrar ou criar conta — Pulse Mais Vagas" },
      {
        property: "og:description",
        content: "Acesse sua conta de candidato ou de empresa na Pulse Mais Vagas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "entrar" | "cadastro" | "recuperar";

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, role, ready } = useAuth();
  const [mode, setMode] = useState<Mode>(search.modo ?? "entrar");
  const [accountType, setAccountType] = useState<AppRole>(search.tipo ?? "candidato");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");

  useEffect(() => {
    if (search.modo) setMode(search.modo);
    if (search.tipo) setAccountType(search.tipo);
  }, [search.modo, search.tipo]);

  // Already signed in: go to the intended page or the right dashboard.
  useEffect(() => {
    if (!ready || !user) return;
    const target = safeRedirect(search.redirect) ?? dashboardPathFor(role);
    navigate({ to: target, replace: true });
  }, [ready, user, role, search.redirect, navigate]);

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      toast.error(
        error.message.includes("Email not confirmed")
          ? "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada."
          : "E-mail ou senha incorretos.",
      );
    }
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (accountType === "empresa" && !companyName.trim()) {
      toast.error("Informe o nome da empresa.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin + (safeRedirect(search.redirect) ?? ""),
        data: {
          account_type: accountType,
          full_name: fullName.trim(),
          company_name: accountType === "empresa" ? companyName.trim() : undefined,
        },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(
        error.message.toLowerCase().includes("registered")
          ? "Este e-mail já possui cadastro. Faça login."
          : "Não foi possível criar a conta. Verifique os dados.",
      );
      return;
    }
    if (!data.session) setSentTo(email.trim());
  }

  async function handleRecover(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error("Não foi possível enviar o e-mail. Tente novamente.");
      return;
    }
    toast.success("Enviamos um link para redefinir sua senha.");
    setMode("entrar");
  }

  return (
    <div className="grid min-h-[calc(100vh-5rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img
          src={hero}
          alt=""
          width={1920}
          height={1088}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-hero-overlay" />
        <PlusDecor color="amarelo" className="absolute right-16 top-16 w-16 animate-float" />
        <PlusDecor
          color="verde"
          className="absolute bottom-24 right-32 w-12 animate-float [animation-delay:2s]"
        />
        <div className="relative flex h-full flex-col justify-end p-14 text-primary-foreground">
          <p className="text-lg font-medium text-highlight">Pulse Mais Vagas</p>
          <h2 className="mt-3 max-w-md text-4xl font-bold leading-tight">
            Talento tem em todo lugar. Oportunidade, a gente aproxima.
          </h2>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-14">
        <div className="w-full max-w-md">
          {sentTo ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-success/15">
                <MailCheck className="size-8 text-success" />
              </div>
              <h1 className="text-2xl font-bold text-primary">Confirme seu e-mail</h1>
              <p className="text-muted-foreground">
                Enviamos um link de confirmação para{" "}
                <strong className="text-primary">{sentTo}</strong>. Clique nele para ativar sua
                conta e depois faça login.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSentTo(null);
                  setMode("entrar");
                }}
              >
                Voltar para o login
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-bold text-primary">
                {mode === "entrar" && "Bem-vindo(a) de volta"}
                {mode === "cadastro" && "Crie sua conta"}
                {mode === "recuperar" && "Recuperar senha"}
              </h1>
              <p className="mt-2 text-muted-foreground">
                {mode === "entrar" && "Entre com seu e-mail e senha."}
                {mode === "cadastro" && "Escolha o tipo de conta e preencha seus dados."}
                {mode === "recuperar" && "Informe seu e-mail para receber um link de redefinição."}
              </p>

              {mode !== "recuperar" && (
                <div className="mt-8 grid grid-cols-2 rounded-full bg-muted p-1">
                  {(["entrar", "cadastro"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={cn(
                        "rounded-full py-2.5 text-sm font-semibold transition-all",
                        mode === m
                          ? "bg-background text-primary shadow-card"
                          : "text-muted-foreground",
                      )}
                    >
                      {m === "entrar" ? "Entrar" : "Criar conta"}
                    </button>
                  ))}
                </div>
              )}

              {mode === "entrar" && (
                <form onSubmit={handleSignIn} className="mt-8 space-y-5">
                  <Field
                    id="email"
                    label="E-mail"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    autoComplete="email"
                  />
                  <Field
                    id="password"
                    label="Senha"
                    type="password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="current-password"
                  />
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => setMode("recuperar")}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={loading}>
                    {loading ? "Entrando..." : "Entrar"}
                  </Button>
                </form>
              )}

              {mode === "cadastro" && (
                <form onSubmit={handleSignUp} className="mt-8 space-y-5">
                  <div
                    className="grid grid-cols-2 gap-3"
                    role="radiogroup"
                    aria-label="Tipo de conta"
                  >
                    <TypeCard
                      active={accountType === "candidato"}
                      onClick={() => setAccountType("candidato")}
                      icon={<GraduationCap className="size-6" />}
                      title="Sou candidato"
                      text="Quero me candidatar"
                    />
                    <TypeCard
                      active={accountType === "empresa"}
                      onClick={() => setAccountType("empresa")}
                      icon={<Briefcase className="size-6" />}
                      title="Sou empresa"
                      text="Quero publicar vagas"
                    />
                  </div>
                  {accountType === "empresa" && (
                    <Field
                      id="company"
                      label="Nome da empresa"
                      value={companyName}
                      onChange={setCompanyName}
                      autoComplete="organization"
                    />
                  )}
                  <Field
                    id="name"
                    label={accountType === "empresa" ? "Seu nome (responsável)" : "Nome completo"}
                    value={fullName}
                    onChange={setFullName}
                    autoComplete="name"
                    required
                  />
                  <Field
                    id="email"
                    label="E-mail"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    autoComplete="email"
                  />
                  <Field
                    id="password"
                    label="Senha (mín. 6 caracteres)"
                    type="password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                  />
                  <Button type="submit" size="lg" className="w-full" disabled={loading}>
                    {loading
                      ? "Criando conta..."
                      : accountType === "empresa"
                        ? "Criar conta de empresa"
                        : "Criar conta de candidato"}
                  </Button>
                </form>
              )}

              {mode === "recuperar" && (
                <form onSubmit={handleRecover} className="mt-8 space-y-5">
                  <Field
                    id="email"
                    label="E-mail"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    autoComplete="email"
                  />
                  <Button type="submit" size="lg" className="w-full" disabled={loading}>
                    {loading ? "Enviando..." : "Enviar link"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setMode("entrar")}
                  >
                    Voltar
                  </Button>
                </form>
              )}

              <p className="mt-8 text-center text-xs text-muted-foreground">
                Ao continuar você concorda em compartilhar seus dados de perfil com as empresas às
                quais se candidatar.{" "}
                <Link to="/vagas" className="font-medium text-primary hover:underline">
                  Ver vagas
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  required = true,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 rounded-xl"
      />
    </div>
  );
}

function TypeCard({
  active,
  onClick,
  icon,
  title,
  text,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition-all",
        active ? "border-primary bg-secondary" : "border-border hover:border-primary/40",
      )}
    >
      <span
        className={cn(
          "rounded-xl p-2",
          active ? "bg-primary text-primary-foreground" : "bg-muted text-primary",
        )}
      >
        {icon}
      </span>
      <span className="font-semibold text-primary">{title}</span>
      <span className="text-xs text-muted-foreground">{text}</span>
    </button>
  );
}
