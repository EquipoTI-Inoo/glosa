"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Redo2,
  Search,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { CitationMark } from "@/lib/editor/extensions";
import { countWords, htmlToPlainText, textToHtml } from "@/lib/editor/html";
import { cn } from "@/lib/cn";

type WordEditorProps = {
  docId: string;
  title: string;
  initialText?: string;
  initialHtml?: string;
  onChange?: (payload: { html: string; text: string; json: unknown }) => void;
  compactPage?: boolean;
};

const FONTS = ["Times New Roman", "Georgia", "Newsreader", "Inter", "Calibri"];
const SIZES = ["10", "11", "12", "14", "16", "18", "22"];
const LINES = ["1", "1.15", "1.5", "2"];

export function WordEditor({ docId, title, initialText = "", initialHtml, onChange, compactPage = false }: WordEditorProps) {
  const storageKey = `glosa.doc.${docId}`;
  const [saved, setSaved] = useState("Guardado");
  const [zoom, setZoom] = useState(100);
  const [showRuler, setShowRuler] = useState(true);
  const [findOpen, setFindOpen] = useState(false);
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [words, setWords] = useState(0);
  const [docText, setDocText] = useState("");
  const saveTimer = useRef<number | null>(null);

  const startHtml = useMemo(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(storageKey);
      if (stored) return stored;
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
      setDocText(current.getText());
    },
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      const text = current.getText();
      setWords(countWords(text));
      setDocText(text);
      setSaved("Guardando…");
      onChange?.({ html, text, json: current.getJSON() });
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => {
        localStorage.setItem(storageKey, html);
        setSaved("Guardado");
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
        localStorage.setItem(storageKey, editor.getHTML());
        setSaved("Guardado");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, storageKey]);

  useEffect(() => {
    if (!editor) return;
    const stored = localStorage.getItem(storageKey);
    const next = stored ?? initialHtml ?? textToHtml(initialText);
    editor.commands.setContent(next, { emitUpdate: false });
    // Reload only when the document identity changes, not on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId, editor, storageKey]);

  async function exportDocx() {
    if (!editor) return;
    const response = await fetch("/api/export-docx", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, text: editor.getText(), json: editor.getJSON() }),
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[^\w.-]+/g, "_")}.docx`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function findNext() {
    if (!editor || !find) return;
    const text = editor.getText();
    const from = editor.state.selection.to;
    const index = text.toLowerCase().indexOf(find.toLowerCase(), Math.max(0, from - 1));
    const hit = index >= 0 ? index : text.toLowerCase().indexOf(find.toLowerCase());
    if (hit < 0) return;
    editor.chain().focus().setTextSelection({ from: hit + 1, to: hit + 1 + find.length }).run();
  }

  function replaceCurrent() {
    if (!editor || !find) return;
    const selected = editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to);
    if (selected.toLowerCase() === find.toLowerCase()) {
      editor.chain().focus().insertContent(replace).run();
    }
    findNext();
  }

  if (!editor) {
    return <div className="p-4 text-sm text-ink-2">Abriendo el editor…</div>;
  }

  const tool = "rounded px-1.5 py-1 text-xs hover:bg-surface-3 disabled:opacity-40";

  return (
    <div className="flex h-full min-w-0 flex-col bg-background">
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
          <label className="flex items-center gap-1 text-[11px] text-ink-2">
            Color
            <input type="color" aria-label="Color de texto" defaultValue="#141413" onChange={(event) => editor.chain().focus().setColor(event.target.value).run()} />
          </label>
          <label className="flex items-center gap-1 text-[11px] text-ink-2">
            Resaltar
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
          <button type="button" className={tool} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>Tabla</button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().addRowAfter().run()}>+ fila</button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().deleteRow().run()}>- fila</button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().addColumnAfter().run()}>+ col</button>
          <button type="button" className={tool} onClick={() => editor.chain().focus().deleteColumn().run()}>- col</button>
          <button type="button" className={tool} onClick={() => setFindOpen((value) => !value)} aria-label="Buscar y reemplazar"><Search size={14} /></button>
          <button type="button" className={tool} onClick={() => setShowRuler((value) => !value)}>Regla</button>
          <label className="ml-auto flex items-center gap-1 text-[11px] text-ink-2">
            Zoom
            <input type="range" min={70} max={130} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
            <span className="tabular-nums">{zoom}%</span>
          </label>
          <button type="button" className="rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={() => void exportDocx()}>
            Exportar .docx
          </button>
          <span className="text-[11px] text-ink-2">{saved}</span>
          <span className="text-[11px] tabular-nums text-ink-2">{words} palabras</span>
        </div>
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
                    const haystack = (docText || editor.getText()).toLowerCase();
                    const needle = find.toLowerCase();
                    let count = 0;
                    let from = 0;
                    while (needle && from <= haystack.length) {
                      const hit = haystack.indexOf(needle, from);
                      if (hit < 0) break;
                      count += 1;
                      from = hit + needle.length;
                    }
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
          <div className={cn("word-page", compactPage && "w-full min-h-[60vh] px-4 py-5")}>
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function editorPlainText(html: string) {
  return htmlToPlainText(html);
}
