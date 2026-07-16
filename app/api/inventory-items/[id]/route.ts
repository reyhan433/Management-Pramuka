import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(result: any) {
  return Array.isArray(result) ? result : result?.rows ?? [];
}
const num = (x: any) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

export async function PUT(req: Request, ctx: any) {
  try {
    const { id } = await Promise.resolve(ctx.params);
    const itemId = num(id);
    if (!itemId) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const body = await req.json().catch(() => ({}));
    const name = String(body.name ?? "").trim();
    if (!name) return NextResponse.json({ error: "Nama barang wajib diisi." }, { status: 400 });

    const category = body.category != null ? String(body.category).trim() : null;
    const unit = body.unit != null ? String(body.unit).trim() : "pcs";
    const stock_total = Number(body.stock_total ?? 0);
    if (!Number.isFinite(stock_total) || stock_total < 0) {
      return NextResponse.json({ error: "Stok harus angka >= 0." }, { status: 400 });
    }
    const note = body.note != null ? String(body.note) : null;

    const result = await sql`
      UPDATE inventory_items
      SET name=${name}, category=${category}, unit=${unit}, stock_total=${stock_total}, note=${note}
      WHERE id=${itemId}
      RETURNING id, name, category, unit, stock_total, note, created_at
    `;
    const row = rowsOf(result)[0];
    if (!row) return NextResponse.json({ error: "Barang tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ data: row });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal mengubah barang." }, { status: 500 });
  }
}

export async function DELETE(_: Request, ctx: any) {
  try {
    const { id } = await Promise.resolve(ctx.params);
    const itemId = num(id);
    if (!itemId) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    // cegah hapus jika masih ada pinjaman aktif
    const active = await sql`
      SELECT COUNT(*)::int AS cnt
      FROM inventory_loans
      WHERE item_id=${itemId} AND returned_at IS NULL
    `;
    const cnt = rowsOf(active)[0]?.cnt ?? 0;
    if (cnt > 0) {
      return NextResponse.json(
        { error: "Tidak bisa hapus: masih ada peminjaman aktif untuk barang ini." },
        { status: 400 }
      );
    }

    const result = await sql`DELETE FROM inventory_items WHERE id=${itemId} RETURNING id`;
    const row = rowsOf(result)[0];
    if (!row) return NextResponse.json({ error: "Barang tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ data: { id: row.id } });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal menghapus barang." }, { status: 500 });
  }
}