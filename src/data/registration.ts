import { webAuthClient } from './webAuth';

/**
 * Registro desde la web (SPEC-0008). Mismo camino que la app
 * (campus_repository.registerUser): INSERT en `profiles` con las columnas que la
 * base permite (permisos por columna) y después record_my_career_choice.
 * Todo lo importante lo decide el servidor:
 *   · quién puede: política «Insertar propio perfil» + is_allowed_auth_domain()
 *   · universidad: resolve_my_university() por el correo (el cliente no la elige)
 *   · formato: CAMBIO-0067 (CHECK) · código: validate_student_code · apodo reservado:
 *     profile_identity_guard · unicidad: índices.
 * Las validaciones de aquí solo dan respuesta inmediata; nunca sustituyen al servidor.
 */

export interface RegistrationContext {
  email: string | null;
  suggestedName: string;
  avatarUrl: string | null;
  university: { shortName: string; codeLabel: string; codeRegex: string | null; codeRequired: boolean } | null;
}

export interface CareerOption { name: string; programId: string | null; faculty: string | null }

export type RegisterProblem =
  | 'nickname_taken' | 'nickname_reserved' | 'nickname_format'
  | 'code_taken' | 'code_invalid' | 'code_required'
  | 'not_allowed' | 'already_registered' | 'invalid_data' | 'network';

export class RegisterError extends Error {
  readonly problem: RegisterProblem;
  constructor(problem: RegisterProblem) {
    super(problem);
    this.problem = problem;
  }
}

/** Traducción ÚNICA de los rechazos del servidor (constitución §4: por código, no por texto libre). */
function toProblem(err: { code?: string; message?: string } | null): RegisterProblem {
  const code = err?.code ?? '';
  const msg = err?.message ?? '';
  if (code === '23505') {
    if (msg.includes('profiles_nickname_key')) return 'nickname_taken';
    if (msg.includes('profiles_university_cui_key')) return 'code_taken';
    return 'already_registered';
  }
  if (code === '23514') {
    if (msg.includes('profiles_nickname_format_chk')) return 'nickname_format';
    return 'invalid_data';
  }
  if (code === '42501') return 'not_allowed';
  switch (msg.split(':')[0].trim()) {
    case 'NICKNAME_RESERVED': return 'nickname_reserved';
    case 'STUDENT_CODE_INVALID': return 'code_invalid';
    case 'STUDENT_CODE_REQUIRED': return 'code_required';
    case 'AUTH_DOMAIN_NOT_ALLOWED':
    case 'INVALID_DOMAIN': return 'not_allowed';
    default: return 'network';
  }
}

/** Misma regla que el servidor (profiles_nickname_format_chk). */
export const NICKNAME_RULE = /^[A-Za-z0-9_áéíóúÁÉÍÓÚñÑ]{3,20}$/;

export async function getRegistrationContext(): Promise<RegistrationContext | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;
  const meta = session.user.user_metadata ?? {};
  const { data: verdict } = await db.rpc('check_my_identity');
  const short = (verdict as { university?: string | null } | null)?.university ?? null;
  let university: RegistrationContext['university'] = null;
  if (short) {
    const { data: u } = await db.from('universities')
      .select('short_name, student_code_label, student_code_regex, student_code_required')
      .eq('short_name', short).maybeSingle();
    if (u) {
      university = {
        shortName: String(u.short_name),
        codeLabel: String(u.student_code_label ?? 'Código de estudiante'),
        codeRegex: typeof u.student_code_regex === 'string' ? u.student_code_regex : null,
        codeRequired: Boolean(u.student_code_required),
      };
    }
  }
  const avatar = typeof meta.avatar_url === 'string' && meta.avatar_url.startsWith('https://lh3.googleusercontent.com/')
    ? meta.avatar_url : null;
  return {
    email: session.user.email ?? null,
    suggestedName: typeof meta.full_name === 'string' ? meta.full_name.slice(0, 80) : '',
    avatarUrl: avatar,
    university,
  };
}

export async function searchCareers(query: string): Promise<CareerOption[]> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('search_career_options', { p_query: query.slice(0, 80), p_limit: 50 });
  if (error || !Array.isArray(data)) return [];
  return data
    .map((r: Record<string, unknown>) => ({
      name: String(r.name ?? ''),
      programId: typeof r.program_id === 'string' ? r.program_id : null,
      faculty: typeof r.faculty_name === 'string' ? r.faculty_name : null,
    }))
    .filter((c) => c.name);
}

export async function isNicknameAvailable(nick: string): Promise<boolean | null> {
  if (!NICKNAME_RULE.test(nick)) return null;
  const db = await webAuthClient();
  const { data, error } = await db.rpc('check_nickname_available', { p_nick: nick });
  return error ? null : Boolean(data);
}

export async function registerProfile(input: {
  nickname: string; realName: string; career: CareerOption; code: string; avatarUrl: string | null;
}): Promise<void> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) throw new RegisterError('not_allowed');
  const { error } = await db.from('profiles').insert({
    id: session.user.id,
    nickname: input.nickname.trim(),
    real_name: input.realName.trim(),
    career: input.career.name.trim(),
    cui: input.code.trim() || null,
    ...(input.avatarUrl ? { avatar_url: input.avatarUrl } : {}),
  });
  if (error) throw new RegisterError(toProblem(error));
  // Como la app: la elección de carrera queda registrada (sugerencias para otros).
  // Si falla, el perfil ya existe: no se deshace el registro por esto.
  await db.rpc('record_my_career_choice', {
    p_display_name: input.career.name.trim(),
    p_program_id: input.career.programId,
  }).then(() => undefined, () => undefined);
}
