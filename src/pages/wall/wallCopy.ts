import type { WallWriteProblem } from '../../data/memberWall';
import type { MediaProblem } from '../../data/wallMedia';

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

export function mediaProblemText(p: MediaProblem): string {
  switch (p) {
    case 'not_supported': return 'No pudimos abrir ese archivo. Prueba con una foto JPG o PNG, o un video MP4.';
    case 'webp_unsupported': return 'Tu navegador no puede preparar fotos. Usa Chrome, Edge o Firefox, o publícala desde la app.';
    case 'too_big': return 'El archivo pesa demasiado. Los videos pueden pesar hasta 20 MB.';
    case 'video_too_long': return 'El video puede durar hasta 30 segundos. Recórtalo o publícalo desde la app, que lo recorta por ti.';
    case 'video_too_big_resolution': return 'El video tiene demasiada resolución (máximo 720p). La app lo reduce sola: publícalo desde ahí.';
    case 'video_format': return 'Ese video no es compatible. Debe ser MP4 (H.264). Desde la app se convierte solo.';
    case 'video_alone': return 'Un video va solo: no se puede mezclar con fotos ni subir dos.';
    case 'too_many': return 'Puedes adjuntar hasta 4 fotos.';
    case 'budget': return 'Subiste muchos archivos en poco tiempo. Espera un rato y vuelve a intentarlo.';
    case 'disabled': return 'Subir fotos y videos no está disponible en este momento.';
    case 'expired': return 'La subida tardó demasiado. Vuelve a intentarlo.';
    case 'rejected': return 'El archivo no pasó la revisión. Vuelve a elegirlo.';
    case 'network': return 'No se pudo subir. Revisa tu conexión e inténtalo de nuevo.';
  }
}
