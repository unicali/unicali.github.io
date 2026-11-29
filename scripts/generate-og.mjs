// Genera dist/og-image.png, la tarjeta que se ve al compartir el sitio.
//
// El fichero se referencia desde el <Helmet> de ~9 páginas (og:image y
// twitter:image) pero nunca existió, así que todas las vistas previas sociales
// salían rotas. Se dibuja con el mismo Chrome que ya usa el prerender, con la
// paleta y las tipografías de src/index.css, para no depender de un binario de
// diseño ni de un asset commiteado que se desactualiza.
//
// Tamaño 1200x630: la proporción que piden Open Graph y Twitter summary_large_image.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { resolveBrowserOptions } from './lib/browser.mjs';

const DIST = path.resolve(process.cwd(), 'dist');
const WIDTH = 1200;
const HEIGHT = 630;

const card = () => `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@1,6..72,400&family=Geist:wght@400;500&family=Geist+Mono:wght@400&display=swap">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:${WIDTH}px;height:${HEIGHT}px;background:#f2eee7;color:#1a1410;
       font-family:'Geist',system-ui,sans-serif;display:flex;flex-direction:column;
       justify-content:center;gap:34px;padding:88px 100px;position:relative;overflow:hidden}
  .accent{display:none}
  .halo{position:absolute;top:-160px;right:-160px;width:560px;height:560px;border-radius:50%;
        background:#8b0000;filter:blur(120px);opacity:.45}
  .halo2{position:absolute;bottom:-200px;left:-160px;width:480px;height:480px;border-radius:50%;
        background:#8b0000;filter:blur(140px);opacity:.18}
  .label{font-family:'Geist Mono',monospace;font-size:20px;letter-spacing:0.3em;text-transform:uppercase;color:rgba(26,20,16,.6)}
  h1{font-family:'Newsreader',Georgia,serif;font-style:italic;font-weight:400;
     font-size:96px;line-height:0.98;letter-spacing:-0.03em;max-width:13ch;position:relative}
  p{font-size:27px;color:#6b5d52;max-width:34ch;line-height:1.45;position:relative}
  .foot{display:flex;align-items:baseline;gap:22px;margin-top:22px;position:relative;
        border-top:1px solid rgba(26,20,16,0.12);padding-top:30px}
  .brand{font-size:30px;font-weight:500;letter-spacing:0.04em;color:#8b0000}
  .url{font-family:'Geist Mono',monospace;font-size:22px;color:#6b5d52}
</style></head>
<body>
  <div class="halo"></div><div class="halo2"></div>
  <span class="label">UNSA · Arequipa</span>
  <h1>Tu vida universitaria, ordenada</h1>
  <p>Calculadora de notas, guías académicas y herramientas para estudiantes de la UNSA.</p>
  <div class="foot"><span class="brand">UniCali</span><span class="url">unicali.app</span></div>
</body></html>`;

async function main() {
  const browser = await puppeteer.launch(await resolveBrowserOptions());
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    await page.setContent(card(), { waitUntil: 'networkidle0' });
    await page.evaluateHandle('document.fonts.ready');
    const png = await page.screenshot({ type: 'png' });
    await writeFile(path.join(DIST, 'og-image.png'), png);
    console.log(`[og] listo — dist/og-image.png (${WIDTH}x${HEIGHT}, ${(png.length / 1024).toFixed(0)} KB)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[og] falló:', err);
  process.exit(1);
});
