/**
 * Qué «superficie» es cada ruta (estándar Spotify / YouTube Music / Notion):
 *
 *   marketing → presentación: cabecera con CTA + pie de página. Convence y posiciona.
 *   app       → la web app: carcasa (barra lateral / pestañas), SIN pie de página.
 *               Lo legal va en letra pequeña dentro de la barra lateral y en el perfil.
 *   auth      → entrar: solo el logo, sin distracciones.
 *
 * Material Design 3 (navegación: riel/cajón en pantallas grandes, barra inferior de 3–5
 * destinos en compactas) y las Human Interface Guidelines (barra de pestañas abajo) no
 * mezclan un pie de marketing dentro de la app.
 */
export type Surface = 'marketing' | 'app' | 'auth';

const APP_PREFIXES = ['/inicio', '/malla', '/biblioteca', '/d/', '/muro', '/p/', '/calculadora', '/herramientas', '/perfil', '/subir', '/ranking'];
const AUTH_PREFIXES = ['/ingresar', '/registro', '/auth/'];

export function surfaceFor(pathname: string): Surface {
  const p = pathname.toLowerCase();
  const under = (x: string) => (x.endsWith('/') ? p.startsWith(x) : p === x || p.startsWith(`${x}/`));
  if (AUTH_PREFIXES.some(under)) return 'auth';
  if (APP_PREFIXES.some(under)) return 'app';
  return 'marketing';
}
