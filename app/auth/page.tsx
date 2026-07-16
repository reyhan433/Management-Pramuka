"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./login.module.css";

type Toast = { type: "error" | "success"; text: string } | null;

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);

  // LOGIN
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // REGISTER
  const [regNama, setRegNama] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [toast, setToast] = useState<Toast>(null);

  const loginEmailRef = useRef<HTMLInputElement | null>(null);
  const regNamaRef = useRef<HTMLInputElement | null>(null);
  const redirectTimerRef = useRef<number | null>(null);

  // ambil next dari query string, default "/"
  const nextParam = searchParams.get("next");
  const nextPath = nextParam && nextParam.startsWith("/") ? nextParam : "/";

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (loading) return;
    const t = window.setTimeout(() => {
      if (active) regNamaRef.current?.focus();
      else loginEmailRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, [active, loading]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, []);

  // kalau datang dari inventaris karena belum login, tampilkan alert
  useEffect(() => {
    const reason = searchParams.get("reason");
    if (reason === "login_required") {
      setToast({ type: "error", text: "Anda belum login, silahkan login terlebih dahulu." });
    }
  }, [searchParams]);

  function setMode(nextActive: boolean) {
    if (loading) return;
    setToast(null);
    setActive(nextActive);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setToast(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_panggilan: regNama,
          email: regEmail,
          password: regPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast({ type: "error", text: data?.error ?? "Daftar gagal." });
        return;
      }

      setToast({ type: "success", text: "Daftar berhasil. Silakan login." });
      setActive(false);

      setLoginEmail(regEmail);
      setLoginPassword("");

      setRegNama("");
      setRegEmail("");
      setRegPassword("");
    } catch {
      setToast({ type: "error", text: "Daftar gagal. Coba lagi." });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    setToast(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast({ type: "error", text: data?.error ?? "Login gagal." });
        return;
      }

      setToast({ type: "success", text: "Login berhasil. Mengalihkan..." });

      // redirect ke nextPath (misal balik ke /inventaris)
      redirectTimerRef.current = window.setTimeout(() => router.replace(nextPath), 350);
    } catch {
      setToast({ type: "error", text: "Login gagal. Coba lagi." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`${styles.loginBody} ${mounted ? styles.mounted : ""}`}>
      <div className={`${styles.loginContainer} ${active ? styles.active : ""}`}>
        {/* ALERT */}
        <div
          className={[
            styles.alert,
            toast ? styles.alertShow : "",
            toast?.type === "error" ? styles.alertError : "",
            toast?.type === "success" ? styles.alertSuccess : "",
          ].join(" ")}
          aria-live="polite"
          aria-atomic="true"
          role="status"
        >
          <span className={styles.alertDot} />
          <span className={styles.alertText}>{toast?.text ?? ""}</span>
          <button
            type="button"
            className={styles.alertClose}
            onClick={() => setToast(null)}
            aria-label="Tutup"
            title="Tutup"
          >
            ×
          </button>
        </div>

        {/* LOGIN FORM */}
        <form className={`${styles.formBox} ${styles.login}`} onSubmit={handleLogin}>
          <h2 className={styles.animation}>Masuk</h2>

          <div className={`${styles.inputBox} ${styles.animation}`}>
            <input
              ref={loginEmailRef}
              type="email"
              required
              placeholder=" "
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              disabled={loading}
              autoComplete="email"
              inputMode="email"
            />
            <label>Email</label>
          </div>

          <div className={`${styles.inputBox} ${styles.animation}`}>
            <input
              type="password"
              required
              placeholder=" "
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              disabled={loading}
              autoComplete="current-password"
              minLength={6}
            />
            <label>Kata Sandi</label>
          </div>

          <button
            type="submit"
            className={`${styles.btn} ${styles.animation}`}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>

          <p className={styles.regiLink}>
            Belum punya akun?{" "}
            <span
              role="button"
              tabIndex={0}
              onClick={() => setMode(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setMode(true);
              }}
            >
              Daftar
            </span>
          </p>
        </form>

        {/* REGISTER FORM */}
        <form className={`${styles.formBox} ${styles.register}`} onSubmit={handleRegister}>
          <h2 className={styles.animation}>Daftar</h2>

          <div className={`${styles.inputBox} ${styles.animation}`}>
            <input
              ref={regNamaRef}
              type="text"
              required
              placeholder=" "
              value={regNama}
              onChange={(e) => setRegNama(e.target.value)}
              disabled={loading}
              autoComplete="nickname"
            />
            <label>Nama Panggilan</label>
          </div>

          <div className={`${styles.inputBox} ${styles.animation}`}>
            <input
              type="email"
              required
              placeholder=" "
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              disabled={loading}
              autoComplete="email"
              inputMode="email"
            />
            <label>Email</label>
          </div>

          <div className={`${styles.inputBox} ${styles.animation}`}>
            <input
              type="password"
              required
              placeholder=" "
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              disabled={loading}
              autoComplete="new-password"
              minLength={6}
            />
            <label>Buat Kata Sandi</label>
          </div>

          <button
            type="submit"
            className={`${styles.btn} ${styles.animation}`}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? "Memproses..." : "Daftar"}
          </button>

          <p className={styles.regiLink}>
            Sudah punya akun?{" "}
            <span
              role="button"
              tabIndex={0}
              onClick={() => setMode(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setMode(false);
              }}
            >
              Masuk
            </span>
          </p>
        </form>

        {/* INFO */}
        <div className={`${styles.infoContent} ${styles.login}`}>
          <h2 className={styles.animation}>SALAM PRAMUKA!</h2>
        </div>
        <div className={`${styles.infoContent} ${styles.register}`}>
          <h2 className={styles.animation}>AYO BERGABUNG!</h2>
        </div>

        {/* BLOBS */}
        <span className={styles.curvedShape} />
        <span className={styles.curvedShape2} />
      </div>
    </div>
  );
}