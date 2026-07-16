import { sql } from "@/lib/neon";
import PengawasanClient from "./PengawasanClient";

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

type ActivitySupervision = {
  id: number;
  activity_plan_id: number;

  monitored_by: string | null;
  monitored_at: string | null; // YYYY-MM-DD
  monitoring_note: string | null;

  evaluated_at: string | null; // YYYY-MM-DD
  evaluation_score: number | null; // 0-100
  evaluation_note: string | null;
  recommendation: string | null;
};

function normalizeToYYYYMMDD(dateStr: string) {
  if (!dateStr) return "";
  if (dateStr.includes("T")) return dateStr.slice(0, 10);
  return dateStr;
}

type JoinedRow = {
  plan_id: number;
  name: string;
  activity_date: string;
  location: string;
  goal: string;
  status: ActivityStatus;

  supervision_id: number | null;
  activity_plan_id: number | null;

  monitored_by: string | null;
  monitored_at: string | null;
  monitoring_note: string | null;

  evaluated_at: string | null;
  evaluation_score: number | null;
  evaluation_note: string | null;
  recommendation: string | null;
};

export default async function PengawasanPage() {
  const ONLY_APPROVED = true;

  const rows = (await sql`
    SELECT
      p.id as plan_id,
      p.name,
      p.activity_date::text as activity_date,
      p.location,
      p.goal,
      p.status,

      s.id as supervision_id,
      s.activity_plan_id as activity_plan_id,
      s.monitored_by,
      s.monitored_at::text as monitored_at,
      s.monitoring_note,
      s.evaluated_at::text as evaluated_at,
      s.evaluation_score,
      s.evaluation_note,
      s.recommendation
    FROM public.activity_plans p
    LEFT JOIN public.activity_supervisions s
      ON s.activity_plan_id = p.id
    WHERE (${ONLY_APPROVED}::boolean = false OR p.status = 'Disetujui')
    ORDER BY p.activity_date DESC, p.id DESC
  `) as JoinedRow[];

  const plans: ActivityPlan[] = [];
  const supervisions: ActivitySupervision[] = [];

  for (const r of rows) {
    plans.push({
      id: Number(r.plan_id),
      name: String(r.name ?? ""),
      activity_date: normalizeToYYYYMMDD(String(r.activity_date ?? "")),
      location: String(r.location ?? ""),
      goal: String(r.goal ?? ""),
      status: String(r.status ?? "Direncanakan") as ActivityStatus,
    });

    if (r.supervision_id != null) {
      supervisions.push({
        id: Number(r.supervision_id),
        activity_plan_id: Number(r.plan_id),

        monitored_by: r.monitored_by ?? null,
        monitored_at: r.monitored_at ? normalizeToYYYYMMDD(String(r.monitored_at)) : null,
        monitoring_note: r.monitoring_note ?? null,

        evaluated_at: r.evaluated_at ? normalizeToYYYYMMDD(String(r.evaluated_at)) : null,
        evaluation_score: r.evaluation_score == null ? null : Number(r.evaluation_score),
        evaluation_note: r.evaluation_note ?? null,
        recommendation: r.recommendation ?? null,
      });
    }
  }

  return (
    <PengawasanClient
      initialPlans={plans}
      initialSupervisions={supervisions}
      onlyApproved={ONLY_APPROVED}
    />
  );
}