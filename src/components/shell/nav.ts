import {
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarClock,
  CalendarDays,
  FilePenLine,
  FileSearch,
  FolderOpen,
  Gavel,
  LayoutDashboard,
  Library,
  MessageSquare,
  NotebookPen,
  Scale,
  Wrench,
} from "lucide-react";
import { features } from "@/lib/features";

export const navGroups = [
  {
    label: "Trabajo diario",
    items: [
      { href: "/", label: "Inicio", icon: LayoutDashboard },
      { href: "/casos", label: "Casos", icon: FolderOpen },
      { href: "/chat", label: "Chat y agente", icon: MessageSquare },
      { href: "/agenda", label: "Agenda y calendario", icon: CalendarDays },
      { href: "/reuniones", label: "Notas y reuniones", icon: NotebookPen },
      { href: "/plazos", label: "Radar de plazos", icon: CalendarClock },
    ],
  },
  {
    label: "Contratos y análisis",
    items: [
      { href: "/redactor", label: "Redactor", icon: FilePenLine },
      { href: "/revisor", label: "Revisor", icon: Scale },
      { href: "/asistente-documental", label: "Asistente documental", icon: FileSearch },
      { href: "/herramientas", label: "Herramientas", icon: Wrench },
      ...(features.dueDiligence ? [{ href: "/due-diligence", label: "Due diligence", icon: Scale }] : []),
      ...(features.playbook ? [{ href: "/playbook", label: "Playbook", icon: Scale }] : []),
    ],
  },
  {
    label: "Investigación y gestión",
    items: [
      { href: "/jurisprudencia", label: "Base de datos", icon: BookOpen },
      { href: "/biblioteca", label: "Biblioteca virtual", icon: BookMarked },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/cronologia", label: "Cronología", icon: Gavel },
      { href: "/fuentes", label: "Fuentes", icon: Library },
    ],
  },
] as const;

export const allNavItems = navGroups.flatMap((group) => [...group.items]);
