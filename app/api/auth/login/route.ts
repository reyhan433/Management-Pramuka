import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql } from "@/lib/neon";
import { createSessionToken } from "@/lib/auth";

export const runtime = "nodejs";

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

type UserRow = {
  id: number;
  nama_panggilan: string;
  email: string;
  password: string;
  role: string;
};

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const result = await sql`
      SELECT id, nama_panggilan, email, password, role
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    const rows = toRows<UserRow>(result);
    const user = rows[0];

    if (!user) {
      return NextResponse.json(
        { error: "Akun belum terdaftar. Silakan daftar dulu." },
        { status: 401 }
      );
    }

    const ok = await bcrypt.compare(password, user.password);

    if (!ok) {
      return NextResponse.json(
        { error: "Password salah." },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      id: Number(user.id),
      nama_panggilan: String(user.nama_panggilan),
      email: String(user.email),
      role: String(user.role ?? "user"),
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          nama_panggilan: user.nama_panggilan,
          email: user.email,
          role: user.role,
        },
      },
      { status: 200 }
    );

    response.cookies.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return NextResponse.json({ error: "Login gagal." }, { status: 500 });
  }
}