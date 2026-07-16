import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

export const runtime = "nodejs";

function toRows<T>(result: any): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result?.rows && Array.isArray(result.rows)) return result.rows as T[];
  return [];
}

export async function GET() {
  try {
    const result = await sql`
      SELECT id, activity_plan_id, description, report, photos
      FROM public.activity_executions
      ORDER BY id DESC
    `;
    return NextResponse.json({ data: toRows(result) }, { status: 200 });
  } catch (e: any) {
    console.error("GET /api/activity-executions error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal mengambil data." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const activity_plan_id = Number(body.activity_plan_id);

    if (!Number.isFinite(activity_plan_id) || activity_plan_id <= 0) {
      return NextResponse.json({ error: "activity_plan_id wajib." }, { status: 400 });
    }

    const description = body.description != null ? String(body.description) : null;
    const report = body.report != null ? String(body.report) : null;

    const photosRaw = body.photos;
    const photos = Array.isArray(photosRaw)
      ? photosRaw.map((x: any) => String(x)).filter(Boolean)
      : [];

    // UPSERT tanpa perlu UNIQUE(activity_plan_id):
    // 1) update by plan_id, 2) kalau tidak ada insert
    const result = await sql`
      WITH up AS (
        UPDATE public.activity_executions
        SET
          description = ${description},
          report = ${report},
          photos = ${JSON.stringify(photos)}::jsonb,
          updated_at = now()
        WHERE activity_plan_id = ${activity_plan_id}
        RETURNING *
      )
      INSERT INTO public.activity_executions (activity_plan_id, description, report, photos, updated_at)
      SELECT
        ${activity_plan_id}, ${description}, ${report}, ${JSON.stringify(photos)}::jsonb, now()
      WHERE NOT EXISTS (SELECT 1 FROM up)
      RETURNING *
    `;

    const inserted = toRows<any>(result)[0];
    if (inserted) return NextResponse.json({ data: inserted }, { status: 201 });

    // fallback: ambil hasil update
    const updatedRes = await sql`
      SELECT *
      FROM public.activity_executions
      WHERE activity_plan_id = ${activity_plan_id}
      ORDER BY updated_at DESC, id DESC
      LIMIT 1
    `;
    const updated = toRows<any>(updatedRes)[0];

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (e: any) {
    console.error("POST /api/activity-executions error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal menyimpan data." }, { status: 500 });
  }
}