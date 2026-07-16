import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

const ALLOWED = new Set(["Hadir", "Izin", "Sakit", "Alpa"]);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const session_id = Number(body.session_id);
    const records = Array.isArray(body.records) ? body.records : [];

    if (!Number.isFinite(session_id)) {
      return NextResponse.json({ error: "session_id wajib." }, { status: 400 });
    }
    if (records.length === 0) {
      return NextResponse.json({ error: "records kosong." }, { status: 400 });
    }

    for (const r of records) {
      const member_id = Number(r.member_id);
      const status = String(r.status ?? "");
      const note = r.note != null ? String(r.note) : null;

      if (!Number.isFinite(member_id)) {
        return NextResponse.json({ error: "member_id tidak valid." }, { status: 400 });
      }
      if (!ALLOWED.has(status)) {
        return NextResponse.json({ error: "status tidak valid." }, { status: 400 });
      }

      await sql`
        INSERT INTO attendance_records (session_id, member_id, status, note)
        VALUES (${session_id}, ${member_id}, ${status}, ${note})
        ON CONFLICT (session_id, member_id)
        DO UPDATE SET status = EXCLUDED.status, note = EXCLUDED.note
      `;
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal menyimpan absensi." }, { status: 500 });
  }
}