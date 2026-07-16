"use client";

import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatePresence, motion } from "framer-motion";
import type { MotionProps } from "framer-motion";

type OrgMember = {
  id: number;
  name: string;
  role: string;
  role_note: string | null;
  photo_url: string | null;
  sort_order: number;
};


const MANUAL_PHOTOS_BY_ID: Record<number, string> = {
  1: "/pengurus/Janah.jpg", 
  2: "/pengurus/Dimas.jpg",
  3: "/pengurus/Bintang.jpg",
  4: "/pengurus/Jesica.jpg",
  5: "/pengurus/Farel.jpg",
  6: "/pengurus/Fadey.jpg",
  7: "/pengurus/Eca.jpg",
  
};

function withManualPhoto(member: OrgMember | null): OrgMember | null {
  if (!member) return null;

  const manual = MANUAL_PHOTOS_BY_ID[member.id];

  return {
    ...member,
    photo_url: manual ?? member.photo_url,
  };
}

const revealUp = {
  initial: { opacity: 0, y: 14, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

const gridStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 14, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)" },
};

export default function PengorganisasianClient({
  coreRoles,
  core,
  divisions,
}: {
  coreRoles: string[];
  core: OrgMember[];
  divisions: OrgMember[];
}) {
  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_600px_at_14%_10%,rgba(79,70,229,0.14),transparent_60%),radial-gradient(900px_650px_at_90%_18%,rgba(249,115,22,0.12),transparent_60%),linear-gradient(180deg,#F6F7FB_0%,#FFFFFF_55%,#F6F7FB_100%)]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#0f172a_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      <div className="relative container mx-auto px-6 py-12">
        {/* Header */}
        <motion.div className="mb-10 text-center" {...revealUp}>
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-700 shadow-sm backdrop-blur">
            <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
            PENGORGANISASIAN
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Struktur{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Organisasi
            </span>
          </h1>
        </motion.div>

        {/* Pengurus Inti */}
        <motion.section
          className="mb-12"
          {...revealUp}
          transition={{ ...revealUp.transition, delay: 0.05 }}
        >
          <div className="mb-5 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
                Pengurus Inti
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Peran inti yang menjadi penggerak kegiatan dan koordinasi Gudep.
              </p>
            </div>

            <div className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-xs font-bold text-slate-700 shadow-sm backdrop-blur">
              Total: {coreRoles.length}
            </div>
          </div>

          <motion.div
            className="grid gap-6 md:grid-cols-3"
            variants={gridStagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
          >
            {coreRoles.map((role) => {
              const person = core.find((m) => m.role === role) ?? null;
              const personWithManualPhoto = withManualPhoto(person);

              return (
                <motion.div
                  key={role}
                  variants={cardItem}
                  transition={{ duration: 0.5, ease: [0.21, 0.61, 0.35, 1] }}
                >
                  <MemberCard member={personWithManualPhoto} highlight />
                </motion.div>
              );
            })}
          </motion.div>
        </motion.section>

        {/* Divisi */}
        <motion.section {...revealUp} transition={{ ...revealUp.transition, delay: 0.08 }}>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
                Divisi
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Pembagian peran untuk mendukung pelaksanaan kegiatan Gudep.
              </p>
            </div>

            <div className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-xs font-bold text-slate-700 shadow-sm backdrop-blur">
              Total: {divisions.length}
            </div>
          </div>

          <AnimatePresence mode="popLayout">
            <motion.div
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
              variants={gridStagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
            >
              {divisions.map((m) => {
                const mWithManualPhoto = withManualPhoto(m);

                return (
                  <motion.div
                    key={m.id}
                    layout
                    variants={cardItem}
                    transition={{ duration: 0.5, ease: [0.21, 0.61, 0.35, 1] }}
                  >
                    <MemberCard member={mWithManualPhoto} />
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </motion.section>
      </div>
    </div>
  );
}

function MemberCard({
  member,
  highlight,
}: {
  member: OrgMember | null;
  highlight?: boolean;
}) {
  const name = member?.name ?? "Belum diisi";
  const role = member?.role ?? "-";
  const note = member?.role_note;

  // Jika manual mapping tidak ada dan DB juga null, pakai default
  const photo = member?.photo_url ?? "/avatar-default.png";

  return (
    <motion.div
      whileHover={{ y: -8, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="h-full"
    >
      <Card
        className={[
          "h-full overflow-hidden border backdrop-blur transition-shadow",
          "bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)]",
          highlight
            ? "border-indigo-200/70 hover:shadow-[0_22px_70px_rgba(79,70,229,0.18)]"
            : "border-slate-200/70 hover:shadow-[0_22px_70px_rgba(15,23,42,0.14)]",
        ].join(" ")}
      >
        <CardContent className="p-0">
          {/* Foto */}
          <div className={highlight ? "p-5 pb-0" : "p-4 pb-0"}>
            <div
              className={[
                "relative mx-auto overflow-hidden rounded-2xl border",
                highlight ? "h-56 w-full border-indigo-200/70" : "h-44 w-full border-slate-200/70",
              ].join(" ")}
            >
              <Image
                src={photo}
                alt={name}
                fill
                className="object-cover transition-transform duration-500 hover:scale-[1.06]"
                sizes="(max-width: 768px) 100vw, 320px"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
            </div>
          </div>

          {/* Nama + Jabatan */}
          <div className={highlight ? "p-5 pt-4" : "p-4 pt-4"}>
            <p className="text-lg font-extrabold text-slate-900">{name}</p>

            <p className="mt-1 text-sm text-slate-600">
              {role}
              {note ? <span className="text-slate-500"> • {note}</span> : null}
            </p>

            <div className="mt-4 h-px w-full bg-slate-200/70" />

            <div
              className={[
                "mt-3 inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-extrabold tracking-wide",
                highlight
                  ? "border-indigo-200/70 bg-indigo-600/10 text-indigo-700"
                  : "border-slate-200/70 bg-white/70 text-slate-700",
              ].join(" ")}
            >
              Kepengurusan Pramuka
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}