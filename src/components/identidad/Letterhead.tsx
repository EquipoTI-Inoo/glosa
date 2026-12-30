"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { loadTemplatePreview, type BrandingSnapshot, type TemplatePreview } from "@/lib/identidad/client-store";
import type { LetterheadChoice } from "@/lib/identidad/types";
import type { Client } from "@/lib/types";
import { cn } from "@/lib/cn";

type Generated = { name: string; lines: string[]; footer: string[]; logoAssetId: string | null; logoUrl: string | null };

function generatedFor(choice: LetterheadChoice, branding: BrandingSnapshot, clients: Client[], templateClientId?: string | null): Generated | null {
  const clientId = choice.source === "client" ? choice.clientId : templateClientId;
  if (clientId) {
    const client = clients.find((item) => item.id === clientId);
    if (!client) return null;
    return {
      name: client.name,
      lines: client.taxId ? [`${client.kind === "Persona Natural" ? "DNI" : "RUC"} ${client.taxId}`] : [],
      footer: [client.phone, client.email].filter(Boolean),
      logoAssetId: client.logoAssetId ?? null,
      logoUrl: null,
    };
  }
  const identity = branding.identity;
  return {
    name: identity.legalName || branding.firmName,
    lines: identity.ruc ? [`RUC ${identity.ruc}`] : [],
    footer: [identity.address, identity.phone, identity.email, identity.website].filter(Boolean),
    logoAssetId: identity.logoAssetId,
    logoUrl: branding.logoUrl,
  };
}

function GeneratedHeader({ data }: { data: Generated }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b-2 border-[#C2A15A] pb-3">
      <div className="min-w-0 shrink">
        {data.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.logoUrl} alt={`Logo de ${data.name}`} className="max-h-14 max-w-[190px] object-contain" />
        ) : data.logoAssetId ? (
          <ClientAvatar name={data.name} logoAssetId={data.logoAssetId} size="lg" />
        ) : (
          <ClientAvatar name={data.name} size="md" />
        )}
      </div>
      <div className="min-w-0 text-right">
        <p className="break-words font-serif text-[13px] font-bold leading-tight text-[#1B2F5B] sm:text-[15px]">{data.name}</p>
        {data.lines.map((line) => (
          <p key={line} className="text-[10px] text-[#5B6578] sm:text-[11px]">{line}</p>
        ))}
      </div>
    </div>
  );
}

function GeneratedFooter({ data }: { data: Generated }) {
  if (!data.footer.length) return null;
  return (
    <p className="border-t-2 border-[#C2A15A] pt-2 text-center text-[9.5px] leading-snug text-[#5B6578] sm:text-[10.5px]">
      {data.footer.join("  ·  ")}
    </p>
  );
}

/** HTML ya saneado por el servidor (letterheadPreview / sanitizeDocHtml). */
function Html({ html, className }: { html: string; className?: string }) {
  return <div className={cn("letterhead-html", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export type LetterheadParts = {
  status: "none" | "loading" | "ready" | "error";
  header: ReactNode;
  footer: ReactNode;
  label: string;
};

/** Encabezado y pie visuales de la hoja membretada elegida. */
export function useLetterheadParts(choice: LetterheadChoice, branding: BrandingSnapshot, clients: Client[]): LetterheadParts {
  const template = choice.source === "template" ? branding.templates.find((item) => item.id === choice.templateId) : undefined;
  const [preview, setPreview] = useState<{ key: string; data: TemplatePreview | null; error: boolean } | null>(null);
  const key = template ? `${template.id}:${template.assetId}` : "";

  useEffect(() => {
    if (!template || template.format !== "docx") return;
    let alive = true;
    loadTemplatePreview(template)
      .then((data) => alive && setPreview({ key: `${template.id}:${template.assetId}`, data, error: false }))
      .catch(() => alive && setPreview({ key: `${template.id}:${template.assetId}`, data: null, error: true }));
    return () => {
      alive = false;
    };
  }, [template]);

  if (choice.source === "none") return { status: "none", header: null, footer: null, label: "Sin hoja membretada" };
  if (choice.source === "template") {
    if (!template) {
      return branding.status === "ready"
        ? { status: "error", header: null, footer: null, label: "La hoja membretada ya no existe" }
        : { status: "loading", header: null, footer: null, label: "Cargando hoja membretada…" };
    }
    if (template.format === "docx") {
      const current = preview?.key === key ? preview : null;
      if (!current) return { status: "loading", header: null, footer: null, label: template.name };
      if (current.error || !current.data) return { status: "error", header: null, footer: null, label: template.name };
      return {
        status: "ready",
        header: current.data.headerHtml ? <Html html={current.data.headerHtml} /> : null,
        footer: current.data.footerHtml ? <Html html={current.data.footerHtml} /> : null,
        label: template.name,
      };
    }
    const data = generatedFor(choice, branding, clients, template.clientId);
    return {
      status: data ? "ready" : "error",
      header: data ? <GeneratedHeader data={data} /> : null,
      footer: data ? <GeneratedFooter data={data} /> : null,
      label: `${template.name} (PDF de referencia: se usan el logo y los datos guardados)`,
    };
  }
  const data = generatedFor(choice, branding, clients);
  if (!data) return { status: "error", header: null, footer: null, label: "Cliente no encontrado" };
  return {
    status: "ready",
    header: <GeneratedHeader data={data} />,
    footer: <GeneratedFooter data={data} />,
    label: choice.source === "firm" ? "Membrete del estudio" : `Membrete de ${data.name}`,
  };
}

export function LetterheadHtmlPreview({ preview }: { preview: TemplatePreview }) {
  return (
    <div className="letterhead-sheet mx-auto w-full max-w-[210mm] rounded-[12px] border border-border bg-white p-5 text-[#111D36] shadow-sm sm:p-8">
      {preview.headerHtml ? <Html html={preview.headerHtml} className="mb-4" /> : null}
      <Html html={preview.bodyHtml || "<p>(Sin contenido en el cuerpo)</p>"} className="letterhead-body" />
      {preview.footerHtml ? <Html html={preview.footerHtml} className="mt-6" /> : null}
    </div>
  );
}
