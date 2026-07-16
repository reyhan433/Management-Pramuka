import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

function rowsOf(result: any) {
  return Array.isArray(result) ? result : result?.rows ?? [];
}
const num = (x: any) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const active = url.searchParams.get("active") === "1";

    const result = await sql`
      SELECT
        l.id, l.item_id, l.qty, l.borrowed_by, l.borrowed_at, l.due_at, l.returned_at, l.note, l.created_at,
        i.name AS item_name, i.unit AS item_unit, i.category AS item_category
      FROM inventory_loans l
      JOIN inventory_items i ON i.id = l.item_id
      ${active ? sql`WHERE l.returned_at IS NULL` : sql``}
      ORDER BY l.id DESC
    `;
    return NextResponse.json({ data: rowsOf(result) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal memuat peminjaman." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const item_id = num(body.item_id);
    const qty = num(body.qty) ?? 1;
    const borrowed_by = String(body.borrowed_by ?? "").trim();
    const borrowed_at = body.borrowed_at ? String(body.borrowed_at) : null; // YYYY-MM-DD
    const due_at = body.due_at ? String(body.due_at) : null;
    const note = body.note != null ? String(body.note) : null;

    if (!item_id) return NextResponse.json({ error: "item_id wajib." }, { status: 400 });
    if (!borrowed_by) return NextResponse.json({ error: "Nama peminjam wajib." }, { status: 400 });
    if (!Number.isFinite(qty) || qty <= 0) {
      return NextResponse.json({ error: "Qty harus angka > 0." }, { status: 400 });
    }

    // Insert hanya jika stok masih cukup (cek availability di SQL)
    const result = await sql`
      WITH avail AS (
        SELECT
          i.stock_total - COALESCE(SUM(l.qty) FILTER (WHERE l.returned_at IS NULL), 0) AS available_qty
        FROM inventory_items i
        LEFT JOIN inventory_loans l ON l.item_id = i.id
        WHERE i.id = ${item_id}
        GROUP BY i.stock_total
      )
      INSERT INTO inventory_loans (item_id, qty, borrowed_by, borrowed_at, due_at, note)
      SELECT ${item_id}, ${qty}, ${borrowed_by},
             COALESCE(${borrowed_at}::date, CURRENT_DATE),
             ${due_at}::date,
             ${note}
      WHERE (SELECT available_qty FROM avail) >= ${qty}
      RETURNING id, item_id, qty, borrowed_by, borrowed_at, due_at, returned_at, note, created_at
    `;

    const row = rowsOf(result)[0];
    if (!row) {
      return NextResponse.json(
        { error: "Stok tidak cukup untuk dipinjam." },
        { status: 400 }
      );
    }

    return NextResponse.json({ data: row }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Gagal menyimpan peminjaman." }, { status: 500 });
  }
}