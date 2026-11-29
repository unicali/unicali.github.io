import { useState } from 'react';
import JoinPrompt from '../../ui/JoinPrompt';

/** Sin cuenta en /muro/<uni>: se ve el muro público y se invita a entrar para ver y hacer más. */
export default function GuestWallBanner() {
  const [open, setOpen] = useState(false);
  return (
    <div className="wall-x__guest">
      <span>Estás viendo el muro público. Entra para ver las confesiones, dar me gusta y comentar.</span>
      <button type="button" className="chip chip--s chip--active" onClick={() => setOpen(true)}>Entrar</button>
      {open ? <JoinPrompt action="ver todo el muro" onClose={() => setOpen(false)} /> : null}
    </div>
  );
}
