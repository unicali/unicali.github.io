import { SearchButton } from './SearchPalette';

/**
 * Cabecera de la PRESENTACIÓN (landing, descargar, nosotros, legal, guías).
 * Como spotify.com: marca, unos pocos enlaces y un CTA que abre la web app.
 * La app (/inicio, /malla, …) tiene su propia carcasa: ver AppShell.
 */
export default function MarketingHeader({ themeToggle }: { themeToggle: React.ReactNode }) {
  return (
    <header className="mk-header">
      <div className="container mk-header__inner">
        <a href="/" className="sidebar__brand">
          <img src="/screenshots/logo-unicali.png" alt="" width="26" height="26" />
          <span>UniCali</span>
        </a>
        <nav className="mk-header__nav" aria-label="Presentación">
          <a href="/malla" className="mk-link">Mallas</a>
          <a href="/biblioteca" className="mk-link">Biblioteca</a>
          <a href="/muro" className="mk-link">Muro</a>
          <a href="/descargar" className="mk-link">Descargar</a>
        </nav>
        <div className="mk-header__actions">
          <SearchButton variant="icon" />
          {themeToggle}
          <a href="/inicio" className="btn btn--primary mk-header__cta">Abrir UniCali</a>
        </div>
      </div>
    </header>
  );
}

/** Cabecera de ENTRAR: solo la marca, sin distracciones (como la de inicio de sesión de Spotify). */
export function AuthHeader({ themeToggle }: { themeToggle: React.ReactNode }) {
  return (
    <header className="mk-header mk-header--auth">
      <div className="container mk-header__inner">
        <a href="/" className="sidebar__brand">
          <img src="/screenshots/logo-unicali.png" alt="" width="26" height="26" />
          <span>UniCali</span>
        </a>
        <div className="mk-header__actions">{themeToggle}</div>
      </div>
    </header>
  );
}
