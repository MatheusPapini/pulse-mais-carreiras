import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONTRACT_TYPES, LEVELS, WORK_MODES } from "@/lib/labels";

export const jobSchema = z.object({
  title: z.string().trim().min(3, "Informe o título da vaga").max(120),
  location: z.string().trim().min(2, "Informe a cidade ou região").max(120),
  work_mode: z.enum(["presencial", "remoto", "hibrido"]),
  contract_type: z.enum(["clt", "pj", "estagio", "aprendiz", "trainee", "temporario"]),
  level: z.enum(["estagio", "junior", "pleno", "senior"]),
  salary_range: z.string().trim().max(80).optional().or(z.literal("")),
  description: z.string().trim().min(20, "Descreva a vaga (mínimo 20 caracteres)").max(5000),
  requirements: z.string().trim().max(5000),
  benefits: z.string().trim().max(3000),
  status: z.enum(["aberta", "encerrada"]),
});

export type JobFormValues = z.infer<typeof jobSchema>;

export const emptyJob: JobFormValues = {
  title: "",
  location: "",
  work_mode: "presencial",
  contract_type: "clt",
  level: "junior",
  salary_range: "",
  description: "",
  requirements: "",
  benefits: "",
  status: "aberta",
};

function OptionSelect({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: Record<string, string>;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="h-11 rounded-xl">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(options).map(([k, v]) => (
          <SelectItem key={k} value={k}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function JobForm({
  initial = emptyJob,
  submitLabel,
  onSubmit,
  showStatus = false,
}: {
  initial?: JobFormValues;
  submitLabel: string;
  onSubmit: (values: JobFormValues) => Promise<void>;
  showStatus?: boolean;
}) {
  const [values, setValues] = useState<JobFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof JobFormValues, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof JobFormValues>(key: K, v: JobFormValues[K]) =>
    setValues((s) => ({ ...s, [key]: v }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = jobSchema.safeParse(values);
    if (!parsed.success) {
      const errs: Partial<Record<keyof JobFormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        errs[issue.path[0] as keyof JobFormValues] ??= issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSubmit(parsed.data);
    } finally {
      setSaving(false);
    }
  }

  const err = (k: keyof JobFormValues) =>
    errors[k] ? <p className="text-sm text-destructive">{errors[k]}</p> : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Título da vaga</Label>
          <Input
            id="title"
            className="h-11 rounded-xl"
            placeholder="Ex.: Desenvolvedor(a) Front-end Júnior"
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
          />
          {err("title")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Local</Label>
          <Input
            id="location"
            className="h-11 rounded-xl"
            placeholder="Ex.: São Paulo, SP"
            value={values.location}
            onChange={(e) => set("location", e.target.value)}
          />
          {err("location")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="salary">Faixa salarial (opcional)</Label>
          <Input
            id="salary"
            className="h-11 rounded-xl"
            placeholder="Ex.: R$ 2.500 – R$ 3.500"
            value={values.salary_range ?? ""}
            onChange={(e) => set("salary_range", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="work_mode">Modalidade</Label>
          <OptionSelect
            id="work_mode"
            value={values.work_mode}
            onChange={(v) => set("work_mode", v as JobFormValues["work_mode"])}
            options={WORK_MODES}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contract_type">Tipo de contrato</Label>
          <OptionSelect
            id="contract_type"
            value={values.contract_type}
            onChange={(v) => set("contract_type", v as JobFormValues["contract_type"])}
            options={CONTRACT_TYPES}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="level">Nível</Label>
          <OptionSelect
            id="level"
            value={values.level}
            onChange={(v) => set("level", v as JobFormValues["level"])}
            options={LEVELS}
          />
        </div>
        {showStatus && (
          <div className="space-y-2">
            <Label htmlFor="status">Situação</Label>
            <OptionSelect
              id="status"
              value={values.status}
              onChange={(v) => set("status", v as JobFormValues["status"])}
              options={{ aberta: "Aberta — recebendo candidaturas", encerrada: "Encerrada" }}
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Sobre a vaga</Label>
        <Textarea
          id="description"
          rows={6}
          className="rounded-xl"
          placeholder="Conte o dia a dia, responsabilidades e o time."
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
        />
        {err("description")}
      </div>
      <div className="space-y-2">
        <Label htmlFor="requirements">Requisitos</Label>
        <Textarea
          id="requirements"
          rows={5}
          className="rounded-xl"
          placeholder="Um requisito por linha"
          value={values.requirements}
          onChange={(e) => set("requirements", e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="benefits">Benefícios</Label>
        <Textarea
          id="benefits"
          rows={4}
          className="rounded-xl"
          placeholder="Um benefício por linha"
          value={values.benefits}
          onChange={(e) => set("benefits", e.target.value)}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
