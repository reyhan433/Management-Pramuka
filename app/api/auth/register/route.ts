import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql } from "@/lib/neon";

export const runtime = "nodejs";

type UserRow = {
  id: number;
  nama_panggilan: string;
  email: string;
  created_at: string;
};

function toRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (
    result &&
    typeof result === "object" &&
    "rows" in result &&
    Array.isArray((result as { rows?: unknown[] }).rows)
  ) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const nama_panggilan = String(body?.nama_panggilan ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!nama_panggilan || !email || !password) {
      return NextResponse.json(
        { error: "Nama panggilan, email, dan password wajib diisi." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    // cek email dulu
    const existing = await sql`
      SELECT id
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    const existingRows = toRows<{ id: number }>(existing);

    if (existingRows.length > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await sql`
      INSERT INTO users (nama_panggilan, email, password)
      VALUES (${nama_panggilan}, ${email}, ${passwordHash})
      RETURNING id, nama_panggilan, email, created_at
    `;

    const rows = toRows<UserRow>(result);

    return NextResponse.json(
      {
        message: "Register berhasil.",
        user: rows[0],
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("REGISTER ERROR:", err);

    const error = err as { code?: string };

    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Register gagal." },
      { status: 500 }
    );
  }
}