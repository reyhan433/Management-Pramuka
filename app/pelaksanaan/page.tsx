import { sql } from "@/lib/neon";
import PelaksanaanClient from "./PelaksanaanClient";

export const runtime = "nodejs";
export const revalidate = 10;

type ActivityStatus = "Direncanakan" | "Disetujui";

type ActivityPlan = {
  id: number;
  name: string;
  activity_date: string; // YYYY-MM-DD
  location: string;
  goal: string;
  status: ActivityStatus;
};

type ExecutionDetail = {
  id: number;
  activity_plan_id: number;
  description: string | null;
  report: string | null;
  photos: string[]; // array url
};

function normalizeToYYYYMMDD(dateStr: string) {
  if (!dateStr) return "";
  if (dateStr.includes("T")) return dateStr.slice(0, 10);
  return dateStr;
}

function parsePhotos(val: any): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(String);

  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  // kalau Neon mengembalikan object json
  if (typeof val === "object") {
    try {
      if (Array.isArray(val)) return val.map(String);
    } catch {
      return [];
    }
  }

  return [];
}

type JoinedRow = {
  // plan
  plan_id: number;
  name: string;
  activity_date: string;
  location: string;
  goal: string;
  status: ActivityStatus;

  // execution (nullable)
  execution_id: number | null;
  description: string | null;
  report: string | null;
  photos: any;
};

export default async function PelaksanaanPage() {
  // 1 query saja (lebih cepat daripada 2 endpoint + 2 query)
  const rows = (await sql`
    SELECT
      p.id as plan_id,
      p.name,
      p.activity_date::text as activity_date,
      p.location,
      p.goal,
      p.status,
      e.id as execution_id,
      e.description,
      e.report,
      e.photos
    FROM public.activity_plans p
    LEFT JOIN public.activity_executions e
      ON e.activity_plan_id = p.id
    WHERE p.status = 'Disetujui'
    ORDER BY p.activity_date DESC, p.id DESC
  `) as JoinedRow[];

  const plans: ActivityPlan[] = [];
  const executions: ExecutionDetail[] = [];

  for (const r of rows) {
    plans.push({
      id: Number(r.plan_id),
      name: String(r.name ?? ""),
      activity_date: normalizeToYYYYMMDD(String(r.activity_date ?? "")),
      location: String(r.location ?? ""),
      goal: String(r.goal ?? ""),
      status: String(r.status ?? "Direncanakan") as ActivityStatus,
    });

    if (r.execution_id != null) {
      executions.push({
        id: Number(r.execution_id),
        activity_plan_id: Number(r.plan_id),
        description: r.description ?? null,
        report: r.report ?? null,
        photos: parsePhotos(r.photos),
      });
    }
  }

  return <PelaksanaanClient initialPlans={plans} initialExecutions={executions} />;
}