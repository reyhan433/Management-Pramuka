import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(r: any) {
  return Array.isArray(r) ? r : r?.rows ?? [];
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const session_id = Number(url.searchParams.get("session_id") ?? "");
    if (!Number.isFinite(session_id)) {
      return NextResponse.json({ error: "session_id wajib." }, { status: 400 });
    }

    const result = await sql`
      SELECT id, session_id, member_id, status, note
      FROM attendance_records
      WHERE session_id = ${session_id}
      ORDER BY id DESC
    `;
    return NextResponse.json({ data: rowsOf(result) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal memuat absensi." }, { status: 500 });
  }
}