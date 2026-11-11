import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowUpRight, Building2, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CONTRACT_TYPES, LEVELS, WORK_MODES, label } from "@/lib/labels";
import type { JobListItem } from "@/lib/jobs.functions";

export function JobCard({ job }: { job: JobListItem }) {
  return (
    <Link
      to="/vagas/$jobId"
      params={{ jobId: job.id }}
      className="group relative flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-card transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-lg font-bold text-primary">
          {job.companies?.name?.charAt(0).toUpperCase() ?? "?"}
        </div>
        <ArrowUpRight className="size-5 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-success" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold leading-snug text-primary">{job.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Building2 className="size-4" /> {job.companies?.name}
        </p>
        {job.location && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4" /> {job.location}
          </p>
        )}
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <Badge variant="soft">{label(WORK_MODES, job.work_mode)}</Badge>
        <Badge variant="success">{label(CONTRACT_TYPES, job.contract_type)}</Badge>
        <Badge variant="highlight">{label(LEVELS, job.level)}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        Publicada{" "}
        {formatDistanceToNow(new Date(job.created_at), { addSuffix: true, locale: ptBR })}
      </p>
    </Link>
  );
}
