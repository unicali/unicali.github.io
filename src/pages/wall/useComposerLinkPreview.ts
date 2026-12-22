import { useEffect, useRef, useState } from 'react';
import { linkTokens, isUnicaliLink } from '../../domain/ContentLinks';
import type { LinkPreview } from '../../domain/LinkPreview';
import { requestLinkPreview } from '../../data/memberWall';

const DEBOUNCE_MS = 600;
const POLL_MS = 1200;
const MAX_POLLS = 8;

/** El primer enlace EXTERNO: solo un predicado (qué enlace lleva tarjeta lo decide el servidor). */
export function firstExternalLink(text: string): string | null {
  const l = linkTokens(text).find((m) => !isUnicaliLink(m.url));
  return l ? l.url.href : null;
}

/**
 * La tarjeta antes de publicar (SPEC-0014 F3). Espejo de
 * `composer_link_preview_controller.dart`:
 * - pregunta solo cuando CAMBIA el primer enlace externo, 600 ms después de dejar de escribir;
 * - una respuesta vieja nunca pisa una nueva (contador de generación);
 * - mientras esté pendiente vuelve a preguntar, como mucho 8 veces;
 * - la X se ata a ESA URL: otro enlace vuelve a mostrar su tarjeta.
 */
export function useComposerLinkPreview(text: string) {
  const key = firstExternalLink(text);
  // El último resultado, con el enlace al que pertenece. «Cargando» se DERIVA
  // (hay enlace y el resultado no es suyo) en vez de guardarse: así el efecto
  // solo escribe estado cuando llega la respuesta (React 19:
  // react-hooks/set-state-in-effect).
  const [result, setResult] = useState<{ key: string; url: string | null; preview: LinkPreview | null } | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const gen = useRef(0);

  useEffect(() => {
    const mine = ++gen.current;
    if (!key) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      for (let attempt = 0; attempt <= MAX_POLLS; attempt++) {
        const r = await requestLinkPreview(text);
        if (cancelled || mine !== gen.current) return;
        if (r.status === 'pending' && attempt < MAX_POLLS) {
          await new Promise((res) => setTimeout(res, POLL_MS));
          if (cancelled || mine !== gen.current) return;
          continue;
        }
        setResult({ key, url: r.url, preview: r.status === 'ready' ? r.preview : null });
        return;
      }
    }, DEBOUNCE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
    // Solo el ENLACE dispara la consulta: escribir el resto del post no cuesta
    // llamadas. `text` se lee en el momento de preguntar, a propósito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = result && key && result.key === key ? result : null;
  const isDismissed = dismissed !== null && (dismissed === current?.url || dismissed === key);
  return {
    loading: key !== null && current === null && !isDismissed,
    preview: !isDismissed && current ? current.preview : null,
    dismiss: () => setDismissed(current?.url ?? key),
    linkPreviewOff: key !== null && isDismissed,
  };
}
