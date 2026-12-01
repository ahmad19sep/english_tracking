"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  BookOpenText,
  Headphones,
  MessageSquareText,
  CalendarDays,
  GraduationCap,
  Library,
  LineChart,
  NotebookText,
  Repeat2,
  Sun,
  UserRound,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/deck", label: "Deck", icon: BookMarked },
  { href: "/library", label: "Library", icon: Library },
  { href: "/me", label: "Me", icon: UserRound },
];
const MORE = [
  { href: "/words", label: "Words & phrases", icon: BookOpenText },
  { href: "/read", label: "Reading", icon: BookOpen },
  { href: "/listen", label: "Listening", icon: Headphones },
  { href: "/sentences", label: "Sentence bank", icon: MessageSquareText },
  { href: "/journal", label: "Journal", icon: NotebookText },
  { href: "/mistakes", label: "Mistake Bank", icon: Repeat2 },
  { href: "/weekly", label: "Weekly review", icon: CalendarDays },
  { href: "/ielts", label: "IELTS mock log", icon: GraduationCap },
];

function isActive(pathname: string, href: string) {
  if (href === "/today") return pathname === "/today" || pathname.startsWith("/task");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur-md md:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium outline-none transition-colors",
                  "focus-visible:bg-muted",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    active && "bg-primary text-primary-foreground",
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Sidebar({ name }: { name: string }) {
  const pathname = usePathname();
  const item = (href: string, label: string, Icon: typeof Sun) => {
    const active = isActive(pathname, href);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none transition-colors",
            "focus-visible:ring-3 focus-visible:ring-ring/50",
            active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
          {label}
        </Link>
      </li>
    );
  };
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-sidebar px-4 py-6 md:flex print:hidden">
      <Link href="/today" className="mb-8 rounded-lg px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Wordmark />
      </Link>
      <nav aria-label="Main" className="flex-1">
        <ul className="grid gap-1">{TABS.map((t) => item(t.href, t.label, t.icon))}</ul>
        <p className="mt-8 mb-2 px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">More</p>
        <ul className="grid gap-1">{MORE.map((t) => item(t.href, t.label, t.icon))}</ul>
      </nav>
      <p className="px-3 text-xs text-muted-foreground">Signed in as {name || "you"}</p>
    </aside>
  );
}
