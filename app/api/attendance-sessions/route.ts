import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(r: any) {
  return Array.isArray(r) ? r : r?.rows ?? [];
}
const num = (x: any) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

export async function GET() {
  try {
    // list sesi + rekap jumlah status
    const result = await sql`
      SELECT
        s.id AS session_id,
        s.activity_plan_id,
        s.session_date,
        s.note,
        COALESCE(SUM(CASE WHEN r.status='Hadir' THEN 1 ELSE 0 END),0)::int AS hadir,
        COALESCE(SUM(CASE WHEN r.status='Izin' THEN 1 ELSE 0 END),0)::int AS izin,
        COALESCE(SUM(CASE WHEN r.status='Sakit' THEN 1 ELSE 0 END),0)::int AS sakit,
        COALESCE(SUM(CASE WHEN r.status='Alpa' THEN 1 ELSE 0 END),0)::int AS alpa
      FROM attendance_sessions s
      LEFT JOIN attendance_records r ON r.session_id = s.id
      GROUP BY s.id
      ORDER BY s.id DESC
    `;
    return NextResponse.json({ data: rowsOf(result) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal memuat sesi absensi." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const activity_plan_id = num(body.activity_plan_id);
    const session_date = String(body.session_date ?? "").trim(); // YYYY-MM-DD
    const note = body.note != null ? String(body.note) : null;

    if (!activity_plan_id) {
      return NextResponse.json({ error: "activity_plan_id wajib." }, { status: 400 });
    }
    if (!session_date) {
      return NextResponse.json({ error: "session_date wajib." }, { status: 400 });
    }

    // upsert by activity_plan_id
    const result = await sql`
      INSERT INTO attendance_sessions (activity_plan_id, session_date, note)
      VALUES (${activity_plan_id}, ${session_date}::date, ${note})
      ON CONFLICT (activity_plan_id)
      DO UPDATE SET session_date = EXCLUDED.session_date, note = EXCLUDED.note
      RETURNING id AS session_id, activity_plan_id, session_date, note
    `;

    return NextResponse.json({ data: rowsOf(result)[0] }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal membuat sesi absensi." }, { status: 500 });
  }
}