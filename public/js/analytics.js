/*
 * Arranque de Google Analytics (gtag) y Google Tag Manager.
 * Vive aquí y no en línea en index.html para que la Content-Security-Policy pueda
 * prohibir todo script en línea (script-src 'self' + googletagmanager). Ver vercel.json.
 * OJO: una etiqueta "HTML personalizado" en GTM que cargue scripts de otros dominios
 * será BLOQUEADA por la CSP. Es intencionado: con sesión web, un script ajeno puede
 * leer el token. Cualquier dominio nuevo se añade a la CSP con revisión.
 */
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-D86JFR34CN');

(function (w, d, s, l, i) {
  w[l] = w[l] || [];
  w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var f = d.getElementsByTagName(s)[0], j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : '';
  j.async = true;
  j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
  f.parentNode.insertBefore(j, f);
})(window, document, 'script', 'dataLayer', 'GTM-563W9KBP');
