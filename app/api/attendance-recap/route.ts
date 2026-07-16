import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(r: any) {
  return Array.isArray(r) ? r : r?.rows ?? [];
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const month = String(url.searchParams.get("month") ?? "").trim(); // YYYY-MM

    if (!month || month.length !== 7) {
      return NextResponse.json({ error: "month wajib format YYYY-MM" }, { status: 400 });
    }

    const result = await sql`
      SELECT
        m.id AS member_id,
        m.name,
        m.class,
        COALESCE(SUM(CASE WHEN r.status='Hadir' THEN 1 ELSE 0 END),0)::int AS hadir,
        COALESCE(SUM(CASE WHEN r.status='Izin' THEN 1 ELSE 0 END),0)::int AS izin,
        COALESCE(SUM(CASE WHEN r.status='Sakit' THEN 1 ELSE 0 END),0)::int AS sakit,
        COALESCE(SUM(CASE WHEN r.status='Alpa' THEN 1 ELSE 0 END),0)::int AS alpa,
        COALESCE(COUNT(r.id),0)::int AS total_tercatat
      FROM members m
      LEFT JOIN attendance_records r ON r.member_id = m.id
      LEFT JOIN attendance_sessions s ON s.id = r.session_id
      WHERE m.active = true
        AND (s.session_date IS NULL OR to_char(s.session_date, 'YYYY-MM') = ${month})
      GROUP BY m.id
      ORDER BY m.name ASC
    `;

    return NextResponse.json({ data: rowsOf(result) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal memuat rekap." }, { status: 500 });
  }
}