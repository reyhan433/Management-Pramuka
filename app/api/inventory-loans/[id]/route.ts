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
  // 1) ctx.params.id (object atau promise)
  const p = await Promise.resolve(ctx?.params ?? {});
  const id1 = parseIdLoose(p?.id);
  if (id1) return id1;

  // 2) fallback dari URL /api/inventory-loans/:id
  const pathname = new URL(req.url).pathname;
  const last = pathname.split("/").filter(Boolean).pop();
  const id2 = parseIdLoose(last);
  if (id2) return id2;

  return null;
}

export async function PUT(req: Request, ctx: any) {
  try {
    const loanId = await getIdFromCtx(req, ctx);
    if (!loanId) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const body = await req.json().catch(() => ({}));
    const returned_at = body.returned_at ? String(body.returned_at) : null; // YYYY-MM-DD

    if (!returned_at) {
      return NextResponse.json(
        { error: "returned_at wajib untuk pengembalian." },
        { status: 400 }
      );
    }

    const result = await sql`
      UPDATE public.inventory_loans
      SET returned_at = ${returned_at}::date
      WHERE id = ${loanId} AND returned_at IS NULL
      RETURNING id, item_id, qty, borrowed_by, borrowed_at, due_at, returned_at, note, created_at
    `;

    const row = toRows<any>(result)[0];
    if (!row) {
      return NextResponse.json(
        { error: "Data tidak ditemukan / sudah dikembalikan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: row }, { status: 200 });
  } catch (e: any) {
    console.error("PUT /api/inventory-loans/[id] error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal mengembalikan." }, { status: 500 });
  }
}

export async function DELETE(req: Request, ctx: any) {
  try {
    const loanId = await getIdFromCtx(req, ctx);
    if (!loanId) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const result = await sql`
      DELETE FROM public.inventory_loans
      WHERE id = ${loanId}
      RETURNING id
    `;

    const row = toRows<any>(result)[0];
    if (!row) return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ data: { id: row.id } }, { status: 200 });
  } catch (e: any) {
    console.error("DELETE /api/inventory-loans/[id] error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal menghapus peminjaman." }, { status: 500 });
  }
}