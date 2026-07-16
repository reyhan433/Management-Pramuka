import "server-only";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET belum diisi di .env.local");
}

const secret = new TextEncoder().encode(jwtSecret);

export type SessionUser = {
  id: number;
  nama_panggilan: string;
  email: string;
  role: string;
};

export async function createSessionToken(user: SessionUser) {
  return await new SignJWT({
    id: user.id,
    nama_panggilan: user.nama_panggilan,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if (!token) return null;

    const { payload } = await jwtVerify(token, secret);

    return {
      id: Number(payload.id),
      nama_panggilan: String(payload.nama_panggilan),
      email: String(payload.email),
      role: String(payload.role),
    };
  } catch {
    return null;
  }
}