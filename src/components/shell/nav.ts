import {
  BookOpen,
  Briefcase,
  CalendarClock,
  Clock3,
  FilePenLine,
  Gavel,
  LayoutDashboard,
  MessageSquare,
  NotebookPen,
  Scale,
  Table2,
} from "lucide-react";

export const navGroups = [
  {
    label: "Trabajo diario",
    items: [
      { href: "/", label: "Inicio", icon: LayoutDashboard },
      { href: "/chat", label: "Chat y agente", icon: MessageSquare },
      { href: "/reuniones", label: "Notas y reuniones", icon: NotebookPen },
      { href: "/plazos", label: "Radar de plazos", icon: CalendarClock },
      { href: "/horas", label: "Horas facturables", icon: Clock3 },
    ],
  },
  {
    label: "Contratos y análisis",
    items: [
      { href: "/redactor", label: "Redactor", icon: FilePenLine },
      { href: "/revisor", label: "Revisor", icon: Scale },
      { href: "/due-diligence", label: "Due diligence", icon: Table2 },
      { href: "/playbook", label: "Playbook", icon: Briefcase },
    ],
  },
  {
    label: "Gestión del estudio",
    items: [
      { href: "/cronologia", label: "Cronología", icon: Gavel },
      { href: "/jurisprudencia", label: "Jurisprudencia", icon: BookOpen },
    ],
  },
] as const;

export const allNavItems = navGroups.flatMap((group) => [...group.items]);
