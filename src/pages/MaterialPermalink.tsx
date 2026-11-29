import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { readEmbeddedMaterial, type MaterialPageData } from '../lib/materialData';
import { hasStoredSession } from '../data/webAuth';
import MemberMaterialActions from './library/MemberMaterialActions';
import GuestMaterialActions from './library/GuestMaterialActions';
import { kindGlyph, kindPath } from '../lib/icons';
import Icon from '../ui/Icon';
import { recordRecent } from '../data/recentlyViewed';

const dim = { color: 'var(--text-dim)' };

/**
 * Ficha pública de un material de la Biblioteca: /d/[public_id]/[slug?].
 *
 * No consulta nada: pinta la vista que api/material.ts construyó e incrustó.
 * Si se llega navegando dentro del SPA (sin datos incrustados), recarga la URL
 * para que la sirva la función — es la única fuente de la vista, y así el SPA
 * nunca necesita la RPC ni duplica su lógica.
 *
 * El PDF nunca está aquí: se abre en la app, donde aplica la economía de tokens.
 */
export default function MaterialPermalink() {
  const { pathname } = useLocation();
  const [page] = useState<MaterialPageData | null>(() => readEmbeddedMaterial());

  // Una sola recarga por ruta: si la función no responde (vite dev, rewrite sin
  // desplegar) el HTML vuelve sin datos y sin esta marca recargaría para siempre.
  // Se decide al montar (solo lectura); la escritura va en el efecto.
  const reloadKey = `material-reload:${pathname}`;
  const [gaveUp] = useState(() => {
    if (page) return false;
    try {
      return sessionStorage.getItem(reloadKey) === '1';
    } catch {
      return true; // sin storage no hay forma segura de cortar el bucle
    }
  });
  useEffect(() => {
    if (page || gaveUp) return;
    try {
      sessionStorage.setItem(reloadKey, '1');
    } catch {
      return;
    }
    window.location.replace(pathname);
  }, [page, gaveUp, reloadKey, pathname]);

  // «Visto recientemente» (solo este equipo, ver recentlyViewed.ts).
  useEffect(() => {
    const m = page?.material;
    if (m) recordRecent({ path: pathname, title: m.title, kind: m.kind ?? null, course: m.courseName });
  }, [page, pathname]);

  if (!page) {
    return gaveUp ? (
      <article className="section-hero">
        <Helmet>
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        <div className="container" style={{ maxWidth: '760px' }}>
          <h1>No pudimos cargar este material</h1>
          <p style={dim}>Ábrelo desde la app de UniCali.</p>
        </div>
      </article>
    ) : null;
  }

  const { head, material } = page;
  // El id público sale de la URL (/d/<id>/<slug>): la ficha nunca expone el uuid.
  const publicId = /^\/d\/([A-Za-z0-9]{8,16})(?:\/|$)/.exec(pathname)?.[1] ?? null;
  const appLink = (
    <p className="material__app">
      ¿En el teléfono? <a href={page.openInAppUrl ?? page.playStoreUrl}>Ábrelo en la app UniCali</a>
    </p>
  );

  return (
    <article className="section-hero">
      <Helmet>
        <title>{head.title}</title>
        <meta name="description" content={head.description} />
        <meta name="robots" content={head.robots} />
        {page.canonical ? <link rel="canonical" href={page.canonical} /> : null}
        {page.canonical ? <meta property="og:title" content={head.title} /> : null}
        {page.canonical ? <meta property="og:description" content={head.description} /> : null}
        {page.canonical ? <meta property="og:url" content={page.canonical} /> : null}
        {page.canonical ? <meta property="og:type" content="article" /> : null}
        {page.jsonLd ? (
          <script type="application/ld+json">{JSON.stringify(page.jsonLd)}</script>
        ) : null}
      </Helmet>

      <div className="container material">
        {material ? (
          <>
            {/* <a> y no <Link>: los hubs los renderiza una función; una navegación
                completa trae su HTML con datos en vez de un SPA vacío. */}
            <nav aria-label="Migas de pan">
              {(page.breadcrumbs ?? []).map((crumb, i) => (
                <span key={`${crumb.name}-${i}`}>
                  {i > 0 ? ' / ' : ''}
                  {crumb.path ? <a href={crumb.path}>{crumb.name}</a> : <span>{crumb.name}</span>}
                </span>
              ))}
            </nav>
            <header className="material__head">
              <span className={`file-glyph file-glyph--l file-glyph--${kindGlyph(material.kind)}`}>
                <Icon d={kindPath(kindGlyph(material.kind))} size={28} />
              </span>
              <div>
                <p className="kicker">{material.kindLabel}{material.hasSolutions ? ' · Con solucionario' : ''}</p>
                <h1 className="display material__title">{material.title}</h1>
                <p className="material__course">{material.courseName}</p>
              </div>
            </header>
            {material.description ? <p className="page-lead">{material.description}</p> : null}

            <dl className="material__facts">
              {([
                material.academicPeriod ? ['Periodo', material.academicPeriod] : null,
                material.programName ? ['Escuela', material.programName] : null,
                material.topic ? ['Tema', material.topic] : null,
                material.uploaderNickname ? ['Compartido por', material.uploaderNickname] : null,
                ['Descargas', String(material.downloads)],
              ].filter(Boolean) as string[][]).map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>

            {/* Con cuenta: guardar y descargar aquí. Sin cuenta: los mismos botones piden la cuenta. */}
            {publicId && hasStoredSession() ? (
              <MemberMaterialActions publicId={publicId} title={material.title} fallback={appLink} />
            ) : publicId ? <GuestMaterialActions /> : null}
            {appLink}

            {page.related?.length ? (
              <section>
                <h2>Más materiales de {material.courseName}</h2>
                <ul className="file-list">
                  {page.related.map((r) => {
                    const g = kindGlyph(r.kind);
                    return (
                      <li key={r.path} className="file-row">
                        <span className={`file-glyph file-glyph--${g}`}><Icon d={kindPath(g)} /></span>
                        <span className="file-row__body">
                          <a className="file-row__title" href={r.path}>{r.title}</a>
                          <span className="file-row__meta">{r.meta}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
            {page.coursePath ? (
              <p className="material__more">
                <a href={page.coursePath}>Ver todos los materiales de {material.courseName} →</a>
              </p>
            ) : null}
          </>
        ) : (
          <>
            <h1>
              {page.status === 'removed' ? 'Este material fue retirado' : 'No encontramos este material'}
            </h1>
            <p style={dim}>
              Explora la Biblioteca de UniCali en la app: apuntes, exámenes y más de tu escuela.
            </p>
            <p style={{ marginTop: '2rem' }}>
              <a className="btn-minimal" href={page.playStoreUrl} rel="noopener">
                Descargar UniCali
              </a>
            </p>
          </>
        )}
      </div>
    </article>
  );
}
