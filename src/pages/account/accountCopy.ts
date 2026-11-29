import type { IdentityReason, SignInOutcome } from '../../domain/Session';

/** Mensaje para cada rechazo de identidad. Switch exhaustivo: un motivo nuevo no compila sin texto. */
export function rejectionMessage(reason: Exclude<IdentityReason, 'ok'>): { title: string; body: string } {
  switch (reason) {
    case 'wrong_domain':
      return {
        title: 'Ese correo no es de una universidad habilitada',
        body: 'UniCali es para estudiantes. Entra con tu correo institucional (por ejemplo, @unsa.edu.pe).',
      };
    case 'unverified_email':
      return {
        title: 'Tu correo no está verificado',
        body: 'Google no confirma que ese correo sea tuyo. Usa la cuenta institucional que te dio tu universidad.',
      };
    case 'wrong_tenant':
      return {
        title: 'Esa cuenta no pertenece a tu universidad',
        body: 'La cuenta con la que entraste no la emite tu universidad. Usa tu cuenta institucional.',
      };
    case 'no_account':
      return { title: 'No encontramos tu cuenta', body: 'Vuelve a intentarlo desde el botón «Continuar con Google».' };
    case 'unknown':
      return { title: 'No pudimos verificar tu cuenta', body: 'Inténtalo de nuevo en unos minutos.' };
  }
}

export function outcomeMessage(o: Exclude<SignInOutcome, { kind: 'signed_in' }>): { title: string; body: string } {
  switch (o.kind) {
    case 'rejected':
      return rejectionMessage(o.reason);
    case 'needs_app_registration':
      return {
        title: 'Completa tu registro en la app',
        body: `Tu cuenta${o.university ? ` de la ${o.university}` : ''} es válida, pero aún no tienes perfil. Créalo una vez en la app UniCali y luego entra aquí con la misma cuenta.`,
      };
    case 'provider_error':
      return { title: 'Google no completó el inicio de sesión', body: o.message };
    case 'missing_code':
      return { title: 'El enlace no es válido', body: 'Vuelve a iniciar sesión desde el botón.' };
    case 'network':
      return { title: 'Sin conexión con UniCali', body: 'No pudimos verificar tu cuenta. Revisa tu conexión e inténtalo de nuevo.' };
  }
}
