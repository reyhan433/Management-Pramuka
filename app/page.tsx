"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  ArrowRight,
  Award,
  Boxes,
  Calendar,
  Camera,
  CheckCircle,
  ClipboardCheck,
  ClipboardList,
  Eye,
  Home,
  Instagram,
  Layers,
  MapPin,
  Medal,
  MessageCircle,
  Music2,
  Trophy,
  Users,
} from "lucide-react";

import { motion } from "framer-motion";
import type { MotionProps } from "framer-motion";

const CONTACTS_LANDING = {
  wa: "6282133073474",
  ig: "arundaya_scout",
  tiktok: "username_tiktok",
};

const SCHOOL_LOGO = "/dok/logosmk8.png";

const GALLERY = [
  { src: "/dok/latihan rutin.png", label: "Latihan rutin" },
  { src: "/dok/kemah.png", label: "Kemah" },
  { src: "/dok/api.png", label: "Api unggun" },
  { src: "/dok/upacara.png", label: "Upacara" },
  { src: "/dok/bakti sosial.png", label: "Bakti sosial" },
];

const reveal = {
  initial: { opacity: 0, y: 16, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

const floaty = {
  initial: { opacity: 1, y: 0 },
  animate: { opacity: [0.7, 1, 0.85], y: [0, -10, 0] },
  transition: { duration: 10, repeat: Infinity, ease: "easeInOut" },
} satisfies MotionProps;

type SessionUser = {
  id: number;
  nama_panggilan: string;
  email: string;
  role: string;
};

export default function PramukaLandingPage() {
  const router = useRouter();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          cache: "no-store",
        });

        const data = await res.json().catch(() => ({}));

        if (!cancelled) {
          setUser(data?.user ?? null);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    }

    checkAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("LOGOUT ERROR:", error);
    } finally {
      setUser(null);
      setAuthReady(true);
      router.refresh();
    }
  }

  function handleLoginClick() {
    router.push("/auth");
  }

  function handlePrimaryAction() {
    if (user) {
      if (user.role === "admin") {
        router.push("/dashboard");
      } else {
        router.push("/inventaris");
      }
      return;
    }
    router.push("/auth");
  }

  const modules = useMemo(
    () => [
      {
        icon: <Home className="h-5 w-5" />,
        title: "Beranda",
        desc: "Ringkasan tampilan dan navigasi utama sistem.",
        href: "/",
      },
      {
        icon: <ClipboardList className="h-5 w-5" />,
        title: "Perencanaan (Program Kerja)",
        desc: "Susun agenda latihan dan program kegiatan Gudep.",
        href: "/perencanaan",
      },
      {
        icon: <Users className="h-5 w-5" />,
        title: "Pengorganisasian (Struktur Organisasi)",
        desc: "Kelola struktur organisasi dan data anggota yang relevan.",
        href: "/pengorganisasian",
      },
      {
        icon: <CheckCircle className="h-5 w-5" />,
        title: "Pelaksanaan Kegiatan",
        desc: "Catat pelaksanaan kegiatan agar lebih tertib dan terdokumentasi.",
        href: "/pelaksanaan",
      },
      {
        icon: <Eye className="h-5 w-5" />,
        title: "Pengawasan Kegiatan",
        desc: "Pantau kegiatan dan memastikan berjalan sesuai rencana.",
        href: "/pengawasan",
      },
      {
        icon: <ClipboardCheck className="h-5 w-5" />,
        title: "Absensi",
        desc: "Pencatatan kehadiran latihan/kegiatan secara rapi.",
        href: "/absensi",
      },
      {
        icon: <Boxes className="h-5 w-5" />,
        title: "Inventaris/Peralatan",
        desc: "Mencatat inventaris/peralatan untuk menunjang kegiatan Gudep.",
        href: "/inventaris",
      },
    ],
    []
  );

  const achievements = useMemo(
    () => [
      {
        icon: <Trophy className="h-5 w-5" />,
        type: "Lomba",
        title: "Juara 1 Lomba Pionering",
        level: "Kwarcab",
        year: "2024",
        desc: "Tim Gudep meraih Juara 1 pada lomba pionering tingkat Kwarcab berkat kreativitas, kekompakan, dan ketepatan teknik.",
      },
      {
        icon: <Medal className="h-5 w-5" />,
        type: "Lomba",
        title: "Juara 2 Lomba LKBB",
        level: "Kwarda",
        year: "2023",
        desc: "Pasukan baris-berbaris Gudep berhasil meraih Juara 2 tingkat Kwarda dengan penampilan disiplin dan kompak.",
      },
      {
        icon: <Award className="h-5 w-5" />,
        type: "Penghargaan",
        title: "Gudep Tergiat",
        level: "Kwarcab",
        year: "2024",
        desc: "Mendapat penghargaan sebagai Gudep Tergiat atas konsistensi program kerja, dokumentasi, dan partisipasi kegiatan.",
      },
      {
        icon: <Camera className="h-5 w-5" />,
        type: "Penghargaan",
        title: "Dokumentasi Kegiatan Terbaik",
        level: "Kwarda",
        year: "2025",
        desc: "Mendapat apresiasi atas dokumentasi kegiatan yang rapi, informatif, dan mendukung pelaporan kegiatan Gudep.",
      },
      {
        icon: <Trophy className="h-5 w-5" />,
        type: "Lomba",
        title: "Finalis Video Kepramukaan",
        level: "Nasional",
        year: "2025",
        desc: "Tim kreatif Gudep masuk final lomba video kepramukaan tingkat nasional dengan tema kepemimpinan dan pengabdian.",
      },
      {
        icon: <Medal className="h-5 w-5" />,
        type: "Lomba",
        title: "Juara Harapan 1 Penjelajahan",
        level: "Kwarda",
        year: "2023",
        desc: "Regu penjelajahan menunjukkan daya tahan, kerja sama, dan ketelitian sehingga meraih Juara Harapan 1.",
      },
    ],
    []
  );

  const faqs = useMemo(
    () => [
      {
        q: "Sistem ini digunakan untuk apa?",
        a: "Untuk membantu pengelolaan kegiatan Gudep: perencanaan program kerja, pengorganisasian/struktur, pelaksanaan, pengawasan, absensi, inventaris, serta dokumentasi kegiatan.",
      },
      {
        q: "Apakah bisa diakses lewat HP?",
        a: "Bisa. Tampilan menggunakan layout responsif sehingga tetap nyaman di perangkat mobile.",
      },
      {
        q: "Dokumentasi kegiatan ada di mana?",
        a: "Ada di landing page pada bagian Dokumentasi Kegiatan (galeri foto).",
      },
      {
        q: "Apakah semua modul harus dipakai?",
        a: "Tidak harus. Kamu bisa pakai modul sesuai kebutuhan Gudep (misalnya mulai dari Perencanaan dan Absensi dulu).",
      },
      {
        q: "Inventaris itu untuk apa?",
        a: "Untuk membantu mencatat peralatan Gudep agar tidak tercecer dan mudah dipantau saat kegiatan.",
      },
      {
        q: "Kalau data salah bagaimana?",
        a: "Perbaikan dilakukan pada modul terkait (misalnya struktur/anggota di Pengorganisasian).",
      },
    ],
    []
  );

  const onScroll = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_600px_at_14%_10%,rgba(79,70,229,0.14),transparent_60%),radial-gradient(900px_650px_at_90%_18%,rgba(249,115,22,0.12),transparent_60%),linear-gradient(180deg,#F6F7FB_0%,#FFFFFF_55%,#F6F7FB_100%)]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#0f172a_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      <LandingTopbar
        onLogin={handleLoginClick}
        onScroll={onScroll}
        authReady={authReady}
        user={user}
        onLogout={handleLogout}
      />

      {/* HERO */}
      <section className="relative pt-24 md:pt-28">
        <div className="container mx-auto px-6 pb-10">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
            <motion.div
              initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.65, ease: [0.21, 0.61, 0.35, 1] }}
              className="max-w-2xl"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.18em] text-slate-700 shadow-sm backdrop-blur">
                <Image
                  src={SCHOOL_LOGO}
                  alt="Logo SMK Negeri 8 Malang"
                  width={18}
                  height={18}
                  className="h-[18px] w-[18px] object-contain"
                  priority
                />
                GUGUS DEPAN • SMK NEGERI 8 MALANG
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">
                Sistem Manajemen{" "}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
                  Pramuka Digital
                </span>
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600 md:text-lg">
                Sistem untuk membantu Gudep mengelola kegiatan secara lebih tertib: perencanaan,
                pengorganisasian, pelaksanaan, pengawasan, absensi, inventaris, dan dokumentasi
                kegiatan.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  size="lg"
                  onClick={handlePrimaryAction}
                  className="h-11 rounded-full bg-indigo-600 font-extrabold text-white shadow-[0_18px_55px_rgba(79,70,229,0.22)] hover:bg-indigo-700"
                >
                  {user ? "Lanjut ke Sistem" : "Mulai Sekarang"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => onScroll("fitur")}
                  className="h-11 rounded-full border-slate-200 bg-white/60 font-bold text-slate-900 hover:bg-white"
                >
                  Lihat Fitur
                </Button>
              </div>

              <motion.div {...reveal} className="mt-8 grid gap-3 sm:grid-cols-3">
                <QuickInfo
                  icon={<Calendar className="h-4 w-4" />}
                  title="Agenda"
                  desc="Perencanaan latihan & kegiatan"
                />
                <QuickInfo
                  icon={<MapPin className="h-4 w-4" />}
                  title="Pangkalan"
                  desc="SMK Negeri 8 Malang"
                />
                <QuickInfo
                  icon={<Camera className="h-4 w-4" />}
                  title="Dokumentasi"
                  desc="Foto kegiatan Gudep"
                />
              </motion.div>
            </motion.div>

            <div className="relative">
              <motion.div
                {...floaty}
                className="pointer-events-none absolute -left-10 -top-10 h-56 w-56 rounded-full bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.18),transparent_65%)] blur-2xl"
              />
              <motion.div
                {...floaty}
                transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -right-10 top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.16),transparent_65%)] blur-2xl"
              />

              <PreviewCard
                onPerencanaan={() => router.push("/perencanaan")}
                onPengorganisasian={() => router.push("/pengorganisasian")}
              />
            </div>
          </div>
        </div>
      </section>

      {/* TUJUAN */}
      <motion.section id="tujuan" className="py-14 md:py-16" {...reveal}>
        <div className="container mx-auto px-6">
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.16em] text-slate-700 shadow-sm backdrop-blur">
                TUJUAN
              </p>
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight md:text-3xl">
                Tertib administrasi kegiatan Gudep, lebih rapi dan mudah dipantau
              </h2>
              <p className="mt-4 leading-relaxed text-slate-600">
                Sistem ini membantu menyatukan alur kerja Gudep agar tidak tercecer: mulai dari
                perencanaan program kerja, pengorganisasian, pelaksanaan kegiatan, hingga
                pengawasan. Absensi dan inventaris mendukung operasional kegiatan. Dokumentasi
                melengkapi bukti kegiatan.
              </p>
            </div>

            <Card className="border border-slate-200/70 bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)] backdrop-blur">
              <CardContent className="p-8">
                <h3 className="text-lg font-extrabold text-slate-900">Ringkasan</h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-indigo-600" />
                    Perencanaan kegiatan lebih jelas dan terstruktur.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-indigo-600" />
                    Struktur organisasi/pengorganisasian mudah dipahami.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-indigo-600" />
                    Pelaksanaan & pengawasan kegiatan lebih tertib.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-indigo-600" />
                    Absensi & inventaris mendukung kebutuhan operasional.
                  </li>
                </ul>

                <Button
                  onClick={handlePrimaryAction}
                  className="mt-7 h-11 w-full rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                >
                  {user ? "Buka Sistem" : "Masuk / Daftar"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </motion.section>

      {/* FITUR */}
      <motion.section id="fitur" className="py-14 md:py-16" {...reveal}>
        <div className="container mx-auto px-6">
          <div className="mb-10 text-center">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.16em] text-slate-700 shadow-sm backdrop-blur">
              <Layers className="h-4 w-4 text-indigo-600" />
              FITUR
            </p>
          </div>

          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {modules.map((m) => (
              <FeatureCard
                key={m.title}
                icon={m.icon}
                title={m.title}
                desc={m.desc}
                onClick={() => router.push(m.href)}
              />
            ))}
          </div>
        </div>
      </motion.section>

      {/* ALUR */}
      <motion.section id="alur" className="py-14 md:py-16" {...reveal}>
        <div className="container mx-auto px-6">
          <div className="mb-10 text-center">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.16em] text-slate-700 shadow-sm backdrop-blur">
              ALUR
            </p>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight md:text-3xl">
              Urutan penggunaan yang sederhana
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600">
              Mulai dari perencanaan, lanjut ke pengorganisasian, jalankan pelaksanaan, lalu
              lakukan pengawasan. Absensi dan inventaris digunakan sesuai kebutuhan kegiatan.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StepCard no="1" title="Perencanaan" desc="Susun program kerja & agenda." />
            <StepCard no="2" title="Pengorganisasian" desc="Atur struktur & tim pelaksana." />
            <StepCard no="3" title="Pelaksanaan" desc="Catat kegiatan berjalan." />
            <StepCard no="4" title="Pengawasan" desc="Pantau & evaluasi kegiatan." />
          </div>
        </div>
      </motion.section>

      {/* DOKUMENTASI */}
      <motion.section id="dokumentasi" className="py-14 md:py-16" {...reveal}>
        <div className="container mx-auto px-6">
          <div className="mb-8 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.16em] text-slate-700 shadow-sm backdrop-blur">
              <Camera className="h-4 w-4 text-indigo-600" />
              DOKUMENTASI
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight md:text-3xl">
              Dokumentasi kegiatan Gudep
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY.map((g) => (
              <GalleryCard key={g.src} src={g.src} label={g.label} />
            ))}
          </div>
        </div>
      </motion.section>

      {/* PRESTASI */}
      <motion.section id="prestasi" className="py-14 md:py-16" {...reveal}>
        <div className="container mx-auto px-6">
          <div className="mb-10 text-center">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.16em] text-slate-700 shadow-sm backdrop-blur">
              <Award className="h-4 w-4 text-indigo-600" />
              PRESTASI & PENCAPAIAN
            </p>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight md:text-3xl">
              Catatan prestasi Gudep yang membanggakan
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-slate-600">
              Menampilkan capaian lomba dan penghargaan Gudep pada berbagai tingkat: Kwarcab,
              Kwarda, hingga Nasional.
            </p>
          </div>

          <div className="mx-auto mb-8 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AchievementStat label="Total Prestasi" value={achievements.length} />
            <AchievementStat
              label="Tingkat Kwarcab"
              value={achievements.filter((a) => a.level === "Kwarcab").length}
            />
            <AchievementStat
              label="Tingkat Kwarda"
              value={achievements.filter((a) => a.level === "Kwarda").length}
            />
            <AchievementStat
              label="Tingkat Nasional"
              value={achievements.filter((a) => a.level === "Nasional").length}
            />
          </div>

          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {achievements.map((item) => (
              <AchievementCard
                key={`${item.title}-${item.year}`}
                icon={item.icon}
                type={item.type}
                title={item.title}
                level={item.level}
                year={item.year}
                desc={item.desc}
              />
            ))}
          </div>
        </div>
      </motion.section>

      {/* FAQ */}
      <motion.section id="faq" className="py-14 md:py-16" {...reveal}>
        <div className="container mx-auto px-6">
          <div className="mb-10 text-center">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-[11px] font-extrabold tracking-[0.16em] text-slate-700 shadow-sm backdrop-blur">
              FAQ
            </p>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight md:text-3xl">
              Pertanyaan yang sering ditanyakan
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600">
              Disusun sesuai modul yang ada di sistem kamu.
            </p>
          </div>

          <div className="mx-auto max-w-4xl space-y-3">
            {faqs.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </div>
      </motion.section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200/70 bg-white/60 py-10 backdrop-blur">
        <div className="container mx-auto px-6">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h3 className="text-sm font-extrabold tracking-wide text-slate-900">
                Gugus Depan SMK Negeri 8 Malang
              </h3>
              <p className="mt-1 text-sm text-slate-600">Sistem Manajemen Pramuka Digital</p>
            </div>

            <div className="text-sm text-slate-600">
              <p>Kontak: Arundaya_Scout@smkn8malang.sch.id</p>
              <p>Telp: (021) 123-4567</p>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                Narahubung
              </p>
              <div className="flex items-center gap-3">
                <SocialIcon
                  href={`https://wa.me/${CONTACTS_LANDING.wa}`}
                  label="WhatsApp"
                  icon={<MessageCircle className="h-5 w-5" />}
                />
                <SocialIcon
                  href={`https://instagram.com/${CONTACTS_LANDING.ig}`}
                  label="Instagram"
                  icon={<Instagram className="h-5 w-5" />}
                />
                <SocialIcon
                  href={`https://tiktok.com/@${CONTACTS_LANDING.tiktok}`}
                  label="TikTok"
                  icon={<Music2 className="h-5 w-5" />}
                />
              </div>

              <p className="mt-2 text-[11px] text-slate-500">
                WA: {CONTACTS_LANDING.wa} • IG: @{CONTACTS_LANDING.ig} • TikTok: @
                {CONTACTS_LANDING.tiktok}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-200/70 pt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} Sistem Manajemen Pramuka Digital. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

function LandingTopbar({
  onLogin,
  onScroll,
  authReady,
  user,
  onLogout,
}: {
  onLogin: () => void;
  onScroll: (id: string) => void;
  authReady: boolean;
  user: SessionUser | null;
  onLogout: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const isLoggedIn = !!user;

  return (
    <header
      className={[
        "fixed top-0 right-0 left-0 lg:left-[var(--sidebar-w,18rem)]",
        "z-[40]",
        "border-b border-slate-200/70 bg-white/65 backdrop-blur",
      ].join(" ")}
    >
      <div className="container mx-auto flex items-center justify-between px-6 py-3">
        <button
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-left font-extrabold tracking-tight text-slate-900 hover:bg-slate-50"
          onClick={() => onScroll("tujuan")}
          aria-label="Ke bagian tujuan"
        >
          <Image
            src={SCHOOL_LOGO}
            alt="Logo SMK Negeri 8 Malang"
            width={28}
            height={28}
            priority
            className="h-7 w-7 rounded-md object-contain"
          />

          <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
          Pramuka Digital
        </button>

        <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
          <button onClick={() => onScroll("tujuan")} className="hover:text-slate-900">
            Tujuan
          </button>
          <button onClick={() => onScroll("fitur")} className="hover:text-slate-900">
            Fitur
          </button>
          <button onClick={() => onScroll("alur")} className="hover:text-slate-900">
            Alur
          </button>
          <button onClick={() => onScroll("dokumentasi")} className="hover:text-slate-900">
            Dokumentasi
          </button>
          <button onClick={() => onScroll("prestasi")} className="hover:text-slate-900">
            Prestasi
          </button>
          <button onClick={() => onScroll("faq")} className="hover:text-slate-900">
            FAQ
          </button>
        </nav>

        <div className="flex items-center gap-2">
          {!authReady ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-slate-200/70" />
          ) : isLoggedIn ? (
            <>
              <span className="hidden text-sm font-semibold text-slate-700 md:inline">
                Halo, {user?.nama_panggilan} ({user?.role === "admin" ? "Admin" : "User"})
              </span>

              <Button
                variant="outline"
                onClick={onLogout}
                className="h-9 rounded-full border-slate-200 bg-white/70 font-bold text-slate-900 hover:bg-white"
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={onLogin}
                className="h-9 rounded-full border-slate-200 bg-white/70 font-bold text-slate-900 transition-all duration-200 hover:scale-[1.02] hover:border-indigo-600 hover:bg-indigo-600 hover:text-white"
              >
                Sign in
              </Button>

              {/* Button "Mulai" sudah dihapus sesuai permintaan */}
            </>
          )}

          <Button
            variant="outline"
            className="h-9 rounded-full border-slate-200 bg-white/70 px-3 font-bold text-slate-900 hover:bg-white md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            Menu
          </Button>
        </div>
      </div>

      {open && (
        <div className="container mx-auto px-6 pb-3 md:hidden">
          <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 shadow-sm backdrop-blur">
            <div className="grid gap-2 text-sm font-semibold text-slate-700">
              <button
                className="rounded-xl px-3 py-2 text-left hover:bg-white"
                onClick={() => {
                  setOpen(false);
                  onScroll("tujuan");
                }}
              >
                Tujuan
              </button>
              <button
                className="rounded-xl px-3 py-2 text-left hover:bg-white"
                onClick={() => {
                  setOpen(false);
                  onScroll("fitur");
                }}
              >
                Fitur
              </button>
              <button
                className="rounded-xl px-3 py-2 text-left hover:bg-white"
                onClick={() => {
                  setOpen(false);
                  onScroll("alur");
                }}
              >
                Alur
              </button>
              <button
                className="rounded-xl px-3 py-2 text-left hover:bg-white"
                onClick={() => {
                  setOpen(false);
                  onScroll("dokumentasi");
                }}
              >
                Dokumentasi
              </button>
              <button
                className="rounded-xl px-3 py-2 text-left hover:bg-white"
                onClick={() => {
                  setOpen(false);
                  onScroll("prestasi");
                }}
              >
                Prestasi
              </button>
              <button
                className="rounded-xl px-3 py-2 text-left hover:bg-white"
                onClick={() => {
                  setOpen(false);
                  onScroll("faq");
                }}
              >
                FAQ
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function QuickInfo({ icon, title, desc }: { icon: ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4 text-left shadow-sm backdrop-blur">
      <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-[11px] font-extrabold tracking-wide text-slate-700">
        <span className="text-indigo-600">{icon}</span>
        {title}
      </div>
      <p className="text-sm text-slate-600">{desc}</p>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  desc,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <motion.div
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 240, damping: 18 }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onClick();
      }}
      className="cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
    >
      <Card className="h-full border border-slate-200/70 bg-white/70 shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur transition-shadow hover:shadow-[0_22px_70px_rgba(15,23,42,0.12)]">
        <CardContent className="p-6">
          <div className="mb-3 inline-flex w-fit rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-indigo-600 shadow-sm">
            {icon}
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function StepCard({ no, title, desc }: { no: string; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-5 shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur">
      <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-extrabold text-white">
        {no}
      </div>
      <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
    </div>
  );
}

function GalleryCard({ src, label }: { src: string; label: string }) {
  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 240, damping: 18 }}
      className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur"
    >
      <div className="relative h-44 w-full">
        <Image
          src={src}
          alt={label}
          fill
          className="object-cover transition-transform duration-500 hover:scale-[1.06]"
          sizes="(max-width: 1024px) 100vw, 33vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      </div>
      <div className="p-4">
        <p className="text-sm font-extrabold text-slate-900">{label}</p>
        <p className="mt-1 text-xs text-slate-600">Dokumentasi kegiatan Gudep</p>
      </div>
    </motion.div>
  );
}

function AchievementStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-5 text-center shadow-sm backdrop-blur">
      <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

function AchievementCard({
  icon,
  type,
  title,
  level,
  year,
  desc,
}: {
  icon: ReactNode;
  type: string;
  title: string;
  level: string;
  year: string;
  desc: string;
}) {
  const levelClass =
    level === "Nasional"
      ? "border-orange-200/70 bg-orange-500/10 text-orange-700"
      : level === "Kwarda"
        ? "border-violet-200/70 bg-violet-500/10 text-violet-700"
        : "border-indigo-200/70 bg-indigo-500/10 text-indigo-700";

  return (
    <motion.div
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 240, damping: 18 }}
    >
      <Card className="h-full border border-slate-200/70 bg-white/70 shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur transition-shadow hover:shadow-[0_22px_70px_rgba(15,23,42,0.12)]">
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="inline-flex rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-indigo-600 shadow-sm">
              {icon}
            </div>

            <span
              className={[
                "rounded-full border px-3 py-1 text-[11px] font-extrabold tracking-wide",
                levelClass,
              ].join(" ")}
            >
              {level}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-[11px] font-bold text-slate-700">
              {type}
            </span>
            <span className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-[11px] font-bold text-slate-700">
              Tahun {year}
            </span>
          </div>

          <h3 className="mt-4 text-lg font-extrabold text-slate-900">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group rounded-2xl border border-slate-200/70 bg-white/70 p-5 shadow-sm backdrop-blur">
      <summary className="cursor-pointer list-none text-base font-extrabold text-slate-900">
        {q}
      </summary>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
    </details>
  );
}

function SocialIcon({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 shadow-sm transition-colors hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
      aria-label={label}
      title={label}
    >
      {icon}
    </a>
  );
}

function PreviewCard({
  onPerencanaan,
  onPengorganisasian,
}: {
  onPerencanaan: () => void;
  onPengorganisasian: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/75 shadow-[0_22px_70px_rgba(15,23,42,0.12)] backdrop-blur">
      <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <span className="text-xs font-bold text-slate-600">Overview</span>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3">
            <div className="text-[11px] font-bold text-slate-600">Perencanaan</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">Rapi</div>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3">
            <div className="text-[11px] font-bold text-slate-600">Absensi</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">Tertib</div>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3">
            <div className="text-[11px] font-bold text-slate-600">Inventaris</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">Jelas</div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200/70 bg-white/70 p-4">
          <div className="mb-3 text-xs font-extrabold tracking-wide text-slate-700">
            Quick Actions
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              onClick={onPerencanaan}
              className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
            >
              Buka Perencanaan
            </button>
            <button
              onClick={onPengorganisasian}
              className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
            >
              Buka Pengorganisasian
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
