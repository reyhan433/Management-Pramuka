import { NextResponse } from "next/server";
import { sql } from "@/lib/neon";
import { unstable_cache, revalidateTag } from "next/cache";

export const runtime = "nodejs";

type ActivityStatus = "Direncanakan" | "Disetujui";

type ActivityPlanRow = {
  id: number;
  name: string;
  activity_date: string;
  location: string;
  goal: string;
  status: ActivityStatus;
  budget: number;
};

const CACHE_PROFILE = "default" as const;

const getActivityPlansCached = unstable_cache(
  async () => {
    const rows = (await sql`
      SELECT
        id,
        name,
        activity_date::text as activity_date,
        location,
        goal,
        status,
        budget
      FROM public.activity_plans
      ORDER BY activity_date DESC, id DESC
    `) as ActivityPlanRow[];

    return rows;
  },
  ["activity-plans:list"],
  {
    revalidate: 10,
    tags: ["activity-plans"],
  }
);

export async function GET() {
  try {
    const rows = await getActivityPlansCached();

    return NextResponse.json(
      { data: rows },
      {
        status: 200,
        headers: {
          "Cache-Control": "s-maxage=10, stale-while-revalidate=60",
        },
      }
    );
  } catch (e) {
    console.error("GET error:", e);
    return NextResponse.json({ error: "Gagal mengambil data." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const name = String(body?.name ?? "").trim();
    const activity_date = String(body?.activity_date ?? "").trim();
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

    const rows = (await sql`
      INSERT INTO public.activity_plans 
      (name, activity_date, location, goal, status, budget)
      VALUES (${name}, ${activity_date}, ${location}, ${goal}, ${status}, ${budget})
      RETURNING
        id,
        name,
        activity_date::text as activity_date,
        location,
        goal,
        status,
        budget
    `) as ActivityPlanRow[];

    revalidateTag("activity-plans", CACHE_PROFILE);

    return NextResponse.json({ data: rows[0] }, { status: 201 });
  } catch (e) {
    console.error("POST error:", e);
    return NextResponse.json({ error: "Gagal menambah data." }, { status: 500 });
  }
}