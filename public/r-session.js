// Invitación al Ranking (/r/<código>): mejora progresiva, sin dependencias.
// Si quien la abre ya tiene cuenta en este navegador, o no está en Android (el
// enlace «Abrir en la app» no sirve en un ordenador), la acción principal pasa a
// ser «Ver en la web». Solo mira si HAY una sesión de cuenta (no de invitado):
// nunca lee ni envía el token. Archivo propio por la CSP (script-src 'self').
(function () {
  var app = document.getElementById('open-app');
  var web = document.getElementById('open-web');
  if (!app || !web) return;
  var signedIn = false;
  try {
    var raw = localStorage.getItem('unicali-web-auth');
    var user = raw ? JSON.parse(raw).user : null;
    signedIn = !!user && user.is_anonymous !== true;
  } catch (e) { /* sin storage: se queda como está */ }
  var android = /Android/i.test(navigator.userAgent);
  if (!signedIn && android) return;
  app.className = 'btn secondary';
  web.className = 'btn primary';
  if (signedIn) web.textContent = 'Ver mi ranking';
  web.parentNode.insertBefore(web, app);
})();
