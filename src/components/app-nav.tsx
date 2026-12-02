"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  Award,
  BookMarked,
  BookOpen,
  BookOpenText,
  CalendarDays,
  ChevronRight,
  GraduationCap,
  Headphones,
  Library,
  LineChart,
  type LucideIcon,
  MessageSquareText,
  NotebookText,
  Repeat2,
  Sun,
  UserRound,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon };

const TABS: Item[] = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/deck", label: "Deck", icon: BookMarked },
  { href: "/library", label: "Library", icon: Library },
  { href: "/me", label: "Me", icon: UserRound },
];

const GROUPS: Array<{ title: string; items: Item[] }> = [
  {
    title: "Study",
    items: [
      { href: "/today", label: "Today", icon: Sun },
      { href: "/course", label: "Course", icon: GraduationCap },
      { href: "/progress", label: "Progress", icon: LineChart },
      { href: "/deck", label: "Deck", icon: BookMarked },
    ],
  },
  {
    title: "Library",
    items: [
      { href: "/library", label: "Library", icon: Library },
      { href: "/words", label: "Words & phrases", icon: BookOpenText },
      { href: "/read", label: "Reading", icon: BookOpen },
      { href: "/listen", label: "Listening", icon: Headphones },
      { href: "/sentences", label: "Sentence bank", icon: MessageSquareText },
    ],
  },
  {
    title: "Records",
    items: [
      { href: "/journal", label: "Journal", icon: NotebookText },
      { href: "/mistakes", label: "Mistake Bank", icon: Repeat2 },
      { href: "/weekly", label: "Weekly review", icon: CalendarDays },
      { href: "/ielts", label: "IELTS mock log", icon: Award },
    ],
  },
];

/** Which bottom tab owns a path (library screens live under Library, records under Me). */
const TAB_OWNER: Array<[RegExp, string]> = [
  [/^\/(today|task|course)(\/|$)/, "/today"],
  [/^\/progress(\/|$)/, "/progress"],
  [/^\/deck(\/|$)/, "/deck"],
  [/^\/(library|words|read|listen|sentences)(\/|$)/, "/library"],
  [/^\/(me|journal|mistakes|weekly|ielts)(\/|$)/, "/me"],
];

function isActive(pathname: string, href: string) {
  if (href === "/today") return pathname === "/today" || pathname.startsWith("/task");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomTabs() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const owner = TAB_OWNER.find(([re]) => re.test(pathname))?.[1];
  return (
    <nav aria-label="Main" className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 md:hidden print:hidden">
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 rounded-[1.75rem] border bg-card/90 p-1.5 shadow-float backdrop-blur-xl">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = owner === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] text-[11px] font-medium outline-none transition-colors",
                  "focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-[1.25rem] bg-primary shadow-raised"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    aria-hidden
                  />
                )}
                <Icon className="relative size-[19px]" aria-hidden />
                <span className="relative">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Sidebar({ name, level, streak }: { name: string; level?: string | null; streak?: number | null }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const meActive = isActive(pathname, "/me");
  return (
    <aside className="sticky top-0 hidden h-dvh w-[17rem] shrink-0 flex-col border-r bg-sidebar/80 px-3 py-5 backdrop-blur-xl md:flex print:hidden">
      <Link href="/today" className="mb-6 rounded-xl px-3 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Wordmark />
      </Link>
      <nav aria-label="Main" className="flex-1 overflow-y-auto pr-1">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-5">
            <p className="eyebrow mb-1.5 px-3">{g.title}</p>
            <ul className="grid gap-0.5">
              {g.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none transition-colors",
                        "focus-visible:ring-3 focus-visible:ring-ring/50",
                        active ? "text-primary-foreground" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="side-pill"
                          className="absolute inset-0 rounded-xl bg-primary shadow-card"
                          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                          aria-hidden
                        />
                      )}
                      <Icon className="relative size-[18px]" aria-hidden />
                      <span className="relative">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <Link
        href="/me"
        aria-current={meActive ? "page" : undefined}
        className={cn(
          "surface lift mt-2 flex items-center gap-3 p-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          meActive && "border-primary ring-1 ring-primary",
        )}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-heading text-lg text-primary-foreground" aria-hidden>
          {(name.trim()[0] ?? "A").toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{name || "Me"}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {[level, streak != null ? `${streak}-day streak` : null].filter(Boolean).join(" · ") || "Settings and data"}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </aside>
  );
}
