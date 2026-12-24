"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookA, Calculator, Copy, Languages, Mic, MicOff, Send } from "lucide-react";
import {
  convertCurrencyOrUnit,
  DEMO_RATES_IN_PEN,
  LEGAL_DICTIONARY,
  searchDictionary,
  translateLegalText,
  type CurrencyUnit,
  type DictionaryEntry,
} from "@/lib/modules/tools";
import { useWorkspace } from "@/lib/store/workspace";

type ToolTab = "diccionario" | "traductor" | "conversor" | "dictado";

const DICT_AREAS: (DictionaryEntry["area"] | "Todas")[] = [
  "Todas",
  "Civil",
  "Procesal",
  "Laboral",
  "Tributario",
  "Societario",
  "Constitucional",
  "Arbitraje",
];

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function ToolsView() {
  const router = useRouter();
  const { setPendingPrompt } = useWorkspace();
  const [tab, setTab] = useState<ToolTab>("diccionario");

  // Diccionario
  const [dictQuery, setDictQuery] = useState("");
  const [dictArea, setDictArea] = useState<DictionaryEntry["area"] | "Todas">("Todas");

  // Traductor
  const [direction, setDirection] = useState<"es-en" | "en-es">("es-en");
  const [sourceText, setSourceText] = useState(
    "En caso de incumplimiento, El Proveedor deberá asumir los daños y perjuicios y la cláusula penal conforme a la ley aplicable y buena fe.",
  );
  const [copiedTrans, setCopiedTrans] = useState(false);

  // Conversor
  const [amount, setAmount] = useState("10");
  const [fromUnit, setFromUnit] = useState<CurrencyUnit>("UIT");
  const [toUnit, setToUnit] = useState<CurrencyUnit>("USD");

  // Dictado por voz
  const [speechSupported] = useState(() => {
    if (typeof window === "undefined") return false;
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(win.SpeechRecognition ?? win.webkitSpeechRecognition);
  });
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState(
    "SUMILLA: Solicito reprogramación de audiencia de pruebas por cruce con vista de la causa.",
  );
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const dictResults = useMemo(
    () => searchDictionary(dictQuery, dictArea),
    [dictQuery, dictArea],
  );

  const translation = useMemo(
    () => translateLegalText(sourceText, direction),
    [sourceText, direction],
  );

  const numericAmount = Number.parseFloat(amount.replace(",", ".")) || 0;
  const convertedValue = useMemo(
    () => convertCurrencyOrUnit(numericAmount, fromUnit, toUnit),
    [numericAmount, fromUnit, toUnit],
  );

  function toggleVoiceDictation() {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote("Tu navegador no expone Web Speech API. Puedes usar los comandos rápidos de inserción o escribir directamente.");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = new Ctor();
    rec.lang = "es-PE";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let chunk = "";
      for (let i = 0; i < event.results.length; i++) {
        chunk += event.results[i][0]?.transcript ?? "";
      }
      const processed = chunk
        .replace(/\bnuevo párrafo\b/gi, "\n\n")
        .replace(/\bpunto aparte\b/gi, ".\n")
        .trim();
      if (processed) {
        setTranscript((prev) => `${prev ? prev + " " : ""}${processed}`);
      }
    };
    rec.onerror = (ev) => {
      setVoiceNote(`No se pudo iniciar el micrófono (${ev.error}). Verifica permisos del navegador.`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setVoiceNote(null);
    setListening(true);
    rec.start();
  }

  function insertVoiceCommand(snippet: string) {
    setTranscript((prev) => `${prev}${snippet}`);
  }

  async function copyTranslated() {
    await navigator.clipboard.writeText(translation.translated);
    setCopiedTrans(true);
    setTimeout(() => setCopiedTrans(false), 2000);
  }

  function sendDictationToChat() {
    setPendingPrompt(`Redacta y mejora este borrador dictado por voz: ${transcript}`);
    router.push("/chat");
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
        Utilidades del ejercicio diario
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-3xl">Herramientas jurídicas</h1>
        <span className="rounded-[12px] bg-risk-medium-soft px-2 py-0.5 text-xs text-risk-medium">Demo</span>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">
        Diccionario jurídico peruano, traductor jurídico bilingüe, conversor de divisas y unidades procesales (UIT/URP) y dictado por voz.
      </p>

      <div role="tablist" aria-label="Herramientas jurídicas" className="mt-5 flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "diccionario" as const, label: "Diccionario jurídico", icon: BookA },
          { id: "traductor" as const, label: "Traductor jurídico", icon: Languages },
          { id: "conversor" as const, label: "Conversor de divisas y UIT", icon: Calculator },
          { id: "dictado" as const, label: "Dictado y voz", icon: Mic },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              tab === id
                ? "bg-primary text-primary-fg"
                : "border border-border bg-card text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* Diccionario */}
      {tab === "diccionario" && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-3 rounded-[12px] border border-border bg-card p-4 sm:grid-cols-[1fr_220px]">
            <label className="text-xs text-ink-2">
              Buscar voz jurídica
              <input
                value={dictQuery}
                onChange={(e) => setDictQuery(e.target.value)}
                placeholder="Ej.: caducidad, cláusula penal, fehaciencia, UIT…"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
              />
            </label>
            <label className="text-xs text-ink-2">
              Rama del Derecho
              <select
                value={dictArea}
                onChange={(e) => setDictArea(e.target.value as DictionaryEntry["area"] | "Todas")}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
              >
                {DICT_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="text-xs text-ink-2">
            Mostrando {dictResults.length} de {LEGAL_DICTIONARY.length} voces jurídicas.
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            {dictResults.map((entry) => (
              <article key={entry.id} className="rounded-[12px] border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-lg text-ink">{entry.term}</h2>
                  <span className="rounded bg-tinta-subtle px-2 py-0.5 text-[11px] text-tinta">
                    {entry.area}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-ink">{entry.definition}</p>
                <p className="cite mt-2 text-tinta">{entry.normRef}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {entry.related.map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => setDictQuery(rel)}
                      className="rounded border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-ink-2 hover:text-ink"
                    >
                      {rel}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Traductor jurídico */}
      {tab === "traductor" && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-ink">Dirección:</span>
              <button
                type="button"
                onClick={() => setDirection("es-en")}
                className={`rounded px-2.5 py-1 text-xs ${direction === "es-en" ? "bg-primary text-primary-fg" : "border border-border bg-surface text-ink-2"}`}
              >
                Español → Inglés jurídico
              </button>
              <button
                type="button"
                onClick={() => setDirection("en-es")}
                className={`rounded px-2.5 py-1 text-xs ${direction === "en-es" ? "bg-primary text-primary-fg" : "border border-border bg-surface text-ink-2"}`}
              >
                Inglés → Español jurídico
              </button>
            </div>
            <span className="text-[11px] text-ink-3">
              Motor de demostración basado en glosario técnico jurídico (revisar antes de emitir)
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-[12px] border border-border bg-card p-4">
              <label className="block text-xs font-medium text-ink-2">
                Texto original ({direction === "es-en" ? "Español" : "Inglés"})
                <textarea
                  rows={8}
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  className="mt-2 w-full rounded-md border border-border bg-surface p-3 text-sm leading-6 text-ink"
                />
              </label>
            </section>

            <section className="rounded-[12px] border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-medium text-ink-2">
                  Traducción jurídica ({direction === "es-en" ? "Inglés" : "Español"})
                </h2>
                <button
                  type="button"
                  onClick={copyTranslated}
                  className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-1 text-xs text-ink hover:bg-surface-2"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copiedTrans ? "Copiado" : "Copiar"}
                </button>
              </div>
              <div className="mt-2 min-h-[176px] rounded-md border border-border bg-surface-2 p-3 text-sm leading-6 text-ink">
                {translation.translated || "Escribe una cláusula o término jurídico para traducir."}
              </div>

              {translation.matchedTerms.length > 0 && (
                <div className="mt-3">
                  <p className="text-[11px] font-medium text-ink-2">Términos técnicos aplicados:</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {translation.matchedTerms.map((pair, idx) => (
                      <span
                        key={idx}
                        className="rounded bg-tinta-subtle px-2 py-0.5 text-[11px] text-tinta"
                      >
                        {pair.source} → {pair.target}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Conversor de divisas y UIT */}
      {tab === "conversor" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[12px] border border-border bg-card p-5 space-y-4">
            <div className="rounded-md border border-risk-medium-line bg-risk-medium-soft px-3 py-2 text-xs text-risk-medium">
              <strong>Tipos de cambio y valores UIT/URP de ejemplo:</strong> no corresponden a una cotización SBS ni SUNAT en vivo. Verifica siempre el tipo de cambio oficial del día antes de liquidar cuantías o tasas.
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-ink-2">
                Importe / cantidad
                <input
                  type="number"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm tabular-nums text-ink"
                />
              </label>

              <label className="text-xs text-ink-2">
                De
                <select
                  value={fromUnit}
                  onChange={(e) => setFromUnit(e.target.value as CurrencyUnit)}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
                >
                  {(Object.keys(DEMO_RATES_IN_PEN) as CurrencyUnit[]).map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs text-ink-2">
                A
                <select
                  value={toUnit}
                  onChange={(e) => setToUnit(e.target.value as CurrencyUnit)}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
                >
                  {(Object.keys(DEMO_RATES_IN_PEN) as CurrencyUnit[]).map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rounded-[12px] border border-border bg-surface-2 p-4">
              <p className="text-xs text-ink-2">Resultado estimado (demo)</p>
              <p className="mt-1 font-serif text-3xl tabular-nums text-ink">
                {convertedValue.toLocaleString("es-PE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-lg font-sans text-primary-text">{toUnit}</span>
              </p>
              <p className="mt-1 text-xs text-ink-3">
                Equivalente en soles: S/{" "}
                {convertCurrencyOrUnit(numericAmount, fromUnit, "PEN").toLocaleString("es-PE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
          </section>

          <section className="rounded-[12px] border border-border bg-card p-5">
            <h2 className="text-sm font-medium text-ink">Tabla de referencia utilizada (demo)</h2>
            <ul className="mt-3 space-y-2 text-xs">
              {(Object.entries(DEMO_RATES_IN_PEN) as [CurrencyUnit, { rate: number; label: string }][]).map(
                ([code, meta]) => (
                  <li
                    key={code}
                    className="flex items-center justify-between border-b border-border pb-2 last:border-0"
                  >
                    <span className="text-ink">
                      <strong>{code}</strong> · {meta.label}
                    </span>
                    <span className="tabular-nums text-ink-2">S/ {meta.rate.toFixed(2)}</span>
                  </li>
                ),
              )}
            </ul>
          </section>
        </div>
      )}

      {/* Dictado y comandos de voz */}
      {tab === "dictado" && (
        <div className="mt-5 space-y-4">
          <section className="rounded-[12px] border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-ink">Dictado jurídico por voz (es-PE)</h2>
                <p className="mt-0.5 text-xs text-ink-2">
                  {speechSupported
                    ? "Tu navegador soporta reconocimiento de voz. Puedes decir «nuevo párrafo» o «punto aparte»."
                    : "Reconocimiento de voz del navegador no disponible en este entorno; puedes probar los comandos de inserción rápida."}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleVoiceDictation}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium ${
                  listening
                    ? "bg-risk-high-solid text-white"
                    : "bg-primary text-primary-fg"
                }`}
              >
                {listening ? (
                  <>
                    <MicOff className="h-4 w-4" aria-hidden="true" /> Detener dictado
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" aria-hidden="true" /> Iniciar dictado
                  </>
                )}
              </button>
            </div>

            {voiceNote && (
              <p role="status" className="mt-3 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-ink-2">
                {voiceNote}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="text-xs text-ink-2 self-center mr-1">Comandos rápidos:</span>
              {[
                { label: "+ Nuevo párrafo", text: "\n\n" },
                { label: "+ Otrosi digo", text: "\n\nPRIMER OTROSÍ DIGO: Que, solicito se tenga presente lo expuesto." },
                { label: "+ Por tanto", text: "\n\nPOR TANTO: A usted, señor Juez, pido proveer conforme a ley." },
                { label: "+ Cita art. 1346 CC", text: " (conforme al artículo 1346 del Código Civil)" },
              ].map((cmd) => (
                <button
                  key={cmd.label}
                  type="button"
                  onClick={() => insertVoiceCommand(cmd.text)}
                  className="rounded border border-border bg-surface-2 px-2 py-1 text-[11px] text-ink hover:bg-surface-3"
                >
                  {cmd.label}
                </button>
              ))}
            </div>

            <label className="mt-3 block text-xs text-ink-2">
              Texto dictado
              <textarea
                rows={8}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface p-3 text-sm leading-6 text-ink"
              />
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={sendDictationToChat}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Mejorar en el chat
              </button>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(transcript)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink hover:bg-surface-2"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copiar borrador
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
