/**
 * Logos de universidades (logo.dev), servidos desde NUESTRO dominio.
 *
 * El visitante nunca pide nada a un tercero: `/logos/<slug>.png` lo resuelve
 * api/logo.ts, que pide el PNG a logo.dev desde el servidor y lo deja en el CDN
 * de Vercel. Sin rastreo de terceros por visita y sin depender de su
 * disponibilidad (constitución §3: una imagen externa es un píxel de rastreo).
 *
 * Esta tabla es también la LISTA BLANCA de la función: un slug que no está aquí
 * es 404, así la función no puede usarse como proxy abierto hacia logo.dev.
 * Los iconos del directorio se contrastaron visualmente el 2026-11-29.
 */
export const UNIVERSITY_LOGO_DOMAINS: Readonly<Record<string, string>> = {
  unsa: 'unsa.edu.pe',
  ucsm: 'ucsm.edu.pe',
  ucsp: 'ucsp.edu.pe',
  ulasalle: 'ulasalle.edu.pe',
  utp: 'utp.edu.pe',
  continental: 'ucontinental.edu.pe',
  usmp: 'usmp.edu.pe',
  usil: 'usil.edu.pe',
  ulima: 'ulima.edu.pe',
};

/** Ruta pública del logo, o null si la universidad no tiene uno revisado. */
export const universityLogoPath = (slug: string | null | undefined): string | null =>
  slug && Object.prototype.hasOwnProperty.call(UNIVERSITY_LOGO_DOMAINS, slug) ? `/logos/${slug}.png` : null;

/** Universidades para la portada: slug + nombre corto, en orden de aparición. */
export const HOME_UNIVERSITIES: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: 'unsa', label: 'UNSA' },
  { slug: 'ucsm', label: 'UCSM' },
  { slug: 'ucsp', label: 'UCSP' },
  { slug: 'ulasalle', label: 'La Salle' },
  { slug: 'utp', label: 'UTP' },
  { slug: 'continental', label: 'Continental' },
  { slug: 'usmp', label: 'USMP' },
  { slug: 'usil', label: 'USIL' },
];
