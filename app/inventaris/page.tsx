"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  AlertTriangle,
  ArrowUpDown,
  Boxes,
  Calendar,
  Edit,
  Handshake,
  Package,
  Plus,
  Save,
  Search,
  Trash2,
  Undo2,
  User,
  X,
} from "lucide-react";

import { AnimatePresence, motion } from "framer-motion";
import type { MotionProps } from "framer-motion";

type Toast = { type: "error" | "success"; text: string } | null;

type InventoryItem = {
  id: number;
  name: string;
  category: string | null;
  unit: string | null;
  stock_total: number;
  note: string | null;
  borrowed_qty: number;
  available_qty: number;
};

type LoanRow = {
  id: number;
  item_id: number;
  jumlah: number;
  borrowed_by: string;
  borrowed_at: string;
  due_at: string | null;
  returned_at: string | null;
  note: string | null;
  item_name: string;
  item_unit: string | null;
  item_category: string | null;
};

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  const text = await res.text();
  throw new Error(
    `API tidak mengembalikan JSON (status ${res.status}). Awal: ${text.slice(0, 80)}...`
  );
}

function formatDateID(date: string | null) {
  if (!date) return "-";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(d);
}

function isOverdue(date: string | null) {
  if (!date) return false;
  const today = new Date().toISOString().slice(0, 10);
  return date < today;
}

function getStockTone(item: InventoryItem) {
  if (item.available_qty <= 0)
    return {
      label: "Stok habis",
      className: "border-red-200/70 bg-red-500/10 text-red-700",
    };
  if (item.available_qty <= 2)
    return {
      label: "Stok terbatas",
      className: "border-amber-200/70 bg-amber-500/10 text-amber-700",
    };
  return {
    label: "Tersedia",
    className: "border-emerald-200/70 bg-emerald-500/10 text-emerald-700",
  };
}

const revealUp = {
  initial: { opacity: 0, y: 14, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.55, ease: [0.21, 0.61, 0.35, 1] },
} satisfies MotionProps;

export default function InventarisPage() {
  const router = useRouter();

  // Disamakan dengan LandingPage kamu yang pakai "/auth"
  const AUTH_PATH = "/auth";
  const INVENTARIS_PATH = "/inventaris";

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loans, setLoans] = useState<LoanRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [role, setRole] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [pageError, setPageError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);

  const [mode, setMode] = useState<"none" | "itemCreate" | "itemEdit" | "loanCreate">(
    "none"
  );
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<InventoryItem | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [stockTotal, setStockTotal] = useState<string>("0");
  const [note, setNote] = useState("");

  const [jumlahPinjam, setJumlahPinjam] = useState<string>("1");
  const [borrowedBy, setBorrowedBy] = useState("");
  const [borrowedAt, setBorrowedAt] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [loanNote, setLoanNote] = useState("");

  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState("");
  const [loanQuery, setLoanQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "available" | "limited" | "empty">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "stock_desc" | "stock_asc" | "available_desc">(
    "name"
  );

  // HANYA USER BOLEH PINJAM
  const canBorrow = role === "user";

  const inputClass =
    "w-full h-10 rounded-xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm text-slate-900 " +
    "outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10";

  const textareaClass =
    "w-full rounded-xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm text-slate-900 " +
    "outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10 " +
    "min-h-[90px] resize-none";

  function redirectToLogin(reason: string = "login_required") {
    const next = encodeURIComponent(INVENTARIS_PATH);
    router.push(`${AUTH_PATH}?next=${next}&reason=${reason}`);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (deleteItemTarget) {
        setDeleteItemTarget(null);
        return;
      }
      if (mode !== "none") closeModal();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, deleteItemTarget]);

  async function load() {
    setLoading(true);
    setPageError(null);
    try {
      const [resItems, resLoans] = await Promise.all([
        fetch("/api/inventory-items", { cache: "no-store" }),
        fetch("/api/inventory-loans?active=1", { cache: "no-store" }),
      ]);

      const jsonItems = await safeJson(resItems);
      const jsonLoans = await safeJson(resLoans);

      if (!resItems.ok) throw new Error(jsonItems?.error ?? "Gagal memuat data barang.");
      if (!resLoans.ok) throw new Error(jsonLoans?.error ?? "Gagal memuat data peminjaman.");

      const normalizedItems: InventoryItem[] = (jsonItems?.data ?? []).map((x: any) => ({
        id: Number(x.id),
        name: String(x.name ?? ""),
        category: x.category ? String(x.category) : null,
        unit: x.unit ? String(x.unit) : null,
        stock_total: Number(x.stock_total ?? 0),
        note: x.note ? String(x.note) : null,
        borrowed_qty: Number(x.borrowed_qty ?? 0),
        available_qty: Number(x.available_qty ?? 0),
      }));

      const normalizedLoans: LoanRow[] = (jsonLoans?.data ?? []).map((x: any) => ({
        id: Number(x.id),
        item_id: Number(x.item_id),
        jumlah: Number(x.qty ?? 0),
        borrowed_by: String(x.borrowed_by ?? ""),
        borrowed_at: String(x.borrowed_at ?? ""),
        due_at: x.due_at ? String(x.due_at) : null,
        returned_at: x.returned_at ? String(x.returned_at) : null,
        note: x.note ? String(x.note) : null,
        item_name: String(x.item_name ?? ""),
        item_unit: x.item_unit ? String(x.item_unit) : null,
        item_category: x.item_category ? String(x.item_category) : null,
      }));

      setItems(normalizedItems);
      setLoans(normalizedLoans);
    } catch (e: any) {
      setItems([]);
      setLoans([]);
      setPageError(e?.message ?? "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();

    // cek login
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          setIsLoggedIn(false);
          setRole("user");
          return;
        }
        const d = await r.json().catch(() => ({}));
        const user = d?.user ?? null;
        setIsLoggedIn(!!user);
        setRole(user?.role ?? "user");
      })
      .catch(() => {
        setIsLoggedIn(false);
        setRole("user");
      });
  }, []);

  function requireLogin(action: () => void) {
    if (isLoggedIn) return action();

    setToast({ type: "error", text: "Anda belum login, silahkan login terlebih dahulu." });

    window.setTimeout(() => {
      redirectToLogin("login_required");
    }, 600);
  }

  const stats = useMemo(() => {
    const totalItems = items.length;
    const totalStock = items.reduce((sum, item) => sum + item.stock_total, 0);
    const totalDipinjam = items.reduce((sum, item) => sum + item.borrowed_qty, 0);
    const totalTersedia = items.reduce((sum, item) => sum + item.available_qty, 0);
    const totalPeminjamanAktif = loans.length;
    return { totalItems, totalStock, totalDipinjam, totalTersedia, totalPeminjamanAktif };
  }, [items, loans]);

  const categoryOptions = useMemo(() => {
    return Array.from(
      new Set(items.map((item) => item.category?.trim()).filter(Boolean) as string[])
    ).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredItems = useMemo(() => {
    let result = [...items];
    const q = query.trim().toLowerCase();
    if (q)
      result = result.filter((item) =>
        [item.name, item.category ?? "", item.note ?? "", item.unit ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    if (categoryFilter !== "all") result = result.filter((item) => (item.category ?? "Umum") === categoryFilter);
    if (statusFilter === "available") result = result.filter((item) => item.available_qty > 0);
    else if (statusFilter === "limited")
      result = result.filter((item) => item.available_qty > 0 && item.available_qty <= 2);
    else if (statusFilter === "empty") result = result.filter((item) => item.available_qty <= 0);

    result.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "stock_desc") return b.stock_total - a.stock_total;
      if (sortBy === "stock_asc") return a.stock_total - b.stock_total; // (fix typo)
      return b.available_qty - a.available_qty;
    });
    return result;
  }, [items, query, categoryFilter, statusFilter, sortBy]);

  const filteredLoans = useMemo(() => {
    const q = loanQuery.trim().toLowerCase();
    if (!q) return loans;
    return loans.filter((loan) =>
      [loan.item_name, loan.borrowed_by, loan.item_category ?? "", loan.note ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [loans, loanQuery]);

  const empty = useMemo(() => !loading && !pageError && items.length === 0, [loading, pageError, items.length]);

  function openItemCreate() {
    setSelectedItem(null);
    setName("");
    setCategory("");
    setUnit("pcs");
    setStockTotal("0");
    setNote("");
    setMode("itemCreate");
  }

  function openItemEdit(it: InventoryItem) {
    setSelectedItem(it);
    setName(it.name);
    setCategory(it.category ?? "");
    setUnit(it.unit ?? "pcs");
    setStockTotal(String(it.stock_total ?? 0));
    setNote(it.note ?? "");
    setMode("itemEdit");
  }

  function openLoanCreate(it: InventoryItem) {
    // ADMIN TIDAK BOLEH PINJAM
    if (role === "admin") {
      setToast({ type: "error", text: "Admin tidak dapat melakukan peminjaman." });
      return;
    }

    setSelectedItem(it);
    setJumlahPinjam("1");
    setBorrowedBy("");
    setBorrowedAt(new Date().toISOString().slice(0, 10));
    setDueAt("");
    setLoanNote("");
    setMode("loanCreate");
  }

  function closeModal() {
    setMode("none");
    setSelectedItem(null);
  }
  function openDeleteItem(it: InventoryItem) {
    setDeleteItemTarget(it);
  }
  function closeDeleteItem() {
    setDeleteItemTarget(null);
  }

  async function submitItem() {
    const nm = name.trim();
    if (!nm) return setToast({ type: "error", text: "Nama barang wajib diisi." });
    if (nm.length < 3) return setToast({ type: "error", text: "Nama barang minimal 3 karakter." });
    const st = Number(stockTotal);
    if (!Number.isFinite(st) || st < 0) return setToast({ type: "error", text: "Stok harus angka >= 0." });

    setSaving(true);
    try {
      const payload = {
        name: nm,
        category: category.trim() || null,
        unit: unit.trim() || "pcs",
        stock_total: st,
        note: note.trim() || null,
      };
      const res =
        mode === "itemEdit" && selectedItem
          ? await fetch(`/api/inventory-items/${selectedItem.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch(`/api/inventory-items`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menyimpan barang.");
      setToast({ type: "success", text: "Barang berhasil disimpan." });
      closeModal();
      await load();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menyimpan barang." });
    } finally {
      setSaving(false);
    }
  }

  async function submitLoan() {
    // ADMIN TIDAK BOLEH PINJAM (guard tambahan)
    if (role === "admin") {
      setToast({ type: "error", text: "Admin tidak dapat melakukan peminjaman." });
      return;
    }

    if (!selectedItem) return;

    // WAJIB LOGIN
    if (!isLoggedIn) {
      setToast({ type: "error", text: "Anda belum login, silahkan login terlebih dahulu." });
      window.setTimeout(() => {
        redirectToLogin("login_required");
      }, 600);
      return;
    }

    const jumlah = Number(jumlahPinjam);
    if (!Number.isFinite(jumlah) || jumlah <= 0)
      return setToast({ type: "error", text: "Jumlah harus angka > 0." });
    if (jumlah > selectedItem.available_qty)
      return setToast({ type: "error", text: `Jumlah melebihi stok tersedia (${selectedItem.available_qty}).` });
    if (!borrowedBy.trim()) return setToast({ type: "error", text: "Nama peminjam wajib diisi." });
    if (borrowedAt && dueAt && dueAt < borrowedAt)
      return setToast({ type: "error", text: "Tanggal jatuh tempo tidak boleh lebih awal dari tanggal pinjam." });

    setSaving(true);
    try {
      const payload = {
        item_id: selectedItem.id,
        qty: jumlah,
        borrowed_by: borrowedBy.trim(),
        borrowed_at: borrowedAt.trim() || null,
        due_at: dueAt.trim() || null,
        note: loanNote.trim() || null,
      };
      const res = await fetch(`/api/inventory-loans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal mencatat peminjaman.");
      setToast({ type: "success", text: "Peminjaman berhasil dicatat." });
      closeModal();
      await load();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal mencatat peminjaman." });
    } finally {
      setSaving(false);
    }
  }

  async function returnLoan(loan: LoanRow) {
    setSaving(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(`/api/inventory-loans/${loan.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returned_at: today }),
      });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal mengembalikan barang.");
      setToast({ type: "success", text: "Barang berhasil dikembalikan." });
      await load();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal mengembalikan barang." });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteItem() {
    if (!deleteItemTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/inventory-items/${deleteItemTarget.id}`, { method: "DELETE" });
      const json = await safeJson(res);
      if (!res.ok) throw new Error(json?.error ?? "Gagal menghapus barang.");
      setToast({ type: "success", text: "Barang berhasil dihapus." });
      closeDeleteItem();
      await load();
    } catch (e: any) {
      setToast({ type: "error", text: e?.message ?? "Gagal menghapus barang." });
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
                  className="ml-auto rounded-full border border-slate-200/70 bg-white/70 p-1.5 text-slate-700 hover:bg-white"
                  onClick={() => setToast(null)}
                  aria-label="Tutup"
                  type="button"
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
            <Boxes className="h-4 w-4 text-indigo-600" />
            INVENTARIS / PERALATAN
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Inventaris{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">
              Gudep
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            {role === "admin"
              ? "Kelola stok peralatan dan catat peminjaman/pengembalian agar lebih tertib."
              : "Lihat stok peralatan dan ajukan peminjaman peralatan Gudep."}
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {role === "admin" && (
              <Button
                size="lg"
                onClick={openItemCreate}
                className="h-11 rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
              >
                <Plus className="mr-2 h-5 w-5" />
                Tambah Barang
              </Button>
            )}
            <Button
              size="lg"
              variant="outline"
              onClick={load}
              className="h-11 rounded-full border-slate-200 bg-white/70 font-extrabold text-slate-900 hover:bg-white"
            >
              Refresh
            </Button>
          </div>

          {loading ? <p className="mt-6 text-slate-600">Memuat data...</p> : null}
          {pageError ? <p className="mt-6 text-red-600">Gagal memuat: {pageError}</p> : null}
        </motion.div>

        {/* STATS */}
        <motion.div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5" {...revealUp}>
          <StatCard title="Total Barang" value={stats.totalItems} />
          <StatCard title="Total Stok" value={stats.totalStock} />
          <StatCard title="Sedang Dipinjam" value={stats.totalDipinjam} />
          <StatCard title="Tersedia" value={stats.totalTersedia} />
          <StatCard title="Peminjaman Aktif" value={stats.totalPeminjamanAktif} />
        </motion.div>

        {empty ? (
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200/70 bg-white/70 p-6 text-center text-slate-600 shadow-sm backdrop-blur">
            Belum ada data inventaris.
            {role === "admin" ? (
              <>
                {" "}
                Klik <b>Tambah Barang</b> untuk mulai.
              </>
            ) : (
              " Hubungi admin untuk menambah data."
            )}
          </div>
        ) : null}

        {!empty ? (
          <>
            {/* SEARCH & FILTER */}
            <div className="mb-6 rounded-2xl border border-slate-200/70 bg-white/70 p-4 shadow-sm backdrop-blur">
              <div className="grid gap-3 lg:grid-cols-4">
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Cari Barang
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari nama barang, kategori, catatan..."
                      className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 pl-10 pr-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className={inputClass}
                  >
                    <option value="all">Semua status</option>
                    <option value="available">Tersedia</option>
                    <option value="limited">Stok terbatas</option>
                    <option value="empty">Stok habis</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Kategori
                  </label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="all">Semua kategori</option>
                    <option value="Umum">Umum</option>
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Urutkan
                  </label>
                  <div className="relative max-w-xs">
                    <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="h-10 w-full rounded-xl border border-slate-200/70 bg-white/70 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
                    >
                      <option value="name">Nama A-Z</option>
                      <option value="stock_desc">Stok terbanyak</option>
                      <option value="stock_asc">Stok tersedikit</option>
                      <option value="available_desc">Tersedia terbanyak</option>
                    </select>
                  </div>
                </div>
                <div className="text-sm text-slate-500">
                  Menampilkan <span className="font-bold text-slate-800">{filteredItems.length}</span> dari{" "}
                  <span className="font-bold text-slate-800">{items.length}</span> barang
                </div>
              </div>
            </div>

            {/* ITEMS GRID */}
            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-6 text-center text-slate-600 shadow-sm backdrop-blur">
                Tidak ada barang yang cocok dengan filter atau pencarian saat ini.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((it) => {
                  const tone = getStockTone(it);
                  return (
                    <Card
                      key={it.id}
                      className="border border-slate-200/70 bg-white/70 shadow-[0_18px_60px_rgba(15,23,42,0.10)] backdrop-blur"
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <CardTitle className="text-xl font-extrabold text-slate-900">{it.name}</CardTitle>
                          <span
                            className={[
                              "shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold",
                              tone.className,
                            ].join(" ")}
                          >
                            {tone.label}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-slate-700">
                            <Package className="h-4 w-4 text-indigo-600" />
                            {it.category ?? "Umum"}
                          </span>
                          <span className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-slate-700">
                            Stok: {it.stock_total} {it.unit ?? "pcs"}
                          </span>
                          <span className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-slate-700">
                            Dipinjam: {it.borrowed_qty}
                          </span>
                          <span className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-slate-700">
                            Tersedia: {it.available_qty}
                          </span>
                        </div>
                      </CardHeader>

                      <CardContent className="text-sm text-slate-700">
                        <p className={it.note ? "" : "italic text-slate-500"}>{it.note ?? "Tidak ada catatan."}</p>

                        <div className="mt-5 flex flex-wrap gap-2">
                          {/* PINJAM: HANYA USER */}
                          {canBorrow && (
                            <Button
                              size="sm"
                              onClick={() => requireLogin(() => openLoanCreate(it))}
                              disabled={it.available_qty <= 0}
                              className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700 disabled:opacity-60"
                            >
                              <Handshake className="mr-2 h-4 w-4" />
                              Pinjam
                            </Button>
                          )}

                          {role === "admin" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openItemEdit(it)}
                                className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                              >
                                <Edit className="mr-2 h-4 w-4 text-indigo-600" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openDeleteItem(it)}
                                className="rounded-full border-red-200/70 bg-white/70 text-red-700 hover:bg-white"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Hapus
                              </Button>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* PEMINJAMAN AKTIF */}
            <div className="mt-10">
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">Peminjaman Aktif</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Pantau siapa yang meminjam, jumlah barang, tanggal pinjam, dan jatuh tempo.
                  </p>
                </div>
                <div className="rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-xs font-bold text-slate-700 shadow-sm backdrop-blur">
                  Total: {filteredLoans.length}
                </div>
              </div>

              <div className="mb-4 max-w-md">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={loanQuery}
                    onChange={(e) => setLoanQuery(e.target.value)}
                    placeholder="Cari peminjam / nama barang / kategori..."
                    className="h-11 w-full rounded-xl border border-slate-200/70 bg-white/70 pl-10 pr-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-500/10"
                  />
                </div>
              </div>

              {filteredLoans.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-5 text-slate-600 shadow-sm backdrop-blur">
                  Tidak ada peminjaman aktif.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredLoans.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-2xl border border-slate-200/70 bg-white/70 p-5 shadow-sm backdrop-blur"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-base font-extrabold text-slate-900">{l.item_name}</p>
                          <p className="mt-1 text-sm text-slate-600">
                            {l.item_category ?? "Umum"} • Jumlah: <b className="text-slate-900">{l.jumlah}</b>{" "}
                            {l.item_unit ?? "pcs"}
                          </p>
                        </div>

                        {role === "admin" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => returnLoan(l)}
                            disabled={saving}
                            className="rounded-full border-emerald-200/70 bg-white/70 text-emerald-700 hover:bg-white"
                          >
                            <Undo2 className="mr-2 h-4 w-4" />
                            Kembalikan
                          </Button>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {l.due_at ? (
                          <span
                            className={[
                              "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold",
                              isOverdue(l.due_at)
                                ? "border-red-200/70 bg-red-500/10 text-red-700"
                                : "border-amber-200/70 bg-amber-500/10 text-amber-700",
                            ].join(" ")}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {isOverdue(l.due_at)
                              ? `Terlambat • ${formatDateID(l.due_at)}`
                              : `Jatuh tempo • ${formatDateID(l.due_at)}`}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 text-xs font-bold text-slate-600">
                            Tanpa jatuh tempo
                          </span>
                        )}
                      </div>

                      <div className="mt-3 space-y-2 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-indigo-600" />
                          <span>Peminjam: {l.borrowed_by}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-indigo-600" />
                          <span>Dipinjam: {formatDateID(l.borrowed_at)}</span>
                        </div>
                        <p className={l.note ? "" : "italic text-slate-500"}>{l.note ?? "Tidak ada catatan."}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}

        {/* MODAL FORM */}
        <AnimatePresence>
          {mode !== "none" ? (
            <motion.div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={closeModal}
            >
              <motion.div
                className="w-full max-w-xl rounded-2xl border border-slate-200/70 bg-white/90 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {mode === "loanCreate"
                      ? `Pinjam Barang: ${selectedItem?.name ?? ""}`
                      : mode === "itemEdit"
                        ? "Edit Barang"
                        : "Tambah Barang"}
                  </h3>
                  <button
                    onClick={closeModal}
                    className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white"
                    aria-label="Tutup"
                    type="button"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {mode === "loanCreate" ? (
                  <div className="mt-4 space-y-4">
                    {selectedItem ? (
                      <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4 text-sm text-slate-700">
                        <p>
                          <b className="text-slate-900">{selectedItem.name}</b> • Tersedia:{" "}
                          <b className="text-slate-900">{selectedItem.available_qty}</b> {selectedItem.unit ?? "pcs"}
                        </p>
                      </div>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Jumlah Pinjam</label>
                        <input
                          type="number"
                          min={1}
                          max={selectedItem?.available_qty ?? undefined}
                          value={jumlahPinjam}
                          onChange={(e) => setJumlahPinjam(e.target.value)}
                          className={inputClass}
                          disabled={saving}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Nama Peminjam</label>
                        <input
                          value={borrowedBy}
                          onChange={(e) => setBorrowedBy(e.target.value)}
                          className={inputClass}
                          disabled={saving}
                          placeholder="Masukkan nama peminjam"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Tanggal Pinjam</label>
                        <input
                          type="date"
                          value={borrowedAt}
                          onChange={(e) => setBorrowedAt(e.target.value)}
                          className={inputClass}
                          disabled={saving}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Jatuh Tempo (opsional)</label>
                        <input
                          type="date"
                          value={dueAt}
                          onChange={(e) => setDueAt(e.target.value)}
                          className={inputClass}
                          disabled={saving}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Catatan</label>
                      <textarea
                        value={loanNote}
                        onChange={(e) => setLoanNote(e.target.value)}
                        className={textareaClass}
                        disabled={saving}
                        placeholder="Catatan tambahan peminjaman..."
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <Button
                        variant="outline"
                        onClick={closeModal}
                        className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                        disabled={saving}
                      >
                        <X className="mr-2 h-4 w-4" /> Batal
                      </Button>
                      <Button
                        onClick={submitLoan}
                        className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                        disabled={saving}
                      >
                        <Save className="mr-2 h-4 w-4" />
                        {saving ? "Menyimpan..." : "Simpan"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Nama Barang</label>
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={inputClass}
                        disabled={saving}
                        placeholder="Contoh: Tenda Dome"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Kategori</label>
                        <input
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className={inputClass}
                          disabled={saving}
                          placeholder="Tenda / Dapur / Kesehatan..."
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Satuan</label>
                        <input
                          value={unit}
                          onChange={(e) => setUnit(e.target.value)}
                          className={inputClass}
                          disabled={saving}
                          placeholder="pcs / unit / buah"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Stok Total</label>
                      <input
                        type="number"
                        min={0}
                        value={stockTotal}
                        onChange={(e) => setStockTotal(e.target.value)}
                        className={inputClass}
                        disabled={saving}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Catatan</label>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className={textareaClass}
                        disabled={saving}
                        placeholder="Kondisi barang, lokasi penyimpanan, dll."
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <Button
                        variant="outline"
                        onClick={closeModal}
                        className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                        disabled={saving}
                      >
                        <X className="mr-2 h-4 w-4" /> Batal
                      </Button>
                      <Button
                        onClick={submitItem}
                        className="rounded-full bg-indigo-600 font-extrabold text-white hover:bg-indigo-700"
                        disabled={saving}
                      >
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

        {/* CONFIRM DELETE */}
        <AnimatePresence>
          {deleteItemTarget ? (
            <motion.div
              className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={closeDeleteItem}
            >
              <motion.div
                className="w-full max-w-md rounded-2xl border border-red-200/70 bg-white/90 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur"
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.21, 0.61, 0.35, 1] }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-slate-900">Konfirmasi Hapus</h3>
                  <button
                    onClick={closeDeleteItem}
                    className="rounded-full border border-slate-200/70 bg-white/70 p-2 text-slate-700 hover:bg-white"
                    aria-label="Tutup"
                    type="button"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-3 text-sm text-slate-600">Yakin ingin menghapus barang:</p>
                <p className="mt-1 font-bold text-slate-900">{deleteItemTarget.name}</p>

                <div className="mt-5 flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={closeDeleteItem}
                    className="rounded-full border-slate-200 bg-white/70 text-slate-900 hover:bg-white"
                    disabled={saving}
                  >
                    Batal
                  </Button>
                  <Button
                    onClick={confirmDeleteItem}
                    className="rounded-full bg-red-600 font-extrabold text-white hover:bg-red-700"
                    disabled={saving}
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

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card className="border border-slate-200/70 bg-white/70 shadow-sm backdrop-blur">
      <CardContent className="p-5">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
      </CardContent>
    </Card>
  );
}