/**
 * Sesión web con la cuenta de la app (SPEC-0008, fase 1).
 *
 * Los motivos del servidor se traducen UNA vez a un tipo cerrado (constitución §4:
 * errores tipados, nunca por subcadena). La UI hace un switch exhaustivo.
 */

/** `reason` de check_my_identity() → identity_email_status (CAMBIO-0027/0062). */
export type IdentityReason =
  | 'ok'
  | 'wrong_domain'
  | 'unverified_email'
  | 'wrong_tenant'
  | 'no_account'
  | 'unknown';

const KNOWN: ReadonlySet<string> = new Set(['ok', 'wrong_domain', 'unverified_email', 'wrong_tenant', 'no_account']);

export const toIdentityReason = (raw: unknown): IdentityReason =>
  typeof raw === 'string' && KNOWN.has(raw) ? (raw as IdentityReason) : 'unknown';

/** Resultado de completar el inicio de sesión tras volver del proveedor. */
export type SignInOutcome =
  | { kind: 'signed_in'; next: string }
  /** Cuenta válida sin perfil: la sesión SE MANTIENE y se completa el registro en /registro. */
  | { kind: 'needs_registration'; next: string }
  | { kind: 'rejected'; reason: Exclude<IdentityReason, 'ok'> }
  | { kind: 'provider_error'; message: string }
  | { kind: 'missing_code' }
  | { kind: 'network' };

/** Perfil propio en solo lectura (get_my_full_profile, lista blanca de lo que la web muestra). */
export interface MyProfile {
  nickname: string;
  realName: string | null;
  career: string | null;
  avatarUrl: string | null;
  bio: string | null;
  verificationLevel: number;
  isBanned: boolean;
  university: string | null;
  email: string | null;
}

/**
 * Destino tras iniciar sesión: SOLO rutas internas. Un `next` como
 * "https://malo.com" o "//malo.com" sería un redirect abierto (phishing con
 * nuestro dominio). Todo lo que no sea "/algo" vuelve a /perfil.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || raw.length > 300) return '/perfil';
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/perfil';
  if (/[\r\n\t]/.test(raw) || raw.toLowerCase().startsWith('/auth/')) return '/perfil';
  return raw;
}

/** Avance del estudiante en SU plan (get_my_study_plan + get_my_plan_progress). */
export interface MyPlanProgress {
  /** Ruta pública de su malla, si la carrera tiene malla publicada. */
  mallaPath: string | null;
  planYear: number;
  /** Códigos de los cursos del plan (para saber si la página que se mira es su plan). */
  courseCodes: string[];
  /** Cursos aprobados según su récord: código → nota (null si no hay nota). */
  approved: Record<string, number | null>;
}
