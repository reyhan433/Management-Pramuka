"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Calendar,
  MapPin,
  ClipboardCheck,
  Users,
  Plus,
  Save,
  X,
  RefreshCcw,
  UserPlus,
} from "lucide-react";

import { AnimatePresence, motion } from "framer-motion";
import type { MotionProps } from "framer-motion";

type ActivityStatus = "Direncanakan" | "Disetujui";
type AttendanceStatus = "Hadir" | "Izin" | "Sakit" | "Alpa";

type ActivityPlan = {
  id: number;
  name: string;
  activity_date: string;
  location: string;
  goal: string;
  status: ActivityStatus;
};

type Member = { id: number; name: string; class: string | null };

type SessionAgg = {
  session_id: number;
  activity_plan_id: number;
  session_date: string;
  note: string | null;
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
};

type AttendanceRecord = {
  id: number;
  session_id: number;
  member_id: number;
  status: AttendanceStatus;
  note: string | null;
};

type Toast = { type: "error" | "success"; text: string } | null;

const STATUS_OPTIONS: AttendanceStatus[] = ["Hadir", "Izin", "Sakit", "Alpa"];

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  const text = await res.text();
  throw new Error(
    `API tidak mengembalikan JSON (status ${res.status}). Awal: ${text.slice(0, 80)}...`
  );
}

function normalizeToYYYYMMDD(dateStr: string) {
  if (!dateStr) return "";
  if (dateStr.includes("T")) return dateStr.slice(0, 10);
  return dateStr;
}

function formatTanggalID(dateStr: string) {
  if (!dateStr) return "-";
  const normalized = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

const revealUp = {
  initial: { opacity: 0, y: 14, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.55, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

export default function AbsensiPage() {
  const [plans, setPlans] = useState<ActivityPlan[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [sessions, setSessions] = useState<SessionAgg[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  //tambahan
  const [user, setUser] = useState<{ role: string; nama_panggilan?: string } | null>(null);

  // modal
  const [open, setOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ActivityPlan | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [saving, setSaving] = useState(false);

  // quick add member
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberClass, setNewMemberClass] = useState("");

  // recap
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [recap, setRecap] = useState<any[]>([]);
  const [loadingRecap, setLoadingRecap] = useState(false);

  // THEME landing input
  const inputClass =
    "w-full h-10 rounded-xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm text-slate-900 " +
    "outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10";
  
    //
  useEffect(() => {
    async function getUser() {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        setUser(data?.user ?? null);
      } catch {
        setUser(null);
      }
    }

    getUser();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  async function loadAll() {
    setLoading(true);
    setPageError(null);

    try {
      const [resPlans, resMembers, resSessions] = await Promise.all([
        fetch("/api/activity-plans", { cache: "no-store" }),
        fetch("/api/members", { cache: "no-store" }),
        fetch("/api/attendance-sessions", { cache: "no-store" }),
      ]);

      const jPlans = await safeJson(resPlans);
      const jMembers = await safeJson(resMembers);
      const jSessions = await safeJson(resSessions);

      if (!resPlans.ok) throw new Error(jPlans?.error ?? "Gagal memuat kegiatan.");
      if (!resMembers.ok) throw new Error(jMembers?.error ?? "Gagal memuat anggota.");
      if (!resSessions.ok) throw new Error(jSessions?.error ?? "Gagal memuat sesi absensi.");

      const mappedPlans: ActivityPlan[] = (jPlans?.data ?? [])
        .map((r: any) => ({
          id: Number(r.id),
          name: String(r.name ?? ""),
          activity_date: normalizeToYYYYMMDD(String(r.activity_date ?? "")),
          location: String(r.location ?? ""),
          goal: String(r.goal ?? ""),
          status: String(r.status ?? "Direncanakan") as ActivityStatus,
        }))
        .filter((p: ActivityPlan) => p.status === "Disetujui");

      const mappedMembers: Member[] = (jMembers?.data ?? []).map((m: any) => ({
        id: Number(m.id),
        name: String(m.name ?? ""),
        class: m.class ?? null,
      }));

      const mappedSessions: SessionAgg[] = (jSessions?.data ?? []).map((s: any) => ({
        session_id: Number(s.session_id),
        activity_plan_id: Number(s.activity_plan_id),
        session_date: String(s.session_date),
        note: s.note ?? null,
        hadir: Number(s.hadir ?? 0),
        izin: Number(s.izin ?? 0),
        sakit: Number(s.sakit ?? 0),
        alpa: Number(s.alpa ?? 0),
      }));

      setPlans(mappedPlans);
      setMembers(mappedMembers);
      setSessions(mappedSessions);
    } catch (e: any) {
      setPlans([]);
      setMembers([]);
      setSessions([]);
      setPageError(e?.message ?? "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  async function loadRecap() {
    setLoadingRecap(true);
    try {
      const res = await fetch(`/api/attendance-recap?month=${month}`, { cache: "no-store" });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal memuat rekap.");
      setRecap(json?.data ?? []);
    } catch (e: any) {
      setRecap([]);
      setToast({ type: "error", text: e?.message ?? "Gagal memuat rekap." });
    } finally {
      setLoadingRecap(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    loadRecap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const sessionByPlanId = useMemo(() => {
    const map = new Map<number, SessionAgg>();
    sessions.forEach((s) => map.set(s.activity_plan_id, s));
    return map;
  }, [sessions]);

  async function openAbsensi(plan: ActivityPlan) {
    setSelectedPlan(plan);

    const existing = sessionByPlanId.get(plan.id);
    let sid = existing?.session_id ?? null;

    try {
      if (!sid) {
        const res = await fetch("/api/attendance-sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ activity_plan_id: plan.id, session_date: plan.activity_date }),
        });
        const json = await safeJson(res);
        if (!res.ok) throw new Error(json?.error ?? "Gagal membuat sesi absensi.");
        sid = Number(json.data.session_id);
      }

      setSessionId(sid);

      const resR = await fetch(`/api/attendance-records?session_id=${sid}`, { cache: "no-store" });
      const jsonR = await safeJson(resR);
      if (!resR.ok) throw new Error(jsonR?.error ?? "Gagal memuat absensi.");

      setRecords(
        (jsonR?.data ?? []).map((r: any) => ({
          id: Number(r.id),
          session_id: Number(r.session_id),
          member_id: Number(r.member_id),
          status: String(r.status) as AttendanceStatus,
          note: r.note ?? null,
        }))
      );

      setOpen(true);
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal membuka absensi." });
    }
  }

  function closeModal() {
    setOpen(false);
    setSelectedPlan(null);
    setSessionId(null);
    setRecords([]);
  }

  function statusOf(memberId: number): AttendanceStatus | "" {
    return records.find((r) => r.member_id === memberId)?.status ?? "";
  }

  function setStatus(memberId: number, status: AttendanceStatus | "") {
    setRecords((prev) => {
      const idx = prev.findIndex((r) => r.member_id === memberId);

      if (status === "") {
        if (idx >= 0) {
          const copy = [...prev];
          copy.splice(idx, 1);
          return copy;
        }
        return prev;
      }

      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], status };
        return copy;
      }

      return [{ id: -Date.now(), session_id: sessionId!, member_id: memberId, status, note: null }, ...prev];
    });
  }

  async function saveAbsensi() {
    if (!sessionId) return;
    if (records.length === 0) {
      setToast({ type: "error", text: "Belum ada status absensi yang diisi." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/attendance-records/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          records: records.map((r) => ({
            member_id: r.member_id,
            status: r.status,
            note: r.note ?? null,
          })),
        }),
      });

      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menyimpan absensi.");

      setToast({ type: "success", text: "Absensi berhasil disimpan." });
      closeModal();
      await loadAll();
      await loadRecap();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menyimpan absensi." });
    } finally {
      setSaving(false);
    }
  }

  async function addMemberQuick() {
    const nm = newMemberName.trim();
    if (!nm) return setToast({ type: "error", text: "Nama anggota wajib diisi." });

    setSaving(true);
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nm, class: newMemberClass.trim() || null }),
      });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menambah anggota.");

      setMembers((prev) => [
        { id: Number(json.data.id), name: String(json.data.name), class: json.data.class ?? null },
        ...prev,
      ]);
      setNewMemberName("");
      setNewMemberClass("");
      setToast({ type: "success", text: "Anggota ditambahkan." });
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menambah anggota." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      {/* background landing theme */}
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
                "pointer-events-auto w-full max-w-xl rounded-2xl border bg-white/80 px-4 py-3 backdrop-blur",
                "shadow-[0_18px_60px_rgba(15,23,42,0.12)]",
                toast.type === "success" ? "border-emerald-200/70" : "border-red-200/70",
              ].join(" ")}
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
                  title="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 py-10">
        {/* HEADER */}
        <motion.div className="mb-8 text-center" {...revealUp}>
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-700 shadow-sm backdrop-blur">
            <ClipboardCheck className="h-4 w-4 text-indigo-600" />
            ABSENSI LATIHAN & KEGIATAN
          </div>

          <h1 className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">
            Absensi{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Gudep
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-slate-600">
            Isi daftar hadir per kegiatan (Hadir/Izin/Sakit/Alpa) dan lihat rekap per bulan/per anggota.
          </p>

          <div className="mt-6 flex justify-center">
            <Button
              size="lg"
              variant="outline"
              onClick={loadAll}
              className="h-11 rounded-full border-slate-200 bg-white/70 font-extrabold text-slate-900 hover:bg-white"
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>

          {loading ? <p className="mt-6 text-slate-600">Memuat data...</p> : null}
          {pageError ? <p className="mt-6 text-red-600">Gagal memuat: {pageError}</p> : null}
        </motion.div>

        {/* LIST KEGIATAN */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
          {plans.map((p) => {
            const s = sessionByPlanId.get(p.id);

            return (
              <Card
                key={p.id}
                className="h-full flex flex-col overflow-hidden border border-slate-200/70 bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)] backdrop-blur"
              >
                <CardHeader className="pb-3">
                  <CardTitle className="text-xl font-extrabold text-slate-900 line-clamp-2 min-h-[3.25rem]">
                    {p.name}
                  </CardTitle>

                  <div className="mt-3 grid grid-cols-1 gap-2 min-h-[108px] content-start">
                    <InfoChip
                      icon={<Calendar className="h-4 w-4 text-indigo-600" />}
                      text={formatTanggalID(p.activity_date)}
                    />

                    <InfoChip
                      icon={<MapPin className="h-4 w-4 text-indigo-600" />}
                      text={p.location}
                      title={p.location}
                    />

                    <span
                      className={[
                        "inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-extrabold",
                        s
                          ? "border-emerald-200/70 bg-emerald-500/10 text-emerald-700"
                          : "border-amber-200/70 bg-amber-500/10 text-amber-700",
                      ].join(" ")}
                    >
                      {s ? `H:${s.hadir} I:${s.izin} S:${s.sakit} A:${s.alpa}` : "Belum ada absensi"}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-4 pt-0">
                  <div className="min-h-[64px]">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Tujuan
                    </p>
                    <p className="mt-1 text-sm text-slate-700 line-clamp-2">{p.goal}</p>
                  </div>

                  <Button
                    onClick={() => openAbsensi(p)}
                    className="mt-auto w-full shrink-0 rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                  >
                    <Users className="mr-2 h-4 w-4" />
                    {user?.role === "admin" ? "Isi Absensi" : "Lihat Absensi"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* REKAP */}
        <div className="mt-10">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
              Rekap Bulanan Per Anggota
            </h2>

            <div className="flex items-center gap-2">
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-10 rounded-xl border border-slate-200/70 bg-white/70 px-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
              />
              <Button
                variant="outline"
                onClick={loadRecap}
                className="h-10 rounded-xl border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
              >
                Refresh
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white/70 shadow-sm backdrop-blur">
            <div className="grid grid-cols-7 gap-0 border-b border-slate-200/70 p-3 text-xs font-extrabold text-slate-600">
              <div className="col-span-2">Nama</div>
              <div className="col-span-1 text-center">Hadir</div>
              <div className="col-span-1 text-center">Izin</div>
              <div className="col-span-1 text-center">Sakit</div>
              <div className="col-span-1 text-center">Alpa</div>
              <div className="col-span-1 text-center">Total</div>
            </div>

            {loadingRecap ? (
              <div className="p-4 text-slate-600">Memuat rekap...</div>
            ) : recap.length === 0 ? (
              <div className="p-4 text-slate-600">Belum ada data rekap.</div>
            ) : (
              <div className="divide-y divide-slate-200/70">
                {recap.map((r) => (
                  <div key={r.member_id} className="grid grid-cols-7 p-3 text-sm text-slate-700">
                    <div className="col-span-2">
                      <div className="font-semibold text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.class ?? "-"}</div>
                    </div>
                    <div className="col-span-1 text-center">{r.hadir}</div>
                    <div className="col-span-1 text-center">{r.izin}</div>
                    <div className="col-span-1 text-center">{r.sakit}</div>
                    <div className="col-span-1 text-center">{r.alpa}</div>
                    <div className="col-span-1 text-center">{r.total_tercatat ?? 0}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* MODAL ABSENSI */}
        <AnimatePresence>
          {open && selectedPlan && sessionId ? (
            <motion.div
              className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200/70 bg-white/90 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                     {user?.role === "admin" ? "Isi Absensi" : "Lihat Absensi"}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {selectedPlan.name} • {formatTanggalID(selectedPlan.activity_date)}
                    </p>
                  </div>

                  <button
                    onClick={closeModal}
                    className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white"
                    aria-label="Tutup"
                    title="Tutup"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {user?.role === "admin" && (
  <>              {/* quick add member */}
                  <div className="mt-4 rounded-2xl border border-slate-200/70 bg-white/70 p-3">
                  <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-slate-600">
                  <UserPlus className="h-4 w-4 text-indigo-600" />
                    Tambah Anggota Cepat
                 </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      className={inputClass}
                      placeholder="Nama anggota"
                      disabled={saving}
                    />
                    <input
                      value={newMemberClass}
                      onChange={(e) => setNewMemberClass(e.target.value)}
                      className={inputClass}
                      placeholder="Kelas (opsional)"
                      disabled={saving}
                    />
                    <Button
                      onClick={addMemberQuick}
                      className="h-10 rounded-xl bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                      disabled={saving}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Tambah
                    </Button>
                  </div>
                </div>
                </>
                )}

                {/* list member */}
                <div className="mt-4 max-h-[55vh] overflow-y-auto pr-1">
                  <div className="grid grid-cols-12 gap-2 text-xs font-extrabold text-slate-500 px-2">
                    <div className="col-span-6">Anggota</div>
                    <div className="col-span-6">Status</div>
                  </div>

                  <div className="mt-2 space-y-2">
                    {members.map((m) => (
                      <div
                        key={m.id}
                        className="grid grid-cols-12 gap-2 rounded-xl border border-slate-200/70 bg-white/70 p-3"
                      >
                        <div className="col-span-6">
                          <div className="font-semibold text-slate-900">{m.name}</div>
                          <div className="text-xs text-slate-500">{m.class ?? "-"}</div>
                        </div>

                        <div className="col-span-6">
                          <select
                            value={statusOf(m.id)}
                            onChange={(e) => setStatus(m.id, e.target.value as any)}
                            className="h-10 w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
                            disabled={saving || user?.role !== "admin"}
                          >
                            <option value="">-- pilih --</option>
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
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

                  {user?.role === "admin" && (
                  <Button
                    onClick={saveAbsensi}
                    className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                    disabled={saving}
  >
                  <Save className="mr-2 h-4 w-4" />
                   {saving ? "Menyimpan..." : "Simpan Absensi"}
                  </Button>
                 )}
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Chip info (light theme) */
function InfoChip({
  icon,
  text,
  className = "",
  title,
}: {
  icon: ReactNode;
  text: string;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={[
        "inline-flex w-full min-w-0 items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1",
        "text-xs font-bold text-slate-700",
        className,
      ].join(" ")}
    >
      {icon}
      <span className="min-w-0 truncate">{text}</span>
    </span>
  );
}