import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

export const runtime = "nodejs";

function toRows<T>(result: any): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result?.rows && Array.isArray(result.rows)) return result.rows as T[];
  return [];
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const activity_plan_id = Number(body.activity_plan_id);
    if (!Number.isFinite(activity_plan_id) || activity_plan_id <= 0) {
      return NextResponse.json(
        { error: "activity_plan_id wajib dan harus angka." },
        { status: 400 }
      );
    }

    const monitored_by = body.monitored_by ? String(body.monitored_by) : null;
    const monitored_at = body.monitored_at ? String(body.monitored_at) : null; // YYYY-MM-DD
    const monitoring_note = body.monitoring_note ? String(body.monitoring_note) : null;

    const evaluated_at = body.evaluated_at ? String(body.evaluated_at) : null; // YYYY-MM-DD
    const evaluation_score =
      body.evaluation_score === null ||
      body.evaluation_score === undefined ||
      body.evaluation_score === ""
        ? null
        : Number(body.evaluation_score);

    if (evaluation_score !== null) {
      if (!Number.isFinite(evaluation_score) || evaluation_score < 0 || evaluation_score > 100) {
        return NextResponse.json({ error: "evaluation_score harus 0-100." }, { status: 400 });
      }
    }

    const evaluation_note = body.evaluation_note ? String(body.evaluation_note) : null;
    const recommendation = body.recommendation ? String(body.recommendation) : null;

    // UPSERT TANPA UNIQUE CONSTRAINT:
    // 1) coba UPDATE by activity_plan_id
    // 2) kalau tidak ada row, INSERT
    const result = await sql`
      WITH up AS (
        UPDATE public.activity_supervisions
        SET
          monitored_by = ${monitored_by},
          monitored_at = ${monitored_at}::date,
          monitoring_note = ${monitoring_note},
          evaluated_at = ${evaluated_at}::date,
          evaluation_score = ${evaluation_score},
          evaluation_note = ${evaluation_note},
          recommendation = ${recommendation},
          updated_at = now()
        WHERE activity_plan_id = ${activity_plan_id}
        RETURNING *
      )
      INSERT INTO public.activity_supervisions (
        activity_plan_id,
        monitored_by, monitored_at, monitoring_note,
        evaluated_at, evaluation_score, evaluation_note, recommendation,
        updated_at
      )
      SELECT
        ${activity_plan_id},
        ${monitored_by}, ${monitored_at}::date, ${monitoring_note},
        ${evaluated_at}::date, ${evaluation_score}, ${evaluation_note}, ${recommendation},
        now()
      WHERE NOT EXISTS (SELECT 1 FROM up)
      RETURNING *
    `;

    // Kalau UPDATE berhasil, INSERT tidak jalan → tapi query di atas hanya return dari INSERT.
    // Maka kita perlu ambil row dari UPDATE kalau INSERT kosong:
    const inserted = toRows<any>(result)[0];

    if (inserted) return NextResponse.json({ data: inserted }, { status: 201 });

    // fallback: ambil row terbaru (hasil update)
    const updatedRes = await sql`
      SELECT *
      FROM public.activity_supervisions
      WHERE activity_plan_id = ${activity_plan_id}
      ORDER BY updated_at DESC, id DESC
      LIMIT 1
    `;
    const updated = toRows<any>(updatedRes)[0];

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (e: any) {
    console.error("POST /api/activity-supervisions error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal menyimpan pengawasan." }, { status: 500 });
  }
}