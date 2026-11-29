import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { readEmbeddedLibrary, type LibraryPageData } from '../lib/libraryData';

const dim = { color: 'var(--text-dim)' };

/**
 * Hubs de la Biblioteca pública: /biblioteca/[uni]/[escuela]/[curso].
 *
 * Igual que MaterialPermalink: no consulta nada, pinta la vista que construyó
 * api/library.ts. Si llega sin datos (navegación interna del SPA), recarga UNA
 * vez para que la sirva la función. Los enlaces entre hubs son <a> y no <Link>
 * por la misma razón: cada nivel lo renderiza el servidor.
 */
export default function LibraryHub() {
  const { pathname, search } = useLocation();
  const [page] = useState<LibraryPageData | null>(() => readEmbeddedLibrary());

  const target = pathname + search;
  const reloadKey = `library-reload:${target}`;
  const [gaveUp] = useState(() => {
    if (page) return false;
    try {
      return sessionStorage.getItem(reloadKey) === '1';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (page || gaveUp) return;
    try {
      sessionStorage.setItem(reloadKey, '1');
    } catch {
      return;
    }
    window.location.replace(target);
  }, [page, gaveUp, reloadKey, target]);

  if (!page) {
    return gaveUp ? (
      <article className="section-hero">
        <Helmet>
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        <div className="container" style={{ maxWidth: '820px' }}>
          <h1>No pudimos cargar la Biblioteca</h1>
          <p style={dim}>Inténtalo de nuevo en unos minutos.</p>
        </div>
      </article>
    ) : null;
  }

  const { head } = page;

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
        {page.jsonLd ? <script type="application/ld+json">{JSON.stringify(page.jsonLd)}</script> : null}
      </Helmet>

      <div className="container library">
        <nav aria-label="Migas de pan">
          {page.breadcrumbs.map((crumb, i) => (
            <span key={`${crumb.name}-${i}`}>
              {i > 0 ? ' / ' : ''}
              {crumb.path && i < page.breadcrumbs.length - 1 ? (
                <a href={crumb.path}>{crumb.name}</a>
              ) : (
                <span aria-current={i === page.breadcrumbs.length - 1 ? 'page' : undefined}>{crumb.name}</span>
              )}
            </span>
          ))}
        </nav>

        <p className="kicker">Biblioteca · exámenes y apuntes</p>
        <h1 className="display library__title">{page.heading}</h1>
        <p className="page-lead">{page.intro}</p>

        {page.facts.length ? (
          <dl className="stat-grid">
            {page.facts.map((fact) => (
              <div className="stat" key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {page.materials.length ? (
          <section>
            <h2>Materiales</h2>
            <ul className="item-list">
              {page.materials.map((m) => (
                <li key={m.path} className="item-card">
                  <span className="kicker">
                    {m.kindLabel}
                    {m.hasSolutions ? ' · Con solucionario' : ''}
                  </span>
                  <a className="item-card__title" href={m.path}>{m.title}</a>
                  <span className="item-card__meta">
                    {[
                      m.academicPeriod,
                      m.uploaderNickname ? `por ${m.uploaderNickname}` : null,
                      `${m.downloads} descargas`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {page.pagination ? (
          <nav aria-label="Paginación" className="pager">
            {page.pagination.prevPath ? <a className="chip" href={page.pagination.prevPath}>← Anterior</a> : null}
            <span className="kicker">
              Página {page.pagination.page} de {page.pagination.pages}
            </span>
            {page.pagination.nextPath ? <a className="chip" href={page.pagination.nextPath}>Siguiente →</a> : null}
          </nav>
        ) : null}

        {page.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <ul className="link-grid">
              {section.links.map((link) => (
                <li key={link.path}>
                  <a className="link-card" href={link.path}>
                    <span className="link-card__label">{link.label}</span>
                    {link.meta ? <span className="link-card__meta">{link.meta}</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="cta-row">
          {page.mallaPath ? (
            <a className="btn btn--ghost" href={page.mallaPath}>Malla curricular de esta escuela</a>
          ) : null}
          {page.calculatorPath ? (
            <a className="btn btn--ghost" href={page.calculatorPath}>Calculadora de notas de esta escuela</a>
          ) : null}
          <a className="btn btn--primary" href={page.playStoreUrl} rel="noopener">
            Descargar UniCali
          </a>
        </div>
        <p className="page-lead library__note">
          Los archivos se abren en la app. ¿Tienes exámenes o apuntes de tu curso? Súbelos desde UniCali.{' '}
          UniCali es un proyecto independiente y no está afiliado a ninguna universidad.
        </p>
      </div>
    </article>
  );
}
