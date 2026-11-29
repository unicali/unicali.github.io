import { webAuthClient } from './webAuth';

/**
 * Entrar y registrarse con correo desde la web — el MISMO flujo que la app
 * (lib/core/services/supabase_auth_service.dart), no uno paralelo:
 *
 *   · Entrar: correo + contraseña (signInWithPassword).
 *   · Registrarse: sesión de invitado → updateUser({ email, password }) → llega un
 *     CÓDIGO (plantilla «Change email address», la que ya usa la app) →
 *     verifyOtp({ type: 'email_change' }). Mismo UUID: es «vincular», no «crear».
 *     Antes de pedir el código se pregunta al servidor si el correo sirve
 *     (check_auth_email, CAMBIO-0022/0038): «validar antes de aprovisionar».
 *   · Olvidé mi contraseña: resetPasswordForEmail → CÓDIGO (añadido a la plantilla
 *     junto al enlace que usa la app) → verifyOtp({ type: 'recovery' }) → nueva
 *     contraseña. Código y no enlace: funciona aunque el correo se abra en otro
 *     equipo y el escáner de enlaces de Microsoft 365 no lo gasta.
 *
 * Los correos los envía GoTrue por el SMTP de Resend (runbook CAMBIO-0045 D3).
 * El perfil lo decide is_allowed_auth_domain() al registrarse, como siempre.
 */

export type EmailAuthProblem =
  | 'invalid_email' | 'personal_email' | 'university_not_yet' | 'weak_password' | 'wrong_credentials'
  | 'email_taken' | 'code_invalid' | 'rate_limited' | 'not_confirmed' | 'network';

export class EmailAuthError extends Error {
  readonly problem: EmailAuthProblem;
  constructor(problem: EmailAuthProblem) {
    super(problem);
    this.problem = problem;
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
export const MIN_PASSWORD = 8;
const norm = (email: string) => email.trim().toLowerCase();

/** Mismo mapa que _mapAuthException de la app, por código de GoTrue. */
function toProblem(err: unknown): EmailAuthProblem {
  const e = err as { code?: string; status?: number; message?: string };
  switch (e?.code) {
    case 'invalid_credentials': return 'wrong_credentials';
    case 'email_not_confirmed': return 'not_confirmed';
    case 'over_email_send_rate_limit': case 'over_request_rate_limit': return 'rate_limited';
    case 'otp_expired': return 'code_invalid';
    case 'weak_password': return 'weak_password';
    case 'email_address_invalid': case 'validation_failed': return 'invalid_email';
    case 'email_exists': case 'user_already_exists': return 'email_taken';
  }
  if (e?.status === 429) return 'rate_limited';
  const msg = (e?.message ?? '').toLowerCase();
  if (msg.includes('already') && msg.includes('email')) return 'email_taken';
  if (msg.includes('institucional')) return 'personal_email';
  return 'network';
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  if (!EMAIL.test(email.trim())) throw new EmailAuthError('invalid_email');
  const db = await webAuthClient();
  const { error } = await db.auth.signInWithPassword({ email: norm(email), password });
  if (error) throw new EmailAuthError(toProblem(error));
}

/**
 * Sesión de INVITADO para registrarse (como la app). Solo se reutiliza si ya es
 * de invitado: sobre una cuenta real, updateUser cambiaría SU correo. Si hay una
 * cuenta abierta en este navegador, se cierra (solo aquí) antes de empezar.
 */
async function ensureGuestSession() {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (session?.user.is_anonymous) return db;
  if (session) await db.auth.signOut({ scope: 'local' });
  const { error } = await db.auth.signInAnonymously();
  if (error) throw new EmailAuthError(toProblem(error));
  return db;
}

export interface EmailVerdict { allowed: boolean; university: string | null; reason: EmailAuthProblem | null }

/** ¿Sirve este correo para una cuenta? Lo decide el servidor. Sin red, no bloquea. */
async function checkEmail(email: string): Promise<EmailVerdict> {
  const db = await ensureGuestSession();
  const { data, error } = await db.rpc('check_auth_email', { p_email: norm(email) });
  if (error || !data || typeof data !== 'object') return { allowed: true, university: null, reason: null };
  const r = data as { allowed?: unknown; university?: unknown; reason?: unknown };
  const allowed = r.allowed !== false;
  const reason: EmailAuthProblem | null = allowed ? null
    : r.reason === 'not_yet' ? 'university_not_yet'
    : r.reason === 'invalid_email' ? 'invalid_email' : 'personal_email';
  return { allowed, university: typeof r.university === 'string' ? r.university : null, reason };
}

/** Paso 1 del registro: valida, vincula correo + contraseña y envía el código. */
export async function startEmailRegistration(email: string, password: string): Promise<{ university: string | null }> {
  if (!EMAIL.test(email.trim())) throw new EmailAuthError('invalid_email');
  if (password.length < MIN_PASSWORD) throw new EmailAuthError('weak_password');
  const verdict = await checkEmail(email);
  if (!verdict.allowed) throw new EmailAuthError(verdict.reason ?? 'personal_email');
  const db = await webAuthClient();
  // Doble seguro: nunca vincular sobre una cuenta que no sea de invitado.
  const { data: { session } } = await db.auth.getSession();
  if (!session?.user.is_anonymous) throw new EmailAuthError('network');
  const { error } = await db.auth.updateUser(
    { email: norm(email), password },
    { emailRedirectTo: `${window.location.origin}/auth/callback` },
  );
  if (error) throw new EmailAuthError(toProblem(error));
  void report('sent', email);
  return { university: verdict.university };
}

const CODE = /^\d{6,10}$/;

export async function verifyRegistrationCode(email: string, code: string): Promise<void> {
  const token = code.replace(/\s/g, '');
  if (!CODE.test(token)) throw new EmailAuthError('code_invalid');
  const db = await webAuthClient();
  const { error } = await db.auth.verifyOtp({ type: 'email_change', email: norm(email), token });
  if (error) { void report('verify_failed', email); throw new EmailAuthError(toProblem(error)); }
  void report('verified', email);
}

export async function resendRegistrationCode(email: string): Promise<void> {
  const db = await webAuthClient();
  const { error } = await db.auth.resend({ type: 'email_change', email: norm(email) });
  if (error) { void report('resend_limited', email); throw new EmailAuthError(toProblem(error)); }
  void report('resent', email);
}

export async function startPasswordReset(email: string): Promise<void> {
  if (!EMAIL.test(email.trim())) throw new EmailAuthError('invalid_email');
  const db = await webAuthClient();
  const { error } = await db.auth.resetPasswordForEmail(norm(email), {
    redirectTo: `${window.location.origin}/auth/callback`,
  });
  if (error) throw new EmailAuthError(toProblem(error));
}

/** Código de recuperación → sesión → nueva contraseña. */
export async function finishPasswordReset(email: string, code: string, newPassword: string): Promise<void> {
  const token = code.replace(/\s/g, '');
  if (!CODE.test(token)) throw new EmailAuthError('code_invalid');
  if (newPassword.length < MIN_PASSWORD) throw new EmailAuthError('weak_password');
  const db = await webAuthClient();
  const { error } = await db.auth.verifyOtp({ type: 'recovery', email: norm(email), token });
  if (error) throw new EmailAuthError(toProblem(error));
  const { error: upd } = await db.auth.updateUser({ password: newPassword });
  if (upd) throw new EmailAuthError(toProblem(upd));
}

/** Telemetría del registro (CAMBIO-0037): solo el DOMINIO, nunca la dirección. Nunca lanza. */
async function report(stage: string, email: string) {
  try {
    const at = email.lastIndexOf('@');
    if (at < 0) return;
    const db = await webAuthClient();
    await db.rpc('report_auth_event', { p_provider: 'email', p_stage: stage, p_code: email.slice(at + 1).trim().toLowerCase() });
  } catch { /* la telemetría no rompe el flujo */ }
}

export function emailProblemText(p: EmailAuthProblem): string {
  switch (p) {
    case 'invalid_email': return 'Revisa el correo: no parece una dirección válida.';
    case 'personal_email': return 'Usa el correo de tu universidad (por ejemplo, el que termina en .edu.pe).';
    case 'university_not_yet': return 'Tu universidad todavía no está en UniCali. Pronto llegaremos.';
    case 'weak_password': return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`;
    case 'wrong_credentials': return 'El correo o la contraseña no coinciden.';
    case 'email_taken': return 'Ese correo ya tiene cuenta. Entra con tu contraseña o recupérala.';
    case 'code_invalid': return 'El código no es correcto o ya venció. Revisa el último correo o pide otro.';
    case 'rate_limited': return 'Pediste muchos correos seguidos. Espera un minuto y vuelve a intentarlo.';
    case 'not_confirmed': return 'Aún no confirmaste tu correo. Te enviamos un código.';
    case 'network': return 'No pudimos conectar con UniCali. Revisa tu conexión e inténtalo de nuevo.';
  }
}
