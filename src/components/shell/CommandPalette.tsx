"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { allNavItems } from "@/components/shell/nav";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";

const actions = [
  ...allNavItems.map((item) => ({ id: item.href, label: `Ir a ${item.label}`, href: item.href })),
  { id: "review", label: "Acción: revisar contrato", prompt: "Revisa este contrato y señala incongruencias." },
  { id: "clause", label: "Acción: redactar cláusula", prompt: "Redacta una cláusula de protección de datos conforme a la Ley 29733." },
  { id: "search", label: "Acción: buscar jurisprudencia", prompt: "Busca jurisprudencia sobre cláusula penal excesiva." },
  { id: "summary", label: "Acción: resumir expediente", prompt: "Resume el expediente del caso activo." },
];

export function CommandPalette() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    matters,
    clients,
    setActiveMatterId,
    clearActiveMatter,
    setPendingPrompt,
    toggleTheme,
    createConversation,
  } = useWorkspace();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [tracked, setTracked] = useState({ query: "", open: false });
  if (tracked.query !== query || tracked.open !== commandOpen) {
    setTracked({ query, open: commandOpen });
    setIndex(0);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(!commandOpen);
      }
      if (event.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matterItems = matters.map((matter) => ({
      id: matter.id,
      label: `Caso: ${casePrimaryLabel(matter)} · ${matter.representedParty} · ${matter.code}`,
      matterId: matter.id,
      href: `/casos/${matter.id}`,
    }));
    const clientItems = clients.map((client) => ({
      id: `cliente-${client.id}`,
      label: `Cliente: ${client.name}`,
      href: `/clientes/${client.id}`,
    }));
    const all = [
      ...actions,
      ...matterItems,
      ...clientItems,
      { id: "sin-expediente", label: "Contexto: trabajar sin expediente" },
      { id: "theme", label: "Cambiar modo claro / oscuro" },
      { id: "new", label: "Nueva conversación" },
    ];
    return all.filter((item) => item.label.toLowerCase().includes(q));
  }, [matters, clients, query]);

  if (!commandOpen) return null;

  function run(item: (typeof items)[number]) {
    // Un caso o cliente abre su ficha; el contexto de expediente se sincroniza con esa ruta.
    if ("href" in item && item.href) router.push(item.href);
    if ("prompt" in item && item.prompt) {
      setPendingPrompt(item.prompt);
      router.push("/chat");
    }
    if ("matterId" in item && typeof item.matterId === "string") setActiveMatterId(item.matterId);
    if (item.id === "sin-expediente") clearActiveMatter();
    if (item.id === "theme") toggleTheme();
    if (item.id === "new") {
      createConversation();
      router.push("/chat");
    }
    setCommandOpen(false);
    setQuery("");
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 grid place-items-start bg-ink/40 px-4 pt-[12vh]"
      onClick={() => setCommandOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de comandos"
        className="mx-auto w-full max-w-xl overflow-hidden rounded-[12px] border border-border bg-card shadow-pop"
        onClick={(event) => event.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setCommandOpen(false);
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setIndex((current) => Math.min(current + 1, items.length - 1));
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setIndex((current) => Math.max(current - 1, 0));
            }
            if (event.key === "Enter" && items[index]) run(items[index]);
          }}
          placeholder="Buscar caso, módulo o acción…"
          className="w-full border-b border-border bg-transparent px-4 py-3 text-sm"
        />
        <ul className="max-h-80 overflow-y-auto p-2">
          {items.map((item, itemIndex) => (
            <li key={item.id}>
              <button
                type="button"
                className={`w-full rounded-md px-3 py-2 text-left text-sm ${
                  itemIndex === index ? "bg-surface-2" : "hover:bg-surface-2"
                }`}
                onMouseEnter={() => setIndex(itemIndex)}
                onClick={() => run(item)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
