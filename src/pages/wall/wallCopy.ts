import type { WallWriteProblem } from '../../data/memberWall';

/** Texto para cada rechazo del servidor. Switch exhaustivo, en lenguaje de estudiante. */
export function writeProblemText(p: WallWriteProblem, what: 'publicar' | 'comentar'): string {
  switch (p) {
    case 'rate_limited': return 'Vas muy rápido. Espera un momento y vuelve a intentarlo.';
    case 'empty': return what === 'publicar' ? 'Escribe algo antes de publicar.' : 'Escribe algo antes de comentar.';
    case 'too_long': return 'Es demasiado largo: máximo 2000 caracteres.';
    case 'not_allowed': return `Tu cuenta no puede ${what} ahora.`;
    case 'network': return `No se pudo ${what}. Revisa tu conexión e inténtalo de nuevo.`;
  }
}
