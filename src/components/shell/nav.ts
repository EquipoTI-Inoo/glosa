import {
  BookOpen,
  Library,
  CalendarClock,
  FilePenLine,
  FolderOpen,
  Gavel,
  LayoutDashboard,
  MessageSquare,
  NotebookPen,
  Scale,
} from "lucide-react";
import { features } from "@/lib/features";

export const navGroups = [
  {
    label: "Trabajo diario",
    items: [
      { href: "/", label: "Inicio", icon: LayoutDashboard },
      { href: "/casos", label: "Casos", icon: FolderOpen },
      { href: "/chat", label: "Chat y agente", icon: MessageSquare },
      { href: "/reuniones", label: "Notas y reuniones", icon: NotebookPen },
      { href: "/plazos", label: "Radar de plazos", icon: CalendarClock },
    ],
  },
  {
    label: "Contratos y análisis",
    items: [
      { href: "/redactor", label: "Redactor", icon: FilePenLine },
      { href: "/revisor", label: "Revisor", icon: Scale },
      ...(features.dueDiligence ? [{ href: "/due-diligence", label: "Due diligence", icon: Scale }] : []),
      ...(features.playbook ? [{ href: "/playbook", label: "Playbook", icon: Scale }] : []),
    ],
  },
  {
    label: "Gestión del estudio",
    items: [
      { href: "/cronologia", label: "Cronología", icon: Gavel },
      { href: "/jurisprudencia", label: "Jurisprudencia", icon: BookOpen },
      { href: "/fuentes", label: "Fuentes", icon: Library },
    ],
  },
] as const;

export const allNavItems = navGroups.flatMap((group) => [...group.items]);
