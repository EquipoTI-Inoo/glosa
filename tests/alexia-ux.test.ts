import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ENTITY_LOGO_KEYS, entityLogoNeedsLabel } from "@/components/public/EntityLogoMark";
import { FEATURED_ENTITIES, MODULES } from "@/lib/public/content";

const ROOT = path.resolve(__dirname, "..");
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");

describe("personaje y controles de Alexia", () => {
  it("define el avatar abstracto con tamaños, ánimos y respeto a movimiento reducido", () => {
    const avatar = read("src/components/alexia/AlexiaAvatar.tsx");
    const css = read("src/app/globals.css");
    expect(avatar).toContain('size?: AlexiaAvatarSize');
    expect(avatar).toContain('"xs" | "sm" | "md" | "lg" | "xl"');
    expect(avatar).toContain('"idle" | "thinking" | "active" | "happy" | "curious"');
    expect(avatar).toContain("eyePath");
    expect(css).toContain(".alexia-avatar.is-happy");
    expect(css).toContain(".alexia-avatar.is-curious");
    expect(css).toContain(".tour-speech::before");
    expect(avatar).not.toMatch(/emoji|robot|avatar humano/i);
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain(".alexia-avatar.is-idle");
  });

  it("compacta la cabecera del panel y deja un botón flotante al minimizar", () => {
    const drawer = read("src/components/alexia/AlexiaDrawer.tsx");
    const fab = read("src/components/alexia/AlexiaFab.tsx");
    expect(drawer).toContain('aria-label="Nueva conversación"');
    expect(drawer).toContain('aria-label="Abrir chat completo"');
    expect(drawer).toContain('aria-label="Minimizar Alexia"');
    expect(drawer).toContain('aria-label="Cerrar panel"');
    expect(drawer).not.toContain("Conversación nueva");
    expect(drawer).not.toContain("Ocultar barra");
    expect(drawer).not.toContain("Ver completo");
    expect(fab).toContain('aria-label="Abrir Alexia"');
    expect(fab).toContain("setAlexiaOpen(true)");
    expect(fab).toContain('href="/chat"');
  });

  it("integra el personaje en el chat, la barra inferior y la web pública", () => {
    expect(read("src/components/chat/ChatView.tsx")).toContain("<AlexiaAvatar");
    expect(read("src/components/alexia/AlexiaAskBar.tsx")).toContain("<AlexiaAvatar");
    expect(read("src/components/public/home/HomeView.tsx")).toContain("<AlexiaAvatar");
    expect(read("src/app/(public)/alexia/page.tsx")).toContain("<AlexiaAvatar");
    expect(read("src/components/public/mockups/panels.tsx")).toContain("<AlexiaAvatar");
    expect(read("src/components/public/AlexiaHeroDemo.tsx")).toContain("<AlexiaAvatar");
  });
});

describe("vista amplia del redactor", () => {
  it("ofrece ampliar el editor de /redactor sin perder el documento", () => {
    const editor = read("src/components/editor/WordEditor.tsx");
    const redactor = read("src/components/redactor/RedactorView.tsx");
    expect(redactor).toContain("allowExpand");
    expect(editor).toContain('aria-label="Ampliar editor"');
    expect(editor).toContain('title="Ampliar editor"');
    expect(editor).toContain("createPortal");
    expect(editor).toContain('event.key === "Escape"');
    expect(editor).toContain("contenido-principal");
    expect(editor).toContain("Exportar .docx");
  });
});

describe("tiras de la portada", () => {
  it("asigna un icono a cada módulo de la marquesina", () => {
    const home = read("src/components/public/home/HomeView.tsx");
    for (const name of MODULES) {
      const quoted = home.includes(`"${name}"`);
      const bareKey = /^[A-Za-zÁÉÍÓÚáéíóúñÑ]+$/.test(name) && home.includes(`${name}:`);
      expect(quoted || bareKey, name).toBe(true);
    }
    expect(home).toContain("MODULE_ICONS");
    expect(home).toContain("<Icon ");
  });

  it("da un emblema a cada entidad destacada y conserva la nota de referencia", () => {
    for (const entity of FEATURED_ENTITIES) {
      expect(ENTITY_LOGO_KEYS).toContain(entity.short);
    }
    const home = read("src/components/public/home/HomeView.tsx");
    expect(home).toContain("<EntityLogoMark");
    expect(home).toContain("entityLogoNeedsLabel");
    expect(home).toContain(
      "Entidades del directorio jurídico peruano de LexIA ({DIRECTORY_COUNT_LABEL}), como referencia temática; no implica integración con sus sistemas.",
    );
  });

  it("usa logotipos oficiales estáticos y conserva los 20 archivos de entidades", () => {
    const mark = read("src/components/public/EntityLogoMark.tsx");
    expect(mark).toContain("<img");
    expect(mark).toContain('src={logo.src}');
    expect(mark).not.toContain("<svg");
    expect(ENTITY_LOGO_KEYS).toHaveLength(20);
    expect(entityLogoNeedsLabel("Corte Suprema")).toBe(true);
    expect(entityLogoNeedsLabel("Tribunal Fiscal")).toBe(true);
    expect(entityLogoNeedsLabel("ANPD")).toBe(true);
    expect(entityLogoNeedsLabel("SUNAT")).toBe(false);

    const expected = [
      "poder-judicial.png",
      "corte-suprema.png",
      "tribunal-constitucional.png",
      "congreso-de-la-republica.png",
      "sunat.svg",
      "tribunal-fiscal.png",
      "indecopi.png",
      "osce.png",
      "oece.png",
      "smv.png",
      "sbs.svg",
      "sunarp.png",
      "sunafil.png",
      "oefa.png",
      "minjusdh.png",
      "anpd.png",
      "contraloria.png",
      "defensoria-del-pueblo.png",
      "jne.png",
      "bcrp.png",
    ];
    const dir = path.join(ROOT, "public/logos/entidades");
    const files = readdirSync(dir);
    expect(files.sort()).toEqual([...expected].sort());
    for (const file of expected) {
      const full = path.join(dir, file);
      expect(existsSync(full), file).toBe(true);
      expect(statSync(full).size, file).toBeGreaterThan(0);
      expect(mark).toContain(`/logos/entidades/${file}`);
    }
  });
});
