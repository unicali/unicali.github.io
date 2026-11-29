/**
 * Fondo del sistema STODUKO: dos manchas vino muy difuminadas.
 *
 * Sustituye al campo de partículas Three.js (~885 KB de JS). Es CSS puro:
 * no hay JavaScript que cargar ni frames que pintar, así que se puede mostrar
 * también en las páginas programáticas (malla, biblioteca), donde el 3D estaba
 * desactivado para proteger LCP/INP. `aria-hidden`: es decoración.
 */
export default function BlurBackdrop() {
  return (
    <div className="blur-backdrop" aria-hidden="true">
      <span className="blur-backdrop__blob blur-backdrop__blob--a" />
      <span className="blur-backdrop__blob blur-backdrop__blob--b" />
    </div>
  );
}
