import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Microscope,
  Wrench,
  BarChart3,
  Dna,
  History,
  GraduationCap,
  BookOpen,
  Settings,
  ChevronRight,
  Menu,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const NAV = [
  { title: "Overview", to: "/", icon: LayoutDashboard },
  { title: "DNA Analyzer", to: "/analyzer", icon: Microscope },
  { title: "Sequence Tools", to: "/tools", icon: Wrench },
  { title: "Visualizations", to: "/visualizations", icon: BarChart3 },
  { title: "DNA Visual Studio", to: "/dna-studio", icon: Dna },
  { title: "Analysis History", to: "/history", icon: History },
  { title: "Learning Center", to: "/learn", icon: GraduationCap },
] as const;

const BOTTOM = [
  { title: "Documentation", to: "/docs", icon: BookOpen },
  { title: "Settings", to: "/settings", icon: Settings },
] as const;

const ALL = [...NAV, ...BOTTOM];

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-8 place-items-center rounded-md border border-border bg-card">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M7 3c0 6 10 6 10 12s-10 6-10 6" className="stroke-primary" />
          <path d="M17 3c0 6-10 6-10 12s10 6 10 6" className="stroke-cyan" />
          <path
            d="M9 6.5h6M8.5 17.5h7M10 12h4"
            className="stroke-muted-foreground"
            strokeWidth="1.4"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold tracking-tight">BioSeq-Mini</div>
        <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Sequence workbench
        </div>
      </div>
    </div>
  );
}

function NavItem({
  item,
  active,
  onClick,
}: {
  item: (typeof ALL)[number];
  active: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
        active
          ? "bg-sidebar-accent text-foreground"
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
      )}
    >
      {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />}
      <Icon className={cn("size-4", active ? "text-primary" : "")} />
      {item.title}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const current = ALL.find((n) => (n.to === "/" ? path === "/" : path.startsWith(n.to)));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Logo />
      </div>
      <div className="px-3 pb-2 pt-3 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
        Workspace
      </div>
      <nav className="flex flex-col gap-0.5 px-3">
        {NAV.map((n) => (
          <NavItem
            key={n.to}
            item={n}
            active={current?.to === n.to}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-0.5 border-t border-sidebar-border px-3 py-3">
        {BOTTOM.map((n) => (
          <NavItem
            key={n.to}
            item={n}
            active={current?.to === n.to}
            onClick={() => setOpen(false)}
          />
        ))}
        <div className="mt-2 flex items-center gap-3 rounded-md border border-sidebar-border bg-card/60 px-3 py-2.5">
          <div className="grid size-8 place-items-center rounded-full bg-brand-gradient text-xs font-semibold text-primary-foreground">
            PA
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-medium">Pediredla Abhiram</div>
            <div className="truncate text-xs text-muted-foreground">Student · Free plan</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-border bg-sidebar lg:block">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-sidebar-border bg-sidebar animate-fade-up">
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-8">
          <button
            className="text-muted-foreground lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-muted-foreground">Workspace</span>
            <ChevronRight className="size-3.5 text-muted-foreground/60" />
            <span className="font-medium">{current?.title ?? "Overview"}</span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between animate-fade-up">
      <div>
        {eyebrow && (
          <div className="mb-2 font-mono text-xs uppercase tracking-[0.16em] text-cyan">
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-warning",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-warning" /> Demo data
    </span>
  );
}
