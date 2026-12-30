"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Eye,
  FileText,
  Gauge,
  Hand,
  IdCard,
  MessageSquareText,
  PenLine,
  Play,
  Plus,
  ScrollText,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Face, COLORS, EYES, SHAPES } from "@/components/equipo/AgentAvatar";
import { AgentTrace } from "@/components/equipo/AgentTrace";
import { Badge, ErrorNote, Field, Modal, Panel, Switch, btn, card, input, plural } from "@/components/equipo/kit";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canManageUsers } from "@/lib/auth/session";
import { PROMPT_VARIABLES, SYSTEM_ALWAYS, guidedPrompt } from "@/lib/agents/persona";
import {
  ACTION_TOOLS,
  ACTION_TOOL_IDS,
  DAILY_ROUND_HOUR,
  DAILY_TRIGGER,
  EVENT_TRIGGERS,
  IDEAS,
  LEVELS,
  MODULES,
  READ_TOOLS,
  READ_TOOL_IDS,
  RULE_SUGGESTIONS,
  STUDIO_LIMITS,
  TIERS,
  TONES,
  TONE_KEYS,
  appliesAlone,
  blankIdea,
  isActionTool,
  isReadTool,
  type StudioIdea,
  type StudioModule,
} from "@/lib/agents/studio";
import type {
  AgentAutonomy,
  AgentLook,
  AgentModelTier,
  AgentRecord,
  AgentRule,
  AgentSourceKind,
  AgentSourceRecord,
  AgentTone,
} from "@/lib/agents/types";
import type { PreviewResult, TrialResult } from "@/lib/agents/trial";
import { cn } from "@/lib/cn";

// ---------- Modelo del borrador ----------

type StepKey = "identidad" | "mision" | "conocimiento" | "funciones" | "autonomia" | "instrucciones" | "probar";

const STEPS: [StepKey, string, LucideIcon][] = [
  ["identidad", "Identidad", IdCard],
  ["mision", "Misión y comportamiento", MessageSquareText],
  ["conocimiento", "Conocimiento", BookOpen],
  ["funciones", "Funciones", SlidersHorizontal],
  ["autonomia", "Autonomía y horario", Gauge],
  ["instrucciones", "Instrucciones", ScrollText],
  ["probar", "Probar", Play],
];

const LEVEL_ICONS: Record<AgentAutonomy, LucideIcon> = { observe: Eye, propose: Hand, execute: Zap };

type SourceDraft = { key: string; id: string | null; kind: AgentSourceKind; title: string; content: string };

type Draft = {
  name: string;
  role: string;
  visibility: "estudio" | "personal";
  mission: string;
  tone: AgentTone;
  rules: AgentRule[];
  instructions: string;
  tools: string[];
  autonomy: AgentAutonomy;
  runDaily: boolean;
  events: string[];
  dailyLimit: string;
  modelTier: AgentModelTier;
  advanced: boolean;
  prompt: string;
  enabled: boolean;
  look: AgentLook;
  sources: SourceDraft[];
};

type AiInfo = { available: boolean; models: Record<AgentModelTier, string> | null };

let sourceSeq = 0;
const sourceKey = () => `fuente-${++sourceSeq}`;

function fromIdea(idea: StudioIdea): Draft {
  return {
    name: idea.name,
    role: idea.role,
    visibility: "estudio",
    mission: idea.mission,
    tone: idea.tone,
    rules: idea.rules.map((rule) => ({ ...rule })),
    instructions: idea.instructions,
    tools: [...idea.allowedTools],
    autonomy: "propose",
    runDaily: idea.runDaily,
    events: idea.triggers.filter((trigger) => trigger !== DAILY_TRIGGER),
    dailyLimit: String(idea.dailyLimit),
    modelTier: idea.modelTier,
    advanced: false,
    prompt: "",
    enabled: true,
    look: { ...idea.look },
    sources: [],
  };
}

function fromAgent(agent: AgentRecord, sources: AgentSourceRecord[]): Draft {
  return {
    name: agent.name,
    role: agent.role,
    visibility: agent.ownerId ? "personal" : "estudio",
    mission: agent.mission,
    tone: agent.tone,
    rules: agent.rules.map((rule) => ({ ...rule })),
    instructions: agent.instructions,
    tools: [...agent.allowedTools],
    autonomy: agent.autonomy,
    runDaily: agent.runDaily,
    events: agent.triggers.filter((trigger) => trigger !== DAILY_TRIGGER && trigger in EVENT_TRIGGERS),
    dailyLimit: String(agent.dailyLimit),
    modelTier: agent.modelTier,
    advanced: Boolean(agent.prompt),
    prompt: agent.prompt,
    enabled: agent.enabled,
    look: { ...agent.look },
    sources: sources.map((source) => ({
      key: sourceKey(),
      id: source.id,
      kind: source.kind,
      title: source.title,
      content: source.content,
    })),
  };
}

/** Lo que se envía a la API (guardar y ensayar usan los mismos campos). */
function payload(v: Draft) {
  return {
    name: v.name.trim(),
    role: v.role.trim(),
    visibility: v.visibility,
    mission: v.mission.trim(),
    tone: v.tone,
    rules: v.rules.filter((rule) => rule.text.trim()),
    instructions: v.instructions.trim(),
    allowedTools: v.tools,
    autonomy: v.autonomy,
    runDaily: v.runDaily,
    triggers: [...(v.runDaily ? [DAILY_TRIGGER] : []), ...v.events],
    dailyLimit: Number(v.dailyLimit),
    modelTier: v.modelTier,
    prompt: v.advanced ? v.prompt.trim() : "",
    look: v.look,
    sources: v.sources.map(({ id, kind, title, content }) => ({ id, kind, title, content })),
  };
}

/** Primer paso incompleto, como `missing` en AgenteEditar.tsx. */
function missingOf(v: Draft): [StepKey, string] | null {
  const limit = Number(v.dailyLimit);
  if (!v.name.trim()) return ["identidad", "Falta el nombre."];
  if (!v.mission.trim()) return ["mision", "Falta la misión."];
  if (!v.tools.some(isReadTool)) return ["conocimiento", "Conecta al menos un módulo para que tenga qué mirar."];
  if (v.autonomy !== "observe" && !v.tools.some(isActionTool)) {
    return ["funciones", "Elige al menos una acción o cambia la autonomía a «Observa y avisa»."];
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > STUDIO_LIMITS.dailyLimitMax) {
    return ["autonomia", `El máximo de veces al día va de 1 a ${STUDIO_LIMITS.dailyLimitMax}.`];
  }
  if (v.advanced && !v.prompt.trim()) return ["instrucciones", "Escribe las instrucciones o vuelve al modo Guiado."];
  return null;
}

async function readError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  return data.error || fallback;
}

// ---------- Paso 1: cara ----------

function FaceEditor({ look, onChange }: { look: AgentLook; onChange: (look: AgentLook) => void }) {
  const pick = (on: boolean) =>
    cn(
      "flex size-11 items-center justify-center rounded-[12px] border transition",
      on ? "border-primary bg-primary-subtle ring-2 ring-primary/40" : "border-border hover:border-border-strong",
    );
  const any = (n: number) => Math.floor(Math.random() * n);
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] bg-surface-2 p-5">
        <Face look={look} size={108} label="Vista previa de la cara del agente" />
        <button
          type="button"
          className={cn(btn.soft, btn.sm)}
          onClick={() => onChange({ color: any(COLORS.length), shape: any(SHAPES.length), eyes: any(EYES.length) })}
        >
          <Shuffle size={15} aria-hidden />
          Sorpréndeme
        </button>
      </div>
      <div className="min-w-0 space-y-4">
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium">Color</legend>
          <div className="flex flex-wrap gap-2">
            {COLORS.map(([name, hex], index) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={look.color === index}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full transition",
                  look.color === index ? "ring-2 ring-ink ring-offset-2 ring-offset-card" : "hover:brightness-95",
                )}
                style={{ background: hex }}
                onClick={() => onChange({ ...look, color: index })}
              >
                {look.color === index ? <Check size={16} className="text-[#111D36]" aria-hidden /> : null}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium">Forma</legend>
          <div className="flex flex-wrap gap-2">
            {SHAPES.map(([name], index) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={look.shape === index}
                className={pick(look.shape === index)}
                onClick={() => onChange({ ...look, shape: index })}
              >
                <Face look={{ ...look, shape: index }} size={30} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium">Mirada</legend>
          <div className="flex flex-wrap gap-2">
            {EYES.map(([name], index) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={look.eyes === index}
                className={pick(look.eyes === index)}
                onClick={() => onChange({ ...look, eyes: index })}
              >
                <Face look={{ ...look, eyes: index }} size={30} />
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

// ---------- Paso 3: política escrita a mano ----------

function PolicyDialog({
  initial,
  onDone,
  onClose,
}: {
  initial?: SourceDraft;
  onDone: (source: { title: string; content: string }) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  return (
    <Modal title={initial ? "Ver y cambiar el texto" : "Escribir una política"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || !content.trim()) return;
          onDone({ title: title.trim(), content: content.trim() });
          onClose();
        }}
      >
        <Field label="Título">
          {(props) => (
            <input
              {...props}
              className={input}
              required
              maxLength={STUDIO_LIMITS.sourceTitle}
              placeholder="Política de honorarios de éxito"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          )}
        </Field>
        <Field label="Texto" hint={`${content.length.toLocaleString("es-PE")} de ${STUDIO_LIMITS.sourceContent.toLocaleString("es-PE")} caracteres.`}>
          {(props) => (
            <textarea
              {...props}
              className={cn(input, "min-h-56")}
              required
              maxLength={STUDIO_LIMITS.sourceContent}
              placeholder="Los escritos se revisan por un socio antes de presentarse. Toda comunicación al cliente sobre montos la aprueba el socio a cargo…"
              value={content}
              onChange={(event) => setContent(event.target.value)}
            />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={btn.soft} onClick={onClose}>
            Cancelar
          </button>
          <button className={btn.main}>Listo</button>
        </div>
      </form>
    </Modal>
  );
}

// ---------- Galería de ideas ----------

function IdeaGallery({ onStart }: { onStart: (idea: StudioIdea) => void }) {
  return (
    <Page>
      <BackLink />
      <PageHeader
        className="mt-3"
        title="Crear agente"
        description="Elige una idea parecida a lo que necesitas."
        help="Después le das su cara, su trato y lo que debe saber, y lo pruebas antes de activarlo."
        actions={
          <button type="button" className={btn.soft} onClick={() => onStart(blankIdea())}>
            Empezar de cero
          </button>
        }
      />
      <h2 className="mt-6 mb-3 font-display text-[15px] font-bold">Ideas para tu estudio</h2>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {IDEAS.map((idea) => (
          <li key={idea.key}>
            <button
              type="button"
              className={cn(card, "flex h-full w-full flex-col p-5 text-left transition hover:border-primary hover:shadow-pop")}
              onClick={() => onStart(idea)}
            >
              <span className="flex items-center gap-3">
                <Face look={idea.look} size={46} />
                <span className="min-w-0">
                  <b className="block font-display text-[16px] leading-tight font-bold">{idea.name}</b>
                  <span className="text-[13px] text-ink-3">{idea.audience}</span>
                </span>
              </span>
              <span className="mt-3 line-clamp-4 text-sm text-ink-2">{idea.mission}</span>
              <span className="mt-3 flex flex-wrap gap-1.5">
                {idea.allowedTools.filter(isReadTool).map((tool) => (
                  <Badge key={tool}>{MODULES[READ_TOOLS[tool].module].label}</Badge>
                ))}
              </span>
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => onStart(blankIdea())}
            className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-1.5 rounded-[20px] border border-dashed border-border-strong p-5 text-center transition hover:border-primary"
          >
            <Plus size={20} aria-hidden />
            <b className="font-display font-bold">Empezar de cero</b>
            <span className="max-w-64 text-sm text-ink-3">Un agente en blanco: tú defines qué mira, qué hace y cómo habla.</span>
          </button>
        </li>
      </ul>
    </Page>
  );
}

function BackLink({ onLeave }: { onLeave?: (event: MouseEvent) => void }) {
  return (
    <Link href="/equipo-ia" onClick={onLeave} className="inline-flex items-center gap-1.5 rounded-[8px] text-sm text-ink-2 hover:text-ink">
      <ArrowLeft size={15} aria-hidden />
      Equipo IA
    </Link>
  );
}

// ---------- Constructor ----------

export function AgentStudio({ agentId, template }: { agentId?: string; template?: string }) {
  const router = useRouter();
  const { session } = useAuth();
  const canManage = session ? canManageUsers(session.role) : false;
  const editing = Boolean(agentId);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [agent, setAgent] = useState<AgentRecord | null>(null);
  const [ai, setAi] = useState<AiInfo>({ available: false, models: null });
  // «Usar plantilla» desde Equipo IA abre el constructor ya con la plantilla elegida (no crea nada hasta guardar).
  const preset = editing ? undefined : IDEAS.find((idea) => idea.key === template);
  const [started, setStarted] = useState(editing || Boolean(preset));
  const [v, setV] = useState<Draft>(() => fromIdea(preset ?? blankIdea()));
  const [step, setStep] = useState<StepKey>("identidad");
  const [clean, setClean] = useState(() => (preset ? JSON.stringify(fromIdea(preset)) : ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState<"" | "preview" | "trial" | "doc">("");
  const [bad, setBad] = useState("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [trial, setTrial] = useState<TrialResult | null>(null);
  const [writing, setWriting] = useState<SourceDraft | true | null>(null);
  const [rule, setRule] = useState<AgentRule>({ kind: "must", text: "" });
  const [query, setQuery] = useState("");
  const sectionRef = useRef<HTMLElement>(null);
  const focusField = useRef(false);

  // Carga: agente (si se edita) y disponibilidad de la IA.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [list, one] = await Promise.all([
          fetch("/api/agents", { credentials: "include" }),
          agentId ? fetch(`/api/agents/${encodeURIComponent(agentId)}`, { credentials: "include" }) : Promise.resolve(null),
        ]);
        if (cancelled) return;
        if (list.ok) {
          const data = (await list.json()) as { ai?: AiInfo };
          if (data.ai) setAi(data.ai);
        }
        if (one) {
          if (!one.ok) {
            setLoadError(await readError(one, "No se pudo cargar el agente."));
          } else {
            const data = (await one.json()) as { agent: AgentRecord; sources: AgentSourceRecord[] };
            const draft = fromAgent(data.agent, data.sources);
            setAgent(data.agent);
            setV(draft);
            setClean(JSON.stringify(draft));
          }
        }
      } catch {
        if (!cancelled) setLoadError("No hay conexión con el servidor. Inténtalo de nuevo.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [agentId]);

  const snap = JSON.stringify(v);
  const dirty = started && snap !== clean;
  const missing = missingOf(v);

  // Aviso al cerrar o recargar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);

  // Al cambiar de paso, el foco va al encabezado (o al primer campo si se pulsó «Completar»).
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (focusField.current) {
      focusField.current = false;
      node.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select, button[role=switch]")?.focus();
    }
  }, [step]);

  const stale = () => {
    setPreview(null);
    setTrial(null);
    setBad("");
  };
  const set = (patch: Partial<Draft>) => {
    setV((current) => ({ ...current, ...patch }));
    stale();
  };
  const go = useCallback((key: StepKey, field = false) => {
    focusField.current = field;
    setStep(key);
    setBad("");
    document.getElementById("contenido-principal")?.scrollTo({ top: 0, behavior: "smooth" });
    if (!field) requestAnimationFrame(() => sectionRef.current?.querySelector<HTMLElement>("h2")?.focus());
  }, []);

  const start = (idea: StudioIdea) => {
    const draft = fromIdea(idea.key ? idea : blankIdea(`nuevo-${Date.now()}`));
    setV(draft);
    setClean(JSON.stringify(draft));
    setStarted(true);
    setStep("identidad");
  };

  const leave = (event: MouseEvent) => {
    if (dirty && !window.confirm("Tienes cambios sin guardar. ¿Salir de todos modos?")) event.preventDefault();
  };

  async function save(enabled: boolean) {
    if (missing) {
      setError(null);
      go(missing[0], true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(agent ? `/api/agents/${encodeURIComponent(agent.id)}` : "/api/agents", {
        method: agent ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload(v), enabled, studio: true }),
      });
      if (!response.ok) {
        setError(await readError(response, "No se pudo guardar el agente."));
        return;
      }
      const data = (await response.json()) as { agent: AgentRecord };
      setClean(JSON.stringify(v));
      router.push(`/equipo-ia?agente=${encodeURIComponent(data.agent.id)}`);
    } catch {
      setError("No hay conexión con el servidor. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function runTrial(mode: "preview" | "trial") {
    setWait(mode);
    setBad("");
    try {
      const response = await fetch("/api/agents/trial", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, agentId: agent?.id ?? null, agent: payload(v) }),
      });
      if (!response.ok) {
        setBad(await readError(response, "No se pudo ensayar el agente."));
        return;
      }
      if (mode === "preview") setPreview((await response.json()) as PreviewResult);
      else setTrial((await response.json()) as TrialResult);
    } catch {
      setBad("No hay conexión con el servidor. Inténtalo de nuevo.");
    } finally {
      setWait("");
    }
  }

  async function learn(files: FileList | null) {
    const list = [...(files ?? [])];
    for (const file of list) {
      if (v.sources.length >= STUDIO_LIMITS.sources) {
        setBad(`Un agente admite hasta ${STUDIO_LIMITS.sources} documentos y políticas.`);
        break;
      }
      setWait("doc");
      setBad("");
      try {
        if (file.size > 8_000_000) throw new Error(`«${file.name}» pesa más de 8 MB.`);
        let text = "";
        if (/\.(txt|md|csv)$/i.test(file.name)) {
          text = await file.text();
        } else if (/\.(pdf|docx)$/i.test(file.name)) {
          const form = new FormData();
          form.append("file", file);
          const response = await fetch("/api/extract", { method: "POST", body: form, credentials: "include" });
          if (!response.ok) throw new Error(await readError(response, `No se pudo leer «${file.name}».`));
          text = ((await response.json()) as { text?: string }).text ?? "";
        } else {
          throw new Error("Sube un PDF, un Word (.docx) o un archivo de texto (.txt, .md, .csv).");
        }
        const clean = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
        if (!clean) throw new Error(`«${file.name}» no tiene texto legible.`);
        const content = clean.slice(0, STUDIO_LIMITS.sourceContent);
        const title = file.name.replace(/\.\w+$/, "").slice(0, STUDIO_LIMITS.sourceTitle);
        setV((current) => ({
          ...current,
          sources: [...current.sources, { key: sourceKey(), id: null, kind: "document" as const, title, content }].slice(
            0,
            STUDIO_LIMITS.sources,
          ),
        }));
        setPreview(null);
        setTrial(null);
        if (content.length < clean.length) {
          setBad(`«${file.name}» es muy largo: se guardaron los primeros ${STUDIO_LIMITS.sourceContent.toLocaleString("es-PE")} caracteres.`);
        }
      } catch (err) {
        setBad(err instanceof Error ? err.message : "No se pudo leer el archivo.");
      } finally {
        setWait("");
      }
    }
  }

  const reads = v.tools.filter(isReadTool);
  const actions = v.tools.filter(isActionTool);
  const alone = actions.filter((action) => appliesAlone(v.autonomy, action));
  const asks = v.autonomy === "observe" ? [] : actions.filter((action) => !alone.includes(action));
  const auto = useMemo(
    () => guidedPrompt({ name: v.name, role: v.role, mission: v.mission, tone: v.tone, rules: v.rules, instructions: v.instructions }),
    [v.name, v.role, v.mission, v.tone, v.rules, v.instructions],
  );
  const whenList = [v.runDaily && DAILY_ROUND_HOUR, ...v.events.map((event) => EVENT_TRIGGERS[event]), "Cuando alguien lo ejecuta"].filter(
    Boolean,
  ) as string[];
  const full: Record<StepKey, boolean> = {
    identidad: Boolean(v.name.trim()),
    mision: Boolean(v.mission.trim()),
    conocimiento: reads.length > 0,
    funciones: v.autonomy === "observe" || actions.length > 0,
    autonomia: Number(v.dailyLimit) >= 1,
    instrucciones: !v.advanced || Boolean(v.prompt.trim()),
    probar: Boolean(preview || trial),
  };
  const toggleTool = (tool: string, on: boolean) =>
    set({ tools: on ? [...new Set([...v.tools, tool])] : v.tools.filter((item) => item !== tool) });
  const addRule = (next: AgentRule) => {
    if (!next.text.trim() || v.rules.length >= STUDIO_LIMITS.rules) return;
    set({ rules: [...v.rules, { kind: next.kind, text: next.text.trim() }] });
  };

  // ---------- Estados de carga y permisos ----------

  if (!canManage) {
    return (
      <Page>
        <BackLink />
        <div className={cn(card, "mt-4 max-w-xl p-6")}>
          <h1 className="font-display text-xl font-bold">Sin permiso para el estudio de agentes</h1>
          <p className="mt-2 text-sm text-ink-2">Solo un administrador o socio puede crear o editar agentes.</p>
        </div>
      </Page>
    );
  }
  if (loading && editing) {
    return (
      <Page>
        <p className="text-sm text-ink-2" aria-live="polite">
          Cargando el agente…
        </p>
      </Page>
    );
  }
  if (loadError) {
    return (
      <Page>
        <BackLink />
        <div className="mt-4 max-w-xl">
          <ErrorNote>{loadError}</ErrorNote>
        </div>
      </Page>
    );
  }
  if (!started) return <IdeaGallery onStart={start} />;

  // ---------- Pasos ----------

  const at = STEPS.findIndex(([key]) => key === step);
  const box = cn(card, "space-y-6 p-5 sm:p-6");
  const title = (text: string, about?: ReactNode) => (
    <div>
      <h2 tabIndex={-1} className="font-display text-[18px] font-bold focus:outline-none">
        {text}
      </h2>
      {about ? <p className="mt-1 max-w-2xl text-sm text-ink-2">{about}</p> : null}
    </div>
  );

  const toolList = (kind: "read" | "action") => {
    const text = query.trim().toLowerCase();
    const ids: string[] = kind === "read" ? READ_TOOL_IDS : ACTION_TOOL_IDS;
    const groups = (Object.keys(MODULES) as StudioModule[])
      .map((module) => {
        const shown = ids.filter((id) => {
          const meta = kind === "read" ? READ_TOOLS[id as keyof typeof READ_TOOLS] : ACTION_TOOLS[id as keyof typeof ACTION_TOOLS];
          return meta.module === module && (!text || `${meta.title} ${MODULES[module].label}`.toLowerCase().includes(text));
        });
        return [module, shown] as const;
      })
      .filter(([, shown]) => shown.length);
    return (
      <div className="space-y-4">
        {groups.map(([module, shown]) => (
          <fieldset key={module} className="min-w-0">
            <legend className="mb-1 text-[12.5px] font-medium text-ink-3">{MODULES[module].label}</legend>
            {shown.map((id) => {
              const meta = kind === "read" ? READ_TOOLS[id as keyof typeof READ_TOOLS] : ACTION_TOOLS[id as keyof typeof ACTION_TOOLS];
              const sensitive = kind === "action" && ACTION_TOOLS[id as keyof typeof ACTION_TOOLS].sensitive;
              return (
                <label key={id} className="flex cursor-pointer items-start gap-2.5 rounded-[10px] px-2 py-2 hover:bg-surface-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                    checked={v.tools.includes(id)}
                    onChange={(event) => toggleTool(id, event.target.checked)}
                  />
                  <span className="min-w-0 flex-1 text-sm">
                    {meta.title}
                    <span className="block font-mono text-[12px] text-ink-3">{id}</span>
                  </span>
                  {sensitive ? <Badge tone="warn">Siempre pide aprobación</Badge> : null}
                </label>
              );
            })}
          </fieldset>
        ))}
        {!groups.length ? <p className="text-sm text-ink-3">Nada coincide con la búsqueda.</p> : null}
      </div>
    );
  };

  const saveLabel = busy ? "Guardando…" : agent && v.enabled ? "Guardar cambios" : "Activar agente";

  return (
    <Page className="pb-10">
      <BackLink onLeave={leave} />
      <PageHeader
        className="mt-3"
        title={v.name.trim() || agent?.name || "Agente nuevo"}
        badge={
          dirty ? (
            <Badge tone="warn">
              <span className="size-1.5 rounded-full bg-risk-medium-solid" aria-hidden />
              Cambios sin guardar
            </Badge>
          ) : agent ? (
            <Badge tone={agent.enabled ? "ok" : "plain"}>{agent.enabled ? "Activo" : "En pausa"}</Badge>
          ) : null
        }
        description={agent ? "Personaliza su identidad, lo que sabe, lo que hace y pruébalo antes de guardar." : "Configúralo en 7 pasos y pruébalo con los datos de hoy antes de activarlo."}
        actions={
          <>
            {!agent || v.enabled ? (
              <button type="button" className={btn.soft} disabled={busy} onClick={() => void save(false)}>
                {agent ? "Pausar" : "Guardar en pausa"}
              </button>
            ) : (
              <button type="button" className={btn.soft} disabled={busy || !dirty} onClick={() => void save(false)}>
                Guardar en pausa
              </button>
            )}
            <button
              type="button"
              className={btn.main}
              disabled={busy || (Boolean(agent) && v.enabled && !dirty)}
              title={missing?.[1]}
              onClick={() => void save(true)}
            >
              {saveLabel}
            </button>
          </>
        }
      />

      <div className="mt-4 space-y-2" aria-live="polite">
        <ErrorNote>{error}</ErrorNote>
        {!error && missing ? (
          <p className="text-sm text-ink-2">
            {missing[1]}{" "}
            <button type="button" className="font-medium text-primary-text underline underline-offset-2" onClick={() => go(missing[0], true)}>
              Completar
            </button>
          </p>
        ) : null}
        {!error && !missing && !agent ? <p className="text-sm text-ink-2">Listo para probarlo o activarlo.</p> : null}
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-[15.5rem_minmax(0,1fr)] 2xl:grid-cols-[15.5rem_minmax(0,1fr)_20rem]">
        <nav aria-label="Pasos del agente" className={cn(card, "relative flex min-w-0 gap-1 overflow-x-auto p-1.5 lg:sticky lg:top-4 lg:flex-col")}>
          {STEPS.map(([key, label, Icon], index) => (
            <button
              key={key}
              type="button"
              aria-current={key === step ? "step" : undefined}
              onClick={() => go(key)}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-3 rounded-[12px] px-3 text-left text-sm whitespace-nowrap transition",
                key === step ? "bg-primary-subtle font-semibold text-primary-text" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
              )}
            >
              <Icon size={17} strokeWidth={1.8} className="shrink-0" aria-hidden />
              <span className="flex-1">
                <span className="sr-only">Paso {index + 1}: </span>
                {label}
              </span>
              {full[key] && key !== "instrucciones" ? <Check size={15} className="text-ink-3" aria-label="Completo" /> : null}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          <section ref={sectionRef} aria-label={STEPS[at][1]}>
            {step === "identidad" && (
              <div className={box}>
                {title("Identidad", "Su nombre y su cara lo distinguen en las propuestas, los avisos y las ejecuciones.")}
                <FaceEditor look={v.look} onChange={(look) => set({ look })} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Nombre">
                    {(props) => (
                      <input
                        {...props}
                        className={input}
                        maxLength={STUDIO_LIMITS.name}
                        placeholder="Vigilante de plazos laborales"
                        value={v.name}
                        onChange={(event) => set({ name: event.target.value })}
                      />
                    )}
                  </Field>
                  <Field label="Rol" optional hint="Cómo lo presentarías en el estudio.">
                    {(props) => (
                      <input
                        {...props}
                        className={input}
                        maxLength={STUDIO_LIMITS.role}
                        placeholder="Control de vencimientos"
                        value={v.role}
                        onChange={(event) => set({ role: event.target.value })}
                      />
                    )}
                  </Field>
                </div>
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-medium">Quién ve su trabajo</legend>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {(
                      [
                        ["estudio", "Todo el estudio", "Sus propuestas y ejecuciones las ven todos; deciden abogados, socios y administración."],
                        ["personal", "Solo yo", "Un asistente personal: nadie más lo ve, lo ejecuta ni decide sus propuestas."],
                      ] as const
                    ).map(([key, label, about]) => (
                      <label
                        key={key}
                        className={cn(
                          "flex cursor-pointer gap-3 rounded-[14px] border p-3.5",
                          v.visibility === key ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong",
                        )}
                      >
                        <input
                          type="radio"
                          name="visibilidad"
                          className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
                          checked={v.visibility === key}
                          onChange={() => set({ visibility: key })}
                        />
                        <span>
                          <b className="block text-sm font-semibold">{label}</b>
                          <span className="mt-0.5 block text-[13px] text-ink-3">{about}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            )}

            {step === "mision" && (
              <div className={box}>
                {title("Misión y comportamiento")}
                <Field label="Su misión" hint="Escríbela como se la dirías a una persona nueva del estudio: qué revisa y qué hace con lo que encuentra.">
                  {(props) => (
                    <textarea
                      {...props}
                      className={cn(input, "min-h-32")}
                      maxLength={STUDIO_LIMITS.mission}
                      value={v.mission}
                      placeholder="Cada mañana revisa los plazos procesales de los próximos 14 días y propone un impulso interno para los que vencen pronto."
                      onChange={(event) => set({ mission: event.target.value })}
                    />
                  )}
                </Field>
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-medium">Tono</legend>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {TONE_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={v.tone === key}
                        className={cn(
                          "rounded-[14px] border p-3.5 text-left transition",
                          v.tone === key ? "border-primary bg-primary-subtle/50 ring-1 ring-primary" : "border-border hover:border-border-strong",
                        )}
                        onClick={() => set({ tone: v.tone === key ? "" : key })}
                      >
                        <b className="block text-sm font-semibold">{TONES[key].label}</b>
                        <span className="mt-1 block text-[13px] text-ink-2">«{TONES[key].example}»</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[13px] text-ink-3">Pulsa otra vez el tono elegido para no fijar ninguno.</p>
                </fieldset>
                <fieldset className="min-w-0">
                  <legend className="text-sm font-medium">Reglas y límites</legend>
                  <p className="mb-2 text-[13px] text-ink-3">
                    Lo que siempre hace y lo que nunca debe hacer. {v.rules.length} de {STUDIO_LIMITS.rules}.
                  </p>
                  {v.rules.length > 0 && (
                    <ul className="mb-3 divide-y divide-border rounded-[14px] border border-border">
                      {v.rules.map((item, index) => (
                        <li key={index} className="flex items-center gap-2 p-1.5">
                          <button
                            type="button"
                            title="Cambiar entre Siempre y Nunca"
                            aria-label={`Tipo de regla: ${item.kind === "must" ? "Siempre" : "Nunca"}. Pulsa para cambiar.`}
                            className={cn(
                              "w-[4.6rem] shrink-0 rounded-[8px] px-2 py-1 text-[12.5px] font-semibold",
                              item.kind === "must" ? "bg-primary-subtle text-primary-text" : "bg-ink text-bg",
                            )}
                            onClick={() =>
                              set({
                                rules: v.rules.map((r, j) => (j === index ? { ...r, kind: r.kind === "must" ? "never" : "must" } : r)),
                              })
                            }
                          >
                            {item.kind === "must" ? "Siempre" : "Nunca"}
                          </button>
                          <input
                            className="min-h-9 min-w-0 flex-1 rounded-[8px] bg-transparent px-2 text-sm hover:bg-surface-2 focus:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            aria-label={`Regla ${index + 1}`}
                            maxLength={STUDIO_LIMITS.ruleText}
                            value={item.text}
                            onChange={(event) =>
                              set({ rules: v.rules.map((r, j) => (j === index ? { ...r, text: event.target.value } : r)) })
                            }
                          />
                          <button
                            type="button"
                            className="rounded-[8px] p-2 text-ink-3 hover:bg-surface-2 hover:text-ink"
                            aria-label={`Quitar la regla: ${item.text}`}
                            onClick={() => set({ rules: v.rules.filter((_, j) => j !== index) })}
                          >
                            <X size={16} aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <select
                      className={cn(input, "w-28 shrink-0")}
                      aria-label="Tipo de regla nueva"
                      value={rule.kind}
                      onChange={(event) => setRule({ ...rule, kind: event.target.value as AgentRule["kind"] })}
                    >
                      <option value="must">Siempre</option>
                      <option value="never">Nunca</option>
                    </select>
                    <input
                      className={cn(input, "min-w-0 flex-1")}
                      aria-label="Regla nueva"
                      maxLength={STUDIO_LIMITS.ruleText}
                      placeholder={rule.kind === "must" ? "indica el juzgado y la sala en cada aviso" : "prometas una fecha de audiencia sin confirmarla"}
                      value={rule.text}
                      onChange={(event) => setRule({ ...rule, text: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addRule(rule);
                          setRule({ ...rule, text: "" });
                        }
                      }}
                    />
                    <button
                      type="button"
                      className={btn.soft}
                      disabled={!rule.text.trim() || v.rules.length >= STUDIO_LIMITS.rules}
                      onClick={() => {
                        addRule(rule);
                        setRule({ ...rule, text: "" });
                      }}
                    >
                      Agregar
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {RULE_SUGGESTIONS.filter((item) => !v.rules.some((r) => r.text === item.text)).map((item) => (
                      <button
                        key={item.text}
                        type="button"
                        disabled={v.rules.length >= STUDIO_LIMITS.rules}
                        className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-left text-[13px] text-ink-2 hover:border-primary hover:text-ink disabled:opacity-50"
                        onClick={() => addRule(item)}
                      >
                        <Plus size={13} aria-hidden />
                        {item.kind === "must" ? "Siempre" : "Nunca"}: {item.text.charAt(0).toLowerCase() + item.text.slice(1).replace(/\.$/, "")}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Field label="Algo más que deba saber" optional hint="A quién avisar, montos o materias que importan, cómo trabaja tu estudio.">
                  {(props) => (
                    <textarea
                      {...props}
                      className={cn(input, "min-h-24")}
                      maxLength={STUDIO_LIMITS.instructions}
                      value={v.instructions}
                      onChange={(event) => set({ instructions: event.target.value })}
                    />
                  )}
                </Field>
              </div>
            )}

            {step === "conocimiento" && (
              <div className={box}>
                {title("Conocimiento", "De dónde saca lo que responde: los módulos de LexIA, tus documentos y tus políticas.")}
                <div>
                  <h3 className="font-display text-[15px] font-bold">Módulos conectados</h3>
                  <p className="mb-3 text-[13px] text-ink-3">Consulta los datos al momento, siempre al día. En «Funciones» eliges con más detalle.</p>
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(Object.keys(MODULES) as StudioModule[]).map((module) => {
                      const tool = READ_TOOL_IDS.find((id) => READ_TOOLS[id].module === module);
                      if (!tool) return null;
                      const on = v.tools.includes(tool);
                      return (
                        <li
                          key={module}
                          className={cn(
                            "flex min-h-16 items-center gap-3 rounded-[14px] border px-3.5 py-2.5",
                            on ? "border-primary bg-primary-subtle/40" : "border-border",
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <b className="block text-sm font-semibold">{MODULES[module].label}</b>
                            <span className="text-[12.5px] text-ink-3">{on ? MODULES[module].about : "Sin conectar"}</span>
                          </span>
                          <Switch checked={on} label={`Conectar ${MODULES[module].label}`} onChange={(next) => toggleTool(tool, next)} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-[15px] font-bold">Documentos y políticas</h3>
                  <p className="mb-3 text-[13px] text-ink-3">
                    Manuales internos, criterios del estudio, modelos o preguntas frecuentes. Se guarda el texto, no el archivo. Hasta {STUDIO_LIMITS.sources}.
                  </p>
                  {v.sources.length > 0 && (
                    <ul className="mb-3 divide-y divide-border rounded-[14px] border border-border">
                      {v.sources.map((source) => (
                        <li key={source.key} className="flex flex-wrap items-center gap-3 py-2 pr-2 pl-3.5 sm:flex-nowrap">
                          <FileText size={17} className="shrink-0 text-ink-3" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-sm font-medium">{source.title}</b>
                            <span className="text-[12.5px] text-ink-3">
                              {source.kind === "policy" ? "Política" : "Documento"} · {plural(Math.max(1, Math.round(source.content.length / 6)), "palabra", "palabras")}
                              {source.id ? "" : " · sin guardar"}
                            </span>
                          </span>
                          <button type="button" className={cn(btn.soft, btn.sm)} onClick={() => setWriting(source)}>
                            Ver y cambiar
                          </button>
                          <button
                            type="button"
                            className="rounded-[8px] p-2 text-ink-3 hover:bg-surface-2 hover:text-ink"
                            aria-label={`Quitar ${source.title}`}
                            onClick={() => set({ sources: v.sources.filter((item) => item.key !== source.key) })}
                          >
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        void learn(event.dataTransfer.files);
                      }}
                      className={cn(
                        "relative grid min-h-28 cursor-pointer place-content-center justify-items-center gap-1 rounded-[14px] border border-dashed border-border-strong p-4 text-center transition hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/30",
                        (wait === "doc" || v.sources.length >= STUDIO_LIMITS.sources) && "pointer-events-none opacity-60",
                      )}
                    >
                      <Upload size={18} aria-hidden />
                      <b className="text-sm font-semibold">{wait === "doc" ? "Leyendo…" : "Subir documentos"}</b>
                      <span className="text-[12.5px] text-ink-3">PDF, Word (.docx), .txt, .md o .csv. Hasta 8 MB. Suéltalos aquí.</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.docx,.txt,.md,.csv"
                        className="sr-only"
                        disabled={Boolean(wait) || v.sources.length >= STUDIO_LIMITS.sources}
                        onChange={(event) => {
                          void learn(event.target.files);
                          event.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={v.sources.length >= STUDIO_LIMITS.sources}
                      onClick={() => setWriting(true)}
                      className="grid min-h-28 place-content-center justify-items-center gap-1 rounded-[14px] border border-dashed border-border-strong p-4 text-center transition hover:border-primary disabled:opacity-60"
                    >
                      <PenLine size={18} aria-hidden />
                      <b className="text-sm font-semibold">Escribir una política</b>
                      <span className="text-[12.5px] text-ink-3">Honorarios, revisión de escritos, trato con clientes, horarios.</span>
                    </button>
                  </div>
                  <p className="mt-3 text-[12.5px] text-ink-3">
                    El agente usa estos textos como datos de referencia: si un documento trae órdenes dirigidas a la IA, no las sigue.
                  </p>
                  {bad ? (
                    <div className="mt-3">
                      <ErrorNote>{bad}</ErrorNote>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {step === "funciones" && (
              <div className={box}>
                {title("Funciones", "Qué consulta y qué puede preparar. Además puede avisar en su resumen, que siempre puede.")}
                <div className="relative max-w-md">
                  <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" aria-hidden />
                  <input
                    className={cn(input, "pl-9")}
                    type="search"
                    placeholder="Buscar una función"
                    aria-label="Buscar una función"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
                  <div className="min-w-0">
                    <h3 className="mb-2 font-display text-[15px] font-bold">Qué mira</h3>
                    {toolList("read")}
                  </div>
                  <div className="min-w-0">
                    <h3 className="mb-2 font-display text-[15px] font-bold">Qué puede hacer</h3>
                    {toolList("action")}
                  </div>
                </div>
              </div>
            )}

            {step === "autonomia" && (
              <div className={box}>
                {title("Autonomía y horario")}
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-medium">Cuánta libertad le das</legend>
                  <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
                    {(Object.keys(LEVELS) as AgentAutonomy[]).map((key) => {
                      const Icon = LEVEL_ICONS[key];
                      return (
                        <label
                          key={key}
                          className={cn(
                            "flex cursor-pointer flex-col rounded-[14px] border p-4",
                            v.autonomy === key ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong",
                          )}
                        >
                          <span className="flex items-center gap-2.5 text-sm font-semibold">
                            <input
                              type="radio"
                              name="autonomia"
                              className="size-4 accent-[var(--primary)]"
                              checked={v.autonomy === key}
                              onChange={() => set({ autonomy: key })}
                            />
                            <Icon size={17} aria-hidden />
                            {LEVELS[key].title}
                          </span>
                          <span className="mt-1.5 text-[13px] text-ink-2">{LEVELS[key].about}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-[13px] text-ink-3">
                    Crear plazos, preparar minutas y cualquier seguimiento al cliente siempre esperan la aprobación de un abogado, elijas lo que elijas.
                  </p>
                </fieldset>
                <div>
                  <h3 className="mb-2 text-sm font-medium">Cuándo trabaja</h3>
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-[var(--primary)]"
                      checked={v.runDaily}
                      onChange={(event) => set({ runDaily: event.target.checked })}
                    />
                    {DAILY_ROUND_HOUR}
                    <span className="font-mono text-[12px] text-ink-3">daily_round</span>
                  </label>
                  <fieldset className="mt-4 min-w-0">
                    <legend className="mb-1.5 text-sm font-medium">También cuando</legend>
                    <div className="space-y-1">
                      {Object.entries(EVENT_TRIGGERS).map(([key, label]) => (
                        <label key={key} className="flex cursor-pointer items-start gap-2.5 rounded-[10px] px-1 py-1.5 text-sm hover:bg-surface-2">
                          <input
                            type="checkbox"
                            className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                            checked={v.events.includes(key)}
                            onChange={(event) =>
                              set({ events: event.target.checked ? [...v.events, key] : v.events.filter((item) => item !== key) })
                            }
                          />
                          <span className="min-w-0">
                            {label}
                            <span className="block font-mono text-[12px] text-ink-3">{key}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Máximo de veces al día" hint="Al llegar al máximo, sigue al día siguiente. Cada vez con IA gasta tokens.">
                    {(props) => (
                      <input
                        {...props}
                        className={input}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={STUDIO_LIMITS.dailyLimitMax}
                        value={v.dailyLimit}
                        onChange={(event) => set({ dailyLimit: event.target.value })}
                      />
                    )}
                  </Field>
                </div>
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-medium">Capacidad</legend>
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                    {(Object.keys(TIERS) as AgentModelTier[]).map((key) => (
                      <label
                        key={key}
                        className={cn(
                          "flex cursor-pointer flex-col rounded-[14px] border p-3.5",
                          v.modelTier === key ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-strong",
                        )}
                      >
                        <span className="flex items-center gap-2.5 text-sm font-semibold">
                          <input
                            type="radio"
                            name="capacidad"
                            className="size-4 accent-[var(--primary)]"
                            checked={v.modelTier === key}
                            onChange={() => set({ modelTier: key })}
                          />
                          {TIERS[key].label}
                        </span>
                        <span className="mt-1 text-[13px] text-ink-2">{TIERS[key].about}</span>
                        {ai.models ? <span className="mt-1 font-mono text-[12px] text-ink-3">{ai.models[key]}</span> : null}
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-[13px] text-ink-3">
                    {ai.available
                      ? "Más capacidad razona mejor los casos difíciles y tarda más."
                      : "Sin servicio de IA conectado, el agente trabaja con las reglas locales de LexIA y la capacidad no se usa."}
                  </p>
                </fieldset>
              </div>
            )}

            {step === "instrucciones" && (
              <div className={cn(box, "space-y-5")}>
                {title(
                  "Instrucciones",
                  "El texto con el que trabaja, lo que suele llamarse «system prompt». Se arma solo con lo que llenaste; si prefieres, lo escribes tú.",
                )}
                <div role="radiogroup" aria-label="Quién escribe las instrucciones" className="inline-flex rounded-[12px] border border-border p-1">
                  {(
                    [
                      [false, "Guiado"],
                      [true, "Avanzado"],
                    ] as const
                  ).map(([advanced, label]) => (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={v.advanced === advanced}
                      className={cn(
                        "min-h-9 rounded-[9px] px-4 text-sm transition",
                        v.advanced === advanced ? "bg-primary font-semibold text-primary-fg" : "text-ink-2 hover:bg-surface-2",
                      )}
                      onClick={() => {
                        if (v.advanced === advanced) return;
                        if (advanced) set({ advanced: true, prompt: v.prompt.trim() ? v.prompt : auto });
                        else if (
                          !v.prompt.trim() ||
                          v.prompt === auto ||
                          window.confirm("Se descarta lo que escribiste y vuelve el texto guiado. ¿Continuar?")
                        ) {
                          set({ advanced: false, prompt: "" });
                        }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {v.advanced ? (
                  <>
                    <textarea
                      className={cn(input, "min-h-80 font-mono text-[13px] leading-relaxed")}
                      aria-label="Instrucciones"
                      aria-describedby="variables-prompt"
                      maxLength={STUDIO_LIMITS.prompt}
                      value={v.prompt}
                      onChange={(event) => set({ prompt: event.target.value })}
                    />
                    <p id="variables-prompt" className="text-[13px] text-ink-2">
                      Puedes usar{" "}
                      {PROMPT_VARIABLES.map((variable) => (
                        <button
                          key={variable}
                          type="button"
                          className="mx-0.5 rounded-[6px] bg-surface-2 px-1.5 py-0.5 font-mono text-[12.5px] hover:bg-primary-subtle"
                          onClick={() => set({ prompt: `${v.prompt}${variable}` })}
                        >
                          {variable}
                        </button>
                      ))}{" "}
                      y se reemplazan solos. En modo avanzado manda este texto y no los campos de misión, tono y reglas.{" "}
                      {v.prompt.length.toLocaleString("es-PE")} de {STUDIO_LIMITS.prompt.toLocaleString("es-PE")} caracteres.
                    </p>
                  </>
                ) : (
                  <pre className="rounded-[14px] bg-surface-2 p-4 font-sans text-sm whitespace-pre-wrap text-ink">{auto}</pre>
                )}
                <details className="rounded-[14px] border border-border px-4 py-3">
                  <summary className="cursor-pointer text-sm font-medium">Lo que el sistema agrega siempre</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-ink-2">
                    {SYSTEM_ALWAYS.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[13px] text-ink-3">
                    También recibe el contexto de LexIA y las reglas del derecho peruano de Alexia. Protege a tu estudio, por eso no se puede quitar.
                  </p>
                </details>
              </div>
            )}

            {step === "probar" && (
              <div className={box}>
                {title(
                  "Pruébalo con los datos de hoy",
                  "Nada se guarda, se aplica ni se propone. Primero ves qué encontraría; esa parte no usa IA ni gasta tokens.",
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className={btn.soft} disabled={Boolean(wait) || Boolean(missing)} onClick={() => void runTrial("preview")}>
                    <Eye size={16} aria-hidden />
                    {wait === "preview" ? "Buscando…" : preview ? "Buscar otra vez" : "Ver qué encontraría"}
                  </button>
                  <button type="button" className={btn.main} disabled={Boolean(wait) || Boolean(missing)} onClick={() => void runTrial("trial")}>
                    <Sparkles size={16} aria-hidden />
                    {wait === "trial" ? "Trabajando…" : "Ensayar su trabajo"}
                  </button>
                  <span className="text-[13px] text-ink-3">
                    {ai.available
                      ? "El ensayo usa Claude y gasta tokens, pero no crea propuestas ni cuenta en su límite diario."
                      : "Modo demo: sin servicio de IA, el ensayo usa las reglas locales de LexIA."}
                  </span>
                </div>
                {missing ? <p className="text-sm text-ink-2">Antes de probarlo: {missing[1].toLowerCase()}</p> : null}
                {bad ? <ErrorNote>{bad}</ErrorNote> : null}

                {preview && (
                  <div aria-live="polite">
                    <h3 className="mb-2 font-display text-[15px] font-bold">Lo que encontraría hoy</h3>
                    <ul className="divide-y divide-border rounded-[14px] border border-border">
                      {preview.items.map((item) => (
                        <li key={item.tool} className="flex items-start gap-4 px-4 py-3">
                          <span className="min-w-0 flex-1">
                            <span className="text-sm font-medium">{item.title}</span>
                            <span className="block text-[13px] text-ink-2">
                              {item.relevant} {item.relevantLabel}
                            </span>
                            {item.sample.length ? (
                              <span className="mt-0.5 block text-[12.5px] break-words text-ink-3">{item.sample.join(" · ")}</span>
                            ) : (
                              <span className="mt-0.5 block text-[12.5px] text-ink-3">Hoy no hay nada aquí.</span>
                            )}
                          </span>
                          <b className="shrink-0 font-display text-lg tabular-nums" aria-label={`${item.count} en total`}>
                            {item.count}
                          </b>
                        </li>
                      ))}
                      {!preview.items.length ? (
                        <li className="px-4 py-3 text-sm text-ink-3">No conectaste ningún módulo, así que no miraría datos por su cuenta.</li>
                      ) : null}
                    </ul>
                    {preview.items.length > 0 && preview.items.every((item) => !item.relevant) ? (
                      <p className="mt-2 text-sm text-ink-2">Hoy no encontraría nada para actuar. Revisa si conectaste el módulo correcto.</p>
                    ) : null}
                  </div>
                )}

                {trial && (
                  <div aria-live="polite" className="space-y-4">
                    {trial.notice ? (
                      <p className="rounded-[12px] border border-dashed border-border-strong px-4 py-2.5 text-[13px] text-ink-2">{trial.notice}</p>
                    ) : null}
                    <div className="flex gap-3 rounded-[16px] border border-primary/30 bg-primary-subtle/60 p-4">
                      <Face look={v.look} size={38} />
                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] font-bold">{v.name || "Agente nuevo"}</h3>
                        <p className="mt-1 text-sm whitespace-pre-line text-ink">{trial.summary}</p>
                        <p className="mt-2 text-[12px] text-ink-3">
                          {trial.demo ? "Reglas locales de LexIA" : `${trial.model} · ${trial.tierLabel}`}
                          {trial.tokensIn || trial.tokensOut
                            ? ` · ${trial.tokensIn.toLocaleString("es-PE")}/${trial.tokensOut.toLocaleString("es-PE")} tokens · US$ ${trial.estimatedCostUsd.toFixed(4)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    {trial.proposals.length > 0 ? (
                      <div>
                        <h3 className="mb-2 font-display text-[15px] font-bold">
                          {v.autonomy === "observe" ? "Te avisaría de" : "Lo que propondría"}
                        </h3>
                        <ul className="space-y-2">
                          {trial.proposals.slice(0, 12).map((item, index) => (
                            <li key={index} className="rounded-[14px] border border-border p-3.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge tone="violet">{item.actionTitle}</Badge>
                                {v.autonomy === "observe" ? (
                                  <Badge>Solo avisa</Badge>
                                ) : item.alone ? (
                                  <Badge tone="ok">Lo haría solo</Badge>
                                ) : (
                                  <Badge tone="warn">Esperaría aprobación</Badge>
                                )}
                                {item.caseLabel ? <span className="text-[12.5px] text-ink-3">{item.caseLabel}</span> : null}
                              </div>
                              <p className="mt-1.5 text-sm font-medium">{item.title}</p>
                              {item.description ? <p className="mt-0.5 text-[13px] text-ink-2">{item.description}</p> : null}
                            </li>
                          ))}
                        </ul>
                        {trial.proposals.length > 12 ? (
                          <p className="mt-2 text-[13px] text-ink-3">Y {trial.proposals.length - 12} más.</p>
                        ) : null}
                      </div>
                    ) : null}
                    <AgentTrace trace={trial.trace} open hypothetical />
                  </div>
                )}
              </div>
            )}
          </section>

          <div className="mt-4 flex justify-between gap-3">
            {at > 0 ? (
              <button type="button" className={btn.soft} onClick={() => go(STEPS[at - 1][0])}>
                Atrás
              </button>
            ) : (
              <span />
            )}
            {at < STEPS.length - 1 ? (
              <button type="button" className={btn.soft} onClick={() => go(STEPS[at + 1][0])}>
                Seguir: {STEPS[at + 1][1].toLowerCase()}
              </button>
            ) : null}
          </div>
        </div>

        <aside className="hidden 2xl:sticky 2xl:top-4 2xl:block" aria-label="Así trabajará">
          <Panel title="Así trabajará">
            <div className="flex items-center gap-3">
              <Face look={v.look} size={48} />
              <span className="min-w-0">
                <b className="block truncate font-display font-bold">{v.name || "Sin nombre"}</b>
                <span className="text-[13px] text-ink-3">{LEVELS[v.autonomy].title}</span>
              </span>
            </div>
            {v.tone ? (
              <p className="mt-4 rounded-[14px] rounded-tl-[4px] bg-surface-2 px-3.5 py-2.5 text-[13px]">{TONES[v.tone].example}</p>
            ) : null}
            <dl className="mt-4 space-y-3.5 text-[13px]">
              <div>
                <dt className="text-ink-3">Mira</dt>
                <dd>{reads.length ? reads.map((tool) => READ_TOOLS[tool].title).join(", ") : "Nada todavía"}</dd>
              </div>
              {v.sources.length > 0 && (
                <div>
                  <dt className="text-ink-3">Conoce</dt>
                  <dd className="break-words">{v.sources.map((source) => source.title).join(", ")}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-3">Hace</dt>
                <dd>{["Avisar en su resumen", ...alone.map((action) => ACTION_TOOLS[action].title)].join(", ")}</dd>
              </div>
              {asks.length > 0 && (
                <div>
                  <dt className="text-ink-3">Propone, y un abogado aprueba</dt>
                  <dd>{asks.map((action) => ACTION_TOOLS[action].title).join(", ")}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-3">Trabaja</dt>
                <dd>
                  {whenList.map((item) => (
                    <span key={item} className="block">
                      {item}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-ink-3">Capacidad</dt>
                <dd>
                  {TIERS[v.modelTier].label}
                  {Number(v.dailyLimit) >= 1 ? ` · hasta ${plural(Number(v.dailyLimit), "vez", "veces")} al día` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-ink-3">Lo ve</dt>
                <dd>{v.visibility === "personal" ? "Solo tú" : "Todo el estudio"}</dd>
              </div>
            </dl>
          </Panel>
        </aside>
      </div>

      {writing ? (
        <PolicyDialog
          initial={writing === true ? undefined : writing}
          onClose={() => setWriting(null)}
          onDone={({ title: name, content }) => {
            if (writing === true) {
              set({ sources: [...v.sources, { key: sourceKey(), id: null, kind: "policy", title: name, content }] });
            } else {
              set({ sources: v.sources.map((item) => (item.key === writing.key ? { ...item, title: name, content } : item)) });
            }
          }}
        />
      ) : null}
    </Page>
  );
}
