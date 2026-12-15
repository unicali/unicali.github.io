import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { hasStoredSession, WEB_LOGIN_ENABLED } from '../data/webAuth';
import { SearchButton } from './SearchPalette';
import { cachedModuleOn, RANKING_MODULE } from '../data/universityModules';

/**
 * Carcasa de app (hoja de ruta, capa 1): la navegación siempre a la vista, como
 * Spotify o mimalla. Escritorio: barra lateral fija. Móvil: cabecera compacta +
 * barra de pestañas abajo (al alcance del pulgar, como la app Android).
 *
 * Enlaces con <a> y no <Link>: mallas, biblioteca y muro los renderiza el
 * servidor (api/*); una navegación completa trae su HTML con datos.
 */

type IconName = 'home' | 'grid' | 'book' | 'chat' | 'calc' | 'download' | 'user' | 'trophy';
const PATHS: Record<IconName, string> = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-8.5Z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm2 14h13M9 7h7M9 11h7',
  chat: 'M4 5h16v11H8l-4 4V5Zm4 5h8M8 13h5',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm2 3h8v3H8zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01',
  download: 'M12 4v11m0 0-4-4m4 4 4-4M5 19h14',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  trophy: 'M8 4h8v4a4 4 0 0 1-8 0V4ZM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 12v4M9 20h6M10 16h4v4h-4z',
};
const Icon = ({ name }: { name: IconName }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface NavItem { href: string; label: string; short: string; icon: IconName; match: (p: string) => boolean }
const MAIN: NavItem[] = [
  { href: '/inicio', label: 'Inicio', short: 'Inicio', icon: 'home', match: (p) => p === '/inicio' },
  { href: '/malla', label: 'Mallas', short: 'Mallas', icon: 'grid', match: (p) => p.startsWith('/malla') },
  { href: '/biblioteca', label: 'Biblioteca', short: 'Biblioteca', icon: 'book', match: (p) => p.startsWith('/biblioteca') || p.startsWith('/d/') },
  { href: '/muro', label: 'Muro', short: 'Muro', icon: 'chat', match: (p) => p.startsWith('/muro') || p.startsWith('/p/') },
  { href: '/herramientas/calculadora-unsa', label: 'Calculadora de notas', short: 'Notas', icon: 'calc', match: (p) => p.startsWith('/calculadora') || p.startsWith('/herramientas') },
];
/** Módulo de cuenta: solo si la universidad de la persona lee notas del portal (hoy, la UNSA). */
const RANKING: NavItem = { href: '/ranking', label: 'Ranking', short: 'Ranking', icon: 'trophy', match: (p) => p.startsWith('/ranking') };

/** ¿Mostrar el Ranking? Caché atada al uid de la sesión; el servidor decide igual cada lectura. */
function useRankingModule(signedIn: boolean) {
  const [on, setOn] = useState<boolean>(() => (typeof window === 'undefined' ? false : cachedModuleOn(RANKING_MODULE) === true));
  useEffect(() => {
    const sync = () => setOn(cachedModuleOn(RANKING_MODULE) === true);
    window.addEventListener('unicali-modules', sync);
    window.addEventListener('storage', sync);
    if (signedIn) import('../data/universityModules').then((m) => m.refreshModules()).then(sync).catch(() => {});
    else sync();
    return () => { window.removeEventListener('unicali-modules', sync); window.removeEventListener('storage', sync); };
  }, [signedIn]);
  return on;
}

function useAccount() {
  const { pathname } = useLocation();
  const [acc, setAcc] = useState(() => (typeof window === 'undefined' ? null : hasStoredSession()));
  useEffect(() => {
    const sync = () => setAcc(hasStoredSession());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    const id = window.setTimeout(() => setAcc(hasStoredSession()), 0);
    return () => window.clearTimeout(id);
  }, [pathname]);
  return acc;
}

export default function AppShell({ themeToggle, children }: { themeToggle: React.ReactNode; children: React.ReactNode }) {
  const { pathname } = useLocation();
  const acc = useAccount();
  const accountHref = acc ? '/perfil' : '/ingresar';
  const accountActive = pathname.startsWith('/perfil') || pathname.startsWith('/ingresar');
  const showAccount = Boolean(acc) || WEB_LOGIN_ENABLED;
  const ranking = useRankingModule(Boolean(acc));
  // Escritorio: el Ranking va junto a los módulos. Móvil (5 destinos, M3): ocupa el
  // lugar de Mallas, que sigue a un toque desde Inicio y el buscador.
  const sideItems = ranking ? [...MAIN.slice(0, 4), RANKING, MAIN[4]] : MAIN;
  const tabItems = ranking ? [MAIN[0], MAIN[2], MAIN[3], RANKING] : MAIN.filter((it) => it.icon !== 'calc');

  return (
    <div className="shell">
      {/* Escritorio: barra lateral */}
      <aside className="sidebar" aria-label="Navegación principal">
        <a href="/inicio" className="sidebar__brand">
          <img src="/screenshots/logo-unicali.png" alt="" width="28" height="28" />
          <span>UniCali</span>
        </a>
        <SearchButton variant="row" />
        <nav className="sidebar__nav">
          {sideItems.map((it) => (
            <a key={it.href} href={it.href} className={`side-link${it.match(pathname) ? ' is-active' : ''}`}
               aria-current={it.match(pathname) ? 'page' : undefined}>
              <Icon name={it.icon} /><span>{it.label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar__bottom">
          <a href="/descargar" className={`side-link side-link--subtle${pathname.startsWith('/descargar') ? ' is-active' : ''}`}>
            <Icon name="download" /><span>Instalar la app</span>
          </a>
          {showAccount ? (
            <a href={accountHref} className={`side-link${accountActive ? ' is-active' : ''}`}>
              {acc ? <span className="side-avatar" aria-hidden="true">{acc.initial}</span> : <Icon name="user" />}
              <span>{acc ? 'Mi perfil' : 'Ingresar'}</span>
            </a>
          ) : null}
          <div className="sidebar__theme">{themeToggle}</div>
          {/* Lo legal en letra pequeña, como en Spotify: la app no lleva pie de página. */}
          <nav className="sidebar__legal" aria-label="Información">
            <a href="/">Acerca de UniCali</a>
            <a href="/privacidad">Privacidad</a>
            <a href="/terminos">Términos</a>
            <a href="/status">Estado</a>
          </nav>
        </div>
      </aside>

      {/* Móvil: cabecera compacta */}
      <header className="topbar">
        <a href="/inicio" className="sidebar__brand">
          <img src="/screenshots/logo-unicali.png" alt="" width="26" height="26" />
          <span>UniCali</span>
        </a>
        <div className="topbar__actions">
          <SearchButton variant="icon" />
          {themeToggle}
        </div>
      </header>

      <div className="shell__content">{children}</div>

      {/* Móvil: pestañas abajo */}
      <nav className="tabbar" aria-label="Navegación principal">
        {tabItems.map((it) => (
          <a key={it.href} href={it.href} className={`tab${it.match(pathname) ? ' is-active' : ''}`}
             aria-current={it.match(pathname) ? 'page' : undefined}>
            <Icon name={it.icon} /><span>{it.short}</span>
          </a>
        ))}
        {showAccount ? (
          <a href={accountHref} className={`tab${accountActive ? ' is-active' : ''}`}>
            {acc ? <span className="side-avatar side-avatar--s" aria-hidden="true">{acc.initial}</span> : <Icon name="user" />}
            <span>{acc ? 'Perfil' : 'Ingresar'}</span>
          </a>
        ) : (
          <a href={MAIN[4].href} className={`tab${MAIN[4].match(pathname) ? ' is-active' : ''}`}>
            <Icon name="calc" /><span>Notas</span>
          </a>
        )}
      </nav>
    </div>
  );
}
