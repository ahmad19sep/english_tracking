import {
  Briefcase,
  Building2,
  Coffee,
  Cpu,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  Leaf,
  type LucideIcon,
  Microscope,
  PhoneCall,
  Plane,
  ShoppingBag,
  Users,
} from "lucide-react";

/** Short, readable names for the long topic ids used by the reading pack. */
const LABELS: Record<string, string> = {
  "science-health-environment-education": "Science & health",
  "society-and-culture": "Society & culture",
  "technology-and-media": "Technology & media",
  "work-and-clients": "Work & clients",
};

/** "client-work" → "Client work". Known long ids get a shorter name. */
export function topicLabel(topic: string): string {
  const known = LABELS[topic];
  if (known) return known;
  const t = topic.replaceAll("-", " ").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const ICONS: Array<[RegExp, LucideIcon]> = [
  [/^work-and-clients$/, Briefcase],
  [/client|pric|negotiat|scope/, PhoneCall],
  [/meeting|manager|project|team|feedback/, Users],
  [/work|business/, Briefcase],
  [/technolog|media/, Cpu],
  [/science/, Microscope],
  [/health/, HeartPulse],
  [/environment/, Leaf],
  [/housing/, House],
  [/shopping|consumer|finance/, ShoppingBag],
  [/education|learning|language/, GraduationCap],
  [/city|cities|community|news/, Building2],
  [/society|culture|history/, Landmark],
  [/travel/, Plane],
  [/lifestyle|food/, Coffee],
];

/** One icon per topic family, so cards can be told apart at a glance without borrowing another track's color. */
export function topicIcon(topic: string, fallback: LucideIcon): LucideIcon {
  const t = topic.toLowerCase();
  return ICONS.find(([re]) => re.test(t))?.[1] ?? fallback;
}
