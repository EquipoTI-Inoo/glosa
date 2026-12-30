import { beforeEach, describe, expect, it, vi } from "vitest";
import { unzipSync, strFromU8 } from "fflate";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

import { GET as getIdentity, PUT as putIdentity } from "../src/app/api/identidad/route";
import { GET as getAsset } from "../src/app/api/identidad/archivos/[id]/route";
import { GET as listTemplates, POST as postTemplate } from "../src/app/api/plantillas/route";
import { DELETE as deleteTemplate, PATCH as patchTemplate } from "../src/app/api/plantillas/[id]/route";
import { GET as previewTemplate } from "../src/app/api/plantillas/[id]/vista/route";
import { POST as postClientLogo } from "../src/app/api/clients/[id]/logo/route";
import { POST as exportDocx } from "../src/app/api/export-docx/route";
import { checkUpload, MAX_LOGO_BYTES } from "../src/lib/identidad/files";
import { fillPlaceholders, buildPlaceholderValues } from "../src/lib/identidad/placeholders";
import { demoAssetBytes } from "../src/lib/identidad/demo-assets";
import { memoryStore, resetMemoryStore } from "../src/lib/db/memory";
import { jsonRequest, loginAs, routeCtx, seedSecondFirm } from "./helpers/http";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const LOGOS = ["png", "jpeg", "svg"] as const;

function svg(body: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${body}</svg>`);
}

function upload(url: string, file: File, extra: Record<string, string> = {}, method = "POST") {
  const form = new FormData();
  form.set("file", file);
  for (const [key, value] of Object.entries(extra)) form.set(key, value);
  return new Request(`http://localhost${url}`, { method, body: form });
}

describe("Identidad y plantillas · validaciones de archivos", () => {
  it("acepta PNG real y rechaza un archivo renombrado", () => {
    expect(checkUpload({ name: "logo.png", type: "image/png", bytes: PNG }, LOGOS, MAX_LOGO_BYTES).ok).toBe(true);
    const fake = checkUpload({ name: "logo.png", type: "image/png", bytes: Buffer.from("no soy una imagen") }, LOGOS, MAX_LOGO_BYTES);
    expect(fake.ok).toBe(false);
  });

  it("rechaza logos demasiado grandes y vacíos", () => {
    const big = Buffer.concat([PNG, Buffer.alloc(MAX_LOGO_BYTES)]);
    const result = checkUpload({ name: "logo.png", type: "image/png", bytes: big }, LOGOS, MAX_LOGO_BYTES);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(413);
    expect(checkUpload({ name: "logo.png", type: "image/png", bytes: Buffer.alloc(0) }, LOGOS, MAX_LOGO_BYTES).ok).toBe(false);
  });

  it("rechaza SVG con scripts, manejadores, foreignObject, enlaces javascript y entidades", () => {
    const bad = [
      "<script>alert(1)</script>",
      '<rect onload="alert(1)" width="5" height="5"/>',
      "<foreignObject><body>x</body></foreignObject>",
      '<a href="javascript:alert(1)"><rect width="5" height="5"/></a>',
      '<use href="https://evil.example/x.svg#a"/>',
    ];
    for (const body of bad) {
      const result = checkUpload({ name: "logo.svg", type: "image/svg+xml", bytes: svg(body) }, LOGOS, MAX_LOGO_BYTES);
      expect(result.ok, body).toBe(false);
    }
    const entity = Buffer.from(
      '<!DOCTYPE svg [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;&a;&a;">]><svg xmlns="http://www.w3.org/2000/svg">&b;</svg>',
    );
    expect(checkUpload({ name: "logo.svg", type: "image/svg+xml", bytes: entity }, LOGOS, MAX_LOGO_BYTES).ok).toBe(false);
    expect(checkUpload({ name: "logo.svg", type: "image/svg+xml", bytes: svg('<rect width="5" height="5" fill="#1B2F5B"/>') }, LOGOS, MAX_LOGO_BYTES).ok).toBe(true);
  });

  it("rechaza un DOCX que no es un documento Word", () => {
    const zip = Buffer.from("PK\x03\x04resto", "latin1");
    expect(checkUpload({ name: "plantilla.docx", type: "", bytes: zip }, ["docx", "pdf"], 10 * 1024 * 1024).ok).toBe(false);
  });

  it("completa los campos {{…}} conocidos y deja visibles los demás", () => {
    const values = buildPlaceholderValues({ identity: { legalName: "Vargas & Asociados" }, matter: { code: "EXP-1", title: "Caso", forum: "", counterparty: "", area: "", lawyer: "", client: "Andinas" } });
    const out = fillPlaceholders("{{cliente}} / {{ expediente }} / {{desconocido}} / {{estudio}}", values);
    expect(out).toBe("Andinas / EXP-1 / {{desconocido}} / Vargas & Asociados");
  });
});

describe("Identidad y plantillas · permisos y aislamiento por estudio", () => {
  beforeEach(async () => {
    resetMemoryStore();
    jar.clear();
    await seedSecondFirm();
  });

  it("un abogado no puede editar la identidad ni subir plantillas; un socio sí", async () => {
    await loginAs(jar, "usr-mateo");
    const denied = await putIdentity(jsonRequest("/api/identidad", "PUT", { legalName: "X" }));
    expect(denied.status).toBe(403);
    const deniedTpl = await postTemplate(
      upload("/api/plantillas", new File([await demoAssetBytes("oficio-juzgado")], "o.docx"), { name: "O", kind: "oficio" }),
    );
    expect(deniedTpl.status).toBe(403);

    await loginAs(jar, "usr-elena");
    const ok = await putIdentity(jsonRequest("/api/identidad", "PUT", { legalName: "Vargas & Asociados", ruc: "20601234567" }));
    expect(ok.status).toBe(200);
    const bad = await putIdentity(jsonRequest("/api/identidad", "PUT", { ruc: "123" }));
    expect(bad.status).toBe(400);
    const view = await getIdentity();
    expect(((await view.json()) as { identity: { legalName: string } }).identity.legalName).toBe("Vargas & Asociados");
  });

  it("otro estudio no ve ni usa logos, plantillas ni identidad ajenos", async () => {
    await loginAs(jar, "usr-elena");
    const templates = ((await (await listTemplates(new Request("http://localhost/api/plantillas"))).json()) as { templates: Array<{ id: string; assetId: string }> }).templates;
    expect(templates.length).toBeGreaterThan(0);
    const target = templates[0];

    await loginAs(jar, "usr-otro-socio");
    const theirs = ((await (await listTemplates(new Request("http://localhost/api/plantillas"))).json()) as { templates: unknown[] }).templates;
    expect(theirs).toHaveLength(0);
    expect((await getAsset(new Request(`http://localhost/api/identidad/archivos/${target.assetId}`), routeCtx({ id: target.assetId }))).status).toBe(404);
    expect((await previewTemplate(new Request(`http://localhost/api/plantillas/${target.id}/vista`), routeCtx({ id: target.id }))).status).toBe(404);
    expect((await patchTemplate(jsonRequest(`/api/plantillas/${target.id}`, "PATCH", { name: "Robada" }), routeCtx({ id: target.id }))).status).toBe(404);
    expect((await deleteTemplate(new Request(`http://localhost/api/plantillas/${target.id}`, { method: "DELETE" }), routeCtx({ id: target.id }))).status).toBe(404);
    expect((await postClientLogo(upload("/api/clients/cli-andinas/logo", new File([PNG], "l.png", { type: "image/png" })), routeCtx({ id: "cli-andinas" }))).status).toBe(404);
    const identity = (await (await getIdentity()).json()) as { identity: { legalName: string } };
    expect(identity.identity.legalName).not.toContain("Vargas");

    const membrete = templates.find((item) => item.id === "tpl-demo-membrete-estudio") ?? target;
    const exported = await exportDocx(
      jsonRequest("/api/export-docx", "POST", { title: "X", text: "Hola", letterhead: { source: "template", templateId: membrete.id } }),
    );
    expect(exported.status).toBe(404);
    const clientLh = await exportDocx(
      jsonRequest("/api/export-docx", "POST", { title: "X", text: "Hola", letterhead: { source: "client", clientId: "cli-andinas" } }),
    );
    expect(clientLh.status).toBe(404);
  });

  it("sirve los SVG con cabeceras seguras y sin exponer rutas", async () => {
    await loginAs(jar, "usr-elena");
    const res = await getAsset(new Request("http://localhost/api/identidad/archivos/ast-demo-logo-estudio"), routeCtx({ id: "ast-demo-logo-estudio" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy") ?? "").toContain("sandbox");
    expect(await res.text()).not.toContain("storage/");
  });

  it("sube el logo de un cliente y lo devuelve en su ficha", async () => {
    await loginAs(jar, "usr-mateo");
    const res = await postClientLogo(upload("/api/clients/cli-austral/logo", new File([PNG], "logo.png", { type: "image/png" })), routeCtx({ id: "cli-austral" }));
    expect([200, 201]).toContain(res.status);
    const { logoAssetId } = (await res.json()) as { logoAssetId: string };
    expect((await memoryStore.getClient((await memoryStore.findUserById("usr-mateo"))!.firmId, "cli-austral"))?.logoAssetId).toBe(logoAssetId);
    const bad = await postClientLogo(upload("/api/clients/cli-austral/logo", new File([Buffer.from("<html>")], "logo.png", { type: "image/png" })), routeCtx({ id: "cli-austral" }));
    expect(bad.status).toBe(400);
  });
});

describe("Exportación DOCX con hoja membretada", () => {
  beforeEach(async () => {
    resetMemoryStore();
    jar.clear();
    await loginAs(jar, "usr-elena");
  });

  it("usa el .docx subido como base y conserva su encabezado y pie", async () => {
    const base = unzipSync(new Uint8Array(await demoAssetBytes("membrete-estudio")));
    const baseParts = Object.keys(base).filter((name) => /^word\/(header|footer)\d*\.xml$/.test(name));
    expect(baseParts.length).toBeGreaterThan(0);

    const res = await exportDocx(
      jsonRequest("/api/export-docx", "POST", {
        title: "Oficio",
        text: "CONTENIDO-DE-PRUEBA del oficio",
        letterhead: { source: "template", templateId: "tpl-demo-membrete-estudio" },
      }),
    );
    expect(res.status).toBe(200);
    const out = unzipSync(new Uint8Array(await res.arrayBuffer()));
    for (const part of baseParts) expect(Object.keys(out)).toContain(part);
    const doc = strFromU8(out["word/document.xml"]);
    expect(doc).toContain("CONTENIDO-DE-PRUEBA");
    expect(doc).toContain("headerReference");
    const headers = baseParts.map((part) => strFromU8(out[part])).join(" ");
    expect(headers).not.toContain("{{estudio}}");
    expect(headers + strFromU8(out["word/document.xml"])).toContain("Vargas");
  });

  it("genera encabezado y pie con el logo y los datos del estudio", async () => {
    const res = await exportDocx(
      jsonRequest("/api/export-docx", "POST", { title: "Carta", text: "Texto de la carta", letterhead: { source: "firm" } }),
    );
    expect(res.status).toBe(200);
    const out = unzipSync(new Uint8Array(await res.arrayBuffer()));
    const names = Object.keys(out);
    expect(names.some((name) => /^word\/header\d*\.xml$/.test(name))).toBe(true);
    expect(names.some((name) => /^word\/footer\d*\.xml$/.test(name))).toBe(true);
    expect(names.some((name) => name.startsWith("word/media/"))).toBe(true);
    const header = names.filter((name) => /^word\/header\d*\.xml$/.test(name)).map((name) => strFromU8(out[name])).join(" ");
    expect(header).toContain("Vargas");
  });

  it("sin hoja membretada exporta como antes", async () => {
    const res = await exportDocx(jsonRequest("/api/export-docx", "POST", { title: "Simple", text: "Texto simple" }));
    expect(res.status).toBe(200);
    const out = unzipSync(new Uint8Array(await res.arrayBuffer()));
    expect(strFromU8(out["word/document.xml"])).toContain("Texto simple");
  });
});
