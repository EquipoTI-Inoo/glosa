"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { WordEditor } from "@/components/editor/WordEditor";
import { meetingExamples } from "@/lib/data/meetings";
import { analyzeMeeting } from "@/lib/modules/meetings";
import type { MeetingAnalysis } from "@/lib/modules/types";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";

export function MeetingsView() {
  const router = useRouter();
  const { activeMatter, setActiveMatterId } = useWorkspace();
  const { deadlines, setDeadlines } = useOps();
  const [text, setText] = useState(meetingExamples[0].text);
  const [analysis, setAnalysis] = useState<MeetingAnalysis | null>(() => analyzeMeeting(meetingExamples[0].text));
  const [copied, setCopied] = useState(false);

  function loadExample(id: string) {
    const example = meetingExamples.find((item) => item.id === id);
    if (!example) return;
    setActiveMatterId(example.matterId);
    setText(example.text);
    setAnalysis(analyzeMeeting(example.text));
  }

  function sendToRadar() {
    if (!analysis) return;
    const created = analysis.agreements
      .filter((item) => item.dueDate)
      .map((item, index) => ({
        id: `mtg-${Date.now()}-${index}`,
        matterId: activeMatter.id,
        title: item.text,
        dueDate: item.dueDate,
        kind: "contractual" as const,
        materia: activeMatter.area,
        source: "Análisis de reunión",
        done: false,
      }));
    setDeadlines([...created, ...deadlines]);
    router.push("/plazos");
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto lg:grid lg:grid-cols-2 lg:overflow-hidden">
      <section className="flex shrink-0 flex-col border-b border-border lg:min-h-0 lg:shrink lg:overflow-hidden lg:border-b-0 lg:border-r">
        <div className="border-b border-border px-4 py-3">
          <h1 className="font-serif text-3xl">Notas y reuniones</h1>
          <p className="mt-1 text-sm text-ink-2">Pegue notas o una transcripción. Alexia propone la minuta; el abogado la revisa.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {meetingExamples.map((example) => (
              <button
                key={example.id}
                type="button"
                className="rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-surface-2"
                onClick={() => loadExample(example.id)}
              >
                {example.title}
              </button>
            ))}
          </div>
        </div>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-64 resize-none bg-card px-4 py-4 text-sm leading-6 lg:h-auto lg:min-h-[240px] lg:flex-1"
          aria-label="Notas de la reunión"
        />
        <div className="border-t border-border px-4 py-3">
          <button
            type="button"
            className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
            onClick={() => setAnalysis(analyzeMeeting(text))}
          >
            Generar minuta
          </button>
        </div>
      </section>

      <section className="p-4 lg:min-h-0 lg:overflow-y-auto">
        {!analysis ? (
          <p className="text-sm text-ink-2">Genere la minuta para ver acuerdos, riesgos y el correo.</p>
        ) : (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-medium">Minuta estructurada</h2>
              <div className="mt-2 h-[420px] overflow-hidden rounded-md border border-border">
                <WordEditor docId="reunion-minuta" title="Minuta de reunión" initialText={analysis.minute} />
              </div>
              <div className="mt-2">
                <SaveToCase kind="minuta" title="Minuta de reunión" body={analysis.minute} href="/reuniones" />
              </div>
            </div>
            <div>
              <h2 className="text-sm font-medium">Acuerdos y compromisos</h2>
              <ul className="mt-2 space-y-2">
                {analysis.agreements.map((item) => (
                  <li key={item.id} className="rounded-md border border-border px-3 py-2 text-sm">
                    <p>{item.text}</p>
                    <p className="mt-1 text-xs text-ink-2">
                      {item.owner}
                      {item.dueDate ? ` · ${item.dueDate}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-medium">Riesgos legales</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {analysis.risks.map((risk) => (
                  <li key={risk}>{risk}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-medium">Preguntas abiertas</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {analysis.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Borrador de correo</h2>
                <button
                  type="button"
                  className="rounded-md border border-border px-2.5 py-1 text-xs"
                  onClick={async () => {
                    await navigator.clipboard.writeText(analysis.email);
                    setCopied(true);
                  }}
                >
                  {copied ? "Copiado" : "Copiar"}
                </button>
              </div>
              <div className="mt-2 h-[380px] overflow-hidden rounded-md border border-border">
                <WordEditor docId="reunion-correo" title="Correo de seguimiento" initialText={analysis.email} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={sendToRadar}>
                Enviar tareas al radar
              </button>
              <SaveToCase kind="escrito" title="Correo de seguimiento" body={analysis.email} href="/reuniones" />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
