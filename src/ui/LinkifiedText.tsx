import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { splitLinks, isUnicaliLink, displayHostOf, hostLooksInternational, UGC_REL } from '../domain/ContentLinks';

/**
 * Texto de un post o comentario con sus enlaces tocables (SPEC-0014, F1).
 *
 * - React escapa el texto: nunca se inserta HTML de usuario.
 * - Un enlace a UniCali (host exacto) navega aquí mismo, sin aviso.
 * - Un enlace externo abre «Vas a salir de UniCali» con el dominio real; el
 *   `href` sigue siendo el destino (clic central, lectores de pantalla, copiar
 *   enlace funcionan) y lleva `rel="ugc nofollow noopener noreferrer"`, que es
 *   lo que Google pide para los enlaces de contenido de usuarios.
 * - No hay un endpoint `/salir?u=`: sería una redirección abierta con nuestro
 *   dominio, la herramienta favorita del phishing.
 */
export default function LinkifiedText({ text, className, style }: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [leaving, setLeaving] = useState<URL | null>(null);
  const pieces = splitLinks(text);
  return (
    <span className={className} style={style}>
      {pieces.map((p, i) => {
        if (p.kind === 'text') return <span key={i}>{p.text}</span>;
        if (isUnicaliLink(p.url)) {
          return <a key={i} className="ugc-link" href={p.url.pathname + p.url.search + p.url.hash}>{p.text}</a>;
        }
        return (
          <a key={i} className="ugc-link" href={p.url.href} rel={UGC_REL} target="_blank"
             onClick={(e) => {
               // Ctrl/⌘/clic central: quien abre en otra pestaña a propósito ya
               // está viendo el destino en la barra de estado.
               if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
               e.preventDefault();
               setLeaving(p.url);
             }}>
            {p.text}
          </a>
        );
      })}
      {leaving ? <ExitLinkPrompt url={leaving} onClose={() => setLeaving(null)} /> : null}
    </span>
  );
}

export function ExitLinkPrompt({ url, onClose }: { url: URL; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const host = displayHostOf(url);
  const go = () => {
    window.open(url.href, '_blank', 'noopener,noreferrer');
    onClose();
  };
  // Portal: montado dentro del <p> del post heredaría su `white-space` y su
  // tipografía, y un <div> dentro de un <p> es HTML inválido.
  return createPortal(
    <div className="palette join" role="dialog" aria-modal="true" aria-labelledby="exit-title" onMouseDown={onClose}>
      <div className="join__box card exit-link" onMouseDown={(e) => e.stopPropagation()}>
        <h2 id="exit-title" className="account__card-title">Vas a salir de UniCali</h2>
        <p className="page-lead">Este enlace abre un sitio externo. Revisa que el dominio sea el que esperas antes de continuar.</p>
        <div className="exit-link__host">
          <strong>{host}</strong>
          <span className="exit-link__url">{url.href}</span>
        </div>
        {hostLooksInternational(url) ? (
          <p className="exit-link__warn">Este dominio usa letras de otros alfabetos y puede imitar a otro sitio. Míralo con atención.</p>
        ) : null}
        <button type="button" className="btn btn--primary join__cta" autoFocus onClick={go}>Continuar</button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancelar</button>
      </div>
    </div>,
    document.body,
  );
}
