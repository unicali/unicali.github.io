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
  /** Código del curso, si el plan lo publica (va arriba, pequeño, como en la página). */
  code?: string | null;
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
  /** Línea de contexto arriba del título, como el kicker de la página («UNSA Arequipa · Plan 2025»). */
  kicker: string;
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

/*
 * Mismo lenguaje que la página de la malla (src/index.css): fondo crema, títulos en
 * serif cursiva, metadatos en mono y en mayúsculas, tarjetas de papel con borde
 * fino. Sin franjas ni bloques de color: el guinda solo en el nombre de la marca.
 * Una imagen no carga fuentes web, así que cada familia trae su equivalente del
 * sistema (Newsreader → Georgia, Geist → Helvetica/Arial, Geist Mono → Menlo).
 */
const C = {
  bg: '#f2eee7',
  paper: '#fbf9f4',
  ink: '#1a1410',
  dim: '#6b5d52',
  faint: '#8a7d72',
  line: '#ddd4c9',
  wine: '#8b0000',
};
const SERIF = "Newsreader, Georgia, 'Times New Roman', serif";
const SANS = "Geist, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'Geist Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace";

const PAD = 64;
const COL_W = 210;
const COL_GAP = 18;
const HEADER_H = 196;
const COL_HEAD_H = 62;
const BOX_GAP = 10;
const LINE_H = 17;
const MAX_LINES = 3;
const CHARS_PER_LINE = 25;
const FOOTER_H = 96;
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

const hasCode = (c: MallaImageCourse) => !!c.code?.trim();
const boxHeight = (c: MallaImageCourse) =>
  14 + (hasCode(c) ? 16 : 0) + wrapName(c.name).length * LINE_H + (c.credits != null ? 18 : 2) + 10;

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function columnHeight(column: MallaImageColumn) {
  return column.courses.reduce((h, c) => h + boxHeight(c) + BOX_GAP, 0);
}

/** Ancho y alto finales: la página los usa en width/height del <img>. */
export function measureMallaImage(input: MallaImageInput) {
  const n = Math.max(1, input.columns.length);
  const gridW = n * COL_W + (n - 1) * COL_GAP;
  // Título en 46 px de serif cursiva: ~21 px por carácter es una cota holgada.
  const titleW = input.title.length * 21;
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
      `font-family="${xml(SANS)}" role="img" aria-labelledby="t d">`,
    `<title id="t">${xml(`${input.title}, ${input.kicker}`)}</title>`,
    `<desc id="d">${xml(`${input.subtitle}. ${input.columns.map((c) => `${c.label}: ${c.courses.map((x) => x.name).join(', ')}`).join('. ')}.`)}</desc>`,
    `<rect width="100%" height="100%" fill="${C.bg}"/>`,
    `<text x="${PAD}" y="78" font-family="${xml(MONO)}" font-size="13" letter-spacing="2" fill="${C.dim}">${xml(input.kicker.toUpperCase())}</text>`,
    `<text x="${PAD}" y="134" font-family="${xml(SERIF)}" font-style="italic" font-size="46" letter-spacing="-0.6" fill="${C.ink}">${xml(input.title)}</text>`,
    `<text x="${PAD}" y="170" font-size="17" fill="${C.dim}">${xml(input.subtitle)}</text>`,
  );

  input.columns.forEach((column, i) => {
    const x = PAD + i * (COL_W + COL_GAP);
    let y = HEADER_H;
    out.push(
      `<g>`,
      `<text x="${x}" y="${y + 26}" font-family="${xml(SERIF)}" font-size="24" letter-spacing="-0.3" fill="${C.ink}">${xml(column.label)}</text>`,
      `<text x="${x}" y="${y + 47}" font-family="${xml(MONO)}" font-size="10.5" letter-spacing="1.4" fill="${C.dim}">${xml(column.sublabel.toUpperCase())}</text>`,
    );
    y += COL_HEAD_H;
    for (const course of column.courses) {
      const h = boxHeight(course);
      out.push(`<rect x="${x + 0.5}" y="${y + 0.5}" width="${COL_W - 1}" height="${h - 1}" rx="12" fill="${C.paper}" stroke="${C.line}"/>`);
      let ty = y + 14;
      if (hasCode(course)) {
        ty += 10;
        out.push(`<text x="${x + 13}" y="${ty}" font-family="${xml(MONO)}" font-size="10" letter-spacing="0.6" fill="${C.faint}">${xml(course.code!.trim())}</text>`);
        ty += 6;
      }
      for (const line of wrapName(course.name)) {
        ty += LINE_H;
        out.push(`<text x="${x + 13}" y="${ty - 4}" font-size="13.5" font-weight="600" fill="${C.ink}">${xml(line)}</text>`);
      }
      if (course.credits != null) {
        out.push(
          `<text x="${x + 13}" y="${ty + 13}" font-size="11.5" fill="${C.dim}">` +
            `${xml(`${fmt(course.credits)} ${course.credits === 1 ? 'crédito' : 'créditos'}`)}</text>`,
        );
      }
      y += h + BOX_GAP;
    }
    out.push(`</g>`);
  });

  const ruleY = height - FOOTER_H + 30;
  const footY = ruleY + 34;
  out.push(
    `<line x1="${PAD}" y1="${ruleY}" x2="${width - PAD}" y2="${ruleY}" stroke="${C.line}"/>`,
    `<text x="${PAD}" y="${footY}" font-size="13.5" fill="${C.dim}">${xml(`Según el plan de estudios oficial.${input.note ? ` ${input.note}.` : ''}`)}</text>`,
    `<text x="${width - PAD}" y="${footY}" font-size="14" font-weight="600" letter-spacing="2.4" fill="${C.wine}" text-anchor="end">UNICALI</text>`,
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
