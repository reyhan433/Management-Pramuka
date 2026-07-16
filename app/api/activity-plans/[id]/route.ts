import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";

export const runtime = "nodejs";

type ActivityStatus = "Direncanakan" | "Disetujui";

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
  // 1) normal: ctx.params.id (bisa object atau promise)
  const p = await Promise.resolve(ctx?.params ?? {});
  const id1 = parseIdLoose(p?.id);
  if (id1) return id1;

  // 2) fallback: ambil dari URL /api/activity-plans/:id
  const pathname = new URL(req.url).pathname;
  const last = pathname.split("/").filter(Boolean).pop();
  const id2 = parseIdLoose(last);
  if (id2) return id2;

  return null;
}

export async function GET(req: Request, ctx: any) {
  try {
    const id = await getIdFromCtx(req, ctx);
    if (!id) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const result = await sql`
      SELECT
        id,
        name,
        activity_date::text as activity_date,
        location,
        goal,
        status,
        budget
      FROM public.activity_plans
      WHERE id = ${id}
      LIMIT 1
    `;
    const row = toRows<any>(result)[0];
    if (!row) return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ data: row }, { status: 200 });
  } catch (e: any) {
    console.error("GET /api/activity-plans/[id] error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal mengambil data." }, { status: 500 });
  }
}

export async function PUT(req: Request, ctx: any) {
  try {
    const id = await getIdFromCtx(req, ctx);
    if (!id) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const body = await req.json().catch(() => ({}));

    const name = String(body?.name ?? "").trim();
    const activity_date = String(body?.activity_date ?? "").trim(); // YYYY-MM-DD
    const location = String(body?.location ?? "").trim();
    const goal = String(body?.goal ?? "").trim();
    const status = String(body?.status ?? "Direncanakan").trim() as ActivityStatus;
    const budget = Number(body?.budget ?? 0);

    if (!name || !activity_date || !location || !goal) {
      return NextResponse.json(
        { error: "Field wajib: name, activity_date, location, goal." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(budget) || budget < 0) {
      return NextResponse.json({ error: "Budget tidak valid." }, { status: 400 });
    }

    const result = await sql`
      UPDATE public.activity_plans
      SET
        name = ${name},
        activity_date = ${activity_date}::date,
        location = ${location},
        goal = ${goal},
        status = ${status},
        budget = ${budget},
        updated_at = now()
      WHERE id = ${id}
      RETURNING
        id,
        name,
        activity_date::text as activity_date,
        location,
        goal,
        status,
        budget
    `;

    const row = toRows<any>(result)[0];
    if (!row) return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ data: row }, { status: 200 });
  } catch (e: any) {
    console.error("PUT /api/activity-plans/[id] error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal mengubah data." }, { status: 500 });
  }
}

export async function DELETE(req: Request, ctx: any) {
  try {
    const id = await getIdFromCtx(req, ctx);
    if (!id) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

    const result = await sql`
      DELETE FROM public.activity_plans
      WHERE id = ${id}
      RETURNING id
    `;
    const row = toRows<any>(result)[0];
    if (!row) return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });

    return NextResponse.json({ ok: true, data: { id: row.id } }, { status: 200 });
  } catch (e: any) {
    console.error("DELETE /api/activity-plans/[id] error:", e);
    return NextResponse.json({ error: e?.message ?? "Gagal menghapus data." }, { status: 500 });
  }
}