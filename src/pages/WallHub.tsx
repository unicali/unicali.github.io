import { Helmet } from 'react-helmet-async';
import { readEmbeddedWallHub } from '../lib/wallData';
import { useServerRendered } from '../lib/useServerRendered';
import { excerpt, formatDateEs } from '../lib/wallView';

const dim = { color: 'var(--text-dim)' };

/** Inicial del autor para el avatar ("Anónimo" → "A"). Decorativo: aria-hidden. */
const initial = (name: string) => (name.trim().charAt(0) || '·').toUpperCase();

/**
 * Hubs del Muro público: /muro/[uni] y /muro/[uni]/[comunidad]. Pinta la vista
 * de api/wall.ts. Enlaces con <a> y no <Link>: cada página la sirve la función.
 */
export default function WallHub() {
  const { data: page, gaveUp } = useServerRendered(readEmbeddedWallHub);

  if (!page) {
    return gaveUp ? (
      <article className="section-hero">
        <Helmet>
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        <div className="container" style={{ maxWidth: '720px' }}>
          <h1>No pudimos cargar el Muro</h1>
          <p style={dim}>Inténtalo de nuevo en unos minutos.</p>
        </div>
      </article>
    ) : null;
  }

  return (
    <article className="section-hero">
      <Helmet>
        <title>{page.head.title}</title>
        <meta name="description" content={page.head.description} />
        <meta name="robots" content={page.head.robots} />
        {page.canonical ? <link rel="canonical" href={page.canonical} /> : null}
        {page.jsonLd ? <script type="application/ld+json">{JSON.stringify(page.jsonLd)}</script> : null}
      </Helmet>

      <div className="container wall">
        <nav aria-label="Migas de pan">
          {page.breadcrumbs.map((c, i) => (
            <span key={`${c.name}-${i}`}>
              {i > 0 ? ' / ' : ''}
              {c.path && i < page.breadcrumbs.length - 1 ? <a href={c.path}>{c.name}</a> : <span>{c.name}</span>}
            </span>
          ))}
        </nav>

        <p className="kicker">Muro · campus</p>
        <h1 className="display wall__title">{page.heading}</h1>
        <p className="page-lead">{page.intro}</p>

        {page.posts.length ? (
          <ul className="feed">
            {page.posts.map((p) => (
              <li key={p.path}>
                <a className="post-card" href={p.path}>
                  <span className="post-card__head">
                    <span className="post-card__avatar" aria-hidden="true">{initial(p.authorName)}</span>
                    <span className="post-card__author">{p.authorName}{p.verified ? ' ✓' : ''}</span>
                    <time className="post-card__date" dateTime={p.publishedAt}>{formatDateEs(p.publishedAt)}</time>
                  </span>
                  <span className="post-card__text">{excerpt(p.text, 280)}</span>
                  {p.media[0] ? (
                    <img className="post-card__media" src={p.media[0].thumb} alt={p.media[0].alt ?? ''} loading="lazy" />
                  ) : null}
                  <span className="post-card__meta">{p.likes} me gusta · {p.comments} comentarios</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}

        {page.nextPath ? (
          <nav className="pager" aria-label="Paginación">
            <a className="chip" href={page.nextPath}>Publicaciones anteriores →</a>
          </nav>
        ) : null}

        {page.children.length ? (
          <section>
            <h2 className="wall__h2">{page.childrenHeading ?? 'Escuelas'}</h2>
            <ul className="link-grid">
              {page.children.map((c) => (
                <li key={c.path}>
                  <a className="link-card" href={c.path}>
                    <span className="link-card__label">{c.label}</span>
                    <span className="link-card__meta">{c.meta}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="cta-row">
          <a className="btn btn--primary" href={page.playStoreUrl} rel="noopener">
            Descarga UniCali para comentar y publicar
          </a>
        </div>
      </div>
    </article>
  );
}
