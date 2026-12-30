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
  MessageSquare,
  NotebookPen,
  Orbit,
  Scale,
  Stamp,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { features } from "@/lib/features";

/**
 * Navegación agrupada por tipo de trabajo. El primer grupo (sin título) va
 * siempre visible; el resto se pliega en la barra lateral, y el grupo de la
 * página activa se abre solo. Todas las rutas siguen en ⌘K.
 */
export const navGroups = [
  {
    label: "",
    items: [
      { href: "/inicio", label: "Inicio", icon: LayoutDashboard },
      { href: "/chat", label: "Alexia", icon: MessageSquare, isAlexia: true },
      { href: "/equipo-ia", label: "Equipo IA", icon: Orbit },
    ],
  },
  {
    label: "Expedientes",
    items: [
      { href: "/clientes", label: "Clientes", icon: Users },
      { href: "/casos", label: "Casos", icon: FolderOpen },
    ],
  },
  {
    label: "Agenda y plazos",
    items: [
      { href: "/agenda", label: "Agenda", icon: CalendarDays },
      { href: "/plazos", label: "Radar de plazos", icon: CalendarClock },
      { href: "/reuniones", label: "Notas y reuniones", icon: NotebookPen },
      { href: "/cronologia", label: "Cronología", icon: Gavel },
    ],
  },
  {
    label: "Documentos",
    items: [
      { href: "/redactor", label: "Redactor", icon: FilePenLine },
      { href: "/revisor", label: "Revisor y redline", icon: Scale },
      { href: "/asistente-documental", label: "Asistente documental", icon: FileSearch },
      { href: "/identidad", label: "Identidad y plantillas", icon: Stamp },
      ...(features.dueDiligence ? [{ href: "/due-diligence", label: "Due diligence", icon: Scale }] : []),
      ...(features.playbook ? [{ href: "/playbook", label: "Playbook", icon: Scale }] : []),
    ],
  },
  {
    label: "Investigación",
    items: [
      { href: "/jurisprudencia", label: "Jurisprudencia y normas", icon: BookOpen },
      { href: "/biblioteca", label: "Biblioteca virtual", icon: BookMarked },
      { href: "/fuentes", label: "Fuentes", icon: Library },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/herramientas", label: "Herramientas", icon: Wrench },
    ],
  },
  {
    label: "Administración",
    items: [{ href: "/usuarios", label: "Equipo y accesos", icon: ShieldCheck }],
  },
] as const;

/** Grupos abiertos por defecto (el resto se abre al pulsarlo o al estar en una de sus páginas). */
export const navGroupsOpenByDefault: readonly string[] = ["Expedientes", "Documentos"];

export const allNavItems = navGroups.flatMap((group) => [...group.items]);
