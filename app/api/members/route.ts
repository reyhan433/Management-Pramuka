import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(r: any) {
  return Array.isArray(r) ? r : r?.rows ?? [];
}

export async function GET() {
  try {
    const result = await sql`
      SELECT id, name, class, active, created_at
      FROM members
      WHERE active = true
      ORDER BY id DESC
    `;
    return NextResponse.json({ data: rowsOf(result) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal memuat anggota." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name ?? "").trim();
    const klass = body.class != null ? String(body.class).trim() : null;

    if (!name) return NextResponse.json({ error: "Nama anggota wajib diisi." }, { status: 400 });

    const result = await sql`
      INSERT INTO members (name, class)
      VALUES (${name}, ${klass})
      RETURNING id, name, class, active, created_at
    `;
    return NextResponse.json({ data: rowsOf(result)[0] }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal menambah anggota." }, { status: 500 });
  }
}