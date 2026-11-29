import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { resolveBrowserOptions } from '../lib/browser.mjs';

const manifest = process.argv[2];
if (!manifest) throw new Error('Indica el TSV de planes cargados.');
const origin = 'https://www.unicali.app';
const rows = (await readFile(manifest, 'utf8')).trim().split(/\r?\n/);
const fields = rows.shift().split('\t');
const plans = rows.map(row => Object.fromEntries(row.split('\t').map((value, i) => [fields[i], value])));
const sitemapResponse = await fetch(origin + '/sitemap-malla.xml');
if (!sitemapResponse.ok) throw new Error('Sitemap HTTP ' + sitemapResponse.status);
const sitemap = await sitemapResponse.text();
const browser = await puppeteer.launch(await resolveBrowserOptions());
const failures = [];
try {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('request', request => {
    const hostname = new URL(request.url()).hostname;
    if (/(^|\.)(googletagmanager|google-analytics)\.com$/.test(hostname)) request.abort();
    else request.continue();
  });
  for (const plan of plans) {
    const url = origin + '/malla/' + plan.universidad + '/' + plan.slug;
    const fail = reason => failures.push(plan.slug + ' · ' + reason);
    if (!sitemap.includes('<loc>' + url + '</loc>')) fail('ausente del sitemap');
    for (const js of [false, true]) {
      await page.setJavaScriptEnabled(js);
      const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      if (response?.status() !== 200) { fail('HTTP ' + response?.status()); break; }
      if (js) await page.waitForSelector('.malla-course__check', { timeout: 12000 });
      const result = await page.evaluate(({url, plan}) => ({
        cursos: document.querySelectorAll('.malla-course[data-code]').length === Number(plan.cursos),
        canonica: document.querySelectorAll('link[rel="canonical"]').length === 1 &&
          document.querySelector('link[rel="canonical"]').href === url,
        titulo: document.querySelectorAll('h1').length === 1 && document.querySelector('h1').textContent.includes(plan.carrera),
        fuente: [...document.querySelectorAll('a[href]')].some(a => a.href === plan.fuente),
        indexable: !/noindex/i.test(document.querySelector('meta[name="robots"]')?.content ?? ''),
      }), {url, plan});
      for (const [name, ok] of Object.entries(result)) if (!ok) fail(name + (js ? ' con JavaScript' : ' sin JavaScript'));
      if (/noindex/i.test(response.headers()['x-robots-tag'] ?? '')) fail('X-Robots-Tag noindex');
    }
  }
} finally {
  await browser.close();
}
console.log(plans.length + ' planes comprobados. Fallos: ' + failures.length);
for (const issue of failures) console.log(issue);
if (failures.length) process.exitCode = 1;
