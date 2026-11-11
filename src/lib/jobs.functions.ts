import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend não configurado");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

const JOB_FIELDS =
  "id, title, location, work_mode, contract_type, level, salary_range, created_at, company_id, companies(name, city, sector)";

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  workMode: z.enum(["presencial", "remoto", "hibrido"]).optional(),
  contractType: z.enum(["clt", "pj", "estagio", "aprendiz", "trainee", "temporario"]).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export type JobFilters = z.infer<typeof listSchema>;

export const listOpenJobs = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => listSchema.parse(data ?? {}))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    let query = supabase
      .from("jobs")
      .select(JOB_FIELDS)
      .eq("status", "aberta")
      .order("created_at", { ascending: false })
      .limit(data.limit ?? 60);

    const term = data.q?.replace(/[%,()*\\]/g, " ").trim();
    if (term) query = query.or(`title.ilike.%${term}%,location.ilike.%${term}%`);
    if (data.workMode) query = query.eq("work_mode", data.workMode);
    if (data.contractType) query = query.eq("contract_type", data.contractType);

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const getOpenJob = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: job, error } = await supabase
      .from("jobs")
      .select(
        "id, title, description, requirements, benefits, location, work_mode, contract_type, level, salary_range, status, created_at, company_id, companies(name, city, sector, website, description)",
      )
      .eq("id", data.id)
      .eq("status", "aberta")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return job;
  });

export type JobListItem = Awaited<ReturnType<typeof listOpenJobs>>[number];
export type JobDetail = NonNullable<Awaited<ReturnType<typeof getOpenJob>>>;
