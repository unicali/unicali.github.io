import { useEffect } from 'react';

/**
 * «Entra para …»: se navega sin cuenta y la cuenta se pide al INTERACTUAR
 * (descargar, guardar, dar me gusta, comentar), como YouTube, X o Reddit.
 * Tras entrar o crear la cuenta se vuelve exactamente a esta página.
 */
export default function JoinPrompt({ action, onClose }: { action: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const next = encodeURIComponent(window.location.pathname + window.location.search);
  return (
    <div className="palette join" role="dialog" aria-modal="true" aria-labelledby="join-title" onMouseDown={onClose}>
      <div className="join__box card" onMouseDown={(e) => e.stopPropagation()}>
        <p className="kicker">Tu cuenta UniCali</p>
        <h2 id="join-title" className="account__card-title">Entra para {action}</h2>
        <p className="page-lead">Es gratis y usas la cuenta de tu universidad. Si es tu primera vez, te toma un minuto.</p>
        <a className="btn btn--primary join__cta" href={`/ingresar?next=${next}`}>Entrar o crear mi cuenta</a>
        <button type="button" className="btn btn--ghost" onClick={onClose}>Ahora no</button>
      </div>
    </div>
  );
}
