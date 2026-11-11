export type AppRole = "empresa" | "candidato";

export const WORK_MODES = {
  presencial: "Presencial",
  remoto: "Remoto",
  hibrido: "Híbrido",
} as const;

export const CONTRACT_TYPES = {
  clt: "CLT",
  pj: "PJ",
  estagio: "Estágio",
  aprendiz: "Jovem Aprendiz",
  trainee: "Trainee",
  temporario: "Temporário",
} as const;

export const LEVELS = {
  estagio: "Estágio",
  junior: "Júnior",
  pleno: "Pleno",
  senior: "Sênior",
} as const;

export const APPLICATION_STATUS = {
  enviada: "Enviada",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  recusada: "Não selecionado(a)",
} as const;

export type WorkMode = keyof typeof WORK_MODES;
export type ContractType = keyof typeof CONTRACT_TYPES;
export type Level = keyof typeof LEVELS;
export type ApplicationStatus = keyof typeof APPLICATION_STATUS;

export function label<T extends Record<string, string>>(map: T, key: string | null | undefined) {
  if (!key) return "";
  return (map as Record<string, string>)[key] ?? key;
}

/** Where each kind of account lands after signing in. */
export function dashboardPathFor(role: AppRole | null | undefined): "/empresa" | "/candidato" {
  return role === "empresa" ? "/empresa" : "/candidato";
}

/** Only same-site paths are accepted as a post-login destination. */
export function safeRedirect(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}
