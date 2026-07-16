"use client";

import { useEffect, useMemo, useState, useTransition, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { Calendar, MapPin, Target, RefreshCcw, X, Edit, Save, Trash2 } from "lucide-react";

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

type ExecutionDetail = {
  id: number;
  activity_plan_id: number;
  description: string | null;
  report: string | null;
  photos: string[];
};

type Row = ActivityPlan & { execution: ExecutionDetail | null };
type Toast = { type: "error" | "success"; text: string } | null;

function formatTanggalID(dateStr: string) {
  if (!dateStr) return "-";
  const normalized = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  const text = await res.text();
  throw new Error(`API tidak mengembalikan JSON (status ${res.status}). Awal: ${text.slice(0, 120)}...`);
}

function parsePhotos(val: any): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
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

export default function PelaksanaanClient({
  initialPlans,
  initialExecutions,
}: {
  initialPlans: ActivityPlan[];
  initialExecutions: ExecutionDetail[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const { role } = useAuth();
  const isAdmin = String(role ?? "user").trim().toLowerCase() === "admin";

  const [plans, setPlans] = useState<ActivityPlan[]>(initialPlans);
  const [executions, setExecutions] = useState<ExecutionDetail[]>(initialExecutions);

  const [pageError, setPageError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  const [mode, setMode] = useState<"none" | "detail" | "edit">("none");
  const [selected, setSelected] = useState<Row | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);

  const [execStatus, setExecStatus] = useState<"belum" | "ada">("belum");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPlans(initialPlans);
    setExecutions(initialExecutions);
    setPageError(null);
  }, [initialPlans, initialExecutions]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const rows: Row[] = useMemo(() => {
    const map = new Map<number, ExecutionDetail>();
    for (const e of executions) map.set(Number(e.activity_plan_id), e);
    return plans.map((p) => ({ ...p, execution: map.get(Number(p.id)) ?? null }));
  }, [plans, executions]);

  const empty = !pageError && rows.length === 0;
  const stop = (e: MouseEvent<HTMLElement>) => e.stopPropagation();

  function refresh() {
    startTransition(() => router.refresh());
  }

  function openDetail(row: Row) {
    setSelected(row);
    setMode("detail");
  }

  function openEdit(row: Row) {
    if (!isAdmin) {
      setToast({ type: "error", text: "Hanya admin yang bisa mengisi pelaksanaan." });
      return;
    }
    setSelected(row);
    setExecStatus(row.execution ? "ada" : "belum");
    setMode("edit");
  }

  function closeModal() {
    setMode("none");
    setSelected(null);
  }

  function openDelete(row: Row) {
    if (!isAdmin) {
      setToast({ type: "error", text: "Hanya admin yang bisa menghapus pelaksanaan." });
      return;
    }
    setDeleteTarget(row);
  }

  function closeDelete() {
    setDeleteTarget(null);
  }

  async function createExecution(planId: number) {
    const payload = {
      activity_plan_id: planId,
      description: null,
      report: null,
      photos: [],
    };

    const res = await fetch(`/api/activity-executions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await safeJson(res);
    if (!res.ok) throw new Error(json?.error ?? "Gagal menyimpan pelaksanaan.");

    const saved: ExecutionDetail = {
      id: Number(json.data.id),
      activity_plan_id: Number(json.data.activity_plan_id),
      description: json.data.description ?? null,
      report: json.data.report ?? null,
      photos: parsePhotos(json.data.photos),
    };

    setExecutions((prev) => {
      const idx = prev.findIndex((x) => x.activity_plan_id === saved.activity_plan_id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });

    setToast({ type: "success", text: "Pelaksanaan berhasil disimpan." });
  }

  async function submitStatus() {
    if (!selected) return;
    if (!isAdmin) return setToast({ type: "error", text: "Hanya admin yang bisa menyimpan." });

    const current: "belum" | "ada" = selected.execution ? "ada" : "belum";
    if (execStatus === current) {
      setToast({ type: "success", text: "Tidak ada perubahan." });
      closeModal();
      return;
    }

    // belum -> ada
    if (execStatus === "ada" && !selected.execution) {
      setSaving(true);
      try {
        await createExecution(selected.id);
        closeModal();
      } catch (e: any) {
        setToast({ type: "error", text: e?.message ?? "Gagal menyimpan pelaksanaan." });
      } finally {
        setSaving(false);
      }
      return;
    }

    // ada -> belum (hapus)
    if (execStatus === "belum" && selected.execution) {
      openDelete(selected);
      closeModal();
      return;
    }
  }

  async function confirmDelete() {
    if (!deleteTarget?.execution?.id) {
      closeDelete();
      return;
    }
    if (!isAdmin) return setToast({ type: "error", text: "Hanya admin yang bisa menghapus." });

    setSaving(true);
    try {
      const res = await fetch(`/api/activity-executions/${deleteTarget.execution.id}`, {
        method: "DELETE",
      });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menghapus pelaksanaan.");

      setExecutions((prev) => prev.filter((e) => e.id !== deleteTarget.execution!.id));
      setToast({ type: "success", text: "Pelaksanaan berhasil dihapus." });
      closeDelete();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menghapus pelaksanaan." });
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
        <motion.div className="mb-10 text-center" {...revealUp}>
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-700 shadow-sm backdrop-blur">
            <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
            PELAKSANAAN
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Pelaksanaan Kegiatan{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Pramuka
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            Atur status pelaksanaan: <b>Belum ada</b> / <b>Ada pelaksanaan</b>.
          </p>

          <div className="mt-6 flex justify-center">
            <Button
              size="lg"
              variant="outline"
              onClick={refresh}
              className="h-11 rounded-full border-slate-200 bg-white/70 font-extrabold text-slate-900 hover:bg-white"
              disabled={isPending}
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              {isPending ? "Memperbarui..." : "Refresh"}
            </Button>
          </div>

          {pageError ? <p className="mt-6 text-red-600">Gagal memuat: {pageError}</p> : null}
        </motion.div>

        {empty ? (
          <motion.div
            className="mx-auto max-w-3xl rounded-2xl border border-slate-200/70 bg-white/70 p-6 text-center text-slate-600 shadow-sm backdrop-blur"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            Belum ada kegiatan yang berstatus <b>Disetujui</b>.
          </motion.div>
        ) : null}

        {/* LIST */}
        <motion.div
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          variants={gridStagger}
          initial="hidden"
          animate="show"
        >
          {rows.map((row) => {
            const hasExecution = Boolean(row.execution);

            return (
              <motion.div
                key={row.id}
                variants={cardItem}
                transition={{ duration: 0.5, ease: [0.21, 0.61, 0.35, 1] }}
                whileHover={{ y: -8, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <Card
                  onClick={() => openDetail(row)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openDetail(row);
                  }}
                  className="h-full cursor-pointer border border-slate-200/70 bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)] backdrop-blur transition-shadow hover:shadow-[0_22px_70px_rgba(15,23,42,0.14)]"
                >
                  <CardHeader>
                    <CardTitle className="text-xl font-extrabold text-slate-900">
                      {row.name}
                    </CardTitle>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span
                        className={[
                          "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold",
                          hasExecution
                            ? "border-emerald-200/70 bg-emerald-500/10 text-emerald-700"
                            : "border-amber-200/70 bg-amber-500/10 text-amber-700",
                        ].join(" ")}
                      >
                        Disetujui • {hasExecution ? "Ada pelaksanaan" : "Belum ada pelaksanaan"}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="flex h-full flex-col space-y-4 text-sm text-slate-600">
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-indigo-600" />
                        {formatTanggalID(row.activity_date)}
                      </div>
                      <div className="flex items-center gap-3">
                        <MapPin className="h-5 w-5 text-indigo-600" />
                        {row.location}
                      </div>
                      <div className="flex gap-3">
                        <Target className="h-5 w-5 text-indigo-600" />
                        <span>{row.goal}</span>
                      </div>
                    </div>

                    <div className="mt-auto" />

                    {isAdmin ? (
                      <div className="grid grid-cols-1 gap-3">
                        <Button
                          size="sm"
                          onClick={(e) => {
                            stop(e);
                            openEdit(row);
                          }}
                          className="w-full rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Isi Pelaksanaan
                        </Button>
                      </div>
                    ) : null}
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
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <motion.div
                className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200/70 bg-white/90 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {mode === "detail" ? "Detail Pelaksanaan" : "Isi Pelaksanaan"}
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
                  <div className="mt-4 max-h-[72vh] space-y-3 overflow-y-auto pr-1 text-sm text-slate-700">
                    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                      <p className="text-slate-500">Kegiatan</p>
                      <p className="text-base font-bold text-slate-900">{selected.name}</p>
                      <p className="mt-1 text-slate-600">
                        {formatTanggalID(selected.activity_date)} • {selected.location}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                      <p className="text-slate-500">Status Pelaksanaan</p>
                      <p className="mt-1 font-bold text-slate-900">
                        {selected.execution ? "Ada pelaksanaan" : "Belum ada pelaksanaan"}
                      </p>
                    </div>

                    {isAdmin ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                          onClick={() => openEdit(selected)}
                        >
                          <Edit className="mr-2 h-4 w-4 text-indigo-600" />
                          Isi Pelaksanaan
                        </Button>

                        <Button
                          variant="outline"
                          className={[
                            "rounded-full",
                            selected.execution
                              ? "border-red-200/70 bg-white/70 text-red-700 hover:bg-white"
                              : "border-slate-200/70 bg-white/70 text-slate-400 opacity-60 cursor-not-allowed",
                          ].join(" ")}
                          disabled={!selected.execution}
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
                    <div className="mt-4 max-h-[66vh] space-y-4 overflow-y-auto pr-1">
                      <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4 text-sm text-slate-700">
                        <p className="text-slate-500">Kegiatan</p>
                        <p className="text-base font-bold text-slate-900">{selected.name}</p>
                        <p className="mt-1 text-slate-600">
                          {formatTanggalID(selected.activity_date)} • {selected.location}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Status</label>
                        <select
                          value={execStatus}
                          onChange={(e) => setExecStatus(e.target.value as "belum" | "ada")}
                          className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
                          disabled={saving}
                        >
                          <option value="belum">Belum ada pelaksanaan</option>
                          <option value="ada">Ada pelaksanaan</option>
                        </select>

                        <p className="mt-1 text-xs text-slate-500">
                          {execStatus === "ada"
                            ? "Simpan untuk menandai kegiatan sudah dilaksanakan."
                            : "Simpan untuk membatalkan status pelaksanaan (akan menghapus data pelaksanaan)."}
                        </p>
                      </div>
                    </div>

                    {(() => {
                      const current: "belum" | "ada" = selected.execution ? "ada" : "belum";
                      const changed = execStatus !== current;

                      return (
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
                            onClick={submitStatus}
                            className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700 disabled:opacity-60"
                            disabled={saving || !changed}
                          >
                            <Save className="mr-2 h-4 w-4" />
                            {saving ? "Menyimpan..." : "Simpan"}
                          </Button>
                        </div>
                      );
                    })()}
                  </>
                )}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* MODAL DELETE */}
        <AnimatePresence>
          {deleteTarget ? (
            <motion.div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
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
                  Yakin ingin menghapus pelaksanaan untuk kegiatan:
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
                    disabled={saving || !deleteTarget.execution}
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