/**
 * Imagen de una malla curricular: los cursos de cada semestre o ciclo en columnas,
 * como se lee una malla en papel. Es lo que Google Imágenes muestra arriba en las
 * búsquedas de mallas («malla sistemas unsa»), donde hoy salen capturas de TikTok.
 *
 * Lógica PURA, sin red ni DOM ni dependencias: la usan la función que sirve la
 * imagen (api/_lib/mallaImageResponse.ts, desde api/malla.ts) y las páginas de malla (servidor y React), que
 * necesitan el mismo ancho y alto para reservar su sitio sin saltos al cargar.
 *
 * Es un SVG: texto real, liviano y nítido a cualquier tamaño. Google Imágenes
 * indexa SVG. Las redes sociales no lo muestran como vista previa, así que el
 * og:image de las mallas sigue siendo la tarjeta general del sitio.
 */

export interface MallaImageCourse {
  name: string;
  credits: number | null;
}

export interface MallaImageColumn {
  label: string;
  /** Línea pequeña bajo el título de la columna («1.er año · 22 cr.»). */
  sublabel: string;
  courses: MallaImageCourse[];
}

export interface MallaImageInput {
  title: string;
  subtitle: string;
  columns: MallaImageColumn[];
  /** Aclaración al pie (por ejemplo, que no se dibujan las electivas). */
  note: string | null;
}

/** Lo que la página necesita para mostrar la imagen. Serializable. */
export interface MallaImageRef {
  path: string;
  alt: string;
  width: number;
  height: number;
}

/* ── Rutas ───────────────────────────────────────────────────────────────── */

/** Nombre de archivo descriptivo: es una de las señales que lee Google Imágenes. */
export const mallaImageFile = (universitySlug: string, programSlug: string, year: number | string) =>
  `malla-curricular-${programSlug}-${universitySlug}-${year}.svg`;

/**
 * Junto a la página de la malla: /malla/<uni>/<carrera>/<archivo> para el plan
 * vigente y /malla/<uni>/<carrera>/plan-<año>/<archivo> para una edición.
 */
export const mallaImagePath = (universitySlug: string, programSlug: string, year: number | string, isEdition: boolean) =>
  `/malla/${universitySlug}/${programSlug}${isEdition ? `/plan-${year}` : ''}/${mallaImageFile(universitySlug, programSlug, year)}`;

/* ── Dibujo ──────────────────────────────────────────────────────────────── */

const PAD = 44;
const COL_W = 204;
const COL_GAP = 14;
const HEADER_H = 128;
const COL_HEAD_H = 50;
const BOX_GAP = 8;
const LINE_H = 16;
const MAX_LINES = 3;
const CHARS_PER_LINE = 25;
const FOOTER_H = 74;
const MIN_W = 1200;

const xml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Parte el nombre en renglones de ~25 caracteres; corta con «…» si no cabe en 3. */
export function wrapName(name: string, max = CHARS_PER_LINE, maxLines = MAX_LINES): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const piece = word.length > max ? `${word.slice(0, max - 1)}…` : word;
    if (!current) current = piece;
    else if (current.length + 1 + piece.length <= max) current += ` ${piece}`;
    else {
      lines.push(current);
      current = piece;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines.length ? lines : [''];
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1];
  kept[maxLines - 1] = last.length >= max ? `${last.slice(0, max - 1)}…` : `${last}…`;
  return kept;
}

const boxHeight = (lines: number) => 12 + lines * LINE_H + 18;

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function columnHeight(column: MallaImageColumn) {
  return column.courses.reduce((h, c) => h + boxHeight(wrapName(c.name).length) + BOX_GAP, 0);
}

/** Ancho y alto finales: la página los usa en width/height del <img>. */
export function measureMallaImage(input: MallaImageInput) {
  const n = Math.max(1, input.columns.length);
  const gridW = n * COL_W + (n - 1) * COL_GAP;
  // El título va en 32 px; ~16 px por carácter en Arial es una cota holgada.
  const titleW = input.title.length * 16;
  const width = Math.round(Math.max(MIN_W, gridW, titleW) + PAD * 2);
  const tallest = Math.max(0, ...input.columns.map(columnHeight));
  const height = Math.round(HEADER_H + COL_HEAD_H + tallest + FOOTER_H);
  return { width, height };
}

export function renderMallaImageSvg(input: MallaImageInput): string {
  const { width, height } = measureMallaImage(input);
  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ` +
      `font-family="Arial, Helvetica, sans-serif" role="img" aria-labelledby="t d">`,
    `<title id="t">${xml(input.title)}</title>`,
    `<desc id="d">${xml(`${input.subtitle}. ${input.columns.map((c) => `${c.label}: ${c.courses.map((x) => x.name).join(', ')}`).join('. ')}.`)}</desc>`,
    `<rect width="100%" height="100%" fill="#f7f4ee"/>`,
    `<rect width="100%" height="8" fill="#8b0000"/>`,
    `<text x="${PAD}" y="70" font-size="32" font-weight="700" fill="#1a1410">${xml(input.title)}</text>`,
    `<text x="${PAD}" y="104" font-size="18" fill="#6b5d52">${xml(input.subtitle)}</text>`,
  );

  input.columns.forEach((column, i) => {
    const x = PAD + i * (COL_W + COL_GAP);
    let y = HEADER_H;
    out.push(
      `<g>`,
      `<rect x="${x}" y="${y}" width="${COL_W}" height="3" fill="#8b0000"/>`,
      `<text x="${x}" y="${y + 24}" font-size="17" font-weight="700" fill="#8b0000">${xml(column.label)}</text>`,
      `<text x="${x}" y="${y + 42}" font-size="12" fill="#6b5d52">${xml(column.sublabel)}</text>`,
    );
    y += COL_HEAD_H;
    for (const course of column.courses) {
      const lines = wrapName(course.name);
      const h = boxHeight(lines.length);
      out.push(`<rect x="${x}" y="${y}" width="${COL_W}" height="${h}" rx="8" fill="#ffffff" stroke="#ded5c8"/>`);
      lines.forEach((line, l) => {
        out.push(`<text x="${x + 10}" y="${y + 24 + l * LINE_H}" font-size="13" font-weight="700" fill="#1a1410">${xml(line)}</text>`);
      });
      if (course.credits != null) {
        out.push(
          `<text x="${x + 10}" y="${y + 24 + lines.length * LINE_H + 2}" font-size="11" fill="#6b5d52">` +
            `${xml(`${fmt(course.credits)} ${course.credits === 1 ? 'crédito' : 'créditos'}`)}</text>`,
        );
      }
      y += h + BOX_GAP;
    }
    out.push(`</g>`);
  });

  const footY = height - 30;
  out.push(
    `<text x="${PAD}" y="${footY}" font-size="14" fill="#6b5d52">${xml(input.note ? `${input.note} · ` : '')}Según el plan de estudios oficial</text>`,
    `<text x="${width - PAD}" y="${footY}" font-size="16" font-weight="700" fill="#8b0000" text-anchor="end">unicali.app/malla</text>`,
    `</svg>`,
  );
  return out.join('\n');
}

/* ── En la página ────────────────────────────────────────────────────────── */

/** Mismo marcado en el HTML del servidor y en React (ver MallaImageFigure). */
export function mallaFigureHtml(image: MallaImageRef, caption: string, esc: (s: string) => string) {
  return (
    `<figure class="malla-figure">` +
    `<a href="${esc(image.path)}"><img src="${esc(image.path)}" alt="${esc(image.alt)}" ` +
    `width="${image.width}" height="${image.height}" loading="lazy" decoding="async"></a>` +
    `<figcaption>${esc(caption)} <a href="${esc(image.path)}">Abrir la imagen en tamaño completo</a></figcaption>` +
    `</figure>`
  );
}

/** Marcado schema.org de la imagen (Google Imágenes lee el autor y el crédito). */
export function mallaImageLd(image: MallaImageRef, siteUrl: string, name: string) {
  return {
    '@type': 'ImageObject',
    '@id': siteUrl + image.path,
    contentUrl: siteUrl + image.path,
    url: siteUrl + image.path,
    name,
    caption: image.alt,
    encodingFormat: 'image/svg+xml',
    creditText: 'UniCali',
    copyrightNotice: 'UniCali',
    creator: { '@type': 'Organization', name: 'UniCali', url: siteUrl },
  };
}
