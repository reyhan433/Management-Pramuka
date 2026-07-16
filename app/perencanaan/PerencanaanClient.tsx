"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Calendar,
  MapPin,
  Target,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Plus,
  X,
  Save,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Wallet,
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
  budget: number;
};

type Toast = { type: "error" | "success"; text: string } | null;

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatTanggalID(dateStr: string) {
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

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  const text = await res.text();
  throw new Error(`API mengembalikan non-JSON (status ${res.status}): ${text.slice(0, 160)}...`);
}

const revealUp = {
  initial: { opacity: 0, y: 14, filter: "blur(8px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.55, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.02 } },
};

const item = {
  hidden: { opacity: 0, y: 12, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)" },
};

export default function PerencanaanClient({ initialItems }: { initialItems: ActivityPlan[] }) {
  const { role } = useAuth();
  const isAdmin = String(role ?? "user").trim().toLowerCase() === "admin";

  const [items, setItems] = useState<ActivityPlan[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  const [mode, setMode] = useState<"none" | "detail" | "create" | "edit">("none");
  const [selected, setSelected] = useState<ActivityPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ActivityPlan | null>(null);

  const [name, setName] = useState("");
  const [activityDate, setActivityDate] = useState("");
  const [location, setLocation] = useState("");
  const [goal, setGoal] = useState("");
  const [status, setStatus] = useState<ActivityStatus>("Direncanakan");
  const [budget, setBudget] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ActivityStatus>("all");
  const [month, setMonth] = useState("");

  const pageSize = 6;
  const [page, setPage] = useState(1);

  const stop = (e: MouseEvent<HTMLElement>) => e.stopPropagation();

  const fieldClass =
    "w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 py-3 text-sm text-slate-900 " +
    "outline-none placeholder:text-slate-400 " +
    "focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10";

  // jika server re-render dan initialItems berubah
  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Opsional: hanya load ulang jika initialItems kosong (biar masuk halaman cepat)
  useEffect(() => {
    if (initialItems.length === 0) load({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(opts?: { silent?: boolean }) {
    const silent = opts?.silent ?? false;
    if (!silent) setLoading(true);
    setPageError(null);

    try {
      const res = await fetch("/api/activity-plans", { cache: "no-store" });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? `API error: ${res.status}`);

      const mapped: ActivityPlan[] = (json?.data ?? []).map((r: any) => ({
        id: Number(r.id),
        name: String(r.name ?? ""),
        activity_date: normalizeToYYYYMMDD(String(r.activity_date ?? "")),
        location: String(r.location ?? ""),
        goal: String(r.goal ?? ""),
        status: String(r.status ?? "Direncanakan") as ActivityStatus,
        budget: Number(r.budget ?? 0),
      }));
      setItems(mapped);
    } catch (e: any) {
      setPageError(e?.message ?? "Gagal memuat data.");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [q, statusFilter, month, items.length]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((it) => {
      if (statusFilter !== "all" && it.status !== statusFilter) return false;
      if (month && !it.activity_date.startsWith(month)) return false;
      if (!query) return true;
      return `${it.name} ${it.location} ${it.goal}`.toLowerCase().includes(query);
    });
  }, [items, q, statusFilter, month]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(page, totalPages);

  const paged = useMemo(() => {
    const start = (pageSafe - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, pageSafe]);

  const empty = useMemo(
    () => !loading && filtered.length === 0 && !pageError,
    [loading, filtered.length, pageError]
  );

  function openCreate() {
    setSelected(null);
    setName("");
    setActivityDate("");
    setLocation("");
    setGoal("");
    setStatus("Direncanakan");
    setBudget(0);
    setMode("create");
  }

  function openDetail(plan: ActivityPlan) {
    setSelected(plan);
    setMode("detail");
  }

  function openEdit(plan: ActivityPlan) {
    setSelected(plan);
    setName(plan.name);
    setActivityDate(plan.activity_date);
    setLocation(plan.location);
    setGoal(plan.goal);
    setStatus(plan.status);
    setBudget(plan.budget || 0);
    setMode("edit");
  }

  function closeModal() {
    setMode("none");
    setSelected(null);
  }

  function openDelete(plan: ActivityPlan) {
    setDeleteTarget(plan);
  }

  function closeDelete() {
    setDeleteTarget(null);
  }

  function validateForm() {
    if (!name.trim()) return "Nama kegiatan wajib diisi.";
    if (!activityDate.trim()) return "Tanggal wajib diisi.";
    if (!location.trim()) return "Lokasi wajib diisi.";
    if (!goal.trim()) return "Tujuan wajib diisi.";
    if (!Number.isFinite(budget) || budget < 0) return "Anggaran tidak valid.";
    return null;
  }

  async function submitCreate() {
    const msg = validateForm();
    if (msg) return setToast({ type: "error", text: msg });
    setSaving(true);

    try {
      const res = await fetch("/api/activity-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, activity_date: activityDate, location, goal, status, budget }),
      });

      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menambah data.");

      const created: ActivityPlan = {
        id: Number(json.data.id),
        name: String(json.data.name),
        activity_date: normalizeToYYYYMMDD(String(json.data.activity_date)),
        location: String(json.data.location),
        goal: String(json.data.goal),
        status: String(json.data.status) as ActivityStatus,
        budget: Number(json.data.budget ?? 0),
      };

      setItems((prev) => [created, ...prev]);
      setToast({ type: "success", text: "Perencanaan berhasil ditambahkan." });
      closeModal();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menambah data." });
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit() {
    if (!selected) return;

    const id = Number(selected.id);
    if (!Number.isFinite(id)) return setToast({ type: "error", text: "ID tidak valid." });

    const msg = validateForm();
    if (msg) return setToast({ type: "error", text: msg });

    setSaving(true);

    try {
      const res = await fetch(`/api/activity-plans/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, activity_date: activityDate, location, goal, status, budget }),
      });

      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal mengubah data.");

      const updated: ActivityPlan = {
        id: Number(json.data.id),
        name: String(json.data.name),
        activity_date: normalizeToYYYYMMDD(String(json.data.activity_date)),
        location: String(json.data.location),
        goal: String(json.data.goal),
        status: String(json.data.status) as ActivityStatus,
        budget: Number(json.data.budget ?? 0),
      };

      setItems((prev) => prev.map((p) => (p.id === id ? updated : p)));
      setToast({ type: "success", text: "Perencanaan berhasil diubah." });
      closeModal();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal mengubah data." });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    const id = Number(deleteTarget.id);
    if (!Number.isFinite(id)) {
      setToast({ type: "error", text: "ID tidak valid." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/activity-plans/${id}`, { method: "DELETE" });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menghapus data.");

      setItems((prev) => prev.filter((p) => p.id !== id));
      setToast({ type: "success", text: "Perencanaan berhasil dihapus." });

      if (selected?.id === id) closeModal();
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
                toast?.type === "success" ? "border-emerald-200/70" : "border-red-200/70",
              ].join(" ")}
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="flex items-center gap-3">
                <span
                  className={[
                    "h-2.5 w-2.5 rounded-full",
                    toast?.type === "success" ? "bg-emerald-500" : "bg-red-500",
                  ].join(" ")}
                />
                <p className="text-sm font-semibold text-slate-800">{toast?.text ?? ""}</p>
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
            <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
            PERENCANAAN PROGRAM KERJA
          </div>

          <h1 className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">
            Perencanaan Kegiatan{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Gudep
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base text-slate-600 md:text-lg">
            Susun latihan rutin, kemah, bakti sosial, dan agenda pembinaan.
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {isAdmin && (
              <Button
                size="lg"
                onClick={openCreate}
                className="h-11 rounded-full bg-indigo-600 font-extrabold text-white shadow-[0_18px_55px_rgba(79,70,229,0.18)] hover:bg-indigo-700"
              >
                <Plus className="mr-2 h-5 w-5" />
                Tambah Perencanaan
              </Button>
            )}

            <Button
              size="lg"
              variant="outline"
              onClick={() => load({ silent: false })}
              className="h-11 rounded-full border-slate-200 bg-white/70 font-extrabold text-slate-900 hover:bg-white"
              disabled={loading}
            >
              {loading ? "Memuat..." : "Refresh"}
            </Button>
          </div>

          {pageError ? <p className="mt-6 text-red-600">Gagal memuat: {pageError}</p> : null}
        </motion.div>

        {/* FILTER BAR */}
        <motion.div
          className="mb-6 overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 shadow-sm backdrop-blur"
          {...revealUp}
          transition={{ duration: 0.55, delay: 0.04, ease: [0.21, 0.61, 0.35, 1] }}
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
                  placeholder="Cari kegiatan (nama/lokasi/tujuan)..."
                />
              </div>
            </div>

            <div className="md:col-span-3 flex flex-col gap-1">
              <div className="h-5 flex items-center gap-2 text-[11px] font-extrabold text-slate-500">
                <Filter className="h-4 w-4 text-indigo-600" />
                STATUS
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
              >
                <option value="all">Semua</option>
                <option value="Direncanakan">Direncanakan</option>
                <option value="Disetujui">Disetujui</option>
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
              Menampilkan <b className="text-slate-900">{filtered.length}</b> kegiatan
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
            className="mx-auto mt-4 max-w-3xl rounded-2xl border border-slate-200/70 bg-white/70 p-6 text-center text-slate-600 shadow-sm backdrop-blur"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {month ? (
              <>Belum ada program kerja pada bulan yang dipilih.</>
            ) : (
              <>
                Belum ada program kerja.{" "}
                {isAdmin ? <>Klik "Tambah Perencanaan" untuk mulai.</> : "Hubungi admin untuk menambah data."}
              </>
            )}
          </motion.div>
        ) : null}

        {/* CARDS */}
        <motion.div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" variants={list} initial="hidden" animate="show">
          {paged.map((activity) => {
            const approved = activity.status === "Disetujui";

            return (
              <motion.div key={activity.id} variants={item} transition={{ duration: 0.45, ease: [0.21, 0.61, 0.35, 1] }} whileHover={{ y: -8, scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                <Card
                  onClick={() => openDetail(activity)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openDetail(activity);
                  }}
                  className="flex cursor-pointer flex-col overflow-hidden border border-slate-200/70 bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)] backdrop-blur transition-shadow hover:shadow-[0_22px_70px_rgba(15,23,42,0.14)]"
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="text-xl font-extrabold text-slate-900">{activity.name}</CardTitle>

                    <div
                      className={[
                        "mt-3 inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold",
                        approved
                          ? "border-emerald-200/70 bg-emerald-500/10 text-emerald-700"
                          : "border-amber-200/70 bg-amber-500/10 text-amber-700",
                      ].join(" ")}
                    >
                      {approved ? (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          <span>Disetujui</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          <span>Direncanakan</span>
                        </>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="flex h-full flex-col px-6 pb-6">
                    <div className="space-y-3 text-sm text-slate-600">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-indigo-600" />
                        <span>{formatTanggalID(activity.activity_date)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <MapPin className="h-5 w-5 text-indigo-600" />
                        <span>{activity.location}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Target className="mt-0.5 h-5 w-5 text-indigo-600" />
                        <span className="leading-relaxed line-clamp-2">{activity.goal}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <Wallet className="h-5 w-5 text-emerald-600" />
                        <span className="font-bold text-emerald-700">{formatRupiah(activity.budget)}</span>
                      </div>
                    </div>

                    <div className="my-6 h-px w-full bg-slate-200/70" />

                    {/* Admin bisa Edit & Hapus langsung dari card */}
                    <div className="mt-auto flex flex-wrap gap-3">
                      {isAdmin ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              stop(e);
                              openEdit(activity);
                            }}
                            className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                          >
                            <Edit className="mr-2 h-4 w-4 text-indigo-600" />
                            Edit
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              stop(e);
                              openDelete(activity);
                            }}
                            className="rounded-full border-red-200/70 bg-white/70 text-red-700 hover:bg-white"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Hapus
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* MODAL DETAIL / CREATE / EDIT */}
        <AnimatePresence>
          {mode !== "none" ? (
            <motion.div
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <motion.div
                className="w-full max-w-xl rounded-2xl border border-slate-200/70 bg-white/85 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {mode === "detail" ? "Detail Perencanaan" : mode === "create" ? "Tambah Perencanaan" : "Edit Perencanaan"}
                  </h3>
                  <button
                    onClick={closeModal}
                    className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white"
                    aria-label="Tutup"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {mode === "detail" && selected ? (
                  <div className="mt-5 space-y-3 text-sm text-slate-700">
                    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                      <p className="text-slate-500">Nama Kegiatan</p>
                      <p className="text-base font-bold text-slate-900">{selected.name}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                        <p className="text-slate-500">Tanggal</p>
                        <p className="font-semibold">{formatTanggalID(selected.activity_date)}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                        <p className="text-slate-500">Status</p>
                        <p className="font-semibold">{selected.status}</p>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                        <p className="text-slate-500">Lokasi</p>
                        <p className="font-semibold">{selected.location}</p>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                        <p className="text-emerald-600 font-bold">Estimasi Anggaran</p>
                        <p className="font-extrabold text-emerald-700 text-lg">{formatRupiah(selected.budget)}</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                      <p className="text-slate-500">Tujuan</p>
                      <p className="font-semibold">{selected.goal}</p>
                    </div>

                    {isAdmin ? (
                      <div className="mt-4 flex justify-end gap-2">
                        <Button
                          variant="outline"
                          className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                          onClick={() => openEdit(selected)}
                        >
                          <Edit className="mr-2 h-4 w-4 text-indigo-600" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          className="rounded-full border-red-200/70 bg-white/70 text-red-700 hover:bg-white"
                          onClick={() => openDelete(selected)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Hapus
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Nama Kegiatan</label>
                      <input value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} disabled={saving} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Tanggal</label>
                        <input type="date" value={activityDate} onChange={(e) => setActivityDate(e.target.value)} className={fieldClass} disabled={saving} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Status</label>
                        <select value={status} onChange={(e) => setStatus(e.target.value as ActivityStatus)} className={fieldClass} disabled={saving}>
                          <option value="Direncanakan">Direncanakan</option>
                          <option value="Disetujui">Disetujui</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Lokasi</label>
                        <input value={location} onChange={(e) => setLocation(e.target.value)} className={fieldClass} disabled={saving} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Anggaran (Rp)</label>
                        <input
                          type="number"
                          value={Number.isFinite(budget) ? budget : 0}
                          onChange={(e) => setBudget(Number(e.target.value || 0))}
                          className={fieldClass}
                          disabled={saving}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Tujuan</label>
                      <textarea value={goal} onChange={(e) => setGoal(e.target.value)} className={`${fieldClass} min-h-[90px]`} disabled={saving} />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <Button variant="outline" onClick={closeModal} disabled={saving} className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white">
                        <X className="mr-2 h-4 w-4" />
                        Batal
                      </Button>
                      <Button onClick={mode === "create" ? submitCreate : submitEdit} disabled={saving} className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700">
                        <Save className="mr-2 h-4 w-4" />
                        {saving ? "Menyimpan..." : "Simpan"}
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* MODAL HAPUS */}
        <AnimatePresence>
          {deleteTarget ? (
            <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: "easeOut" }}>
              <motion.div className="w-full max-w-md rounded-2xl border border-red-200/70 bg-white/85 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 14, scale: 0.98 }} transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">Konfirmasi Hapus</h3>
                  <button onClick={closeDelete} className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white" aria-label="Tutup">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-3 text-sm text-slate-600">Yakin ingin menghapus perencanaan:</p>
                <p className="mt-1 font-bold text-slate-900">{deleteTarget.name}</p>

                <div className="mt-5 flex justify-end gap-3">
                  <Button variant="outline" onClick={closeDelete} disabled={saving} className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white">
                    Batal
                  </Button>
                  <Button onClick={confirmDelete} disabled={saving} className="rounded-full bg-red-600 font-extrabold text-white hover:bg-red-700">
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