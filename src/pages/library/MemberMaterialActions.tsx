import { useEffect, useState } from 'react';
import {
  DownloadError,
  downloadMaterial,
  getMemberMaterialState,
  toggleSaved,
  type DownloadProblem,
  type MemberMaterialState,
} from '../../data/memberLibrary';

/** Texto para el estudiante por cada motivo tipado. Switch exhaustivo. */
function problemText(p: DownloadProblem): string {
  switch (p) {
    case 'no_tokens': return 'No tienes tokens. Gánalos subiendo tus apuntes o exámenes desde la app.';
    case 'not_member': return 'Completa tu registro en la app para descargar materiales.';
    case 'not_available': return 'Este material ya no está disponible.';
    case 'busy': return 'No pudimos abrir el archivo ahora. Inténtalo en un momento.';
    case 'unknown': return 'Algo salió mal al abrir el archivo. Inténtalo de nuevo.';
  }
}

/**
 * Guardar y descargar para quien tiene cuenta (SPEC-0008, fase 3). El cobro y
 * los permisos los decide el servidor; aquí solo se muestra y se pide.
 */
export default function MemberMaterialActions({ publicId, title, fallback }: {
  publicId: string;
  title: string;
  /** Lo que se muestra sin cuenta o mientras carga (los botones de siempre). */
  fallback: React.ReactNode;
}) {
  const [state, setState] = useState<MemberMaterialState | null | 'loading'>('loading');
  const [busy, setBusy] = useState<'save' | 'download' | null>(null);
  const [problem, setProblem] = useState<DownloadProblem | null>(null);

  useEffect(() => {
    let alive = true;
    getMemberMaterialState(publicId)
      .then((s) => alive && setState(s))
      .catch(() => alive && setState(null));
    return () => { alive = false; };
  }, [publicId]);

  if (state === 'loading' || state === null) return <>{fallback}</>;

  const free = state.alreadyDownloaded || state.isOwn;
  const canPay = free || state.tokenBalance >= 1;

  const onSave = async () => {
    setBusy('save');
    setProblem(null);
    try {
      const saved = await toggleSaved(state.materialId, title);
      setState({ ...state, isSaved: saved });
    } catch (e) {
      setProblem(e instanceof DownloadError ? e.problem : 'unknown');
    } finally {
      setBusy(null);
    }
  };

  const onDownload = async () => {
    setBusy('download');
    setProblem(null);
    try {
      const url = await downloadMaterial(state.materialId);
      setState({
        ...state,
        alreadyDownloaded: true,
        tokenBalance: free ? state.tokenBalance : state.tokenBalance - 1,
      });
      window.location.assign(url); // el enlace dura 2 minutos: se abre ya
    } catch (e) {
      setProblem(e instanceof DownloadError ? e.problem : 'unknown');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="member-actions card card--glass">
      <div className="member-actions__row">
        <button type="button" className="btn btn--primary" onClick={onDownload}
                disabled={busy !== null || !canPay} aria-busy={busy === 'download'}>
          {busy === 'download' ? 'Abriendo…' : 'Descargar PDF'}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onSave}
                disabled={busy !== null} aria-pressed={state.isSaved}>
          {state.isSaved ? '★ Guardado' : '☆ Guardar'}
        </button>
      </div>
      <p className="member-actions__note">
        {state.isOwn
          ? 'Es tuyo: descárgalo gratis cuando quieras.'
          : state.alreadyDownloaded
            ? 'Ya lo descargaste: ábrelo gratis cuando quieras.'
            : state.tokenBalance >= 1
              ? `Usa 1 token · te quedan ${state.tokenBalance}.`
              : 'No tienes tokens. Gánalos subiendo tus apuntes o exámenes desde la app.'}
      </p>
      {problem ? <p className="account__error" role="alert">{problemText(problem)}</p> : null}
    </div>
  );
}
