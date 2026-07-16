import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

export const runtime = "nodejs";

function toRows<T>(result: any): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result?.rows && Array.isArray(result.rows)) return result.rows as T[];
  return [];
}

function parseIdLoose(idLike: any) {
  const n = Number(String(idLike ?? "").trim());
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

async function getIdFromCtx(req: Request, ctx: any) {
  const p = await Promise.resolve(ctx?.params ?? {});
  const id1 = parseIdLoose(p?.id);
  if (id1) return id1;

  const pathname = new URL(req.url).pathname;
  const last = pathname.split("/").filter(Boolean).pop();
  const id2 = parseIdLoose(last);
  if (id2) return id2;

  return null;
}

export async function DELETE(req: Request, ctx: any) {
  try {
    const id = await getIdFromCtx(req, ctx);
    if (!id) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const result = await sql`
      DELETE FROM public.activity_executions
      WHERE id = ${id}
      RETURNING id
    `;

    const row = toRows<any>(result)[0];
    if (!row) return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ ok: true, data: { id: row.id } }, { status: 200 });
  } catch (e: any) {
    console.error("DELETE /api/activity-executions/[id] error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal menghapus data." }, { status: 500 });
  }
}