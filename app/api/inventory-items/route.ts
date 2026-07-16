import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(result: any) {
  return Array.isArray(result) ? result : result?.rows ?? [];
}

export async function GET() {
  try {
    const result = await sql`
      SELECT
        i.id, i.name, i.category, i.unit, i.stock_total, i.note, i.created_at,
        COALESCE(SUM(l.qty) FILTER (WHERE l.returned_at IS NULL), 0) AS borrowed_qty,
        GREATEST(i.stock_total - COALESCE(SUM(l.qty) FILTER (WHERE l.returned_at IS NULL), 0), 0) AS available_qty
      FROM inventory_items i
      LEFT JOIN inventory_loans l ON l.item_id = i.id
      GROUP BY i.id
      ORDER BY i.id DESC
    `;
    return NextResponse.json({ data: rowsOf(result) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal memuat inventaris." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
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
      INSERT INTO inventory_items (name, category, unit, stock_total, note)
      VALUES (${name}, ${category}, ${unit}, ${stock_total}, ${note})
      RETURNING id, name, category, unit, stock_total, note, created_at
    `;
    const row = rowsOf(result)[0];
    return NextResponse.json({ data: row }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal menambah barang." }, { status: 500 });
  }
}