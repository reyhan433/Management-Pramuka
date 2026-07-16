import Navbar from "@/components/Sidebar";
import { sql } from "@/lib/neon";
import PengorganisasianClient from "./PengorganisasianClient";

type OrgMember = {
  id: number;
  name: string;
  role: string;
  role_note: string | null;
  photo_url: string | null;
  sort_order: number;
};

function normalizeRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as any).rows;
    if (Array.isArray(rows)) return rows as T[];
  }
  return [];
}

async function getOrgMembers(): Promise<OrgMember[]> {
  const result = await sql`
    SELECT id, name, role, role_note, photo_url, sort_order
    FROM org_members
    ORDER BY sort_order ASC, id ASC
  `;
  return normalizeRows<OrgMember>(result);
}

const CORE_ROLES = ["Pradana", "Kerani", "Hartaka"] as const;

export default async function PengorganisasianPage() {
  const members = await getOrgMembers();

  const core = members.filter((m) => CORE_ROLES.includes(m.role as any));
  const divisions = members.filter((m) => !CORE_ROLES.includes(m.role as any));

  return (
    <>
      <Navbar />
      <PengorganisasianClient coreRoles={[...CORE_ROLES]} core={core} divisions={divisions} />
    </>
  );
}