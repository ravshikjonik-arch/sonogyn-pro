"use client";

import {
  MessageCircle,
  BookMarked,
  Bookmark,
  BookOpen,
  ClipboardList,
  Brain,
  Calculator,
  Baby,
  FileText,
  HeartPulse,
  Library,
  Users,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  CircleDot,
  Pill,
  Shield,
  Sparkles,
  UserRound,
  HandHeart,
  Mic,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth, useSupabase } from "@/app/providers";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { PwaInstallProfileMenuItem } from "@/components/pwa/PwaInstallProfileMenuItem";
import { ClinicalOfflineBadge } from "@/components/network/ClinicalOfflineBadge";
import { ClinicalRouteOfflineGate } from "@/components/network/ClinicalRouteOfflineGate";
import { ClinicalBottomNav } from "@/components/clinical/ClinicalBottomNav";
import { MockupNavSection } from "@/components/clinical/MockupNavSection";
import { GlobalSearchTrigger } from "@/components/clinical/GlobalSearchDialog";
import { TelegramChannelLink } from "@/components/clinical/TelegramChannelLink";
import { ContentErrorReportLink } from "@/components/feedback/ContentErrorReportLink";
import { ThemeToggle } from "@/components/clinical/theme-toggle";
import { ProBadge } from "@/components/pro/ProBadge";
import { DoctorVerifiedBadge } from "@/components/trust/DoctorVerifiedBadge";
import { ClinicalVoiceDock } from "@/components/voice/ClinicalVoiceDock";
import {
  VoiceReaderProvider,
  VoiceReaderRouteSync,
} from "@/components/voice/VoiceReaderProvider";
import {
  buildDoctorCabinetLabel,
  resolveDoctorFullName,
  type DoctorCabinetLabel,
} from "@/lib/auth/doctor-display";
import { isFullOpenAccessEnabledClient } from "@/lib/auth/guest-demo-account";
import { clinicalSidebarItemActive } from "@/lib/nav/clinical-sidebar-active";

const navGroups: { title: string; items: { href: string; label: string; icon: typeof MessageCircle }[] }[] = [
  {
    title: "Сообщество",
    items: [
      { href: "/feed", label: "Лента", icon: LayoutDashboard },
      { href: "/cases", label: "Чат врачей", icon: MessageCircle },
    ],
  },
  {
    title: "Акушерство",
    items: [
      { href: "/tools/obstetrics", label: "Хаб акушерства", icon: Baby },
      { href: "/ai/consultants/us-prep", label: "Live приём · УЗИ", icon: Mic },
      { href: "/ai/consultants/obstetrics", label: "Помощник акушера", icon: HandHeart },
      { href: "/tools/refs/fmf-11-13", label: "FMF · скрининг", icon: Baby },
      { href: "/tools/calc/ob", label: "Акушерский калькулятор", icon: Calculator },
    ],
  },
  {
    title: "Гинекология",
    items: [
      { href: "/tools/gynecology", label: "Хаб гинекологии", icon: HeartPulse },
      { href: "/ai/consultants/us-prep", label: "Live приём · УЗИ", icon: Mic },
      { href: "/tools/o-rads", label: "O-RADS US", icon: ScanLine },
      { href: "/ai/consultants/gynecology", label: "Помощник гинеколога", icon: HandHeart },
      { href: "/tools/calc/gyn", label: "Кальк. гинекологии", icon: Calculator },
      { href: "/tools/contraception", label: "Контрацепция · MEC", icon: Shield },
    ],
  },
  {
    title: "Калькуляторы",
    items: [
      { href: "/tools/calc", label: "Все калькуляторы", icon: Calculator },
      { href: "/tools/calc/rads/bi-rads", label: "BI-RADS", icon: ScanLine },
      { href: "/tools/calc/rads/ti-rads", label: "TI-RADS ЩЖ", icon: ScanLine },
      { href: "/tools/calc/appointment", label: "Стол приёма", icon: ClipboardList },
      { href: "/tools/refs/ambulatory-intake", label: "ЧЕК-ЛИСТ АМБУЛАТОРИИ", icon: ClipboardList },
    ],
  },
  {
    title: "Помощник · EBM",
    items: [
      { href: "/ai/consultants/us-prep", label: "Live приём · УЗИ", icon: Mic },
      { href: "/ai/consultants", label: "Исслед. AI", icon: HandHeart },
      { href: "/tools/refs/evidence-sources", label: "Доказательства", icon: Sparkles },
      { href: "/ai/workspace", label: "AI-зона · снимки", icon: Brain },
    ],
  },
  {
    title: "Справочник",
    items: [
      { href: "/tools/pharmacy", label: "Аптека врача", icon: Pill },
      { href: "/tools/lymph-node", label: "Лимфоузлы", icon: CircleDot },
      { href: "/tools/contraception", label: "Контрацепция · MEC", icon: Shield },
      { href: "/tools/refs", label: "Практика", icon: BookMarked },
      { href: "/tools/refs/guidelines", label: "КР и приказы", icon: FileText },
      { href: "/tools/refs/norms", label: "Клин. нормы", icon: BookOpen },
      { href: "/tools/refs/nosologies", label: "Нозологии", icon: ClipboardList },
    ],
  },
  {
    title: "Ещё",
    items: [
      { href: "/tools", label: "Все инструменты", icon: Library },
      { href: "/profile/patients", label: "Мои кейсы", icon: Users },
      { href: "/profile/dashboard", label: "Кабинет", icon: LayoutDashboard },
      { href: "/profile/pro", label: "PRO", icon: Sparkles },
      { href: "/profile", label: "Профиль", icon: UserRound },
    ],
  },
];

const navHrefs = navGroups.flatMap((group) => group.items.map((item) => item.href));

export function ClinicalShell({
  children,
  devProfile = null,
}: {
  children: React.ReactNode;
  devProfile?: {
    email: string;
    full_name: string;
    specialization: string;
    institution: string;
  } | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useSupabase();
  const { user } = useAuth();
  const openAccess = isFullOpenAccessEnabledClient();
  const isGuest = !user && !devProfile;
  const showOpenAccessBanner = openAccess || isGuest;
  const email = user?.email ?? devProfile?.email ?? "";
  const metaFullName =
    typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name : undefined;
  const displayName = metaFullName ?? devProfile?.full_name ?? (isGuest ? "Гость" : email);
  const [busy, setBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showAuthor, setShowAuthor] = useState(false);
  const [isVerifiedDoctor, setIsVerifiedDoctor] = useState(false);
  const [cabinetLabel, setCabinetLabel] = useState<DoctorCabinetLabel>(() =>
    buildDoctorCabinetLabel(devProfile?.full_name ?? null),
  );

  const headerDisplayName =
    (cabinetLabel.doctorLine ?? cabinetLabel.abbrev ?? displayName) || email || (isGuest ? "Гость" : "Врач");
  const loginHref = `/login?redirectedFrom=${encodeURIComponent(pathname || "/app")}`;

  useEffect(() => {
    if (devProfile?.full_name) {
      setCabinetLabel(buildDoctorCabinetLabel(devProfile.full_name));
      return;
    }

    const uid = user?.id;
    if (!uid) {
      setCabinetLabel(buildDoctorCabinetLabel(null));
      return;
    }

    let cancelled = false;
    void Promise.all([
      supabase.from("profiles").select("full_name, role, is_verified").eq("id", uid).maybeSingle(),
      supabase.from("users").select("full_name").eq("id", uid).maybeSingle(),
    ]).then(([{ data: profile }, { data: doctor }]) => {
      if (cancelled) return;
      if (profile?.role === "admin") setShowAdmin(true);
      if (profile?.role === "author" || profile?.role === "admin") setShowAuthor(true);
      setIsVerifiedDoctor(Boolean(profile?.is_verified));
      const fullName = resolveDoctorFullName({
        profileFullName: doctor?.full_name ?? profile?.full_name,
        userMetadataFullName: metaFullName,
        emailFallback: user?.email,
      });
      setCabinetLabel(buildDoctorCabinetLabel(fullName));
    });

    return () => {
      cancelled = true;
    };
  }, [supabase, user?.id, user?.email, metaFullName, devProfile?.full_name]);

  async function signOut() {
    setBusy(true);
    try {
      const { wipeWebClinicalLocalData } = await import("@/lib/security/wipe-clinical-local");
      wipeWebClinicalLocalData();
      sessionStorage.removeItem("sonogyn-guest-demo-attempted");
      await fetch("/api/auth/sign-out", { method: "POST", credentials: "same-origin" });
      await supabase.auth.signOut();
      router.refresh();
      router.push("/home");
    } finally {
      setBusy(false);
    }
  }

  const Sidebar = (
    <aside
      data-voice-ignore
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-72 max-w-[100vw] flex-col border-r border-[var(--clinical-border)] bg-[var(--clinical-sidebar)] lg:static lg:translate-x-0",
        mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0",
        "transition-transform duration-200 ease-out",
      )}
    >
      <div className="flex items-center gap-3 px-5 py-5">
        <BrandMark className="sonogyn-brand-pulse" />
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--clinical-foreground-muted)]">
            SonoGyn Pro
          </p>
          <p className="truncate text-sm font-semibold text-[var(--clinical-foreground)]">
            {cabinetLabel.cabinetTitle}
          </p>
          {cabinetLabel.doctorLine ? (
            <p className="truncate text-xs font-medium text-[var(--clinical-primary-deep)]">
              {cabinetLabel.doctorLine}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="ml-auto rounded-lg p-2 text-[var(--clinical-foreground-muted)] hover:bg-[var(--bg-tertiary)] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Закрыть меню"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <Separator />
      <nav className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-0.5">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--clinical-foreground-muted)]">
              {group.title}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const needsLogin =
                isGuest &&
                (item.href.startsWith("/profile") ||
                  item.href.startsWith("/patients") ||
                  item.href.startsWith("/paywall"));
              const href = needsLogin
                ? `/login?redirectedFrom=${encodeURIComponent(item.href)}`
                : item.href;
              const active = clinicalSidebarItemActive(pathname || "", item.href, navHrefs);

              return (
                <Link
                  key={item.href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    active
                      ? "sonogyn-nav-active text-[var(--clinical-primary-deep)]"
                      : "text-[var(--clinical-foreground-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--clinical-foreground)]",
                  )}
                  title={needsLogin ? "Чтобы открыть — войдите в аккаунт" : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  {item.label}
                  {needsLogin ? (
                    <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
                      вход
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
        <MockupNavSection onNavigate={() => setMobileOpen(false)} />

        {showAuthor ? (
          <Link
            href="/author"
            onClick={() => setMobileOpen(false)}
            data-testid="nav-author"
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              pathname.startsWith("/author")
                ? "bg-[var(--clinical-primary-muted)] text-[var(--clinical-primary-deep)]"
                : "text-[var(--clinical-foreground-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--clinical-foreground)]",
            )}
          >
            <BookOpen className="h-4 w-4 shrink-0 opacity-80" />
            Автор курсов
          </Link>
        ) : null}

        {showAdmin ? (
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            data-testid="nav-admin"
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-[var(--clinical-primary-muted)] text-[var(--clinical-primary-deep)]"
                : "text-[var(--clinical-foreground-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--clinical-foreground)]",
            )}
          >
            <Shield className="h-4 w-4 shrink-0 opacity-80" />
            Админ-раздел
          </Link>
        ) : null}
      </nav>
      <div className="space-y-3 border-t border-[var(--clinical-border)] p-4">
        <TelegramChannelLink compact />
        <ContentErrorReportLink compact className="block text-xs leading-snug" />
        <div className="rounded-xl bg-[var(--clinical-muted)] px-3 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--clinical-foreground-muted)]">
            Только для врачей
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
            Не вводите ПДн пациентов (ФИО, СНИЛС, карта). Нарушение — блокировка аккаунта.
          </p>
        </div>
      </div>
    </aside>
  );

  return (
    <VoiceReaderProvider>
      <VoiceReaderRouteSync pathname={pathname} />
      <div
        className="sonogyn-clinical-app flex min-h-screen w-full min-w-0 max-w-full sonogyn-mesh-bg"
        data-e2e-clinical-shell
      >
      <div
        className={cn(
          "fixed inset-0 z-30 bg-black/40 lg:hidden",
          mobileOpen ? "block" : "hidden",
        )}
        aria-hidden
        onClick={() => setMobileOpen(false)}
      />
      {Sidebar}
      <div className="flex min-h-screen w-full min-w-0 max-w-full flex-1 flex-col">
        <header
          className="clinical-workspace-header sticky top-0 z-20 flex h-14 min-w-0 max-w-full items-center gap-2 border-b border-[var(--clinical-border)] bg-[var(--clinical-header)] px-3 backdrop-blur-md sm:gap-3 sm:px-4"
          data-voice-ignore
        >
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Открыть меню"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden flex-1 items-center gap-2 md:flex">
            <Bookmark className="h-4 w-4 text-[var(--clinical-foreground-muted)]" />
            <span className="text-xs font-medium text-[var(--clinical-foreground-muted)]">
              Безопасный режим: не вводите персональные данные пациентки
            </span>
          </div>
          <ClinicalOfflineBadge className="shrink-0" />
          <GlobalSearchTrigger />
          {!isGuest ? <ProBadge className="hidden sm:inline-flex" /> : null}
          <ClinicalVoiceDock placement="header" />
          <ThemeToggle />
          {isGuest ? (
            <Button asChild size="sm" variant="ghost" className="ml-auto shrink-0" data-testid="guest-login-cta">
              <Link href={loginHref}>Войти</Link>
            </Button>
          ) : !isGuest || user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm" className="ml-auto gap-2 font-normal" data-testid="user-menu-trigger">
                  <span className="hidden max-w-[180px] truncate text-left text-xs font-semibold sm:inline">
                    {headerDisplayName}
                  </span>
                  {isVerifiedDoctor ? <DoctorVerifiedBadge compact className="hidden sm:inline-flex" /> : null}
                  <UserRound className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild>
                  <Link href="/profile">Профиль и доступ</Link>
                </DropdownMenuItem>
                <PwaInstallProfileMenuItem />
                {!isVerifiedDoctor ? (
                  <DropdownMenuItem asChild>
                    <Link href="/verify">Подтвердить статус врача</Link>
                  </DropdownMenuItem>
                ) : null}
                {email ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem disabled>{email}</DropdownMenuItem>
                  </>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void signOut()} disabled={busy} data-testid="logout-button">
                  <LogOut className="mr-2 h-4 w-4" />
                  Выйти
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </header>
        {showOpenAccessBanner ? (
          <div className="min-w-0 max-w-full break-words border-b border-emerald-200/70 bg-emerald-50/90 px-4 py-2 text-center text-xs text-emerald-950 [overflow-wrap:anywhere] dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-100">
            Можно смотреть калькуляторы, ИИ и чат без входа. Чтобы сохранить свои кейсы — нажмите
            «Войти». Не вводите ПДн пациентов.
          </div>
        ) : null}
        <main
          id="main-content"
          className="min-w-0 max-w-full flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sonogyn-enter lg:pb-0"
          data-voice-content
        >
          <ClinicalRouteOfflineGate>{children}</ClinicalRouteOfflineGate>
        </main>
        <ClinicalVoiceDock />
        <ClinicalBottomNav className="lg:hidden" />
      </div>
    </div>
    </VoiceReaderProvider>
  );
}
