"use client";

import { useMemo, useState } from "react";
import { Bookmark, BookOpen, Copy, Search, StickyNote } from "lucide-react";
import {
  formatBibliographicCite,
  libraryWorks,
  searchInsideWork,
  type LibraryCategory,
  type LibraryWork,
} from "@/lib/modules/library";
import { SaveToCase } from "@/components/cases/SaveToCase";

const CATEGORIES: (LibraryCategory | "Todo")[] = [
  "Todo",
  "Libro",
  "Revista jurídica",
  "Compendio legislativo",
  "Actualidad",
];

type ReaderNote = { id: string; workId: string; chapterId: string; text: string; createdAt: string };

const NOTES_KEY = "glosa.library.notes.v1";
const BOOKMARKS_KEY = "glosa.library.bookmarks.v1";

export function LibraryView() {
  const [category, setCategory] = useState<LibraryCategory | "Todo">("Todo");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [activeWork, setActiveWork] = useState<LibraryWork>(libraryWorks[0]);
  const [activeChapterId, setActiveChapterId] = useState<string>(libraryWorks[0].chapters[0].id);
  const [insideQuery, setInsideQuery] = useState("");
  const [citeStyle, setCiteStyle] = useState<"apa" | "iso690" | "juridico">("juridico");
  const [copiedCite, setCopiedCite] = useState(false);

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [notes, setNotes] = useState<ReaderNote[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(NOTES_KEY);
      return saved ? (JSON.parse(saved) as ReaderNote[]) : [];
    } catch {
      return [];
    }
  });
  const [draftNote, setDraftNote] = useState("");

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return libraryWorks.filter((work) => {
      if (category !== "Todo" && work.category !== category) return false;
      if (!q) return true;
      return `${work.title} ${work.author} ${work.materia} ${work.summary}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, catalogQuery]);

  const insideMatches = useMemo(
    () => searchInsideWork(activeWork, insideQuery),
    [activeWork, insideQuery],
  );

  const currentChapter =
    activeWork.chapters.find((c) => c.id === activeChapterId) ?? activeWork.chapters[0];

  const bookmarkKey = `${activeWork.id}:${currentChapter.id}`;
  const isBookmarked = bookmarks.includes(bookmarkKey);

  const chapterNotes = notes.filter(
    (n) => n.workId === activeWork.id && n.chapterId === currentChapter.id,
  );

  function selectWork(work: LibraryWork) {
    setActiveWork(work);
    setActiveChapterId(work.chapters[0].id);
    setInsideQuery("");
  }

  function toggleBookmark() {
    const next = isBookmarked
      ? bookmarks.filter((k) => k !== bookmarkKey)
      : [...bookmarks, bookmarkKey];
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function addNote(event: React.FormEvent) {
    event.preventDefault();
    if (!draftNote.trim()) return;
    const item: ReaderNote = {
      id: `note-${Date.now()}`,
      workId: activeWork.id,
      chapterId: currentChapter.id,
      text: draftNote.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [item, ...notes];
    setNotes(next);
    setDraftNote("");
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  async function copyBibliographic() {
    const text = formatBibliographicCite(activeWork, citeStyle);
    await navigator.clipboard.writeText(text);
    setCopiedCite(true);
    setTimeout(() => setCopiedCite(false), 2000);
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
        Fondo editorial y actualidad
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-3xl">Biblioteca virtual</h1>
        <span className="rounded-[12px] bg-risk-medium-soft px-2 py-0.5 text-xs text-risk-medium">Demo</span>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">
        Consulta tratados, revistas jurídicas, compendios legislativos y boletines de actualidad normativa en el lector interactivo con búsqueda interna, marcadores, notas al margen y citas bibliográficas.
      </p>

      {/* Filtros de categoría */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              category === cat
                ? "bg-primary text-primary-fg"
                : "border border-border bg-card text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[340px_1fr]">
        {/* Catálogo */}
        <aside className="space-y-3">
          <label className="relative block">
            <span className="sr-only">Buscar en el catálogo</span>
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-3" aria-hidden="true" />
            <input
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder="Buscar título, autor o materia…"
              className="w-full rounded-md border border-border bg-card py-2 pl-9 pr-3 text-sm text-ink"
            />
          </label>

          <ul className="space-y-2">
            {filteredCatalog.map((work) => {
              const selected = work.id === activeWork.id;
              return (
                <li key={work.id}>
                  <button
                    type="button"
                    onClick={() => selectWork(work)}
                    className={`w-full rounded-[12px] border p-3.5 text-left transition ${
                      selected
                        ? "border-primary bg-primary-subtle/50"
                        : "border-border bg-card hover:bg-surface-2"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="rounded bg-tinta-subtle px-2 py-0.5 font-medium text-tinta">
                        {work.category}
                      </span>
                      <span className="tabular-nums text-ink-2">{work.year}</span>
                    </div>
                    <p className="mt-1.5 font-serif text-base font-medium leading-snug text-ink">
                      {work.title}
                    </p>
                    <p className="mt-1 text-xs text-ink-2">{work.author}</p>
                    <p className="mt-1 text-[11px] text-ink-3">{work.materia} · {work.edition}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Lector interactivo */}
        <section className="min-w-0 space-y-4">
          <article className="rounded-[12px] border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-tinta-subtle px-2 py-0.5 text-tinta">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeWork.category}
                  </span>
                  <span className="text-ink-2">{activeWork.materia}</span>
                  <span className="cite text-ink-3">{activeWork.isbnOrIssn}</span>
                </div>
                <h2 className="mt-2 font-serif text-2xl text-ink">{activeWork.title}</h2>
                <p className="mt-1 text-xs text-ink-2">
                  {activeWork.author} · {activeWork.publisher} · {activeWork.edition} ({activeWork.year})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleBookmark}
                  aria-pressed={isBookmarked}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
                    isBookmarked
                      ? "border-primary bg-primary-subtle text-primary-text"
                      : "border-border bg-surface text-ink hover:bg-surface-2"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  {isBookmarked ? "Marcador guardado" : "Añadir marcador"}
                </button>
                <SaveToCase
                  kind="literatura"
                  title={activeWork.title}
                  body={`${currentChapter.heading}: ${currentChapter.content}`}
                  href="/biblioteca"
                />
              </div>
            </div>

            {/* Búsqueda dentro de la obra */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="relative flex-1 min-w-[200px]">
                <span className="sr-only">Buscar dentro de esta obra</span>
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                <input
                  value={insideQuery}
                  onChange={(e) => setInsideQuery(e.target.value)}
                  placeholder="Buscar dentro de esta obra (ej.: 1346, buena fe, 48 horas)…"
                  className="w-full rounded-md border border-border bg-surface py-1.5 pl-8 pr-3 text-xs text-ink"
                />
              </label>
              {insideQuery.trim() && (
                <span className="text-xs text-ink-2">
                  {insideMatches.length} {insideMatches.length === 1 ? "sección coincidente" : "secciones coincidentes"}
                </span>
              )}
            </div>

            {insideMatches.length > 0 && (
              <ul className="mt-3 space-y-1.5 rounded-md border border-border bg-surface-2 p-3">
                {insideMatches.map((m) => (
                  <li key={m.chapterId}>
                    <button
                      type="button"
                      onClick={() => setActiveChapterId(m.chapterId)}
                      className="w-full text-left text-xs hover:underline"
                    >
                      <span className="font-medium text-primary-text">
                        {m.heading} ({m.occurrences})
                      </span>
                      <p className="mt-0.5 text-ink-2">{m.snippet}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Índice de capítulos */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {activeWork.chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChapterId(ch.id)}
                  className={`rounded-md px-2.5 py-1 text-xs ${
                    ch.id === currentChapter.id
                      ? "bg-surface-3 font-medium text-ink"
                      : "bg-surface-2 text-ink-2 hover:text-ink"
                  }`}
                >
                  {ch.heading}
                </button>
              ))}
            </div>

            {/* Contenido del capítulo */}
            <div className="mt-4 rounded-md border border-border bg-surface p-5">
              <h3 className="font-serif text-lg text-ink">{currentChapter.heading}</h3>
              <p className="mt-3 text-sm leading-7 text-ink">{currentChapter.content}</p>
            </div>

            {/* Exportador de cita bibliográfica */}
            <div className="mt-4 rounded-md border border-border bg-surface-2 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink">Exportar referencia bibliográfica</span>
                <div className="flex items-center gap-1.5">
                  {(["juridico", "apa", "iso690"] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setCiteStyle(style)}
                      className={`rounded px-2 py-0.5 text-[11px] uppercase ${
                        citeStyle === style
                          ? "bg-primary text-primary-fg"
                          : "border border-border bg-card text-ink-2"
                      }`}
                    >
                      {style === "juridico" ? "Jurídico PE" : style}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={copyBibliographic}
                    className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 text-[11px] text-ink hover:bg-surface-3"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiedCite ? "Copiada" : "Copiar"}
                  </button>
                </div>
              </div>
              <p className="mt-2 font-mono text-xs text-ink-2">
                {formatBibliographicCite(activeWork, citeStyle)}
              </p>
            </div>
          </article>

          {/* Notas personales del capítulo */}
          <article className="rounded-[12px] border border-border bg-card p-4">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
              <StickyNote className="h-4 w-4 text-primary-text" aria-hidden="true" />
              Notas y glosas personales ({chapterNotes.length})
            </h2>
            <form onSubmit={addNote} className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                aria-label="Nueva nota al margen"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Anota un criterio o pasaje relevante de este capítulo…"
                className="flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink"
              />
              <button
                type="submit"
                className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg"
              >
                Guardar nota
              </button>
            </form>
            {chapterNotes.length > 0 && (
              <ul className="mt-3 space-y-2">
                {chapterNotes.map((n) => (
                  <li key={n.id} className="rounded border border-border bg-surface-2 px-3 py-2 text-xs text-ink">
                    <p>{n.text}</p>
                    <p className="mt-1 text-[11px] text-ink-3">{n.createdAt}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>
      </div>
    </div>
  );
}
