import { queryOptions } from "@tanstack/react-query";
import { getOpenJob, listOpenJobs, type JobFilters } from "./jobs.functions";

export const openJobsQuery = (filters: JobFilters = {}) =>
  queryOptions({
    queryKey: ["open-jobs", filters],
    queryFn: () => listOpenJobs({ data: filters }),
  });

export const openJobQuery = (id: string) =>
  queryOptions({
    queryKey: ["open-job", id],
    queryFn: () => getOpenJob({ data: { id } }),
  });
