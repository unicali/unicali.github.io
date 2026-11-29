import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { readEmbeddedLibrary, type LibraryPageData } from '../lib/libraryData';
import { areaPath, kindGlyph, kindPath, UI_PATHS, type KindGlyph } from '../lib/icons';
import Icon from '../ui/Icon';
import LibrarySearch from './library/LibrarySearch';
import RecentMaterials from './library/RecentMaterials';

const GLYPH_FILTERS: Array<{ id: KindGlyph; label: string }> = [
  { id: 'exam', label: 'Exámenes' },
  { id: 'practice', label: 'Prácticas y trabajos' },
  { id: 'notes', label: 'Apuntes' },
  { id: 'slides', label: 'Diapositivas' },
  { id: 'file', label: 'Otros' },
];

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
  const [only, setOnly] = useState<KindGlyph | null>(null);
  const [searching, setSearching] = useState(false);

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

        {page.universitySlug ? <LibrarySearch universitySlug={page.universitySlug} onActive={setSearching} /> : null}
        {page.kind === 'university' && !searching ? <RecentMaterials /> : null}

        {page.facts.length && !searching ? (
          <ul className="facts">
            {page.facts.map((fact) => (
              <li key={fact.label}><strong>{fact.value}</strong> {fact.label.toLowerCase()}</li>
            ))}
          </ul>
        ) : null}

        {page.materials.length && !searching ? (() => {
          const present = GLYPH_FILTERS.filter((f) => page.materials.some((m) => kindGlyph(m.kind) === f.id));
          const shown = only ? page.materials.filter((m) => kindGlyph(m.kind) === only) : page.materials;
          return (
            <section>
              <h2>{page.materialsTitle ?? 'Materiales'}</h2>
              {present.length > 1 ? (
                <div className="filter-chips" role="group" aria-label="Filtrar por tipo">
                  <button type="button" className={`chip chip--s${only === null ? ' chip--active' : ''}`} aria-pressed={only === null} onClick={() => setOnly(null)}>Todos</button>
                  {present.map((f) => (
                    <button key={f.id} type="button" className={`chip chip--s${only === f.id ? ' chip--active' : ''}`} aria-pressed={only === f.id} onClick={() => setOnly(f.id)}>{f.label}</button>
                  ))}
                </div>
              ) : null}
              <ul className="file-list">
                {shown.map((m) => {
                  const g = kindGlyph(m.kind);
                  return (
                    <li key={m.path} className="file-row">
                      <span className={`file-glyph file-glyph--${g}`}><Icon d={kindPath(g)} /></span>
                      <span className="file-row__body">
                        <a className="file-row__title" href={m.path}>{m.title}</a>
                        <span className="file-row__meta">
                          {[m.kindLabel + (m.hasSolutions ? ' con solucionario' : ''), m.course, m.academicPeriod, m.uploaderNickname ? `por ${m.uploaderNickname}` : null]
                            .filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span className="file-row__dl">{m.downloads}<small> descargas</small></span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })() : null}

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
            {section.layout === 'list' ? (
              <ul className="row-list">
                {section.links.map((link) => (
                  <li key={link.path}>
                    <a className="row-link" href={link.path}>
                      <span className="row-link__label">{link.label}</span>
                      {link.count != null ? <span className="row-link__count" title={link.meta}>{link.count}</span> : null}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="link-grid">
                {section.links.map((link) => (
                  <li key={link.path}>
                    <a className={`link-card${link.icon ? ' link-card--icon' : ''}`} href={link.path}>
                      {link.icon ? <span className={`area-ico area-ico--${link.icon}`}><Icon d={areaPath(link.icon)} size={22} /></span> : null}
                      <span className="link-card__text">
                        <span className="link-card__label">{link.label}</span>
                        {link.meta ? <span className="link-card__meta">{link.meta}</span> : null}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {page.mallaPath || page.calculatorPath ? (
          <div className="cta-row">
            {page.mallaPath ? <a className="btn btn--ghost" href={page.mallaPath}>Ver la malla de esta carrera</a> : null}
            {page.calculatorPath ? <a className="btn btn--ghost" href={page.calculatorPath}>Calcular mis notas</a> : null}
          </div>
        ) : null}
        <div className="share-cta">
          <span>¿Tienes exámenes o apuntes de tu curso? Compártelos con tu escuela.</span>
          <a className="btn btn--primary btn--s" href="/subir"><Icon d={UI_PATHS.upload} size={18} />Subir material</a>
        </div>
        <p className="library__note">UniCali es un proyecto independiente y no está afiliado a ninguna universidad.</p>
      </div>
    </article>
  );
}
