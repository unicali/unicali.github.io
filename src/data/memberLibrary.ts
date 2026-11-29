import { webAuthClient } from './webAuth';

/**
 * Biblioteca de miembro en la web (SPEC-0008, fase 3). Solo orquesta RPCs: la
 * regla (quién puede, cuánto cuesta, si ya pagó) la decide el servidor.
 *   · get_member_material_state  (CAMBIO-0065) → uuid + estado, sin cobrar
 *   · toggle_saved_item          (CAMBIO-0064) → guardar/quitar
 *   · request_material_download  → cobra 1 token (o nada si ya pagó o es suyo)
 *   · get-download-url (función) → enlace firmado de 2 minutos al PDF
 */

export interface MemberMaterialState {
  materialId: string;
  isSaved: boolean;
  alreadyDownloaded: boolean;
  isOwn: boolean;
  tokenBalance: number;
}

/** Motivos tipados (constitución §4). El texto para el estudiante vive en la UI. */
export type DownloadProblem = 'no_tokens' | 'not_member' | 'not_available' | 'busy' | 'unknown';

export class DownloadError extends Error {
  readonly problem: DownloadProblem;
  constructor(problem: DownloadProblem) {
    super(problem);
    this.problem = problem;
  }
}

/** El servidor usa codes estables al inicio del mensaje ("insufficient_tokens: …"). */
function toProblem(message: string | undefined): DownloadProblem {
  const code = (message ?? '').split(':')[0].trim();
  switch (code) {
    case 'insufficient_tokens': return 'no_tokens';
    case 'MEMBER_REQUIRED':
    case 'APP_CHECK_REQUIRED':
    case 'unauthorized':
    case 'Unauthorized': return 'not_member';
    case 'material_not_found': return 'not_available';
    case 'VERIFY_UNAVAILABLE': return 'busy';
    default: return 'unknown';
  }
}

export async function getMemberMaterialState(publicId: string): Promise<MemberMaterialState | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;
  const { data, error } = await db.rpc('get_member_material_state', { p_public_id: publicId });
  if (error) {
    if (toProblem(error.message) === 'not_member') return null; // cuenta sin perfil: como sin cuenta
    throw new DownloadError('busy');
  }
  const r = Array.isArray(data) ? data[0] : null;
  if (!r) return null;
  return {
    materialId: String(r.material_id),
    isSaved: Boolean(r.is_saved),
    alreadyDownloaded: Boolean(r.already_downloaded),
    isOwn: Boolean(r.is_own),
    tokenBalance: Number(r.token_balance ?? 0),
  };
}

export async function toggleSaved(materialId: string, title: string): Promise<boolean> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('toggle_saved_item', {
    p_item_type: 'academic_material',
    p_item_id: materialId,
    p_meta: { title: title.slice(0, 200) },
  });
  if (error) throw new DownloadError(toProblem(error.message));
  return Boolean(Array.isArray(data) ? data[0]?.is_saved : false);
}

/** Cobra (si corresponde) y devuelve el enlace firmado al PDF (vale 2 minutos). */
export async function downloadMaterial(materialId: string): Promise<string> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('request_material_download', { p_material_id: materialId });
  if (error) throw new DownloadError(toProblem(error.message));
  const ticket = Array.isArray(data) ? data[0]?.download_log_id : null;
  if (!ticket) throw new DownloadError('unknown');

  const { data: res, error: fnErr } = await db.functions.invoke('get-download-url', {
    body: { download_ticket_id: ticket },
  });
  if (fnErr) {
    let code: string | undefined;
    try { code = (await (fnErr as { context?: Response }).context?.json())?.error; } catch { /* sin cuerpo */ }
    throw new DownloadError(toProblem(code));
  }
  const url = (res as { download_url?: unknown } | null)?.download_url;
  // Solo un enlace https firmado; cualquier otra cosa no se abre.
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new DownloadError('unknown');
  return url;
}
