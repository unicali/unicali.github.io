import { webAuthClient } from './webAuth';

/**
 * Subir un PDF a la biblioteca desde la web. Mismo contrato que la app
 * (material_upload_datasource.dart, docs/architecture/biblioteca-subida-2026-09.md):
 *   1. create-upload-intent (con SHA-256: un duplicado exacto se avisa ANTES de subir)
 *   2. PUT directo a R2 con la URL firmada (el archivo no pasa por nuestros servidores)
 *   3. confirm-upload: el servidor lee los bytes en R2 (PDF real, tamaño, hash) y
 *      publica con publish_material, que valida todos los datos (CHECK de la tabla).
 * Aquí solo se evita mandar algo que el servidor va a rechazar.
 */

export const MAX_PDF_BYTES = 50 * 1024 * 1024; // CAMBIO-0057

export interface CourseOption {
  planCourseId: string;
  code: string;
  name: string;
  programName: string;
  year: number | null;
  term: number | null;
  reason: string;
}

export interface UploadQuota { dailyLimit: number; used: number; remaining: number }

export type UploadProblem =
  | 'not_pdf' | 'too_large' | 'duplicate' | 'quota' | 'flood' | 'invalid' | 'expired' | 'incomplete'
  | 'not_member' | 'network';

export class UploadError extends Error {
  readonly problem: UploadProblem;
  constructor(problem: UploadProblem) {
    super(problem);
    this.problem = problem;
  }
}

/** Tipos que la app ofrece, en el orden de la app (enum material_kind). */
export const UPLOAD_KINDS: Array<{ id: string; label: string; numbered: boolean }> = [
  { id: 'exam', label: 'Examen', numbered: true },
  { id: 'continuous_assessment', label: 'Evaluación continua', numbered: true },
  { id: 'lab', label: 'Laboratorio', numbered: true },
  { id: 'assignment', label: 'Trabajo', numbered: false },
  { id: 'notes', label: 'Apuntes', numbered: false },
  { id: 'summary', label: 'Resumen', numbered: false },
  { id: 'slides', label: 'Diapositivas', numbered: false },
  { id: 'syllabus', label: 'Sílabo', numbered: false },
  { id: 'reading', label: 'Lectura', numbered: false },
  { id: 'tif', label: 'TIF', numbered: false },
  { id: 'other', label: 'Otro', numbered: false },
];

/** Mismas reglas que los CHECK de academic_materials. */
export const PERIOD_RULE = /^\d{4}-(A|B|V)$/;
export const GROUP_RULE = /^[A-Z0-9]{1,5}$/;

function toCourse(r: Record<string, unknown>): CourseOption | null {
  if (typeof r.plan_course_id !== 'string') return null;
  return {
    planCourseId: r.plan_course_id,
    code: String(r.code ?? ''),
    name: String(r.name ?? ''),
    programName: String(r.program_name ?? ''),
    year: typeof r.year === 'number' ? r.year : null,
    term: typeof r.term === 'number' ? r.term : null,
    reason: String(r.reason ?? 'search'),
  };
}

export async function loadCourseSuggestions(): Promise<CourseOption[]> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_upload_course_suggestions');
  if (error || !Array.isArray(data)) return [];
  return data.map((r) => toCourse(r as Record<string, unknown>)).filter((c): c is CourseOption => c !== null);
}

export async function searchCourses(query: string): Promise<CourseOption[]> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const db = await webAuthClient();
  const { data, error } = await db.rpc('search_plan_courses', { p_query: q, p_scope: 'auto', p_limit: 15 });
  if (error || !Array.isArray(data)) return [];
  return data.map((r) => toCourse(r as Record<string, unknown>)).filter((c): c is CourseOption => c !== null);
}

export async function loadQuota(): Promise<UploadQuota | null> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_my_upload_quota');
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) return null;
  return { dailyLimit: Number(row.daily_limit ?? 0), used: Number(row.used_24h ?? 0), remaining: Number(row.remaining ?? 0) };
}

/** ¿Es un PDF de verdad? (firma %PDF- en los primeros bytes; el servidor lo vuelve a mirar). */
export async function looksLikePdf(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const text = String.fromCharCode(...head);
  return text.includes('%PDF-');
}

function toProblem(code: string | undefined): UploadProblem {
  switch (code) {
    case 'NOT_PDF': return 'not_pdf';
    case 'TOO_LARGE': return 'too_large';
    case 'DUPLICATE': return 'duplicate';
    case 'QUOTA_EXCEEDED': return 'quota';
    case 'INTENT_FLOOD': return 'flood';
    case 'INVALID_METADATA': case 'BAD_REQUEST': return 'invalid';
    case 'INTENT_EXPIRED': return 'expired';
    case 'NOT_UPLOADED': case 'SIZE_MISMATCH': return 'incomplete';
    case 'APP_CHECK_REQUIRED': case 'UNAUTHORIZED': return 'not_member';
    default: return 'network';
  }
}

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const db = await webAuthClient();
  const { data, error } = await db.functions.invoke(fn, { body });
  if (error) {
    let code: string | undefined;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') code = ((await ctx.json()) as { code?: string }).code;
    } catch { /* sin cuerpo */ }
    throw new UploadError(toProblem(code));
  }
  return data as T;
}

/** PUT con progreso real (fetch no informa del envío; XMLHttpRequest sí). */
function putWithProgress(url: string, file: File, onProgress: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!url.startsWith('https://')) { reject(new UploadError('network')); return; }
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    // Content-Type va FIRMADO en la URL: tiene que coincidir.
    xhr.setRequestHeader('Content-Type', 'application/pdf');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onload = () => (xhr.status === 200 ? resolve() : reject(new UploadError(xhr.status === 403 ? 'expired' : 'network')));
    xhr.onerror = () => reject(new UploadError('network'));
    xhr.send(file);
  });
}

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export interface UploadInput {
  file: File;
  kind: string;
  assessmentNumber: number | null;
  hasSolutions: boolean;
  academicPeriod: string | null;
  groupCode: string | null;
  topic: string | null;
  details: string | null;
  professor: { id: string } | { name: string } | null;
  course: { planCourseId: string } | { freeName: string };
}

export async function uploadMaterial(input: UploadInput, onProgress: (stage: 'hash' | 'upload' | 'check', p: number) => void): Promise<{ title: string | null }> {
  const { file } = input;
  if (file.size <= 0 || file.size > MAX_PDF_BYTES) throw new UploadError('too_large');
  if (!(await looksLikePdf(file))) throw new UploadError('not_pdf');

  onProgress('hash', 0);
  const sha256 = await sha256Hex(file);
  const intent = await invoke<{ intent_id: string; presigned_url: string }>('create-upload-intent', {
    file_name: file.name.slice(0, 180),
    file_size: file.size,
    mime_type: 'application/pdf',
    sha256,
  });

  await putWithProgress(intent.presigned_url, file, (p) => onProgress('upload', p));

  onProgress('check', 1);
  const kind = UPLOAD_KINDS.find((k) => k.id === input.kind);
  const done = await invoke<{ material_id: string; title?: string | null }>('confirm-upload', {
    intent_id: intent.intent_id,
    p_kind: input.kind,
    p_assessment_number: kind?.numbered ? input.assessmentNumber : null,
    p_has_solutions: input.hasSolutions,
    p_academic_period: input.academicPeriod && PERIOD_RULE.test(input.academicPeriod) ? input.academicPeriod : null,
    p_group_code: input.groupCode && GROUP_RULE.test(input.groupCode) ? input.groupCode : null,
    p_topic: input.topic?.trim() ? input.topic.trim().slice(0, 80) : null,
    p_plan_course_id: 'planCourseId' in input.course ? input.course.planCourseId : null,
    p_course_name_free: 'freeName' in input.course ? input.course.freeName.trim().slice(0, 120) : null,
    p_professor_id: input.professor && 'id' in input.professor ? input.professor.id : null,
    p_professor_name: input.professor && 'name' in input.professor ? input.professor.name.trim().slice(0, 120) || null : null,
    p_details: input.details?.trim() ? input.details.trim() : null,
  });
  return { title: done.title ?? null };
}

/* ── Atajos y datos que ya tenemos (como la app) ──────────────────────────── */

/** Tarjeta «curso + docente» del historial académico (get_upload_quick_picks).
 *  Vacío en universidades sin historial importado: la sección no se muestra. */
export interface QuickPick {
  semester: string;
  isCurrent: boolean;
  groupCode: string | null;
  professorId: string | null;
  professorName: string;
  planCourseId: string | null;
  courseName: string;
  programName: string | null;
}

export async function loadQuickPicks(): Promise<QuickPick[]> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_upload_quick_picks');
  if (error || !Array.isArray(data)) return [];
  return data.flatMap((r: Record<string, unknown>) => {
    const courseName = String(r.course_name ?? '').trim();
    if (!courseName) return [];
    const group = typeof r.group_code === 'string' ? r.group_code.trim().toUpperCase() : '';
    return [{
      semester: String(r.semester ?? ''),
      isCurrent: Boolean(r.is_current),
      groupCode: GROUP_RULE.test(group) ? group : null,
      professorId: typeof r.professor_id === 'string' ? r.professor_id : null,
      professorName: String(r.professor_name ?? '').trim(),
      planCourseId: typeof r.plan_course_id === 'string' ? r.plan_course_id : null,
      courseName,
      programName: typeof r.program_name === 'string' ? r.program_name : null,
    }];
  });
}

export interface ProfessorOption { id: string; name: string }

/** Directorio de docentes de TU universidad (la RPC filtra por ella). */
export async function searchProfessors(query: string): Promise<ProfessorOption[]> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const db = await webAuthClient();
  const { data, error } = await db.rpc('search_professors_directory', { p_query: q, p_limit: 8, p_offset: 0 });
  if (error || !Array.isArray(data)) return [];
  return data.flatMap((r: Record<string, unknown>) =>
    typeof r.id === 'string' && r.name ? [{ id: r.id, name: String(r.name) }] : []);
}

/** Periodo vigente según TU universidad (current_academic_period: mes de corte propio). */
export async function loadCurrentPeriod(): Promise<string | null> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('current_academic_period');
  return !error && typeof data === 'string' && PERIOD_RULE.test(data) ? data : null;
}

/** El vigente y los anteriores, del más nuevo al más viejo (A ↔ B; verano aparte). */
export function recentPeriods(current: string, count = 6): string[] {
  const m = /^(\d{4})-(A|B|V)$/.exec(current);
  if (!m) return [];
  let year = Number(m[1]);
  let isB = m[2] === 'B';
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(`${year}-${isB ? 'B' : 'A'}`);
    if (isB) isB = false; else { isB = true; year--; }
  }
  return out;
}

/** «2025-B» → «2025 · 2.º semestre». */
export function periodLabel(p: string): string {
  const m = /^(\d{4})-(A|B|V)$/.exec(p);
  if (!m) return p;
  return `${m[1]} · ${m[2] === 'A' ? '1.er semestre' : m[2] === 'B' ? '2.º semestre' : 'verano'}`;
}

/** Mismos límites que normalize_material_details (la app: 280 caracteres, 4 líneas). */
export const DETAILS_MAX_CHARS = 280;
export const DETAILS_MAX_LINES = 4;
