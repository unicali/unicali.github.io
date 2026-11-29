import { useState } from 'react';
import JoinPrompt from '../../ui/JoinPrompt';

/** Sin cuenta: los mismos botones que ve un miembro, y al tocarlos se pide la cuenta. */
export default function GuestMaterialActions() {
  const [action, setAction] = useState<string | null>(null);
  return (
    <div className="member-actions card card--glass">
      <div className="member-actions__row">
        <button type="button" className="btn btn--primary" onClick={() => setAction('descargar este PDF')}>Descargar PDF</button>
        <button type="button" className="btn btn--ghost" onClick={() => setAction('guardar este material')}>☆ Guardar</button>
      </div>
      <p className="member-actions__note">Entra con tu cuenta para descargarlo y guardarlo, aquí o en la app.</p>
      {action ? <JoinPrompt action={action} onClose={() => setAction(null)} /> : null}
    </div>
  );
}
