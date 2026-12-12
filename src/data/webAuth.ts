import type { SupabaseClient } from '@supabase/supabase-js';
import { safeNextPath, toIdentityReason, type MyPlanProgress, type MyProfile, type SignInOutcome } from '../domain/Session';
import { deletionOutcomeFromCode, type DeletionOutcome, type DeletionReasonCode } from '../domain/AccountDeletion';

/**
 * Infraestructura de la sesión web (SPEC-0008). Habla con el proyecto Supabase de
 * la APP, como el APK. La clave publicable es pública por diseño (va en el APK);
 * lo que protege los datos es el servidor: identity_email_status, is_campus_member,
 * RLS y las RPCs. Esta capa no decide nada de seguridad.
 *
 * Carga diferida: supabase-js solo se descarga en /ingresar, /auth/callback y
 * /perfil. Las páginas públicas no pagan su peso.
 */
const APP_SUPABASE_URL = 'https://akxtzpcauoowumglbcdm.supabase.co';
const APP_SUPABASE_KEY = 'sb_publishable_gSkc2xjc3eddGvY23OvBrg_glbRRDAW';
/** Clave del almacenamiento de la sesión. AccountButton la lee sin cargar supabase-js. */
export const SESSION_STORAGE_KEY = 'unicali-web-auth';
const NEXT_KEY = 'unicali-auth-next';
/**
 * Interruptor del botón «Ingresar» en la barra. Se enciende cuando
 * https://www.unicali.app/auth/callback está en la lista de redirecciones de
 * Supabase Auth: sin eso, Google devolvería al usuario a la Site URL de la app.
 * /ingresar sigue accesible por URL para la prueba de extremo a extremo.
 */
export const WEB_LOGIN_ENABLED = true; // probado de extremo a extremo el 2026-11-29

let clientPromise: Promise<SupabaseClient> | null = null;

export function webAuthClient(): Promise<SupabaseClient> {
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(APP_SUPABASE_URL, APP_SUPABASE_KEY, {
      auth: {
        flowType: 'pkce', // el code de la URL no sirve sin el verifier que guarda ESTE navegador
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false, // el intercambio lo hace AuthCallback, con errores tipados
        storageKey: SESSION_STORAGE_KEY,
      },
    }),
  );
  return clientPromise;
}

/** Inicia el viaje a Google. `next` se guarda en sessionStorage, nunca en la URL de OAuth. */
export async function signInWithGoogle(next: string | null): Promise<void> {
  try { sessionStorage.setItem(NEXT_KEY, safeNextPath(next)); } catch { /* sin storage: irá a /perfil */ }
  const db = await webAuthClient();
  const { error } = await db.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
}

/**
 * Vuelta del proveedor: intercambia el code (PKCE), pide el veredicto de identidad
 * al servidor y comprueba que exista el perfil. Cualquier "no" cierra la sesión de
 * ESTE navegador (scope 'local': no toca la sesión del teléfono).
 */
export async function completeSignIn(search: string): Promise<SignInOutcome> {
  const params = new URLSearchParams(search);
  const providerError = params.get('error_description') ?? params.get('error');
  if (providerError) return { kind: 'provider_error', message: providerError.slice(0, 200) };
  const code = params.get('code');
  if (!code) return { kind: 'missing_code' };

  const db = await webAuthClient();
  try {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return { kind: 'provider_error', message: 'El enlace de inicio de sesión caducó. Inténtalo de nuevo.' };

    return await decideAfterSession();
  } catch {
    return { kind: 'network' };
  }
}

/**
 * Con una sesión ya abierta (Google, o correo + contraseña/código): veredicto de
 * identidad del servidor y perfil. La MISMA decisión para todos los caminos.
 * Cualquier «no» cierra la sesión de ESTE navegador (scope 'local').
 */
export async function decideAfterSession(nextHint?: string | null): Promise<SignInOutcome> {
  const db = await webAuthClient();
  try {
    const { data: verdict, error: vErr } = await db.rpc('check_my_identity');
    if (vErr) {
      await db.auth.signOut({ scope: 'local' });
      return { kind: 'network' };
    }
    const reason = toIdentityReason((verdict as { reason?: unknown } | null)?.reason);
    if (reason !== 'ok') {
      await db.auth.signOut({ scope: 'local' });
      return { kind: 'rejected', reason };
    }

    const { data: rows, error: pErr } = await db.rpc('get_my_full_profile');
    if (pErr) {
      await db.auth.signOut({ scope: 'local' });
      return { kind: 'network' };
    }
    let next = safeNextPath(nextHint ?? '/perfil');
    try { const saved = sessionStorage.getItem(NEXT_KEY); if (saved) next = safeNextPath(saved); sessionStorage.removeItem(NEXT_KEY); } catch { /* defecto */ }

    if (!Array.isArray(rows) || rows.length === 0) {
      // Cuenta válida (el servidor ya dijo «ok») sin perfil: se completa el registro
      // en la web, con la misma vía que la app (src/data/registration.ts).
      return { kind: 'needs_registration', next };
    }
    return { kind: 'signed_in', next };
  } catch {
    return { kind: 'network' };
  }
}

/** Perfil propio. null = sin sesión (o sesión caducada que no se pudo renovar). */
export async function loadMyProfile(): Promise<MyProfile | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;
  const [{ data: rows, error }, { data: verdict }] = await Promise.all([
    db.rpc('get_my_full_profile'),
    db.rpc('check_my_identity'),
  ]);
  if (error) throw new Error('PROFILE_UNAVAILABLE');
  const p = Array.isArray(rows) ? rows[0] : null;
  if (!p) return null;
  return {
    nickname: String(p.nickname ?? ''),
    realName: p.real_name ?? null, // es su propio perfil: show_real_name rige lo que ven OTROS
    career: p.career ?? null,
    avatarUrl: safeAvatar(p.avatar_url),
    bio: p.bio ?? null,
    verificationLevel: Number(p.verification_level ?? 0),
    isBanned: Boolean(p.is_banned),
    university: (verdict as { university?: string | null } | null)?.university ?? null,
    email: session.user.email ?? null,
  };
}

/** Fotos solo de orígenes que la CSP permite; cualquier otra cosa → inicial. */
const AVATAR_ORIGINS = [
  `${APP_SUPABASE_URL}/storage/v1/object/public/`,
  'https://media.unicali.app/',
  'https://lh3.googleusercontent.com/',
];
function safeAvatar(raw: unknown): string | null {
  return typeof raw === 'string' && AVATAR_ORIGINS.some((o) => raw.startsWith(o)) ? raw : null;
}

/**
 * Avance en su plan. Solo lectura: get_my_study_plan (su plan) y
 * get_my_plan_progress(plan, NULL): con NULL el servidor usa SU matrícula activa;
 * la web nunca envía ids de matrícula (CAMBIO-0063). null = sin cuenta o sin plan.
 */
export async function loadMyPlanProgress(): Promise<MyPlanProgress | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;
  const { data: plans, error } = await db.rpc('get_my_study_plan');
  if (error) throw new Error('PLAN_UNAVAILABLE');
  const plan = Array.isArray(plans) ? plans[0] : null;
  if (!plan?.plan_id) return null;
  const [{ data: rows, error: pErr }, { data: prog }] = await Promise.all([
    db.rpc('get_my_plan_progress', { p_plan_id: plan.plan_id, p_student_program_id: null }),
    db.from('programs').select('slug, universities(slug)').eq('id', plan.program_id).maybeSingle(),
  ]);
  if (pErr) throw new Error('PROGRESS_UNAVAILABLE');
  const list = Array.isArray(rows) ? rows : [];
  const approved: Record<string, number | null> = {};
  for (const r of list) if (r.is_approved) approved[String(r.code)] = r.grade == null ? null : Number(r.grade);
  const uni = (prog as { universities?: { slug?: string } | null } | null)?.universities?.slug;
  const slug = (prog as { slug?: string } | null)?.slug;
  return {
    mallaPath: uni && slug ? `/malla/${uni}/${slug}` : null,
    planYear: Number(plan.plan_year),
    courseCodes: list.map((r) => String(r.code)),
    approved,
  };
}

/** Cuenta de la sesión actual (no invitada), para el flujo de eliminación. */
export async function currentAccount(): Promise<{ uid: string; email: string } | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  const user = session?.user;
  if (!user || user.is_anonymous || !user.email) return null;
  return { uid: user.id, email: user.email };
}

/**
 * Elimina la cuenta de quien llama (CAMBIO-0085): inmediata e irreversible. El servidor
 * exige una sesión iniciada hace poco (REAUTH_REQUIRED) y responde con códigos estables.
 */
export async function deleteMyAccount(reason: DeletionReasonCode | null, comment: string): Promise<DeletionOutcome> {
  const db = await webAuthClient();
  try {
    const { error } = await db.rpc('delete_my_account', {
      p_reason: reason,
      p_comment: comment.trim() ? comment.trim().slice(0, 500) : null,
      p_platform: 'web',
      p_build: null,
    });
    if (error) return deletionOutcomeFromCode(error.message);
  } catch {
    return 'failed';
  }
  // La cuenta ya no existe: se limpia ESTE navegador. El cierre remoto fallaría
  // (la sesión ya no existe en el servidor), y por eso es 'local'.
  await signOut().catch(() => {});
  return 'done';
}

export async function signOut(): Promise<void> {
  const db = await webAuthClient();
  await db.auth.signOut({ scope: 'local' });
  // Lo que se guardó de ESTA cuenta (módulos de su universidad) se va con ella.
  try { localStorage.removeItem('unicali-modules'); } catch { /* sin storage */ }
}

/** Sin cargar supabase-js: ¿hay una sesión guardada en este navegador? (solo UI, no seguridad). */
export function hasStoredSession(): { initial: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw)?.user;
    // Una sesión de INVITADO (registro a medias) no es una cuenta: la web no la trata como tal.
    if (!user || user.is_anonymous === true) return null;
    const email: unknown = user.email;
    return { initial: typeof email === 'string' && email ? email.charAt(0).toUpperCase() : '·' };
  } catch {
    return null;
  }
}
