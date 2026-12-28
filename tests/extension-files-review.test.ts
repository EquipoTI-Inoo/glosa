import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

import { POST as extractRoute } from "../src/app/api/extract/route";
import { GET as getFile } from "../src/app/api/files/[id]/route";
import { PATCH as patchReview, POST as postReview } from "../src/app/api/review/route";
import { DEMO_FIRM_ID, memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { MAX_UPLOAD_BYTES } from "../src/lib/storage";
import { jsonRequest, loginAs, routeCtx } from "./helpers/http";

const ext = (file: string) => readFileSync(path.resolve("chrome-extension", file), "utf8");

describe("extensión de Chrome", () => {
  it("no pide acceso a todas las páginas ni inyecta el clipper en todas", () => {
    const manifest = JSON.parse(ext("manifest.json")) as {
      permissions: string[];
      host_permissions: string[];
      content_scripts: Array<{ matches: string[]; js: string[] }>;
    };
    expect(manifest.host_permissions).not.toContain("https://*/*");
    expect(manifest.host_permissions).not.toContain("http://*/*");
    expect(manifest.host_permissions).not.toContain("<all_urls>");
    expect(manifest.permissions).toContain("activeTab");
    expect(manifest.content_scripts.some((item) => item.js.includes("content-clipper.js"))).toBe(false);
    for (const script of manifest.content_scripts) {
      for (const match of script.matches) expect(match).toMatch(/meet\.google\.com|zoom\.us/);
    }
  });

  it("los content scripts no hacen fetch directo: lo hace el service worker", () => {
    expect(ext("content-meetings.js")).not.toMatch(/\bfetch\(/);
    expect(ext("content-meetings.js")).toMatch(/chrome\.runtime\.sendMessage/);
    expect(ext("content-clipper.js")).not.toMatch(/\bfetch\(/);
    expect(ext("background.js")).toMatch(/lexia-api/);
    expect(ext("background.js")).toMatch(/sender\.id !== chrome\.runtime\.id/);
  });

  it("el panel lateral y el widget no usan innerHTML ni insertAdjacentHTML", () => {
    for (const file of ["sidepanel.js", "content-meetings.js", "content-clipper.js", "background.js"]) {
      expect(ext(file)).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML/);
    }
    expect(ext("content-meetings.js")).toMatch(/Caso destino/);
  });
});

describe("archivos", () => {
  beforeEach(() => {
    resetMemoryStore();
    jar.clear();
  });

  it("POST /api/extract responde 413 si el archivo supera 15 MB", async () => {
    await loginAs(jar, "usr-mateo");
    const declared = new Request("http://localhost/api/extract", {
      method: "POST",
      headers: { "content-length": String(MAX_UPLOAD_BYTES * 2) },
      body: "x",
    });
    expect((await extractRoute(declared)).status).toBe(413);

    const form = new FormData();
    form.set("file", new File([new Uint8Array(MAX_UPLOAD_BYTES + 10)], "grande.txt", { type: "text/plain" }));
    const real = new Request("http://localhost/api/extract", { method: "POST", body: form });
    const response = await extractRoute(real);
    expect(response.status).toBe(413);
    expect((await response.json()).error).toMatch(/15 MB/);
  });

  it("GET /api/files/[id] envía X-Content-Type-Options: nosniff", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "lexia-files-"));
    vi.stubEnv("STORAGE_DIR", dir);
    try {
      writeFileSync(path.join(dir, "guardado.txt"), "contenido");
      await memoryStore.createDocument(DEMO_FIRM_ID, {
        id: "doc-1",
        caseId: "mat-0142",
        originalName: "nota.txt",
        storedName: "guardado.txt",
        mime: "text/plain",
        size: 9,
        createdAt: new Date().toISOString(),
      });
      await loginAs(jar, "usr-mateo");
      const response = await getFile(jsonRequest("/api/files/doc-1", "GET"), routeCtx({ id: "doc-1" }));
      expect(response.status).toBe(200);
      expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("M6 · Revisor persistente", () => {
  beforeEach(() => {
    resetMemoryStore();
    jar.clear();
  });

  it("cada revisión tiene su id, guarda el caso y los estados aplicado/descartado con el texto editado", async () => {
    await loginAs(jar, "usr-mateo");
    const contrato =
      "CONTRATO DE ARRENDAMIENTO. La renta mensual es de US$ 5,000. El arrendatario pagará una penalidad del 50% por cualquier retraso.";
    const first = await (await postReview(jsonRequest("/api/review", "POST", { text: contrato, caseId: "mat-0142" }))).json();
    const second = await (await postReview(jsonRequest("/api/review", "POST", { text: contrato }))).json();
    expect(first.reviewId).toMatch(/^rev-/);
    expect(second.reviewId).not.toBe(first.reviewId);
    expect(first.caseId).toBe("mat-0142");
    expect(first.findings.length).toBeGreaterThan(0);

    const finding = first.findings[0];
    const applied = await patchReview(
      jsonRequest("/api/review", "PATCH", {
        reviewId: first.reviewId,
        findingId: finding.id,
        status: "aplicado",
        proposed: "Texto corregido por el abogado",
      }),
    );
    expect(applied.status).toBe(200);
    const stored = await memoryStore.listFindings(DEMO_FIRM_ID, first.reviewId);
    expect(stored.find((item) => item.id === finding.id)).toMatchObject({
      status: "aplicado",
      proposed: "Texto corregido por el abogado",
    });
    // La segunda revisión no se pisó.
    const other = await memoryStore.listFindings(DEMO_FIRM_ID, second.reviewId);
    expect(other.find((item) => item.id === finding.id)?.status).toBe("abierto");

    const invalid = await patchReview(
      jsonRequest("/api/review", "PATCH", { reviewId: first.reviewId, findingId: finding.id, status: "borrado" }),
    );
    expect(invalid.status).toBe(400);
  });
});
