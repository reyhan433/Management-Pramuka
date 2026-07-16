"use client";

import { motion } from "framer-motion";
import type { MotionProps } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info, Users, Code2, Database, LayoutGrid, ShieldCheck } from "lucide-react";


type Member = {
  name: string;
  nisn?: string;
  className?: string;
  role?: string;
  contributions: string[];
  tech?: string[];
  photo?: string;
};

const revealUp = {
  initial: { opacity: 0, y: 14, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.55, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

const members: Member[] = [
  {
  name: "Reyhan Mahardiaka",
  nisn: "20539750",
  className: "XI RPL A",
  role: "Fullstack",
  photo: "/fotoall/Reyhan.jpg",
  contributions: ["UI & UX", "Backend API Development", "Database Design & Integration"],
  tech: ["Next.js", "Neon", "PostgreSQL"],
},
{
  name: "Yehezkiel Ragil Abdi Hamasiah",
  nisn: "nisn mu dewe",
  className: "",
  role: "Frontend",
  photo: "/fotoall/Kiel.jpg",
  contributions: ["UI Implementation (Next.js)", "Component Building (shadcn/ui)", "Animations & Interactions (framer-motion)"],
  tech: ["Tailwind", "shadcn/ui", "framer-motion"],
},
{
  name: "Queensha Lovely Kristiandi",
  nisn: "0093302301",
  className: "XI RPL A",
  role: "",
  photo: "/fotoall/Lovely.jpg",
  contributions: ["Responsive Layout Styling (Tailwind)", "UI Component Styling (shadcn/ui)", "Page Transitions & Motion Effects (framer-motion)"],
  tech: ["Tailwind", "shadcn/ui", "framer-motion"],
},
  {
    name: "Neyla Rofiana Zahwa",
    nisn: "nisn mu dewe",
    className: "Kelas",
    role: "Backend",
    photo: "/fotoall/Neyla.jpg",
    contributions: [
      "API routes activity-plans/activity-executions/activity-supervisions",
      "Validasi input & error handling",
      "Optimasi query join (server component)",
    ],
    tech: ["Next.js Route Handler", "SQL", "Neon"],
  },
  {
    name: "Muhammad Ar Rasyid Putra Atdika",
    nisn: "nisn mu dewe",
    className: "Kelas",
    role: "QA / Dokumentasi",
    photo: "/fotoall/Rasyid.jpg",
    contributions: [
      "Pengawasan (form pengawasan & evaluasi)",
      "Testing alur: Perencanaan → Pelaksanaan → Pengawasan",
      "Dokumentasi laporan proyek & panduan penggunaan",
    ],
    tech: ["Testing manual", "Dokumentasi"],
  },
  {
    name: "Sandya Athar Rifai",
    nisn: "nisn mu dewe",
    className: "Kelas",
    role: "Ketua / Fullstack",
    photo: "/fotoall/Athar.jpg",
    contributions: [
      "Perencanaan (CRUD kegiatan + filter + pagination)",
      "Integrasi database (Neon/Postgres)",
      "Deploy & konfigurasi environment",
    ],
    tech: ["Next.js", "Neon", "PostgreSQL"],
  },
  {
    name: "Ferlia Febriyanti",
    nisn: "0091877275",
    className: "Kelas",
    role: "QA / Dokumentasi",
    photo: "/fotoall/Ferlia.jpg",
    contributions: [
      "Pengawasan (form pengawasan & evaluasi)",
      "Testing alur: Perencanaan → Pelaksanaan → Pengawasan",
      "Dokumentasi laporan proyek & panduan penggunaan",
    ],
    tech: ["Testing manual", "Dokumentasi"],
  },
  {
    name: "Vidhilla Nuristina",
    nisn: "nisn mu dewe",
    className: "Kelas",
    role: "Frontend",
    photo: "/fotoall/Vidi.jpg",
    contributions: [
      "Pelaksanaan (UI status pelaksanaan + modal)",
      "Desain UI/UX (layout card, modal, badge)",
      "Komponen reusable (Card/Button styling)",
    ],
    tech: ["Tailwind", "shadcn/ui", "framer-motion"],
  },
  {
    name: "Muhammad Nadhif Pradita",
    nisn: "0088595821",
    className: "Kelas",
    role: "Backend",
    photo: "/fotoall/Nadhif.jpg",
    contributions: [
      "API routes activity-plans/activity-executions/activity-supervisions",
      "Validasi input & error handling",
      "Optimasi query join (server component)",
    ],
    tech: ["Next.js Route Handler", "SQL", "Neon"],
  },
  {
    name: "Agha Ariansyah",
    nisn: "0082954069",
    className: "Kelas",
    role: "Frontend",
    photo: "/fotoall/Agha.jpg",
    contributions: [
      "Pelaksanaan (UI status pelaksanaan + modal)",
      "Desain UI/UX (layout card, modal, badge)",
      "Komponen reusable (Card/Button styling)",
    ],
    tech: ["Tailwind", "shadcn/ui", "framer-motion"],
  },
  {
    name: "Nabila Nur Jannah",
    nisn: "0097814224",
    className: "Kelas",
    role: "Backend",
    photo: "/fotoall/Nabila.jpg",
    contributions: [
      "API routes activity-plans/activity-executions/activity-supervisions",
      "Validasi input & error handling",
      "Optimasi query join (server component)",
    ],
    tech: ["Next.js Route Handler", "SQL", "Neon"],
  },
];

const glassCard = "border border-slate-200/70 bg-white/70 backdrop-blur shadow-sm";
const memberCardBase =
  "border border-slate-200/70 bg-white/70 backdrop-blur shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
const memberCardLast = "md:col-span-2 md:w-1/2 md:mx-auto";
const badgeClass =
  "rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 font-bold text-slate-700";
const techBadgeClass =
  "rounded-full border border-indigo-200/70 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-700";

export default function AboutPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_600px_at_14%_10%,rgba(79,70,229,0.14),transparent_60%),radial-gradient(900px_650px_at_90%_18%,rgba(249,115,22,0.12),transparent_60%),linear-gradient(180deg,#F6F7FB_0%,#FFFFFF_55%,#F6F7FB_100%)]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#0f172a_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        {/* Header */}
        <motion.div className="mb-10 text-center" {...revealUp}>
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-700 shadow-sm backdrop-blur">
            <Info className="h-4 w-4 text-indigo-600" />
            ABOUT / TENTANG PROYEK
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Tentang{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Pramuka Digital
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            Halaman ini dibuat untuk menampilkan identitas anggota kelompok dan pembagian tugas
            dalam pengerjaan proyek.
          </p>
        </motion.div>

        {/* Ringkasan proyek */}
        <motion.div className="grid gap-6 md:grid-cols-2" {...revealUp}>
          <Card className={glassCard}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-extrabold">
                <LayoutGrid className="h-5 w-5 text-indigo-600" />
                Ringkasan Proyek
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-700">
              <p>
                <b>Pramuka Digital</b> adalah sistem manajemen kegiatan untuk memudahkan admin dalam
                mengelola: <b>Perencanaan</b>, <b>Pelaksanaan</b>, dan <b>Pengawasan/Evaluasi</b>.
              </p>
              <p>
                Tujuannya: pencatatan kegiatan rapi, mudah dicari, dan alur kerja jelas dari rencana
                sampai evaluasi.
              </p>
            </CardContent>
          </Card>

          <Card className={glassCard}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-extrabold">
                <Code2 className="h-5 w-5 text-indigo-600" />
                Teknologi yang Dipakai
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-700">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-600" />
                <span>Database: PostgreSQL (Neon)</span>
              </div>
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-indigo-600" />
                <span>Framework: Next.js (App Router)</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <span>Role: Admin (pengelolaan data)</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Anggota */}
        <motion.div className="mt-10" {...revealUp}>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <Users className="h-5 w-5 text-indigo-600" />
            Anggota Kelompok & Pembagian Tugas
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            {members.map((m, idx) => {
              const isLast = idx === members.length - 1;

              return (
                <Card
                  key={idx}
                  className={`${memberCardBase} ${isLast ? memberCardLast : ""}`.trim()}
                >
                  <div className="flex h-full">
                    <div className="min-w-0 flex flex-1 flex-col">
                      <CardHeader>
                        <CardTitle className="text-lg font-extrabold text-slate-900">
                          {m.name}
                        </CardTitle>

                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          {m.role ? <span className={badgeClass}>{m.role}</span> : null}
                          {m.className ? <span className={badgeClass}>{m.className}</span> : null}
                          {m.nisn ? <span className={badgeClass}>{m.nisn}</span> : null}
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-3 text-sm text-slate-700">
                        <div>
                          <p className="text-xs font-extrabold tracking-wide text-slate-500">
                            KONTRIBUSI
                          </p>
                          <ul className="mt-2 list-disc space-y-1 pl-5">
                            {m.contributions.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>

                        {m.tech?.length ? (
                          <div>
                            <p className="text-xs font-extrabold tracking-wide text-slate-500">
                              TEKNOLOGI/TOOLS
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {m.tech.map((t, i) => (
                                <span key={i} className={techBadgeClass}>
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </CardContent>
                    </div>

                    {m.photo ? (
                      <div className="flex flex-shrink-0 items-center justify-center p-4 pl-0">
                        <div
                          className="relative overflow-hidden rounded-xl border border-slate-200/70 shadow-md"
                          style={{ width: "120px", aspectRatio: "9/10" }}
                        >
                          <img
                            src={m.photo}
                            alt={`Foto ${m.name}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}