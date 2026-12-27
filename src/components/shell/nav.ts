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
  Users,
  LayoutDashboard,
  Library,
  Bot,
  MessageSquare,
  NotebookPen,
  Scale,
  Wrench,
} from "lucide-react";
import { features } from "@/lib/features";

export const navGroups = [
  {
    label: "Asistente",
    items: [
      { href: "/chat", label: "Alexia · Conversación", icon: MessageSquare, isAlexia: true },
      { href: "/equipo-ia", label: "Equipo IA", icon: Bot },
    ],
  },
  {
    label: "Tu espacio",
    items: [
      { href: "/inicio", label: "Inicio y expedientes", icon: LayoutDashboard },
      { href: "/clientes", label: "Clientes", icon: Users },
      { href: "/casos", label: "Casos", icon: FolderOpen },
      { href: "/revisor", label: "Revisor y redline", icon: Scale },
      { href: "/jurisprudencia", label: "Jurisprudencia y normas", icon: BookOpen },
      { href: "/agenda", label: "Agenda y calendario", icon: CalendarDays },
      { href: "/reuniones", label: "Notas y reuniones", icon: NotebookPen },
      { href: "/plazos", label: "Radar de plazos", icon: CalendarClock },
    ],
  },
  {
    label: "Documentos e investigación",
    items: [
      { href: "/redactor", label: "Redactor", icon: FilePenLine },
      { href: "/asistente-documental", label: "Asistente documental", icon: FileSearch },
      { href: "/biblioteca", label: "Biblioteca virtual", icon: BookMarked },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/herramientas", label: "Herramientas", icon: Wrench },
      { href: "/cronologia", label: "Cronología", icon: Gavel },
      { href: "/fuentes", label: "Fuentes", icon: Library },
      ...(features.dueDiligence ? [{ href: "/due-diligence", label: "Due diligence", icon: Scale }] : []),
      ...(features.playbook ? [{ href: "/playbook", label: "Playbook", icon: Scale }] : []),
    ],
  },
] as const;

export const allNavItems = navGroups.flatMap((group) => [...group.items]);
