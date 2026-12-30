"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { Color, FontFamily, FontSize, LineHeight, TextStyle } from "@tiptap/extension-text-style";
import { TableKit } from "@tiptap/extension-table";
import Placeholder from "@tiptap/extension-placeholder";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Redo2,
  Search,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  X,
  Baseline,
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Columns3,
  FileDown,
  Highlighter,
  Rows3,
  Ruler,
  Table2,
} from "lucide-react";
import { CitationMark } from "@/lib/editor/extensions";
import { readSession } from "@/lib/auth/session";
import { countWords, htmlToPlainText, textToHtml } from "@/lib/editor/html";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { EditorBrandingTools, readStoredLetterhead, storeLetterhead } from "@/components/identidad/EditorBrandingTools";
import { useLetterheadParts } from "@/components/identidad/Letterhead";
import { useBranding } from "@/lib/identidad/client-store";
import type { LetterheadChoice } from "@/lib/identidad/types";
import { useWorkspace } from "@/lib/store/workspace";
import { cn } from "@/lib/cn";

export function editorStorageKey(docId: string): string {
  const session = typeof window !== "undefined" ? readSession() : null;
  const scope = session ? `${session.firmId}:${session.id}` : "anon";
  return `glosa.doc.${scope}.${docId}`;
}

export function clearEditorDraft(docId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(editorStorageKey(docId));
    localStorage.removeItem(`glosa.doc.${docId}`);
  } catch {
    /* localStorage opcional */
  }
}

function findAllMatches(
  doc: { descendants: (fn: (node: { isText?: boolean; text?: string }, pos: number) => void) => void },
  needle: string,
): Array<{ from: number; to: number }> {
  const hits: Array<{ from: number; to: number }> = [];
  const lower = needle.toLowerCase();
  if (!lower) return hits;
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const textLower = node.text.toLowerCase();
    let idx = 0;
    while (idx <= textLower.length) {
      const found = textLower.indexOf(lower, idx);
      if (found < 0) break;
      hits.push({ from: pos + found, to: pos + found + lower.length });
      idx = found + Math.max(1, lower.length);
    }
  });
  return hits;
}

type WordEditorProps = {
  docId: string;
  title: string;
  initialText?: string;
  initialHtml?: string;
  onChange?: (payload: { html: string; text: string; json: unknown }) => void;
  compactPage?: boolean;
  /** Solo en /redactor: abre el mismo editor en una vista amplia. */
  allowExpand?: boolean;
  /** Caso del documento, para completar campos {{…}} y ofrecer el membrete de su cliente. */
  matterId?: string;
};

const FONTS = ["Times New Roman", "Georgia", "Newsreader", "Inter", "Calibri"];
const SIZES = ["10", "11", "12", "14", "16", "18", "22"];
const LINES = ["1", "1.15", "1.5", "2"];

export function WordEditor({
  docId,
  title,
  initialText = "",
  initialHtml,
  onChange,
  compactPage = false,
  allowExpand = false,
  matterId,
}: WordEditorProps) {
  const storageKey = editorStorageKey(docId);
  const [saved, setSaved] = useState("Guardado");
  const [zoom, setZoom] = useState(100);
  const [showRuler, setShowRuler] = useState(true);
  const [findOpen, setFindOpen] = useState(false);
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [words, setWords] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const expandButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasExpanded = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const [letterheadState, setLetterheadState] = useState<{ key: string; choice: LetterheadChoice } | null>(null);
  const branding = useBranding();
  const { clients } = useWorkspace();

  // La hoja membretada elegida se recuerda por documento; se lee al cambiar de documento sin efectos.
  const letterhead: LetterheadChoice =
    letterheadState?.key === storageKey
      ? letterheadState.choice
      : typeof window !== "undefined"
        ? readStoredLetterhead(storageKey)
        : { source: "none" };

  const letterheadParts = useLetterheadParts(letterhead, branding, clients);

  function changeLetterhead(choice: LetterheadChoice) {
    setLetterheadState({ key: storageKey, choice });
    storeLetterhead(storageKey, choice);
  }

  const startHtml = useMemo(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) return stored;
      } catch {
        /* localStorage bloqueado o sin cuota */
      }
    }
    return initialHtml ?? textToHtml(initialText);
  }, [storageKey, initialHtml, initialText]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      LineHeight,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder: "Escribe el documento…" }),
      CitationMark,
    ],
    content: startHtml,
    editorProps: {
      attributes: { class: "word-editor", "aria-label": title },
    },
    onCreate: ({ editor: current }) => {
      setWords(countWords(current.getText()));
    },
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      const text = current.getText();
      setWords(countWords(text));
      setSaved("Guardando…");
      onChange?.({ html, text, json: current.getJSON() });
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => {
        try {
          localStorage.setItem(storageKey, html);
          setSaved("Guardado");
        } catch {
          setSaved("Sin espacio local");
        }
      }, 400);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        try {
          localStorage.setItem(storageKey, editor.getHTML());
          setSaved("Guardado");
        } catch {
          setSaved("Sin espacio local");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, storageKey]);

  // Al cerrar la vista amplia (botón, fondo o Escape), el foco vuelve al botón «Ampliar editor».
  useEffect(() => {
    if (expanded) {
      wasExpanded.current = true;
      return;
    }
    if (wasExpanded.current) {
      wasExpanded.current = false;
      expandButtonRef.current?.focus();
    }
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const main = document.getElementById("contenido-principal");
    const previousBody = document.body.style.overflow;
    const previousMain = main?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    if (main) main.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setExpanded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousBody;
      if (main) main.style.overflow = previousMain;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  useEffect(() => {
    if (!editor) return;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(storageKey);
    } catch {
      stored = null;
    }
    const next = stored ?? initialHtml ?? textToHtml(initialText);
    editor.commands.setContent(next, { emitUpdate: false });
    // Reload only when the document identity changes, not on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId, editor, storageKey]);

  async function exportDocx() {
    if (!editor) return;
    setExportError(null);
    try {
      const response = await fetch("/api/export-docx", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, text: editor.getText(), json: editor.getJSON(), letterhead }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setExportError(payload.error || "No se pudo exportar el documento .docx.");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title.replace(/[^\w.-]+/g, "_")}.docx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("No hay conexión con el servidor para exportar .docx.");
    }
  }

  function findNext() {
    if (!editor || !find) return;
    const hits = findAllMatches(editor.state.doc, find);
    if (hits.length === 0) return;
    const cursor = editor.state.selection.to;
    const next = hits.find((hit) => hit.from >= cursor) ?? hits[0];
    editor.chain().focus().setTextSelection(next).run();
  }

  function replaceCurrent() {
    if (!editor || !find) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to);
    if (selected.toLowerCase() === find.toLowerCase()) {
      editor.chain().focus().insertContentAt({ from, to }, replace).run();
    }
    findNext();
  }

  if (!editor) {
    return <div className="p-4 text-sm text-ink-2">Abriendo el editor…</div>;
  }

  const tool = "inline-flex min-h-9 min-w-9 items-center justify-center rounded px-1.5 py-1 text-xs hover:bg-surface-3 disabled:opacity-40 sm:min-h-7 sm:min-w-7";

  function persistNow() {
    if (!editor) return;
    try {
      localStorage.setItem(storageKey, editor.getHTML());
      setSaved("Guardado");
    } catch {
      setSaved("Sin espacio local");
    }
  }

  function closeExpanded() {
    persistNow();
    setExpanded(false);
  }

  const frame = (
    <div className={cn("flex h-full min-w-0 flex-col bg-background", expanded && "word-editor-expanded")}>
      {expanded && (
        <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{title}</p>
          <button
            type="button"
            className="inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border border-border px-2 text-xs text-ink-2 hover:bg-surface-2 hover:text-ink"
            title="Contraer editor"
            aria-label="Contraer editor"
            onClick={closeExpanded}
          >
            <Minimize2 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-ink-2 hover:bg-surface-2 hover:text-ink"
            title="Cerrar vista amplia"
            aria-label="Cerrar vista amplia"
            onClick={closeExpanded}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="no-print border-b border-border bg-card">
        <div className="flex flex-wrap items-center gap-1 px-2 py-1.5">
          <button type="button" className={tool} onClick={() => editor.chain().focus().undo().run()} aria-label="Deshacer">
            <Undo2 size={14} />
          </button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().redo().run()} aria-label="Rehacer">
            <Redo2 size={14} />
          </button>
          <select
            className="max-w-[120px] rounded border border-border bg-surface px-1 py-1 text-xs"
            aria-label="Tipo de letra"
            onChange={(event) => editor.chain().focus().setFontFamily(event.target.value).run()}
            defaultValue="Times New Roman"
          >
            {FONTS.map((font) => (
              <option key={font}>{font}</option>
            ))}
          </select>
          <select
            className="rounded border border-border bg-surface px-1 py-1 text-xs"
            aria-label="Tamaño"
            defaultValue="12"
            onChange={(event) => editor.chain().focus().setFontSize(`${event.target.value}pt`).run()}
          >
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <select
            className="rounded border border-border bg-surface px-1 py-1 text-xs"
            aria-label="Estilo"
            defaultValue="normal"
            onChange={(event) => {
              const value = event.target.value;
              if (value === "normal") editor.chain().focus().setParagraph().run();
              else editor.chain().focus().toggleHeading({ level: Number(value) as 1 | 2 | 3 }).run();
            }}
          >
            <option value="normal">Normal</option>
            <option value="1">Título 1</option>
            <option value="2">Título 2</option>
            <option value="3">Título 3</option>
          </select>
          <button type="button" className={cn(tool, editor.isActive("bold") && "bg-surface-3")} onClick={() => editor.chain().focus().toggleBold().run()} aria-label="Negrita">
            <Bold size={14} />
          </button>
          <button type="button" className={cn(tool, editor.isActive("italic") && "bg-surface-3")} onClick={() => editor.chain().focus().toggleItalic().run()} aria-label="Cursiva">
            <Italic size={14} />
          </button>
          <button type="button" className={cn(tool, editor.isActive("underline") && "bg-surface-3")} onClick={() => editor.chain().focus().toggleUnderline().run()} aria-label="Subrayado">
            <UnderlineIcon size={14} />
          </button>
          <button type="button" className={cn(tool, editor.isActive("strike") && "bg-surface-3")} onClick={() => editor.chain().focus().toggleStrike().run()} aria-label="Tachado">
            <Strikethrough size={14} />
          </button>
          <label className="flex min-h-9 items-center gap-1 rounded px-1 text-ink-2 sm:min-h-7" title="Color de texto">
            <Baseline size={14} aria-hidden="true" />
            <input type="color" aria-label="Color de texto" defaultValue="#141413" onChange={(event) => editor.chain().focus().setColor(event.target.value).run()} />
          </label>
          <label className="flex min-h-9 items-center gap-1 rounded px-1 text-ink-2 sm:min-h-7" title="Resaltado">
            <Highlighter size={14} aria-hidden="true" />
            <input type="color" aria-label="Resaltado" defaultValue="#fbf0d9" onChange={(event) => editor.chain().focus().toggleHighlight({ color: event.target.value }).run()} />
          </label>
          <button type="button" className={tool} onClick={() => editor.chain().focus().setTextAlign("left").run()} aria-label="Alinear a la izquierda"><AlignLeft size={14} /></button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().setTextAlign("center").run()} aria-label="Centrar"><AlignCenter size={14} /></button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().setTextAlign("right").run()} aria-label="Alinear a la derecha"><AlignRight size={14} /></button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().setTextAlign("justify").run()} aria-label="Justificar"><AlignJustify size={14} /></button>
          <select
            className="rounded border border-border bg-surface px-1 py-1 text-xs"
            aria-label="Interlineado"
            defaultValue="1.5"
            onChange={(event) => editor.chain().focus().setLineHeight(event.target.value).run()}
          >
            {LINES.map((line) => (
              <option key={line} value={line}>{line}</option>
            ))}
          </select>
          <button type="button" className={tool} onClick={() => editor.chain().focus().toggleBulletList().run()} aria-label="Viñetas"><List size={14} /></button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Numeración"><ListOrdered size={14} /></button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().sinkListItem("listItem").run()} aria-label="Aumentar sangría"><IndentIncrease size={14} /></button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().liftListItem("listItem").run()} aria-label="Disminuir sangría"><IndentDecrease size={14} /></button>
          <ActionMenu
            label="Tabla"
            menuLabel="Operaciones de tabla"
            icon={<Table2 />}
            restoreFocus={false}
            buttonClassName="h-9 min-w-9 border-transparent bg-transparent hover:bg-surface-3 sm:h-7 sm:min-w-7"
            items={[
              { id: "insert", name: "Insertar tabla", icon: <Table2 /> },
              { id: "row+", name: "Añadir fila", icon: <BetweenHorizontalEnd /> },
              { id: "row-", name: "Eliminar fila", icon: <Rows3 /> },
              { id: "col+", name: "Añadir columna", icon: <BetweenVerticalEnd /> },
              { id: "col-", name: "Eliminar columna", icon: <Columns3 /> },
            ]}
            onSelect={(id) => {
              const chain = editor.chain().focus();
              if (id === "insert") chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
              else if (id === "row+") chain.addRowAfter().run();
              else if (id === "row-") chain.deleteRow().run();
              else if (id === "col+") chain.addColumnAfter().run();
              else chain.deleteColumn().run();
            }}
          />
          <button type="button" className={tool} onClick={() => setFindOpen((value) => !value)} aria-label="Buscar y reemplazar"><Search size={14} /></button>
          <EditorBrandingTools
            matterId={matterId}
            letterhead={letterhead}
            onLetterheadChange={changeLetterhead}
            hasContent={() => editor.getText().trim().length > 0}
            onLoadTemplate={(html) => {
              editor.commands.setContent(html);
              editor.commands.focus("start");
            }}
          />
          <button type="button" className={cn(tool, showRuler && "bg-surface-3")} onClick={() => setShowRuler((value) => !value)} aria-label="Regla" aria-pressed={showRuler} title="Mostrar u ocultar regla"><Ruler size={14} aria-hidden="true" /></button>
          <label className="ml-auto flex items-center gap-1 text-[11px] text-ink-2">
            Zoom
            <input type="range" min={70} max={130} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
            <span className="tabular-nums">{zoom}%</span>
          </label>
          {allowExpand && !expanded && (
            <button
              ref={expandButtonRef}
              type="button"
              className="inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-border text-xs text-ink hover:bg-surface-2 sm:h-7 sm:min-w-7"
              title="Ampliar editor"
              aria-label="Ampliar editor"
              onClick={() => {
                persistNow();
                setExpanded(true);
              }}
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md bg-primary px-2 text-xs text-primary-foreground sm:h-7" onClick={() => void exportDocx()} aria-label="Exportar .docx" title="Exportar .docx">
            <FileDown size={14} aria-hidden="true" />
            <span aria-hidden="true">.docx</span>
          </button>
          <span className="text-[11px] text-ink-2">{saved}</span>
          <span className="text-[11px] tabular-nums text-ink-2">{words} palabras</span>
        </div>
        {exportError && (
          <div role="alert" className="border-t border-border bg-alto-soft px-3 py-1.5 text-xs text-alto">
            {exportError}
          </div>
        )}
        {findOpen && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border px-2 py-1.5">
            <input value={find} onChange={(event) => setFind(event.target.value)} placeholder="Buscar" className="rounded border border-border px-2 py-1 text-xs" />
            <input value={replace} onChange={(event) => setReplace(event.target.value)} placeholder="Reemplazar" className="rounded border border-border px-2 py-1 text-xs" />
            <button type="button" className={tool} onClick={findNext}>Siguiente</button>
            <button type="button" className={tool} onClick={replaceCurrent}>Reemplazar</button>
            <span className="text-[11px] text-ink-2" role="status" aria-live="polite">
              {!find
                ? ""
                : (() => {
                    const count = findAllMatches(editor.state.doc, find).length;
                    return count === 0 ? "Sin coincidencias" : count + (count === 1 ? " coincidencia" : " coincidencias");
                  })()}
            </span>
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-2 py-4">
        {showRuler && (
          <div className="mx-auto mb-2 hidden h-5 max-w-full border-b border-border-strong text-[10px] text-ink-3 sm:block" style={{ width: `min(100%, ${210 * (zoom / 100)}mm)` }}>
            <div className="flex justify-between px-2"><span>0</span><span>5</span><span>10</span><span>15</span><span>20</span></div>
          </div>
        )}
        <div className="mx-auto w-full max-w-[210mm]" style={{ zoom: zoom / 100 }}>
          {letterhead.source !== "none" && (
            <p className="no-print mb-2 flex flex-wrap items-center gap-2 text-[11px] text-ink-2" role="status">
              <span className="inline-flex items-center rounded-full border border-[#C2A15A]/60 bg-[#C2A15A]/10 px-2 py-0.5 text-ink">
                Hoja membretada: {letterheadParts.label}
              </span>
              {letterheadParts.status === "loading" && <span>Cargando…</span>}
              {letterheadParts.status === "error" && <span className="text-alto">No se pudo mostrar la hoja membretada.</span>}
            </p>
          )}
          <div className={cn("word-page", compactPage && "w-full min-h-[60vh] px-4 py-5", letterhead.source !== "none" && "letterhead-applied")}>
            {letterheadParts.header ? <div className="letterhead-editor-header mb-6" aria-hidden="false">{letterheadParts.header}</div> : null}
            <EditorContent editor={editor} />
            {letterheadParts.footer ? <div className="letterhead-editor-footer mt-8">{letterheadParts.footer}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );

  if (!expanded) return frame;

  return (
    <>
      <div className="flex h-full min-h-[40vh] items-center justify-center px-4 text-center text-sm text-ink-2">
        El editor está abierto en vista amplia. El texto se mantiene sincronizado.
      </div>
      {createPortal(
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Cerrar vista amplia"
            className="absolute inset-0 bg-[#0A1428]/45 backdrop-blur-sm"
            onClick={closeExpanded}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Editor ampliado: ${title}`}
            className="fixed inset-3 z-50 flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-border bg-background text-foreground shadow-2xl sm:inset-6"
          >
            {frame}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

export function editorPlainText(html: string) {
  return htmlToPlainText(html);
}
