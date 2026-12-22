import { useState } from 'react';
import { type LinkPreview, hasWideImage } from '../domain/LinkPreview';
import { displayHostOf, isUnicaliLink, UGC_REL } from '../domain/ContentLinks';
import { ExitLinkPrompt } from './LinkifiedText';

/**
 * Tarjeta del primer enlace de un post (SPEC-0014, F2). Espejo de
 * `link_preview_card.dart`: grande si la imagen es apaisada, compacta si no.
 * Es un <a> real (href al destino, rel de contenido de usuario) y al hacer clic
 * muestra el mismo aviso de salida que el enlace del texto.
 */
export default function LinkPreviewCard({ preview }: { preview: LinkPreview }) {
  const [leaving, setLeaving] = useState(false);
  let url: URL;
  try { url = new URL(preview.url); } catch { return null; }
  const host = displayHostOf(url);
  const wide = hasWideImage(preview);
  const internal = isUnicaliLink(url);
  return (
    <>
      <a className={`link-card-og${wide ? ' link-card-og--wide' : ''}`}
         href={internal ? url.pathname + url.search : url.href}
         {...(internal ? {} : { rel: UGC_REL, target: '_blank' })}
         onClick={(e) => {
           if (internal || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
           e.preventDefault();
           setLeaving(true);
         }}>
        {preview.imageUrl ? (
          <img className="link-card-og__img" src={preview.imageUrl} alt="" loading="lazy"
               width={preview.imageWidth ?? undefined} height={preview.imageHeight ?? undefined} />
        ) : (
          <span className="link-card-og__img link-card-og__img--empty" aria-hidden="true">🔗</span>
        )}
        <span className="link-card-og__body">
          <span className="link-card-og__host">{host}</span>
          <span className="link-card-og__title">{preview.title}</span>
          {preview.description ? <span className="link-card-og__desc">{preview.description}</span> : null}
        </span>
      </a>
      {leaving ? <ExitLinkPrompt url={url} onClose={() => setLeaving(false)} /> : null}
    </>
  );
}
