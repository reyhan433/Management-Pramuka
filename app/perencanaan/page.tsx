import { sql } from "@/lib/neon";
import PerencanaanClient from "./PerencanaanClient";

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
  budget: number;
};

function normalizeToYYYYMMDD(dateStr: string) {
  if (!dateStr) return "";
  if (dateStr.includes("T")) return dateStr.slice(0, 10);
  return dateStr;
}

export default async function PerencanaanPage() {
  const rows = (await sql`
    SELECT
      id,
      name,
      activity_date::text as activity_date,
      location,
      goal,
      status,
      budget
    FROM public.activity_plans
    ORDER BY activity_date DESC, id DESC
  `) as any[];

  const initialItems: ActivityPlan[] = rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name ?? ""),
    activity_date: normalizeToYYYYMMDD(String(r.activity_date ?? "")),
    location: String(r.location ?? ""),
    goal: String(r.goal ?? ""),
    status: String(r.status ?? "Direncanakan") as ActivityStatus,
    budget: Number(r.budget ?? 0),
  }));

  return <PerencanaanClient initialItems={initialItems} />;
}