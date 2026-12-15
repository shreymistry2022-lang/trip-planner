"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Map,
  CalendarDays,
  Wallet,
  Plane,
  ListTodo,
  Luggage,
  CheckSquare,
  Target,
  BarChart3,
  Settings,
  Compass,
  Search,
  Plus,
  Menu,
  X,
  History,
  FileText,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  HardDriveDownload,
  Wifi,
  WifiOff,
  Palette,
  HelpCircle,
  Moon,
  Sun,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { loadStore, seedDemoTripInStore, updateStore } from "@/lib/local-store";
import { SUPPORTED_CURRENCIES } from "@/lib/constants";
import {
  IS_DEMO_MODE,
  DEMO_MAX_CHANGES,
  getDemoChangesRemaining,
  getCheckoutUrl,
} from "@/lib/demo-mode";
import { COLOR_THEMES } from "@/lib/themes";
import { useColorTheme } from "@/components/ui/theme-provider";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GlobalSearchDialog } from "./global-search";
import { NotificationsPopover } from "./notifications-popover";
import { WebTour } from "./web-tour";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const PRIMARY_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "My Trips", href: "/trips", icon: <Map className="h-4 w-4" /> },
  { label: "Calendar", href: "/calendar", icon: <CalendarDays className="h-4 w-4" /> },
  { label: "Budget & Expenses", href: "/budgets", icon: <Wallet className="h-4 w-4" /> },
  { label: "Bookings", href: "/bookings", icon: <Plane className="h-4 w-4" /> },
  { label: "Itineraries", href: "/itineraries", icon: <ListTodo className="h-4 w-4" /> },
  { label: "Packing Lists", href: "/packing", icon: <Luggage className="h-4 w-4" /> },
  { label: "Checklists", href: "/checklists", icon: <CheckSquare className="h-4 w-4" /> },
  { label: "Travel Goals", href: "/goals", icon: <Target className="h-4 w-4" /> },
  { label: "Reports & Insights", href: "/reports", icon: <BarChart3 className="h-4 w-4" /> },
];

const SECONDARY_NAV: NavItem[] = [
  { label: "Past Trips", href: "/past-trips", icon: <History className="h-4 w-4" /> },
  { label: "Documents", href: "/documents", icon: <FileText className="h-4 w-4" /> },
  { label: "Currency Converter", href: "/currency", icon: <ArrowLeftRight className="h-4 w-4" /> },
  { label: "Settings", href: "/settings", icon: <Settings className="h-4 w-4" /> },
];

const QUICK_ADD_LINKS = [
  { label: "New Trip", href: "/trips?new=1" },
  { label: "Add Expense", href: "/budgets?newExpense=1" },
  { label: "Add Booking", href: "/bookings?new=1" },
  { label: "Add Travel Goal", href: "/goals?new=1" },
  { label: "Setup / Demo Data", href: "/onboarding" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [demoRemaining, setDemoRemaining] = useState(DEMO_MAX_CHANGES);
  const [demoLimitModal, setDemoLimitModal] = useState(false);
  const { theme, setThemeId, isDark, toggleDark } = useColorTheme();
  const [fullName, setFullName] = useState("Traveller");
  const [defaultCurrency, setDefaultCurrency] = useState("USD");
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    setDemoRemaining(getDemoChangesRemaining());
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    const onDemoChange = () => setDemoRemaining(getDemoChangesRemaining());
    const onDemoLimit = () => {
      setDemoRemaining(0);
      setDemoLimitModal(true);
    };
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    window.addEventListener("tp-demo-change", onDemoChange);
    window.addEventListener("tp-demo-limit-modal", onDemoLimit);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
      window.removeEventListener("tp-demo-change", onDemoChange);
      window.removeEventListener("tp-demo-limit-modal", onDemoLimit);
    };
  }, []);

  useEffect(() => {
    const store = loadStore();
    if (store.profile.full_name) {
      setFullName(store.profile.full_name);
    }
    if (store.profile.default_currency) {
      setDefaultCurrency(store.profile.default_currency);
    }
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    const handleOpenTour = () => setTourOpen(true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("tp-open-tour", handleOpenTour);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("tp-open-tour", handleOpenTour);
    };
  }, []);

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary flex">
      {/* Desktop Sidebar */}
      <aside
        style={{ backgroundColor: "var(--sidebar-bg)" }}
        className={cn(
          "hidden lg:flex flex-col border-r border-border-subtle transition-all duration-200 shrink-0 sticky top-0 h-screen no-print",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-primary text-white">
              <Compass className="h-5 w-5" />
            </span>
            {!collapsed && (
              <span className="font-editorial text-xl tracking-tight text-text-primary truncate">
                Trip Planner
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="rounded-lg p-1.5 text-text-secondary hover:bg-accent-soft/50 cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent-primary text-white font-semibold shadow-xs"
                      : "text-text-secondary hover:bg-accent-soft/60 hover:text-text-primary"
                  )}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          <div className="border-t border-border-subtle pt-4 space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Tools &amp; Preferences
              </p>
            )}
            {SECONDARY_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent-primary text-white font-semibold shadow-xs"
                      : "text-text-secondary hover:bg-accent-soft/60 hover:text-text-primary"
                  )}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
            {IS_DEMO_MODE ? (
              <a
                href={getCheckoutUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-accent-primary hover:bg-accent-soft/60 transition-colors"
              >
                <span className="shrink-0">
                  <HardDriveDownload className="h-4 w-4" />
                </span>
                {!collapsed && (
                  <span className="truncate">Get Offline App (Etsy)</span>
                )}
              </a>
            ) : (
              <a
                href="/downloads/trip-planner-offline.zip"
                download="trip-planner-offline.zip"
                title={collapsed ? "Download Offline HTML (.zip)" : undefined}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-accent-primary hover:bg-accent-soft/60 transition-colors"
              >
                <span className="shrink-0">
                  <HardDriveDownload className="h-4 w-4" />
                </span>
                {!collapsed && <span className="truncate">Offline App (.zip)</span>}
              </a>
            )}
          </div>
        </nav>

        <div className="border-t border-border-subtle p-3">
          <Link
            href="/settings"
            className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-accent-soft/40"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-primary text-xs font-semibold text-white">
              {getInitials(fullName)}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-text-primary">
                  {fullName}
                </p>
                <p className="truncate text-[11px] text-text-secondary">
                  Saved in browser
                </p>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {IS_DEMO_MODE && (
          <div className="bg-[#1B2B28] text-white px-4 py-2 text-xs sm:text-sm flex flex-wrap items-center justify-center gap-3 no-print">
            <span className="font-medium">
              Live demo — <strong>{demoRemaining} of {DEMO_MAX_CHANGES}</strong> free changes left
            </span>
            <a
              href={getCheckoutUrl()}
              target={getCheckoutUrl().startsWith("http") ? "_blank" : undefined}
              rel={getCheckoutUrl().startsWith("http") ? "noopener noreferrer" : undefined}
              className="rounded-full bg-[#439E85] hover:bg-[#36856F] px-4 py-1 text-xs font-semibold text-white transition-colors"
            >
              Get the full app on Etsy →
            </a>
          </div>
        )}
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-surface/95 px-4 backdrop-blur-sm sm:px-6 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-border-subtle p-2 text-text-primary lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm text-text-secondary hover:border-accent-primary/40 hover:bg-white transition-colors w-44 sm:w-72 cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate text-xs sm:text-sm">
                Search trips, items...
              </span>
              <kbd className="ml-auto hidden rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-text-secondary border border-border-subtle sm:inline-block">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span
              title={isOnline ? "Online — saving to browser localStorage" : "Offline — saving to browser localStorage"}
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border",
                isOnline
                  ? "border-border-subtle bg-bg-primary text-[#43876E]"
                  : "border-[#D39A4F]/40 bg-[#FBF4E7] text-[#B07A2D]"
              )}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? "Online • Local Save" : "Offline • Local Save"}
            </span>
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              title="Quick Web Tour"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-accent-soft/50 transition-colors cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 text-accent-primary" />
              Tour
            </button>
            <button
              type="button"
              onClick={() => {
                seedDemoTripInStore();
                window.location.href = "/dashboard";
              }}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#D18A70]/40 bg-[#FBF0EC] px-3 py-2 text-xs font-semibold text-[#B86A4F] hover:bg-[#F5E2DB] transition-colors cursor-pointer"
            >
              Load Demo Data
            </button>
            {/* Inline Quick Color Swatches */}
            <div className="hidden xl:flex items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-primary px-2.5 py-1.5">
              {COLOR_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  title={t.name}
                  className={cn(
                    "h-4 w-4 rounded-full transition-transform cursor-pointer",
                    theme.id === t.id
                      ? "ring-2 ring-offset-1 ring-text-primary scale-110"
                      : "opacity-75 hover:opacity-100"
                  )}
                  style={{ backgroundColor: t.accentPrimary }}
                />
              ))}
            </div>

            {/* Quick Currency Switcher */}
            <select
              aria-label="Default Currency"
              title="Change default currency"
              value={defaultCurrency}
              onChange={(e) => {
                const next = e.target.value;
                setDefaultCurrency(next);
                updateStore((s) => ({
                  ...s,
                  profile: { ...s.profile, default_currency: next },
                }));
                window.location.reload();
              }}
              className="h-9 max-w-[92px] rounded-xl border border-border-subtle bg-surface px-2 text-xs font-semibold text-text-primary hover:bg-bg-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/30 cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleDark}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-text-secondary hover:text-text-primary hover:bg-bg-primary transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Quick Add Dropdown */}
            <div className="relative" data-tour="quick-add-btn">
              <button
                type="button"
                onClick={() => setQuickAddOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent-primary px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-accent-primary-hover transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>
              {quickAddOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setQuickAddOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-2xl border border-border-subtle bg-white py-1.5 shadow-xl">
                    {QUICK_ADD_LINKS.map((q) => (
                      <Link
                        key={q.label}
                        href={q.href}
                        onClick={() => setQuickAddOpen(false)}
                        className="block px-4 py-2 text-sm text-text-primary hover:bg-bg-primary"
                      >
                        {q.label}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Color Theme Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeOpen((o) => !o)}
                title="Color Combination"
                aria-label="Color Combination"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-white text-text-primary hover:bg-bg-primary cursor-pointer"
              >
                <Palette className="h-4 w-4" />
              </button>
              {themeOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setThemeOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-border-subtle bg-white p-2 shadow-xl">
                    <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                      Color Combination
                    </p>
                    {COLOR_THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setThemeId(t.id);
                          setThemeOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                          theme.id === t.id
                            ? "bg-accent-soft font-semibold text-text-primary"
                            : "text-text-primary hover:bg-bg-primary"
                        )}
                      >
                        <span className="flex items-center gap-1 shrink-0">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: t.accentPrimary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: t.accentSecondary }}
                          />
                        </span>
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <NotificationsPopover />
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#202B35]/35 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-primary text-white">
                  <Compass className="h-4 w-4" />
                </span>
                <span className="font-editorial text-lg text-text-primary">
                  Trip Planner
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-text-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                    isActive(item.href)
                      ? "bg-accent-soft text-accent-primary"
                      : "text-[#58636C] hover:bg-bg-primary"
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-20 flex items-center justify-around border-t border-border-subtle bg-white px-2 py-1.5 lg:hidden no-print">
        {[
          { label: "Overview", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
          { label: "Trips", href: "/trips", icon: <Map className="h-5 w-5" /> },
          { label: "Budgets", href: "/budgets", icon: <Wallet className="h-5 w-5" /> },
          { label: "Packing", href: "/packing", icon: <Luggage className="h-5 w-5" /> },
          { label: "Calendar", href: "/calendar", icon: <CalendarDays className="h-5 w-5" /> },
        ].map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium",
                active ? "text-accent-primary" : "text-text-secondary"
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WebTour externalOpen={tourOpen} onExternalClose={() => setTourOpen(false)} />
      <Dialog
        open={demoLimitModal}
        onClose={() => setDemoLimitModal(false)}
        title="Free Demo Limit Reached"
        description={`You have used all ${DEMO_MAX_CHANGES} free changes in this live demo.`}
        maxWidth="sm"
      >
        <div className="space-y-4 text-sm text-text-secondary">
          <p>
            Get the full Trip Planner to unlock unlimited changes, unlimited
            trips, JSON/CSV backups, and the standalone Offline HTML edition.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDemoLimitModal(false)}>
              Keep Browsing
            </Button>
            <a
              href={getCheckoutUrl()}
              target={getCheckoutUrl().startsWith("http") ? "_blank" : undefined}
              rel={getCheckoutUrl().startsWith("http") ? "noopener noreferrer" : undefined}
            >
              <Button>Get the full app on Etsy →</Button>
            </a>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
