import { Helmet } from 'react-helmet-async';
import { readEmbeddedWallHub } from '../lib/wallData';
import { useServerRendered } from '../lib/useServerRendered';
import { avatarTone, excerpt, formatDateEs } from '../lib/wallView';
import { UI_PATHS } from '../lib/icons';
import Icon from '../ui/Icon';
import WallRail from './wall/WallRail';
import { hasStoredSession } from '../data/webAuth';
import MemberTimeline from './wall/MemberTimeline';
import GuestWallBanner from './wall/GuestWallBanner';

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

  const publicTimeline = (
    page.posts.length ? (
            <ul className="timeline">
              {page.posts.map((p) => (
                <li key={p.path}>
                  <a className="tweet" href={p.path}>
                    {p.isAnonymous ? (
                      <span className="tweet__avatar tweet__avatar--anon" aria-hidden="true"><Icon d={UI_PATHS.mask} size={22} /></span>
                    ) : (
                      <span className={`tweet__avatar tweet__avatar--t${avatarTone(p.authorName)}`} aria-hidden="true">{initial(p.authorName)}</span>
                    )}
                    <span className="tweet__body">
                      <span className="tweet__head">
                        <span className="tweet__author">{p.authorName}{p.verified ? ' ✓' : ''}</span>
                        <span className="tweet__dot" aria-hidden="true">·</span>
                        <time className="tweet__date" dateTime={p.publishedAt}>{formatDateEs(p.publishedAt)}</time>
                      </span>
                      <span className="tweet__text">{excerpt(p.text, 280)}</span>
                      {p.media[0] ? (
                        <img className="tweet__media" src={p.media[0].thumb} alt={p.media[0].alt ?? ''} loading="lazy" />
                      ) : null}
                      <span className="tweet__meta">
                        <span className="tweet__stat"><Icon d={UI_PATHS.heart} size={17} />{p.likes}</span>
                        <span className="tweet__stat"><Icon d={UI_PATHS.comment} size={17} />{p.comments}</span>
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null
  );
  // Solo en la página de una universidad (/muro/<uni>) y con cuenta en este equipo.
  // También en un muro aún vacío (404 para Google): un miembro debe poder escribir lo primero.
  const memberUni = (page.kind === 'university' || page.kind === 'not_found') && hasStoredSession()
    ? (/^\/muro\/([a-z0-9-]{2,40})\/?$/.exec(window.location.pathname)?.[1] ?? null)
    : null;

  return (
    <article className="wall-page">
      <Helmet>
        <title>{page.head.title}</title>
        <meta name="description" content={page.head.description} />
        <meta name="robots" content={page.head.robots} />
        {page.canonical ? <link rel="canonical" href={page.canonical} /> : null}
        {page.jsonLd ? <script type="application/ld+json">{JSON.stringify(page.jsonLd)}</script> : null}
      </Helmet>

      <div className="wall-layout">
      <div className="wall-x">
        <header className="wall-x__bar">
          <nav aria-label="Migas de pan">
            {page.breadcrumbs.map((c, i) => (
              <span key={`${c.name}-${i}`}>
                {i > 0 ? ' / ' : ''}
                {c.path && i < page.breadcrumbs.length - 1 ? <a href={c.path}>{c.name}</a> : <span>{c.name}</span>}
              </span>
            ))}
          </nav>
          <h1 className="display wall-x__title">{page.heading}</h1>
          <p className="wall-x__lead">{page.intro}</p>
          {page.children.length ? (
            <nav className="wall-x__tabs" aria-label={page.childrenHeading ?? 'Escuelas'}>
              {page.children.map((c) => (
                <a key={c.path} className="chip chip--s" href={c.path} title={c.meta}>{c.label}</a>
              ))}
            </nav>
          ) : null}
        </header>

        {/* Con cuenta en /muro/<uni>: el muro completo de miembros (SPEC-0008 fase 4a).
            Google y los visitantes ven el muro público que pintó el servidor. */}
        {memberUni ? <MemberTimeline universitySlug={memberUni} fallback={publicTimeline} /> : (
          <>{page.kind === 'university' ? <GuestWallBanner /> : null}{publicTimeline}</>
        )}

        <footer className="wall-x__foot">
          {page.nextPath ? (
            <a className="chip" href={page.nextPath}>Publicaciones anteriores →</a>
          ) : null}
        </footer>
      </div>
      <WallRail member={Boolean(hasStoredSession())} />
      </div>
    </article>
  );
}
