#!/usr/bin/env node
/**
 * Genera las imágenes Open Graph 1200×630 de LexIA v6 (general y una por artículo)
 * renderizando HTML con Chrome headless y comprimiendo a JPG con sharp.
 *   node scripts/generate-og.mjs
 * Tras regenerar, sube BRAND_ASSET_VERSION en src/lib/brand-assets.ts (cache busting).
 * Variables: CHROME_BIN (por defecto /usr/bin/google-chrome), LEXIA_FONTS_DIR (fuentes v6).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME_BIN || "/usr/bin/google-chrome";
const fontsDir = process.env.LEXIA_FONTS_DIR || "/workspace/lexia-branding/v6/assets/fonts";
const outDir = path.join(root, "public", "og");
mkdirSync(path.join(outDir, "blog"), { recursive: true });

const file = (p) => pathToFileURL(path.join(root, p)).href;
const font = (name) => (existsSync(path.join(fontsDir, name)) ? pathToFileURL(path.join(fontsDir, name)).href : "");
const jakarta = font("PlusJakartaSans-VariableFont_wght.ttf");
const inter = font("Inter-VariableFont_opsz,wght.ttf");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function html({ eyebrow, title, grad, subtitle, photo }) {
  const t = esc(title);
  const g = grad ? esc(grad) : "";
  const titleHtml = g && t.includes(g) ? t.replace(g, `<span class="grad">${g}</span>`) : t;
  const size = title.length > 90 ? 50 : title.length > 64 ? 56 : 66;
  return `<!doctype html><html lang="es-PE"><head><meta charset="utf-8"><style>
  ${jakarta ? `@font-face{font-family:"Jakarta";src:url("${jakarta}");font-weight:200 800;}` : ""}
  ${inter ? `@font-face{font-family:"InterV";src:url("${inter}");font-weight:100 900;}` : ""}
  *{margin:0;box-sizing:border-box}
  html,body{width:1200px;height:630px;overflow:hidden;background:#0A1428}
  body{position:relative;font-family:"InterV",system-ui,sans-serif;color:#fff}
  .photo{position:absolute;inset:0;background:url("${photo}") center/cover;opacity:.55;filter:${/hero-ciudad-atardecer|ciudad-anochecer/.test(photo) ? "grayscale(1)" : "saturate(.45)"} contrast(1.03) brightness(.97)}
  .veil{position:absolute;inset:0;background:linear-gradient(90deg,#0A1428 0%,rgba(10,20,40,.94) 45%,rgba(10,20,40,.55) 100%),linear-gradient(180deg,rgba(10,20,40,0) 50%,#0A1428 100%)}
  .glow1{position:absolute;width:520px;height:520px;right:-140px;top:-180px;border-radius:50%;background:rgba(52,80,138,.45);filter:blur(110px)}
  .glow2{position:absolute;width:420px;height:420px;left:-120px;bottom:-200px;border-radius:50%;background:rgba(194,161,90,.28);filter:blur(110px)}
  .wrap{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column}
  .logo{height:44px;width:auto;align-self:flex-start}
  .eyebrow{margin-top:auto;display:flex;align-items:center;gap:12px;font-family:"Jakarta";font-weight:700;font-size:20px;letter-spacing:.14em;text-transform:uppercase;color:#D9C089}
  .eyebrow:before{content:"";width:34px;height:3px;border-radius:3px;background:linear-gradient(100deg,#BFD0EA,#DCCFA6 48%,#C2A15A)}
  h1{margin-top:18px;max-width:1000px;font-family:"Jakarta";font-weight:800;font-size:${size}px;line-height:1.04;letter-spacing:-.04em}
  .grad{background:linear-gradient(100deg,#BFD0EA 0%,#DCCFA6 48%,#C2A15A 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
  .sub{margin-top:22px;font-size:24px;color:rgba(255,255,255,.78)}
  .bar{position:absolute;left:0;right:0;bottom:0;height:8px;background:linear-gradient(100deg,#BFD0EA,#DCCFA6 48%,#C2A15A)}
  </style></head><body>
  <div class="photo"></div><div class="veil"></div><div class="glow1"></div><div class="glow2"></div>
  <div class="wrap"><img class="logo" src="${file("public/brand/lexia-logo-claro.svg")}" alt="">
  <div class="eyebrow">${esc(eyebrow)}</div><h1>${titleHtml}</h1><p class="sub">${esc(subtitle)}</p></div>
  <div class="bar"></div></body></html>`;
}

async function render(name, opts) {
  const tmp = mkdtempSync(path.join(tmpdir(), "lexia-og-"));
  const htmlPath = path.join(tmp, "og.html");
  const pngPath = path.join(tmp, "og.png");
  writeFileSync(htmlPath, html(opts));
  execFileSync(chrome, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    "--allow-file-access-from-files", "--virtual-time-budget=3000",
    `--window-size=1200,630`, `--screenshot=${pngPath}`, pathToFileURL(htmlPath).href,
  ], { stdio: "ignore" });
  const out = path.join(outDir, name);
  await sharp(pngPath).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
  rmSync(tmp, { recursive: true, force: true });
  console.log("OG:", path.relative(root, out));
}

await render("lexia-og.jpg", {
  eyebrow: "Inteligencia jurídica · Perú",
  title: "IA jurídica para abogados y estudios en Perú",
  grad: "abogados y estudios",
  subtitle: "Alexia, citas verificables [1] [2] [3] y el criterio del abogado siempre al mando.",
  photo: file("public/fotos/hero-ciudad-atardecer.jpg"),
});

const blogDir = path.join(root, "src", "content", "blog");
for (const f of readdirSync(blogDir).filter((x) => x.endsWith(".ts"))) {
  const src = readFileSync(path.join(blogDir, f), "utf8");
  const pick = (key) => src.match(new RegExp(`\\n  ${key}:\\s*"([^"]+)"`))?.[1] ?? "";
  const slug = pick("slug");
  const title = pick("title");
  const category = pick("category");
  const cover = pick("cover");
  const colon = title.indexOf(":");
  await render(`blog/${slug}.jpg`, {
    eyebrow: `Blog de LexIA · ${category}`,
    title,
    grad: colon > 0 ? title.slice(colon + 1).trim() : "",
    subtitle: "Por Equipo LexIA · Guía práctica para estudios en Perú",
    photo: file(path.join("public", cover)),
  });
}
