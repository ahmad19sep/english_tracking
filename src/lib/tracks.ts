import {
  AudioLines,
  BookOpen,
  Briefcase,
  CalendarCheck,
  GraduationCap,
  Headphones,
  Languages,
  type LucideIcon,
  Mic,
  PenLine,
  Repeat2,
  SpellCheck,
} from "lucide-react";
import type { Track } from "@/lib/domain/plan";

/** Each track owns one hue: card accents, icons and chart lines. Full class names so Tailwind keeps them. */
export const TRACKS: Record<
  Track,
  { label: string; icon: LucideIcon; text: string; bg: string; soft: string; border: string; cssVar: string }
> = {
  writing: { label: "Writing", icon: PenLine, text: "text-writing-ink", bg: "bg-writing", soft: "bg-writing/12", border: "border-writing", cssVar: "var(--writing)" },
  speaking: { label: "Speaking", icon: Mic, text: "text-speaking-ink", bg: "bg-speaking", soft: "bg-speaking/12", border: "border-speaking", cssVar: "var(--speaking)" },
  vocabulary: { label: "Vocabulary", icon: Languages, text: "text-vocabulary-ink", bg: "bg-vocabulary", soft: "bg-vocabulary/12", border: "border-vocabulary", cssVar: "var(--vocabulary)" },
  listening: { label: "Listening", icon: Headphones, text: "text-listening-ink", bg: "bg-listening", soft: "bg-listening/12", border: "border-listening", cssVar: "var(--listening)" },
  reading: { label: "Reading", icon: BookOpen, text: "text-reading-ink", bg: "bg-reading", soft: "bg-reading/12", border: "border-reading", cssVar: "var(--reading)" },
  grammar: { label: "Grammar", icon: SpellCheck, text: "text-grammar-ink", bg: "bg-grammar", soft: "bg-grammar/15", border: "border-grammar", cssVar: "var(--grammar)" },
  mistakes: { label: "Mistakes", icon: Repeat2, text: "text-grammar-ink", bg: "bg-grammar", soft: "bg-grammar/15", border: "border-grammar", cssVar: "var(--grammar)" },
  client: { label: "Client English", icon: Briefcase, text: "text-client-ink", bg: "bg-client", soft: "bg-client/12", border: "border-client", cssVar: "var(--client)" },
  accent: { label: "Accent", icon: AudioLines, text: "text-accent-track-ink", bg: "bg-accent-track", soft: "bg-accent-track/12", border: "border-accent-track", cssVar: "var(--accent-track)" },
  lesson: { label: "Lesson", icon: GraduationCap, text: "text-flame-ink", bg: "bg-flame", soft: "bg-flame/15", border: "border-flame", cssVar: "var(--flame)" },
  review: { label: "Weekly review", icon: CalendarCheck, text: "text-foreground", bg: "bg-primary", soft: "bg-muted", border: "border-primary", cssVar: "var(--primary)" },
};

export function trackOf(t: string) {
  return TRACKS[(t in TRACKS ? t : "review") as Track];
}
