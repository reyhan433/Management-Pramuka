"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  ClipboardList,
  Users,
  CheckCircle,
  Eye,
  ClipboardCheck,
  Boxes,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronLeft,
  MessageCircle,
  Instagram,
  Music2,
  Info, // ✅ tambah untuk menu About
} from "lucide-react";

const CONTACTS = {
  wa: "628xxxxxxxxxx",
  ig: "username_ig",
  tiktok: "username_tiktok",
};

type NavItemT = {
  section: string;
  href: string;
  label: string;
  icon: React.ReactNode;
};

export default function Sidebar() {
  const pathname = usePathname();
  const items = useNavItems();

  // Docked (desktop) collapsed state
  const [collapsed, setCollapsed] = useState(false);

  // Overlay (mobile) open state
  const [open, setOpen] = useState(false);

  // OPTIONAL: kalau kamu mau landing page ("/") TANPA sidebar, aktifkan ini:
  // if (pathname === "/") return null;

  // Set CSS var agar layout auto geser sesuai lebar sidebar
  useEffect(() => {
    const root = document.documentElement;

    const apply = () => {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      if (!isDesktop) {
        root.style.setProperty("--sidebar-w", "0px");
        return;
      }
      root.style.setProperty("--sidebar-w", collapsed ? "5rem" : "18rem"); // 80px / 288px
    };

    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [collapsed]);

  const waLink = `https://wa.me/${CONTACTS.wa}`;
  const igLink = `https://instagram.com/${CONTACTS.ig}`;
  const ttLink = `https://tiktok.com/@${CONTACTS.tiktok}`;

  return (
    <>
      {/* ===== Docked Desktop Sidebar ===== */}
      <aside
        className={[
          "hidden lg:flex",
          "fixed left-0 top-0 z-50 h-screen",
          "border-r border-slate-200/70 bg-white/70 backdrop-blur-xl",
          "shadow-[0_18px_70px_rgba(15,23,42,0.10)]",
          "transition-[width] duration-300",
          collapsed ? "w-20" : "w-72",
        ].join(" ")}
        aria-label="Sidebar"
      >
        {/* subtle glow */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.18),transparent_62%)] blur-2xl" />
          <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.14),transparent_62%)] blur-2xl" />
        </div>

        <div className="relative flex h-full w-full flex-col">
          {/* Header */}
          <div className="border-b border-slate-200/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
                {!collapsed && (
                  <div className="leading-tight">
                    <div className="text-sm font-extrabold tracking-tight text-slate-900">
                      Pramuka Digital
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600">
                      Menu administrasi & kegiatan
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                className="rounded-xl border border-slate-200/70 bg-white/70 p-2 text-slate-700 shadow-sm transition hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                aria-label="Toggle sidebar"
                title="Toggle sidebar"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-5 w-5" />
                ) : (
                  <PanelLeftClose className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto p-3">
            {renderSections(items, pathname, collapsed)}
          </nav>

          {/* Footer */}
          <div className="border-t border-slate-200/70 p-4">
            {!collapsed && (
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                Narahubung
              </p>
            )}

            <div className={collapsed ? "grid grid-cols-1 gap-2" : "grid grid-cols-3 gap-2"}>
              <ContactIconButton
                href={waLink}
                label="WhatsApp"
                icon={<MessageCircle className="h-5 w-5" />}
              />
              <ContactIconButton
                href={igLink}
                label="Instagram"
                icon={<Instagram className="h-5 w-5" />}
              />
              <ContactIconButton href={ttLink} label="TikTok" icon={<Music2 className="h-5 w-5" />} />
            </div>

            {!collapsed && (
              <p className="mt-3 text-[11px] text-slate-500">
                Ubah link kontak di `CONTACTS` pada Sidebar.
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* ===== Mobile (Overlay) ===== */}
      <div className="lg:hidden">
        {!open && (
          <button
            onClick={() => setOpen(true)}
            className={[
              "fixed left-4 top-4 z-50",
              "rounded-full border border-slate-200/70 bg-white/85 px-3 py-2",
              "text-sm font-extrabold text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.12)] backdrop-blur",
              "transition hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500/30",
            ].join(" ")}
            aria-label="Buka menu"
          >
            Menu
          </button>
        )}

        <AnimatePresence>
          {open && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-black/30"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />

              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className={[
                  "fixed left-0 top-0 z-50 h-full w-72",
                  "border-r border-slate-200/70 bg-white/85 backdrop-blur-xl",
                  "shadow-[0_18px_70px_rgba(15,23,42,0.14)]",
                  "flex flex-col overflow-hidden",
                ].join(" ")}
                aria-label="Sidebar mobile"
              >
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.18),transparent_62%)] blur-2xl" />
                  <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.14),transparent_62%)] blur-2xl" />
                </div>

                <div className="relative border-b border-slate-200/70 p-4">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-[4px] bg-gradient-to-br from-indigo-600 to-orange-500" />
                      <div className="leading-tight">
                        <div className="text-sm font-extrabold tracking-tight text-slate-900">
                          Pramuka Digital
                        </div>
                        <div className="text-[11px] font-semibold text-slate-600">
                          Menu administrasi & kegiatan
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setOpen(false)}
                      className="rounded-xl border border-slate-200/70 bg-white/70 p-2 text-slate-700 shadow-sm transition hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                      aria-label="Tutup menu"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <nav className="relative flex-1 overflow-y-auto p-3">
                  {renderSections(items, pathname, false, () => setOpen(false))}
                </nav>

                <div className="relative border-t border-slate-200/70 p-4">
                  <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    Narahubung
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <ContactIconButton
                      href={waLink}
                      label="WhatsApp"
                      icon={<MessageCircle className="h-5 w-5" />}
                    />
                    <ContactIconButton
                      href={igLink}
                      label="Instagram"
                      icon={<Instagram className="h-5 w-5" />}
                    />
                    <ContactIconButton href={ttLink} label="TikTok" icon={<Music2 className="h-5 w-5" />} />
                  </div>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

function useNavItems(): NavItemT[] {
  return useMemo(
    () => [
      { section: "Navigasi", href: "/", label: "Beranda", icon: <Home size={18} /> },

      {
        section: "Perencanaan",
        href: "/perencanaan",
        label: "Program Kerja",
        icon: <ClipboardList size={18} />,
      },

      {
        section: "Pengorganisasian",
        href: "/pengorganisasian",
        label: "Struktur Organisasi",
        icon: <Users size={18} />,
      },

      {
        section: "Pelaksanaan",
        href: "/pelaksanaan",
        label: "Pelaksanaan Kegiatan",
        icon: <CheckCircle size={18} />,
      },

      {
        section: "Pengawasan",
        href: "/pengawasan",
        label: "Pengawasan Kegiatan",
        icon: <Eye size={18} />,
      },

      { section: "Absensi", href: "/absensi", label: "Absensi", icon: <ClipboardCheck size={18} /> },

      {
        section: "Inventaris",
        href: "/inventaris",
        label: "Inventaris/Peralatan",
        icon: <Boxes size={18} />,
      },

      // ✅ Menu baru About
      {
        section: "Informasi",
        href: "/about",
        label: "About",
        icon: <Info size={18} />,
      },
    ],
    []
  );
}

function renderSections(
  items: NavItemT[],
  pathname: string,
  collapsed: boolean,
  onNavigate?: () => void
) {
  const sections = Array.from(new Set(items.map((i) => i.section)));

  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <div key={section}>
          {!collapsed && (
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              {section}
            </p>
          )}

          <div className="space-y-1">
            {items
              .filter((i) => i.section === section)
              .map((i) => (
                <NavItem
                  key={i.href}
                  pathname={pathname}
                  collapsed={collapsed}
                  href={i.href}
                  icon={i.icon}
                  text={i.label}
                  onClick={onNavigate}
                />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function NavItem({
  pathname,
  collapsed,
  href,
  icon,
  text,
  onClick,
}: {
  pathname: string;
  collapsed: boolean;
  href: string;
  icon: React.ReactNode;
  text: string;
  onClick?: () => void;
}) {
  const active = pathname === href;

  return (
    <Link
      href={href}
      onClick={onClick}
      className={[
        "group flex items-center gap-3 rounded-xl px-3 py-2 transition border",
        active
          ? "border-indigo-200/70 bg-indigo-600/10 text-slate-900"
          : "border-transparent text-slate-700 hover:border-slate-200/70 hover:bg-white hover:text-slate-900",
        collapsed ? "justify-center" : "",
      ].join(" ")}
      title={collapsed ? text : undefined}
    >
      <span className={active ? "text-indigo-600" : "text-slate-500 group-hover:text-indigo-600"}>
        {icon}
      </span>
      {!collapsed && <span className="text-sm font-semibold">{text}</span>}
    </Link>
  );
}

function ContactIconButton({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="flex items-center justify-center rounded-xl p-2 border border-slate-200/70 bg-white/70 text-slate-700 shadow-sm transition hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
    >
      {icon}
    </a>
  );
}