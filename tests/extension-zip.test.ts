import { describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
  headers: async () => new Headers(),
}));

import { inflateRawSync } from "node:zlib";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildExtensionZip, crc32 } from "@/lib/extension/zip";
import { GET } from "@/app/api/extension/download/route";
import { loginAs } from "./helpers/http";

function listZip(zip: Buffer) {
  const names: { name: string; ok: boolean }[] = [];
  let offset = 0;
  while (zip.readUInt32LE(offset) === 0x04034b50) {
    const method = zip.readUInt16LE(offset + 8);
    const crc = zip.readUInt32LE(offset + 14);
    const csize = zip.readUInt32LE(offset + 18);
    const nameLen = zip.readUInt16LE(offset + 26);
    const extraLen = zip.readUInt16LE(offset + 28);
    const name = zip.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const start = offset + 30 + nameLen + extraLen;
    const data = method === 8 ? inflateRawSync(zip.subarray(start, start + csize)) : zip.subarray(start, start + csize);
    names.push({ name, ok: crc32(data) === crc });
    offset = start + csize;
  }
  return names;
}

describe("zip de la extensión de Chrome", () => {
  it("incluye manifest y archivos de la extensión bajo lexia-chrome-extension/", async () => {
    const { zip, version, files } = await buildExtensionZip();
    expect(version).toBe("0.4.0");
    expect(files).toContain("manifest.json");
    const entries = listZip(zip);
    expect(entries.length).toBe(files.length);
    expect(entries.every((e) => e.ok)).toBe(true);
    expect(entries.every((e) => e.name.startsWith("lexia-chrome-extension/"))).toBe(true);
  });

  it("excluye archivos de desarrollo y ocultos", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "lexia-ext-"));
    const dir = path.join(root, "chrome-extension");
    await mkdir(path.join(dir, "node_modules"), { recursive: true });
    await mkdir(path.join(dir, "tests"), { recursive: true });
    await writeFile(path.join(dir, "manifest.json"), JSON.stringify({ version: "0.4.0" }));
    await writeFile(path.join(dir, "background.js"), "// ok");
    await writeFile(path.join(dir, ".env"), "SECRET=1");
    await writeFile(path.join(dir, "background.js.map"), "{}");
    await writeFile(path.join(dir, "dev.ts"), "");
    await writeFile(path.join(dir, "node_modules", "x.js"), "");
    await writeFile(path.join(dir, "tests", "a.js"), "");
    const { files } = await buildExtensionZip(root);
    expect(files.sort()).toEqual(["background.js", "manifest.json"]);
  });

  it("la descarga exige sesión", async () => {
    jar.clear();
    const response = await GET();
    expect(response.status).toBe(401);
  });

  it("con sesión entrega el .zip como descarga", async () => {
    await loginAs(jar, "usr-elena");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(response.headers.get("content-disposition")).toContain("lexia-chrome-extension.zip");
    const body = Buffer.from(await response.arrayBuffer());
    expect(listZip(body).some((e) => e.name === "lexia-chrome-extension/manifest.json")).toBe(true);
    jar.clear();
  });
});
