"use client";

import { useEffect, useMemo, useState, useTransition, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Calendar,
  MapPin,
  Target,
  Edit,
  Trash2,
  X,
  Save,
  Search,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Star,
  User,
  RefreshCcw,
} from "lucide-react";

import { AnimatePresence, motion } from "framer-motion";
import type { MotionProps } from "framer-motion";

type ActivityStatus = "Direncanakan" | "Disetujui";

type ActivityPlan = {
  id: number;
  name: string;
  activity_date: string;
  location: string;
  goal: string;
  status: ActivityStatus;
};

type ActivitySupervision = {
  id: number;
  activity_plan_id: number;
  monitored_by: string | null;
  monitored_at: string | null;
  monitoring_note: string | null;
  evaluated_at: string | null;
  evaluation_score: number | null;
  evaluation_note: string | null;
  recommendation: string | null;
};

type Row = ActivityPlan & { supervision: ActivitySupervision | null };
type Toast = { type: "error" | "success"; text: string } | null;

function formatTanggalID(dateStr: string) {
  if (!dateStr) return "-";
  const normalized = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function normalizeToYYYYMMDD(dateStr: string) {
  if (!dateStr) return "";
  if (dateStr.includes("T")) return dateStr.slice(0, 10);
  return dateStr;
}

function supervisionState(s: ActivitySupervision | null) {
  const monitored = Boolean(s?.monitored_at || (s?.monitoring_note && s.monitoring_note.trim()));
  const evaluated = Boolean(
    s?.evaluated_at ||
      (s?.evaluation_note && s.evaluation_note.trim()) ||
      s?.evaluation_score != null ||
      (s?.recommendation && s.recommendation.trim())
  );
  return {
    monitored,
    evaluated,
    label: evaluated ? "Sudah dievaluasi" : monitored ? "Sudah diawasi" : "Belum diawasi",
  };
}

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  const text = await res.text();
  throw new Error(
    `API tidak mengembalikan JSON (status ${res.status}). Awal: ${text.slice(0, 120)}...`
  );
}

const revealUp = {
  initial: { opacity: 0, y: 14, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

const gridStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.02 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 12, filter: "blur(10px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)" },
};

export default function PengawasanClient({
  initialPlans,
  initialSupervisions,
  onlyApproved,
}: {
  initialPlans: ActivityPlan[];
  initialSupervisions: ActivitySupervision[];
  onlyApproved: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const { role } = useAuth();
  const isAdmin = String(role ?? "user").trim().toLowerCase() === "admin";

  const [plans, setPlans] = useState<ActivityPlan[]>(initialPlans);
  const [supervisions, setSupervisions] = useState<ActivitySupervision[]>(initialSupervisions);

  const [pageError, setPageError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  const [mode, setMode] = useState<"none" | "detail" | "edit">("none");
  const [selected, setSelected] = useState<Row | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);

  const [monitoredBy, setMonitoredBy] = useState("");
  const [monitoredAt, setMonitoredAt] = useState("");
  const [monitoringNote, setMonitoringNote] = useState("");
  const [evaluatedAt, setEvaluatedAt] = useState("");
  const [evaluationScore, setEvaluationScore] = useState<string>("");
  const [evaluationNote, setEvaluationNote] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState("");
  const [month, setMonth] = useState("");
  const [supervisionFilter, setSupervisionFilter] = useState<
    "all" | "belum" | "diawasi" | "dievaluasi"
  >("all");

  const pageSize = 6;
  const [page, setPage] = useState(1);

  const inputClass =
    "w-full h-10 rounded-xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10";
  const textareaClass =
    "w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10 h-24 overflow-y-auto resize-none";

  const stop = (e: MouseEvent<HTMLElement>) => e.stopPropagation();

  useEffect(() => {
    setPlans(initialPlans);
    setSupervisions(initialSupervisions);
    setPageError(null);
  }, [initialPlans, initialSupervisions]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  const rows: Row[] = useMemo(() => {
    const map = new Map<number, ActivitySupervision>();
    for (const s of supervisions) map.set(Number(s.activity_plan_id), s);
    return plans.map((p) => ({ ...p, supervision: map.get(Number(p.id)) ?? null }));
  }, [plans, supervisions]);

  useEffect(() => {
    setPage(1);
  }, [q, month, supervisionFilter, rows.length]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((it) => {
      if (month && !it.activity_date.startsWith(month)) return false;

      const st = supervisionState(it.supervision);
      if (supervisionFilter === "belum" && st.monitored) return false;
      if (supervisionFilter === "diawasi" && (!st.monitored || st.evaluated)) return false;
      if (supervisionFilter === "dievaluasi" && !st.evaluated) return false;

      if (!query) return true;

      return [
        it.name,
        it.location,
        it.goal,
        it.supervision?.monitoring_note ?? "",
        it.supervision?.evaluation_note ?? "",
        it.supervision?.recommendation ?? "",
        it.supervision?.monitored_by ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [rows, q, month, supervisionFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, pageSafe]);

  const empty = useMemo(() => filtered.length === 0 && !pageError, [filtered.length, pageError]);

  function openDetail(row: Row) {
    setSelected(row);
    setMode("detail");
  }

  function openEdit(row: Row) {
    if (!isAdmin) {
      setToast({ type: "error", text: "Hanya admin yang bisa mengisi pengawasan." });
      return;
    }
    setSelected(row);
    const s = row.supervision;
    setMonitoredBy(String(s?.monitored_by ?? ""));
    setMonitoredAt(String(s?.monitored_at ?? ""));
    setMonitoringNote(String(s?.monitoring_note ?? ""));
    setEvaluatedAt(String(s?.evaluated_at ?? ""));
    setEvaluationScore(s?.evaluation_score == null ? "" : String(s.evaluation_score));
    setEvaluationNote(String(s?.evaluation_note ?? ""));
    setRecommendation(String(s?.recommendation ?? ""));
    setMode("edit");
  }

  function closeModal() {
    setMode("none");
    setSelected(null);
  }

  function openDelete(row: Row) {
    if (!isAdmin) {
      setToast({ type: "error", text: "Hanya admin yang bisa menghapus." });
      return;
    }
    setDeleteTarget(row);
  }

  function closeDelete() {
    setDeleteTarget(null);
  }

  function validateForm() {
    const hasMonitoring = monitoredBy.trim() || monitoredAt.trim() || monitoringNote.trim();
    const hasEvaluation =
      evaluatedAt.trim() || evaluationNote.trim() || recommendation.trim() || evaluationScore.trim();

    if (!hasMonitoring && !hasEvaluation) return "Isi minimal Pengawasan atau Evaluasi.";

    if (
      (monitoringNote.trim() || monitoredBy.trim() || monitoredAt.trim()) &&
      (!monitoredBy.trim() || !monitoredAt.trim())
    )
      return "Untuk Pengawasan: 'Diawasi oleh' dan 'Tanggal pengawasan' wajib diisi.";

    if (
      (evaluationNote.trim() ||
        recommendation.trim() ||
        evaluationScore.trim() ||
        evaluatedAt.trim()) &&
      !evaluatedAt.trim()
    )
      return "Untuk Evaluasi: 'Tanggal evaluasi' wajib diisi.";

    if (evaluationScore.trim()) {
      const n = Number(evaluationScore);
      if (!Number.isFinite(n) || n < 0 || n > 100) return "Nilai evaluasi harus 0 - 100.";
    }

    return null;
  }

  // SIMPAN SELALU POST (UPSERT) -> tidak tergantung PUT /[id]
  async function submitUpsert() {
    if (!selected) return;
    if (!isAdmin) return setToast({ type: "error", text: "Hanya admin yang bisa menyimpan." });

    const msg = validateForm();
    if (msg) return setToast({ type: "error", text: msg });

    setSaving(true);
    try {
      const payload = {
        activity_plan_id: selected.id,
        monitored_by: monitoredBy.trim() || null,
        monitored_at: monitoredAt.trim() || null,
        monitoring_note: monitoringNote.trim() || null,
        evaluated_at: evaluatedAt.trim() || null,
        evaluation_score: evaluationScore.trim() ? Number(evaluationScore) : null,
        evaluation_note: evaluationNote.trim() || null,
        recommendation: recommendation.trim() || null,
      };

      const res = await fetch(`/api/activity-supervisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menyimpan pengawasan.");

      const saved: ActivitySupervision = {
        id: Number(json.data.id),
        activity_plan_id: Number(json.data.activity_plan_id),
        monitored_by: json.data.monitored_by ?? null,
        monitored_at: json.data.monitored_at ? normalizeToYYYYMMDD(String(json.data.monitored_at)) : null,
        monitoring_note: json.data.monitoring_note ?? null,
        evaluated_at: json.data.evaluated_at ? normalizeToYYYYMMDD(String(json.data.evaluated_at)) : null,
        evaluation_score: json.data.evaluation_score == null ? null : Number(json.data.evaluation_score),
        evaluation_note: json.data.evaluation_note ?? null,
        recommendation: json.data.recommendation ?? null,
      };

      setSupervisions((prev) => {
        const idx = prev.findIndex((x) => x.activity_plan_id === saved.activity_plan_id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = saved;
          return copy;
        }
        return [saved, ...prev];
      });

      setToast({ type: "success", text: "Pengawasan/Evaluasi berhasil disimpan." });
      closeModal();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menyimpan pengawasan." });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget?.supervision?.id) {
      closeDelete();
      return;
    }
    if (!isAdmin) return setToast({ type: "error", text: "Hanya admin yang bisa menghapus." });

    setSaving(true);
    try {
      const res = await fetch(`/api/activity-supervisions/${deleteTarget.supervision.id}`, {
        method: "DELETE",
      });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menghapus data pengawasan.");

      setSupervisions((prev) => prev.filter((s) => s.id !== deleteTarget.supervision!.id));
      setToast({ type: "success", text: "Data pengawasan/evaluasi berhasil dihapus." });
      closeDelete();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menghapus data." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_600px_at_14%_10%,rgba(79,70,229,0.14),transparent_60%),radial-gradient(900px_650px_at_90%_18%,rgba(249,115,22,0.12),transparent_60%),linear-gradient(180deg,#F6F7FB_0%,#FFFFFF_55%,#F6F7FB_100%)]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(#0f172a_1px,transparent_1px)] [background-size:28px_28px]" />
      </div>

      {/* TOAST */}
      <div className="pointer-events-none fixed inset-x-0 top-5 z-[80] flex justify-center px-4">
        <AnimatePresence>
          {toast ? (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className={[
                "pointer-events-auto w-full max-w-xl rounded-2xl border bg-white/80 px-4 py-3 backdrop-blur shadow-[0_18px_60px_rgba(15,23,42,0.12)]",
                toast.type === "success" ? "border-emerald-200/70" : "border-red-200/70",
              ].join(" ")}
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="flex items-center gap-3">
                <span
                  className={[
                    "h-2.5 w-2.5 rounded-full",
                    toast.type === "success" ? "bg-emerald-500" : "bg-red-500",
                  ].join(" ")}
                />
                <p className="text-sm font-semibold text-slate-800">{toast.text}</p>
                <button
                  type="button"
                  className="ml-auto rounded-full border border-slate-200/70 bg-white/70 p-1.5 text-slate-700 hover:bg-white"
                  onClick={() => setToast(null)}
                  aria-label="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        {/* HEADER */}
        <motion.div className="mb-8 text-center" {...revealUp}>
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-700 shadow-sm backdrop-blur">
            <ClipboardCheck className="h-4 w-4 text-indigo-600" />
            PENGAWASAN & EVALUASI {onlyApproved ? "(KEGIATAN DISETUJUI)" : ""}
          </div>

          <h1 className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">
            Pengawasan{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Kegiatan
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base text-slate-600 md:text-lg">
            {isAdmin
              ? "Catat hasil pengawasan pelaksanaan kegiatan dan lakukan evaluasi (nilai, catatan, rekomendasi)."
              : "Lihat hasil pengawasan dan evaluasi kegiatan Pramuka."}
          </p>

          <div className="mt-6 flex justify-center">
            <Button
              size="lg"
              variant="outline"
              onClick={refresh}
              disabled={isPending}
              className="h-11 rounded-full border-slate-200 bg-white/70 font-extrabold text-slate-900 hover:bg-white"
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              {isPending ? "Memperbarui..." : "Refresh"}
            </Button>
          </div>

          {pageError ? <p className="mt-6 text-red-600">Gagal memuat: {pageError}</p> : null}
        </motion.div>

        {/* FILTER */}
        <motion.div
          className="mb-8 overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 shadow-sm backdrop-blur"
          {...revealUp}
          transition={{ duration: 0.6, delay: 0.04, ease: [0.21, 0.61, 0.35, 1] }}
        >
          <div className="grid items-end gap-3 p-4 md:grid-cols-12">
            <div className="md:col-span-6 flex flex-col gap-1">
              <div className="h-5 flex items-center gap-2 text-[11px] font-extrabold text-slate-500">
                <Search className="h-4 w-4 text-indigo-600" />
                PENCARIAN
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 pl-11 pr-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
                  placeholder="Cari (nama/lokasi/tujuan/catatan/rekomendasi/pengawas)..."
                />
              </div>
            </div>
            <div className="md:col-span-3 flex flex-col gap-1">
              <div className="h-5 flex items-center gap-2 text-[11px] font-extrabold text-slate-500">
                <ClipboardList className="h-4 w-4 text-indigo-600" />
                FILTER
              </div>
              <select
                value={supervisionFilter}
                onChange={(e) => setSupervisionFilter(e.target.value as any)}
                className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
              >
                <option value="all">Semua</option>
                <option value="belum">Belum diawasi</option>
                <option value="diawasi">Sudah diawasi (belum evaluasi)</option>
                <option value="dievaluasi">Sudah dievaluasi</option>
              </select>
            </div>
            <div className="md:col-span-3 flex flex-col gap-1">
              <div className="h-5 flex items-center gap-2 text-[11px] font-extrabold text-slate-500">
                <Calendar className="h-4 w-4 text-indigo-600" />
                BULAN
              </div>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200/70 px-4 py-3 md:flex-row md:items-center md:justify-between">
            <span className="text-sm text-slate-600">
              Menampilkan <b className="text-slate-900">{filtered.length}</b> kegiatan{" "}
              {onlyApproved ? "(Disetujui)" : ""}
            </span>

            {totalPages > 1 ? (
              <div className="flex items-center gap-2 md:justify-end">
                <Button
                  variant="outline"
                  className="h-9 rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pageSafe <= 1}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Prev
                </Button>
                <div className="whitespace-nowrap rounded-full border border-slate-200/70 bg-white/70 px-3 py-2 text-xs font-bold text-slate-700">
                  Halaman {pageSafe} / {totalPages}
                </div>
                <Button
                  variant="outline"
                  className="h-9 rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={pageSafe >= totalPages}
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            ) : null}
          </div>
        </motion.div>

        {empty ? (
          <motion.div
            className="mx-auto max-w-2xl rounded-2xl border border-slate-200/70 bg-white/70 p-6 text-center text-slate-600 shadow-sm backdrop-blur"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            Tidak ada kegiatan sesuai filter.
          </motion.div>
        ) : null}

        {/* GRID CARDS */}
        <motion.div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" variants={gridStagger} initial="hidden" animate="show">
          {paged.map((row) => {
            const st = supervisionState(row.supervision);
            const statusChip = st.evaluated
              ? "border-emerald-200/70 bg-emerald-500/10 text-emerald-700"
              : st.monitored
              ? "border-sky-200/70 bg-sky-500/10 text-sky-700"
              : "border-amber-200/70 bg-amber-500/10 text-amber-700";

            return (
              <motion.div key={row.id} variants={cardItem} transition={{ duration: 0.5, ease: [0.21, 0.61, 0.35, 1] }} whileHover={{ y: -8, scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                <Card
                  onClick={() => openDetail(row)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openDetail(row);
                  }}
                  className="flex cursor-pointer flex-col overflow-hidden border border-slate-200/70 bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)] backdrop-blur transition-shadow hover:shadow-[0_22px_70px_rgba(15,23,42,0.14)]"
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="text-xl font-extrabold text-slate-900">{row.name}</CardTitle>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className={["inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold", statusChip].join(" ")}>
                        Disetujui • {st.label}
                      </span>

                      {row.supervision?.evaluation_score != null ? (
                        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-xs font-bold text-slate-700">
                          <Star className="h-4 w-4 text-orange-500" />
                          Nilai: {row.supervision.evaluation_score}
                        </span>
                      ) : null}
                    </div>
                  </CardHeader>

                  <CardContent className="flex h-full flex-col px-6 pb-6">
                    <div className="space-y-3 text-sm text-slate-600">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-indigo-600" />
                        <span>{formatTanggalID(row.activity_date)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <MapPin className="h-5 w-5 text-indigo-600" />
                        <span>{row.location}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Target className="mt-0.5 h-5 w-5 text-indigo-600" />
                        <span className="leading-relaxed">{row.goal}</span>
                      </div>

                      {row.supervision?.monitored_by ? (
                        <div className="flex items-center gap-3">
                          <User className="h-5 w-5 text-indigo-600" />
                          <span>Pengawas: {row.supervision.monitored_by}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="my-6 h-px w-full bg-slate-200/70" />

                    <div className="mt-auto flex flex-wrap gap-3">
                      {isAdmin ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            stop(e);
                            openEdit(row);
                          }}
                          className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                        >
                          <Edit className="mr-2 h-4 w-4 text-indigo-600" />
                          {row.supervision ? "Update" : "Isi"} Pengawasan
                        </Button>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* MODAL DETAIL / EDIT */}
        <AnimatePresence>
          {mode !== "none" && selected ? (
            <motion.div
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <motion.div
                className="w-full max-w-xl rounded-2xl border border-slate-200/70 bg-white/90 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {mode === "detail" ? "Detail Pengawasan" : "Form Pengawasan & Evaluasi"}
                  </h3>
                  <button
                    onClick={closeModal}
                    className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white"
                    aria-label="Tutup"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {mode === "detail" ? (
                  <div className="mt-4 max-h-[72vh] overflow-y-auto pr-1">
                    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4 text-sm text-slate-700">
                      <p className="text-slate-500">Kegiatan</p>
                      <p className="text-base font-bold text-slate-900">{selected.name}</p>
                      <p className="mt-1 text-slate-600">
                        {formatTanggalID(selected.activity_date)} • {selected.location}
                      </p>
                    </div>

                    <div className="mt-3">
                      {(() => {
                        const s = selected.supervision;
                        const hasMonitoring = Boolean(
                          s?.monitored_by?.trim() || s?.monitored_at || s?.monitoring_note?.trim()
                        );
                        const hasEvaluation = Boolean(
                          s?.evaluated_at ||
                            s?.evaluation_note?.trim() ||
                            s?.recommendation?.trim() ||
                            s?.evaluation_score != null
                        );

                        if (!hasMonitoring && !hasEvaluation) {
                          return (
                            <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4 text-sm text-slate-600">
                              Belum ada data pengawasan/evaluasi.
                            </div>
                          );
                        }

                        return (
                          <div className="grid gap-3 md:grid-cols-2 text-sm text-slate-700">
                            {hasMonitoring ? (
                              <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                                <p className="text-slate-500 font-bold">Pengawasan</p>
                                {s?.monitored_by ? (
                                  <p className="mt-2">
                                    <b>Pengawas:</b> {s.monitored_by}
                                  </p>
                                ) : null}
                                {s?.monitored_at ? (
                                  <p>
                                    <b>Tanggal:</b> {formatTanggalID(s.monitored_at)}
                                  </p>
                                ) : null}
                                {s?.monitoring_note ? (
                                  <p className="mt-2 whitespace-pre-wrap">{s.monitoring_note}</p>
                                ) : null}
                              </div>
                            ) : null}

                            {hasEvaluation ? (
                              <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                                <p className="text-slate-500 font-bold">Evaluasi</p>
                                {s?.evaluated_at ? (
                                  <p className="mt-2">
                                    <b>Tanggal:</b> {formatTanggalID(s.evaluated_at)}
                                  </p>
                                ) : null}
                                {s?.evaluation_score != null ? (
                                  <p>
                                    <b>Nilai:</b> {s.evaluation_score}
                                  </p>
                                ) : null}
                                {s?.evaluation_note ? (
                                  <p className="mt-2 whitespace-pre-wrap">{s.evaluation_note}</p>
                                ) : null}
                                {s?.recommendation ? (
                                  <p className="mt-2 whitespace-pre-wrap">
                                    <b>Rekomendasi:</b> {s.recommendation}
                                  </p>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        );
                      })()}
                    </div>

                    {isAdmin ? (
                      <div className="mt-4 flex justify-end gap-2">
                        <Button
                          variant="outline"
                          className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                          onClick={() => openEdit(selected)}
                        >
                          <Edit className="mr-2 h-4 w-4 text-indigo-600" />
                          {selected.supervision ? "Update" : "Isi"} Pengawasan
                        </Button>

                        <Button
                          variant="outline"
                          disabled={!selected.supervision}
                          className={[
                            "rounded-full",
                            selected.supervision
                              ? "border-red-200/70 bg-white/70 text-red-700 hover:bg-white"
                              : "border-slate-200/70 bg-white/70 text-slate-400 opacity-60 cursor-not-allowed",
                          ].join(" ")}
                          onClick={() => openDelete(selected)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Hapus
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <>
                    <div className="mt-4 max-h-[62vh] overflow-y-auto pr-1 space-y-4">
                      <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4 text-sm text-slate-700">
                        <p className="text-slate-500">Kegiatan</p>
                        <p className="text-base font-bold text-slate-900">{selected.name}</p>
                        <p className="mt-1 text-slate-600">
                          {formatTanggalID(selected.activity_date)} • {selected.location}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4">
                        <div className="mb-3 text-xs font-extrabold tracking-wide text-slate-600">
                          PENGAWASAN
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600">Diawasi oleh</label>
                            <input
                              value={monitoredBy}
                              onChange={(e) => setMonitoredBy(e.target.value)}
                              className={inputClass}
                              placeholder="Nama pembina/penanggung jawab"
                              disabled={saving}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600">
                              Tanggal pengawasan
                            </label>
                            <input
                              type="date"
                              value={monitoredAt}
                              onChange={(e) => setMonitoredAt(e.target.value)}
                              className={inputClass}
                              disabled={saving}
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <label className="text-xs font-bold text-slate-600">
                              Catatan pengawasan
                            </label>
                            <textarea
                              value={monitoringNote}
                              onChange={(e) => setMonitoringNote(e.target.value)}
                              className={textareaClass}
                              placeholder="Catat pelaksanaan, kendala, keamanan, partisipasi, dll."
                              disabled={saving}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4">
                        <div className="mb-3 text-xs font-extrabold tracking-wide text-slate-600">
                          EVALUASI
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600">
                              Tanggal evaluasi
                            </label>
                            <input
                              type="date"
                              value={evaluatedAt}
                              onChange={(e) => setEvaluatedAt(e.target.value)}
                              className={inputClass}
                              disabled={saving}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600">
                              Nilai (0 - 100)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={evaluationScore}
                              onChange={(e) => setEvaluationScore(e.target.value)}
                              className={inputClass}
                              placeholder="Contoh: 85"
                              disabled={saving}
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <label className="text-xs font-bold text-slate-600">Catatan evaluasi</label>
                            <textarea
                              value={evaluationNote}
                              onChange={(e) => setEvaluationNote(e.target.value)}
                              className={textareaClass}
                              placeholder="Apa yang sudah baik dan perlu ditingkatkan."
                              disabled={saving}
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <label className="text-xs font-bold text-slate-600">
                              Rekomendasi tindak lanjut
                            </label>
                            <textarea
                              value={recommendation}
                              onChange={(e) => setRecommendation(e.target.value)}
                              className={textareaClass}
                              placeholder="Contoh: Perbaiki pembagian regu, tambah alat, materi ulang..."
                              disabled={saving}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex justify-end gap-3 border-t border-slate-200/70 pt-3">
                      <Button
                        variant="outline"
                        onClick={closeModal}
                        className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                        disabled={saving}
                      >
                        <X className="mr-2 h-4 w-4" />
                        Batal
                      </Button>
                      <Button
                        onClick={submitUpsert}
                        className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                        disabled={saving}
                      >
                        <Save className="mr-2 h-4 w-4" />
                        {saving ? "Menyimpan..." : "Simpan"}
                      </Button>
                    </div>
                  </>
                )}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* DELETE CONFIRM */}
        <AnimatePresence>
          {deleteTarget ? (
            <motion.div
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <motion.div
                className="w-full max-w-md rounded-2xl border border-red-200/70 bg-white/90 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">Konfirmasi Hapus</h3>
                  <button
                    onClick={closeDelete}
                    className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white"
                    aria-label="Tutup"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-3 text-sm text-slate-600">
                  Yakin ingin menghapus data pengawasan/evaluasi untuk:
                </p>
                <p className="mt-1 font-bold text-slate-900">{deleteTarget.name}</p>

                <div className="mt-5 flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={closeDelete}
                    className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                    disabled={saving}
                  >
                    Batal
                  </Button>
                  <Button
                    onClick={confirmDelete}
                    disabled={saving || !deleteTarget.supervision}
                    className="rounded-full bg-red-600 font-extrabold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {saving ? "Menghapus..." : "Hapus"}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}