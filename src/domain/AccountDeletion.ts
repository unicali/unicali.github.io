/**
 * Eliminación de cuenta (CAMBIO-0085 de la app). Puro: se prueba con node --test.
 * Espejo de lib/features/settings/domain/account_deletion.dart; los códigos de
 * motivo son los de _account_deletion_reason_ok en el servidor (CAMBIO-0085c).
 */

export const DELETION_REASONS = [
  { code: 'no_lo_uso', label: 'Ya no la uso' },
  { code: 'no_me_sirvio', label: 'No me sirvió para lo que necesitaba' },
  { code: 'privacidad', label: 'Me preocupa mi privacidad' },
  { code: 'errores', label: 'Tenía demasiados errores' },
  { code: 'otra_cuenta', label: 'Tengo otra cuenta' },
  { code: 'empezar_de_nuevo', label: 'Me registré mal y quiero empezar de nuevo' },
  { code: 'mala_experiencia_comunidad', label: 'Tuve una mala experiencia con otras personas' },
  { code: 'otro', label: 'Otro motivo' },
] as const;

export type DeletionReasonCode = (typeof DELETION_REASONS)[number]['code'];

export const DELETION_COMMENT_MAX = 500;

export type DeletionOutcome = 'done' | 'reauth' | 'no_account' | 'admin' | 'failed';

/**
 * Traduce el código estable del servidor (el `message` del error de Postgres).
 * Igualdad exacta, nunca por subcadena (constitución §4). Lo desconocido es un fallo.
 */
export function deletionOutcomeFromCode(code: string | null | undefined): DeletionOutcome {
  switch (code) {
    case 'REAUTH_REQUIRED': return 'reauth';
    case 'ACCOUNT_REQUIRED': return 'no_account';
    case 'ADMIN_ACCOUNT': return 'admin';
    default: return 'failed';
  }
}

export function isDeletionReason(v: unknown): v is DeletionReasonCode {
  return typeof v === 'string' && DELETION_REASONS.some((r) => r.code === v);
}

/**
 * Borrador que sobrevive al viaje de reautenticación (sessionStorage). Lleva el uid
 * de la cuenta que se iba a eliminar: si al volver la sesión es de OTRA cuenta, el
 * borrador se descarta y se avisa — nunca se elimina una cuenta que nadie pidió borrar.
 */
export interface DeletionDraft {
  uid: string;
  reason: DeletionReasonCode | null;
  comment: string;
}

export function parseDeletionDraft(raw: string | null): DeletionDraft | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (typeof v.uid !== 'string' || !v.uid) return null;
    return {
      uid: v.uid,
      reason: isDeletionReason(v.reason) ? v.reason : null,
      comment: typeof v.comment === 'string' ? v.comment.slice(0, DELETION_COMMENT_MAX) : '',
    };
  } catch {
    return null;
  }
}

/**
 * Línea opcional según el motivo (misma regla y textos que la app: pedir perdón, no retener).
 * Estilo: frases cortas y habladas, sin dos puntos a mitad de frase ni palabras de sistema.
 */
export function alternativeFor(reason: DeletionReasonCode | null): string | null {
  switch (reason) {
    case 'no_lo_uso': return 'Si solo quieres un descanso, puedes silenciar las notificaciones y volver cuando quieras.';
    case 'no_me_sirvio': return 'Sentimos no haberte servido. Si nos cuentas qué buscabas, nos ayudas a mejorar.';
    case 'privacidad': return 'Lo entendemos. Al eliminar tu cuenta borramos todo lo tuyo en ese mismo momento. Si tienes alguna duda, escríbenos a soporte@unicali.app.';
    case 'errores': return 'Lo sentimos mucho. Si nos cuentas qué falló, lo vamos a arreglar.';
    case 'otra_cuenta': return 'Si solo quieres entrar con tu otra cuenta, basta con cerrar sesión.';
    case 'empezar_de_nuevo': return 'Claro. Apenas termines podrás crear tu cuenta otra vez, con el mismo correo o con uno distinto.';
    case 'mala_experiencia_comunidad': return 'Sentimos mucho lo que pasó. Si nos lo cuentas, lo leemos y lo revisamos.';
    default: return null;
  }
}

/** Quien se fue para empezar de nuevo no quiere un adiós: quiere la puerta de vuelta. */
export function farewellFor(reason: DeletionReasonCode | null): { title: string; body: string; action: string; href: string } {
  if (reason === 'empezar_de_nuevo' || reason === 'otra_cuenta') {
    return {
      title: 'Listo, tu cuenta fue eliminada',
      body: 'Ya puedes crear tu cuenta otra vez, con el mismo correo o con uno distinto.',
      action: 'Crear mi cuenta',
      href: '/ingresar',
    };
  }
  return {
    title: 'Tu cuenta fue eliminada',
    body: 'Sentimos que UniCali no haya sido lo que esperabas, y gracias por el tiempo que pasaste con nosotros. Si algún día quieres volver, aquí estaremos.',
    action: 'Ir al inicio',
    href: '/',
  };
}