import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { NextConfig } from "next";
import * as nextConfigModule from "../next.config";
import robots, { AI_AGENTS } from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as llmsGet } from "@/app/llms.txt/route";
import { POST as demoPost } from "@/app/api/demo/route";
import { proxy } from "@/proxy";
import { resetRateLimit, DEMO_RATE_LIMIT } from "@/lib/demo/rate-limit";
import { memoryDemoRequests, resetMemoryDemoRequests } from "@/lib/demo/store";
import { MAX_BODY_BYTES } from "@/lib/demo/validate";
import { BLOG_SLUGS } from "@/lib/blog/slugs";
import { BRAND_ASSET_VERSION } from "@/lib/brand-assets";
import { getPost, POSTS, tableOfContents, wordCount } from "@/lib/blog/posts";
import { HOME_FAQ } from "@/lib/public/content";
import { FEATURE_PAGES } from "@/lib/public/features";
import { PUBLIC_PAGES } from "@/lib/seo/public-routes";
import { blogPostingLd, breadcrumbLd, faqLd, organizationLd, softwareLd, websiteLd } from "@/lib/seo/jsonld";
import { CANONICAL_ORIGIN, PRIVATE_ROUTES, robotsHeaderRules, wwwRedirectRules } from "@/lib/seo/http-rules";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo/site";

const nextConfig = ("default" in nextConfigModule ? nextConfigModule.default : nextConfigModule) as NextConfig;

const ROOT = path.resolve(__dirname, "..");
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

describe("robots.txt", () => {
  it("permite buscadores y bots de IA, bloquea solo /api/ y declara el sitemap absoluto", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const agents = rules.map((rule) => rule.userAgent);
    expect(agents).toContain("*");
    for (const bot of ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
      expect(agents).toContain(bot);
    }
    expect(AI_AGENTS.length).toBeGreaterThanOrEqual(6);
    for (const rule of rules) {
      expect(rule.allow).toBe("/");
      expect(rule.disallow).toEqual(["/api/"]);
    }
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(String(r.sitemap)).toMatch(/^https:\/\//);
  });

  it("no bloquea las páginas HTML privadas (se excluyen con noindex)", () => {
    const text = JSON.stringify(robots());
    for (const route of ["/login", "/inicio", "/chat"]) expect(text).not.toContain(`"${route}"`);
  });
});

describe("sitemap.xml", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("incluye todas las rutas públicas y los 6 artículos con URL absoluta", () => {
    for (const p of PUBLIC_PAGES) expect(urls).toContain(absoluteUrl(p.path));
    for (const slug of BLOG_SLUGS) expect(urls).toContain(`${SITE_URL}/blog/${slug}`);
    expect(urls).toHaveLength(PUBLIC_PAGES.length + 6);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("solo contiene URLs canónicas sin barra final y sin rutas privadas", () => {
    for (const url of urls) {
      expect(url.startsWith(`${SITE_URL}/`)).toBe(true);
      if (url !== `${SITE_URL}/`) expect(url.endsWith("/")).toBe(false);
      const pathname = new URL(url).pathname;
      for (const priv of [...PRIVATE_ROUTES, "/api"]) {
        expect(pathname === priv || pathname.startsWith(`${priv}/`)).toBe(false);
      }
    }
    expect(urls.some((u) => u.includes("/precios") || u.includes("/terminos"))).toBe(false);
  });

  it("usa fechas fijas (prerenderizable) y válidas", () => {
    for (const e of entries) {
      const d = e.lastModified as Date;
      expect(d).toBeInstanceOf(Date);
      expect(Number.isNaN(d.getTime())).toBe(false);
    }
  });
});

describe("llms.txt", () => {
  it("responde texto plano con la entidad, módulos, cobertura prudente y artículos", async () => {
    const res = llmsGet();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    const text = await res.text();
    expect(text.startsWith("# LexIA")).toBe(true);
    expect(text).toContain("Alexia");
    expect(text).toContain("Revisor y redline");
    expect(text).toContain("Equipo IA");
    expect(text).toContain("2,295");
    expect(text).toContain("no implica integración");
    expect(text).toContain("de demostración");
    for (const slug of BLOG_SLUGS) expect(text).toContain(`${SITE_URL}/blog/${slug}`);
    for (const p of ["/funcionalidades", "/alexia", "/fuentes-juridicas", "/seguridad", "/demo", "/privacidad"]) {
      expect(text).toContain(`${SITE_URL}${p}`);
    }
    expect(text).not.toMatch(/CONFIRMAR|oficial y actualizad/i);
  });
});

function demoRequest(body: unknown, { ip = "203.0.113.1", raw, headers = {} }: { ip?: string; raw?: string; headers?: Record<string, string> } = {}) {
  return new Request("http://localhost/api/demo", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, ...headers },
    body: raw ?? JSON.stringify(body),
  });
}

const VALID = {
  name: "Ana Pérez",
  firm: "Estudio Ejemplo",
  email: "ana@estudio.pe",
  message: "Queremos revisar contratos de arrendamiento.",
  phone: "+51 999 999 999",
  teamSize: "2 a 10",
};

describe("POST /api/demo", () => {
  const originalDb = process.env.DATABASE_URL;
  beforeEach(() => {
    delete process.env.DATABASE_URL;
    resetRateLimit();
    resetMemoryDemoRequests();
  });
  afterEach(() => {
    if (originalDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDb;
    vi.restoreAllMocks();
  });

  it("guarda una solicitud válida en memoria cuando no hay base de datos (sin 500)", async () => {
    const res = await demoPost(demoRequest({ ...VALID, source: "demo-page" }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data).toMatchObject({ ok: true, stored: "memory" });
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(memoryDemoRequests()).toHaveLength(1);
    expect(memoryDemoRequests()[0]).toMatchObject({ name: "Ana Pérez", firm: "Estudio Ejemplo", email: "ana@estudio.pe", source: "demo-page" });
  });

  it("valida en español y no guarda datos inválidos", async () => {
    const res = await demoPost(demoRequest({ name: "", firm: "", email: "no-es-correo", message: "corto", teamSize: "999" }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Revisa los campos marcados.");
    expect(data.fields.name).toBe("Ingresa tu nombre.");
    expect(data.fields.firm).toMatch(/estudio/);
    expect(data.fields.email).toMatch(/correo válido/);
    expect(data.fields.message).toMatch(/al menos 10 caracteres/);
    expect(data.fields.teamSize).toMatch(/Selecciona/);
    expect(memoryDemoRequests()).toHaveLength(0);
  });

  it("honeypot lleno: responde 200 sin guardar", async () => {
    const res = await demoPost(demoRequest({ ...VALID, website: "https://spam.example" }));
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
    expect(memoryDemoRequests()).toHaveLength(0);
  });

  it("aplica rate limit por IP (5 cada 10 minutos) con 429 en español", async () => {
    for (let i = 0; i < DEMO_RATE_LIMIT.max; i++) {
      expect((await demoPost(demoRequest(VALID, { ip: "198.51.100.7" }))).status).toBe(201);
    }
    const blocked = await demoPost(demoRequest(VALID, { ip: "198.51.100.7" }));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await blocked.json()).error).toMatch(/demasiadas solicitudes/);
    // Otra IP no se ve afectada.
    expect((await demoPost(demoRequest(VALID, { ip: "198.51.100.8" }))).status).toBe(201);
  });

  it("rechaza cuerpos demasiado grandes, JSON inválido y otros content-type", async () => {
    const big = await demoPost(demoRequest(null, { raw: JSON.stringify({ ...VALID, message: "x".repeat(MAX_BODY_BYTES) }) }));
    expect(big.status).toBe(413);
    expect((await big.json()).error).toMatch(/demasiado grande/);
    const broken = await demoPost(demoRequest(null, { raw: "{no-json" }));
    expect(broken.status).toBe(400);
    const form = await demoPost(demoRequest(null, { raw: "name=a", headers: { "content-type": "application/x-www-form-urlencoded" } }));
    expect(form.status).toBe(415);
  });

  it("con base de datos configurada inserta en demo_requests y responde 503 (no 500) si falla", async () => {
    process.env.DATABASE_URL = "postgres://usuario:clave@localhost:1/lexia";
    const pg = await import("@/lib/db/postgres");
    const query = vi.fn().mockResolvedValue({ rows: [] });
    vi.spyOn(pg, "getPgPool").mockReturnValue({ query } as never);
    const ok = await demoPost(demoRequest(VALID, { ip: "192.0.2.10" }));
    expect(ok.status).toBe(201);
    expect((await ok.json()).stored).toBe("database");
    expect(query.mock.calls[0][0]).toMatch(/INSERT INTO demo_requests/);

    query.mockRejectedValueOnce(new Error("relation does not exist"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failed = await demoPost(demoRequest(VALID, { ip: "192.0.2.11" }));
    expect(failed.status).toBe(503);
    expect((await failed.json()).error).toMatch(/No pudimos registrar/);
  });
});

describe("migración 006_demo_requests.sql", () => {
  const file = path.join(ROOT, "db", "migrations", "006_demo_requests.sql");
  const sql = readFileSync(file, "utf8");

  it("existe y crea demo_requests con las columnas esperadas", () => {
    expect(statSync(file).isFile()).toBe(true);
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS demo_requests/);
    for (const col of ["id", "name", "firm", "email", "message", "source", "created_at"]) {
      expect(sql).toMatch(new RegExp(`\\n\\s+${col}\\s`));
    }
  });

  it("es idempotente: todo CREATE/ALTER usa IF NOT EXISTS y no hay DROP", () => {
    const statements = sql.replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
    expect(statements.length).toBeGreaterThan(3);
    for (const st of statements) {
      if (/^CREATE/i.test(st)) expect(st).toMatch(/IF NOT EXISTS/i);
      if (/^ALTER TABLE/i.test(st)) expect(st).toMatch(/ADD COLUMN IF NOT EXISTS/i);
      expect(st).not.toMatch(/\bDROP\b/i);
    }
    expect(sql).toMatch(/CREATE INDEX IF NOT EXISTS demo_requests_created_at_idx/);
  });

  it("sigue el orden de migraciones existente y 007_qa_hardening.sql también es idempotente", () => {
    const files = readdirSync(path.join(ROOT, "db", "migrations")).filter((f) => f.endsWith(".sql")).sort();
    expect(files).toContain("006_demo_requests.sql");
    expect(files).toContain("007_qa_hardening.sql");
    expect(files.indexOf("006_demo_requests.sql")).toBeLessThan(files.indexOf("007_qa_hardening.sql"));
    const sql007 = readFileSync(path.join(ROOT, "db", "migrations", "007_qa_hardening.sql"), "utf8");
    const statements = sql007.replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
    expect(statements.length).toBeGreaterThan(3);
    for (const st of statements) {
      if (/^CREATE/i.test(st)) expect(st).toMatch(/IF NOT EXISTS/i);
      if (/^ALTER TABLE/i.test(st) && /ADD COLUMN/i.test(st)) expect(st).toMatch(/ADD COLUMN IF NOT EXISTS/i);
      expect(st).not.toMatch(/\bDROP\b/i);
    }
  });
});

describe("metadata de páginas públicas", () => {
  it("pageMetadata genera canonical absoluto, OG es_PE y Twitter summary_large_image 1200×630", () => {
    const m = pageMetadata({ title: "Prueba | LexIA", description: "Descripción", path: "/seguridad/" });
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/seguridad`);
    const og = m.openGraph as Record<string, unknown>;
    expect(og.locale).toBe("es_PE");
    expect(og.url).toBe(`${SITE_URL}/seguridad`);
    const image = (og.images as { url: string; width: number; height: number }[])[0];
    expect(image).toMatchObject({ url: `${SITE_URL}/og/lexia-og.jpg?v=${BRAND_ASSET_VERSION}`, width: 1200, height: 630 });
    expect((m.twitter as Record<string, unknown>).card).toBe("summary_large_image");
    expect(absoluteUrl("/")).toBe(`${SITE_URL}/`);
    expect(SITE_URL.endsWith("/")).toBe(false);
  });

  const pages: [string, string][] = [
    ["/", "@/app/(public)/page"],
    ["/funcionalidades", "@/app/(public)/funcionalidades/page"],
    ["/funcionalidades/revisor-de-contratos", "@/app/(public)/funcionalidades/revisor-de-contratos/page"],
    ["/funcionalidades/jurisprudencia-y-normas", "@/app/(public)/funcionalidades/jurisprudencia-y-normas/page"],
    ["/funcionalidades/redactor", "@/app/(public)/funcionalidades/redactor/page"],
    ["/funcionalidades/asistente-documental", "@/app/(public)/funcionalidades/asistente-documental/page"],
    ["/funcionalidades/expedientes-y-plazos", "@/app/(public)/funcionalidades/expedientes-y-plazos/page"],
    ["/alexia", "@/app/(public)/alexia/page"],
    ["/fuentes-juridicas", "@/app/(public)/fuentes-juridicas/page"],
    ["/seguridad", "@/app/(public)/seguridad/page"],
    ["/demo", "@/app/(public)/demo/page"],
    ["/blog", "@/app/(public)/blog/page"],
    ["/privacidad", "@/app/(public)/privacidad/page"],
  ];

  it("cada página pública tiene title ≤ 60, description ≤ 155, canonical único y OG es_PE", async () => {
    const canonicals = new Set<string>();
    const titles = new Set<string>();
    for (const [route, mod] of pages) {
      const { metadata } = (await import(/* @vite-ignore */ mod)) as { metadata: import("next").Metadata };
      const title = (metadata.title as { absolute: string }).absolute;
      expect(title.length, route).toBeLessThanOrEqual(60);
      expect(title).toMatch(/\| LexIA$/);
      expect((metadata.description ?? "").length, route).toBeLessThanOrEqual(155);
      const canonical = String(metadata.alternates?.canonical);
      expect(canonical).toBe(absoluteUrl(route));
      expect((metadata.openGraph as Record<string, unknown>).locale).toBe("es_PE");
      expect((metadata.robots as Record<string, unknown>).index).toBe(true);
      canonicals.add(canonical);
      titles.add(title);
    }
    expect(canonicals.size).toBe(pages.length);
    expect(titles.size).toBe(pages.length);
  }, 30_000);

  it("usa los title exactos del blueprint en la home y las landings", async () => {
    const home = (await import("@/app/(public)/page")).metadata;
    expect((home.title as { absolute: string }).absolute).toBe("IA jurídica para abogados y estudios en Perú | LexIA");
    expect(FEATURE_PAGES.find((p) => p.slug === "revisor-de-contratos")?.h1).toBe("Revisión de contratos con IA y control de cambios (redline)");
    expect(FEATURE_PAGES.find((p) => p.slug === "jurisprudencia-y-normas")?.notice).toBe("Corpus de demostración: verifica siempre en la fuente oficial.");
  });

  it("los artículos tienen metadata de tipo article con OG propio 1200×630", async () => {
    const { generateMetadata } = await import("@/app/(public)/blog/[slug]/page");
    for (const slug of BLOG_SLUGS) {
      const m = await generateMetadata({ params: Promise.resolve({ slug }) } as never);
      expect(m.alternates?.canonical).toBe(`${SITE_URL}/blog/${slug}`);
      const og = m.openGraph as Record<string, unknown>;
      expect(og.type).toBe("article");
      expect(og.locale).toBe("es_PE");
      const image = (og.images as { url: string; width: number }[])[0];
      expect(image.url).toBe(`${SITE_URL}/og/blog/${slug}.jpg?v=${BRAND_ASSET_VERSION}`);
      expect(statSync(path.join(ROOT, "public", "og", "blog", `${slug}.jpg`)).size).toBeGreaterThan(10_000);
      expect(((m.title as { absolute: string }).absolute).length).toBeLessThanOrEqual(60);
      expect((m.description ?? "").length).toBeLessThanOrEqual(155);
    }
    expect(statSync(path.join(ROOT, "public", "og", "lexia-og.jpg")).size).toBeGreaterThan(10_000);
  }, 30_000);
});

describe("JSON-LD", () => {
  const FORBIDDEN = /aggregateRating|"review"|"offers"|"price"|ratingValue/;

  it("Organization, WebSite y SoftwareApplication con @id estables y sin ratings ni precios", () => {
    const all = [organizationLd(), websiteLd(), softwareLd()];
    expect(all.map((x) => x["@type"])).toEqual(["Organization", "WebSite", "SoftwareApplication"]);
    expect(organizationLd()["@id"]).toBe(`${SITE_URL}/#organization`);
    expect(websiteLd().inLanguage).toBe("es-PE");
    expect(JSON.stringify(all)).not.toMatch(FORBIDDEN);
  });

  it("BlogPosting y BreadcrumbList de cada artículo", () => {
    for (const post of POSTS) {
      const ld = blogPostingLd({ slug: post.slug, title: post.title, description: post.description, image: `/og/blog/${post.slug}.jpg`, publishedAt: post.publishedAt, updatedAt: post.updatedAt });
      expect(ld["@type"]).toBe("BlogPosting");
      expect(ld.headline).toBe(post.title);
      expect(ld.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect((ld.author as Record<string, string>).name).toBe("Equipo LexIA");
      expect((ld.mainEntityOfPage as Record<string, string>)["@id"]).toBe(`${SITE_URL}/blog/${post.slug}`);
      expect(JSON.stringify(ld)).not.toMatch(FORBIDDEN);
      const crumbs = breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Blog", path: "/blog" }, { name: post.shortTitle, path: `/blog/${post.slug}` }]);
      const items = crumbs.itemListElement as { position: number; item: string }[];
      expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
      expect(items[2].item).toBe(`${SITE_URL}/blog/${post.slug}`);
    }
  });

  it("FAQPage reproduce literalmente las preguntas y respuestas visibles", () => {
    const ld = faqLd(HOME_FAQ, "/");
    const entities = ld.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    expect(entities).toHaveLength(HOME_FAQ.length);
    entities.forEach((e, i) => {
      expect(e.name).toBe(HOME_FAQ[i].q);
      expect(e.acceptedAnswer.text).toBe(HOME_FAQ[i].a);
    });
  });
});

describe("contenido AEO del blog y la home", () => {
  it("los slugs publicados coinciden con los 6 artículos del blueprint", () => {
    expect(POSTS.map((p) => p.slug)).toEqual([...BLOG_SLUGS]);
    expect(getPost("no-existe")).toBeNull();
  });

  it("cada artículo tiene 1 000–1 600 palabras, respuesta rápida de 40–60, ≥ 2 H2 en pregunta y FAQ", () => {
    for (const post of POSTS) {
      const count = wordCount(post);
      expect(count, post.slug).toBeGreaterThanOrEqual(1000);
      expect(count, post.slug).toBeLessThanOrEqual(1600);
      expect(words(post.quickAnswer), post.slug).toBeGreaterThanOrEqual(40);
      expect(words(post.quickAnswer), post.slug).toBeLessThanOrEqual(60);
      const questions = tableOfContents(post).filter((h: { text: string }) => h.text.startsWith("¿"));
      expect(questions.length, post.slug).toBeGreaterThanOrEqual(2);
      expect(post.faq.length).toBeGreaterThanOrEqual(3);
      for (const f of post.faq) {
        expect(words(f.a), f.q).toBeGreaterThanOrEqual(40);
        expect(words(f.a), f.q).toBeLessThanOrEqual(60);
      }
      expect(post.related.every((slug) => getPost(slug))).toBe(true);
      expect(post.body).toMatch(/\]\(\/(funcionalidades|alexia|fuentes-juridicas|seguridad|privacidad)/);
    }
  });

  it("los enlaces a normas solo apuntan a portales oficiales peruanos", () => {
    for (const post of POSTS) {
      for (const [, href] of post.body.matchAll(/\]\((https?:\/\/[^)]+)\)/g)) {
        expect(new URL(href).hostname, href).toMatch(/(^|\.)(gob\.pe)$/);
      }
    }
  });

  it("las respuestas del FAQ de la home tienen 40–60 palabras", () => {
    for (const f of HOME_FAQ) {
      expect(words(f.a), f.q).toBeGreaterThanOrEqual(40);
      expect(words(f.a), f.q).toBeLessThanOrEqual(60);
    }
    expect(HOME_FAQ.find((f) => f.q.includes("confidencialidad"))?.a.startsWith("Sí.")).toBe(false);
  });

  it("ninguna página pública muestra marcadores internos, módulos desactivados ni datos inventados", () => {
    const dirs = ["src/app/(public)", "src/components/public", "src/content/blog", "src/lib/public"];
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(tsx?|md)$/.test(name)) files.push(full);
      }
    };
    dirs.forEach((d) => walk(path.join(ROOT, d)));
    expect(files.length).toBeGreaterThan(20);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/\[CONFIRMAR|CONFIRMAR\]|dato por confirmar/i);
      expect(text, file).not.toMatch(/due diligence|playbook|\/horas\b|registro de horas/i);
      expect(text, file).not.toMatch(/aggregateRating|testimonio de|chromewebstore|ISO 27001|SOC 2/i);
    }
  });
});

describe("noindex, X-Robots-Tag y redirect www", () => {
  it("next.config aplica X-Robots-Tag a todas las rutas privadas, sus subrutas y /api", async () => {
    const headers = await nextConfig.headers!();
    const bySource = new Map(headers.map((h: { source: string; headers: { key: string; value: string }[] }) => [h.source, h.headers]));
    for (const route of ["/login", "/inicio", "/chat", "/revisor", "/redactor", "/fuentes", "/casos", "/clientes", "/agenda", "/plazos", "/equipo-ia", "/reuniones", "/asistente-documental", "/biblioteca", "/analytics", "/herramientas", "/cronologia", "/jurisprudencia", "/due-diligence", "/playbook", "/horas"]) {
      expect(bySource.get(route), route).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
      expect(bySource.get(`${route}/:path*`), route).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
    }
    expect(bySource.get("/api/:path*")).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
    // Las páginas públicas no llevan la cabecera.
    for (const pub of ["/", "/blog", "/fuentes-juridicas", "/funcionalidades/:path*", "/demo"]) expect(bySource.has(pub)).toBe(false);
    expect(robotsHeaderRules()).toHaveLength(PRIVATE_ROUTES.length * 2 + 1);
  });

  it("redirige www.glosa.inoo.pe al dominio canónico con 301 conservando ruta y query", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toEqual(wwwRedirectRules());
    const rule = redirects[0] as { source: string; destination: string; statusCode?: number; permanent?: boolean; has?: { type: string; value: string }[] };
    expect(rule.source).toBe("/:path*");
    expect(rule.destination).toBe(`${CANONICAL_ORIGIN}/:path*`);
    expect(rule.statusCode).toBe(301);
    expect(rule.permanent).toBeUndefined();
    expect(rule.has).toEqual([{ type: "host", value: "www.glosa.inoo.pe" }]);
    expect(CANONICAL_ORIGIN).toBe(SITE_URL);
  });

  it("el layout de (app) y /login declaran robots noindex, nofollow", async () => {
    const app = (await import("@/app/(app)/layout")).metadata;
    const login = (await import("@/app/login/page")).metadata;
    for (const m of [app, login]) {
      expect(m.robots).toMatchObject({ index: false, follow: false });
    }
    // El layout privado ahora monta AuthProvider/ThemeBoot: el primer import es más pesado.
  }, 30_000);

  it("proxy: los slugs de blog desconocidos se reescriben a un 404 real", () => {
    const unknown = proxy(new NextRequest("http://localhost/blog/no-existe"));
    expect(unknown.headers.get("x-middleware-rewrite")).toContain("/_lexia-no-encontrado");
    const known = proxy(new NextRequest(`http://localhost/blog/${BLOG_SLUGS[0]}`));
    expect(known.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("el layout raíz usa lang es-PE y metadataBase", () => {
    const layout = readFileSync(path.join(ROOT, "src", "app", "layout.tsx"), "utf8");
    expect(layout).toContain('lang="es-PE"');
    expect(layout).toContain("metadataBase: new URL(SITE_URL)");
  });
});
