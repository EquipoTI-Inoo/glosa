import { Bot, BookOpen, Calendar, Puzzle, Clock, FileCheck2, Files, Folder, Library, Mic, PenLine, Scale, ShieldCheck, Sparkles } from "lucide-react";
import type { IconName } from "@/lib/public/nav";

const MAP = {
  sparkles: Sparkles,
  scale: Scale,
  book: BookOpen,
  folder: Folder,
  clock: Clock,
  calendar: Calendar,
  mic: Mic,
  "file-check": FileCheck2,
  pen: PenLine,
  files: Files,
  bot: Bot,
  chrome: Puzzle,
  shield: ShieldCheck,
  library: Library,
} as const;

export function NavIcon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  const Icon = MAP[name];
  return <Icon size={size} className={className} aria-hidden="true" />;
}
