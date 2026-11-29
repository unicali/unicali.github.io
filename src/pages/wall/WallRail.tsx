import { useState } from 'react';
import { UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';
import JoinPrompt from '../../ui/JoinPrompt';

/**
 * Columna lateral del muro (escritorio, como X). Mismo marcado que wallRailHtml
 * en api/wall.ts. Sin cuenta, «Publicar» pide la cuenta; con cuenta, lleva al
 * cuadro de publicar (fase 4b).
 */
export default function WallRail({ member }: { member: boolean }) {
  const [ask, setAsk] = useState(false);
  return (
    <aside className="wall-rail" aria-label="Sobre el muro">
      <div className="rail-card">
        <h2 className="rail-card__title">¿Algo que contar?</h2>
        {member ? (
          <>
            <p>Escribe en el muro de tu universidad, con tu nombre o como anónimo.</p>
            <a className="btn btn--primary rail-card__cta" href="/muro"
               onClick={(e) => {
                 const box = document.getElementById('composer-text');
                 if (box) { e.preventDefault(); box.scrollIntoView({ block: 'center' }); box.focus(); }
               }}>
              <Icon d={UI_PATHS.pen} size={18} />Publicar
            </a>
          </>
        ) : (
          <>
            <p>Publica en el muro de tu universidad, con tu nombre o como anónimo.</p>
            <a className="btn btn--primary rail-card__cta" href={`/ingresar?next=${encodeURIComponent(window.location.pathname)}`}
               onClick={(e) => { e.preventDefault(); setAsk(true); }}>
              <Icon d={UI_PATHS.pen} size={18} />Publicar
            </a>
          </>
        )}
      </div>
      <div className="rail-card">
        <h2 className="rail-card__title">Cómo funciona</h2>
        <ul className="rail-card__list">
          <li>Solo publican estudiantes con cuenta UniCali.</li>
          <li>Si publicas como anónimo, los demás no ven tu nombre.</li>
          <li>Se retira lo que incumple las <a href="/terminos">normas</a>.</li>
        </ul>
      </div>
      {ask ? <JoinPrompt action="publicar en el muro" onClose={() => setAsk(false)} /> : null}
    </aside>
  );
}
