import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  ClipboardList,
  Users,
  CheckCircle,
  Eye,
  ClipboardCheck,
  Boxes,
} from "lucide-react";
import Link from "next/link";

const adminMenus = [
  {
    icon: <ClipboardList className="h-6 w-6" />,
    title: "Perencanaan",
    desc: "Tambah & kelola program kerja kegiatan.",
    href: "/perencanaan",
    color: "text-indigo-600",
    bg: "bg-indigo-600/10 border-indigo-200/70",
  },
  {
    icon: <Users className="h-6 w-6" />,
    title: "Pengorganisasian",
    desc: "Kelola struktur organisasi & anggota.",
    href: "/pengorganisasian",
    color: "text-violet-600",
    bg: "bg-violet-600/10 border-violet-200/70",
  },
  {
    icon: <CheckCircle className="h-6 w-6" />,
    title: "Pelaksanaan",
    desc: "Catat & kelola pelaksanaan kegiatan.",
    href: "/pelaksanaan",
    color: "text-emerald-600",
    bg: "bg-emerald-600/10 border-emerald-200/70",
  },
  {
    icon: <Eye className="h-6 w-6" />,
    title: "Pengawasan",
    desc: "Pantau & evaluasi jalannya kegiatan.",
    href: "/pengawasan",
    color: "text-orange-600",
    bg: "bg-orange-600/10 border-orange-200/70",
  },
  {
    icon: <ClipboardCheck className="h-6 w-6" />,
    title: "Absensi",
    desc: "Kelola & pantau absensi kegiatan.",
    href: "/absensi",
    color: "text-sky-600",
    bg: "bg-sky-600/10 border-sky-200/70",
  },
  {
    icon: <Boxes className="h-6 w-6" />,
    title: "Inventaris",
    desc: "Tambah & kelola stok peralatan Gudep.",
    href: "/inventaris",
    color: "text-rose-600",
    bg: "bg-rose-600/10 border-rose-200/70",
  },
];

export default async function DashboardPage() {
  const user = await getSessionUser();

  if (!user) redirect("/auth");
  if (user.role !== "admin") redirect("/inventaris");

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_600px_at_14%_10%,rgba(79,70,229,0.14),transparent_60%),radial-gradient(900px_650px_at_90%_18%,rgba(249,115,22,0.12),transparent_60%),linear-gradient(180deg,#F6F7FB_0%,#FFFFFF_55%,#F6F7FB_100%)]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#0f172a_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      <div className="container mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-700 shadow-sm backdrop-blur">
            <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
            DASHBOARD ADMIN
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">
            Selamat datang,{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              {user.nama_panggilan}!
            </span>
          </h1>

          <p className="mt-2 text-slate-600">
            Kamu login sebagai{" "}
            <span className="rounded-full border border-indigo-200/70 bg-indigo-600/10 px-2 py-0.5 text-xs font-extrabold text-indigo-700">
              ADMIN
            </span>
            . Kelola semua fitur sistem dari sini.
          </p>
        </div>

        {/* Menu Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {adminMenus.map((m) => (
            <Link key={m.href} href={m.href}>
              <div className="group h-full cursor-pointer rounded-2xl border border-slate-200/70 bg-white/70 p-6 shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur transition-all hover:-translate-y-1 hover:shadow-[0_22px_70px_rgba(15,23,42,0.12)]">
                <div className={`mb-4 inline-flex rounded-2xl border p-3 ${m.bg} ${m.color}`}>
                  {m.icon}
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">{m.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{m.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}