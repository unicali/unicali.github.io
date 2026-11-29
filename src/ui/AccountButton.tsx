import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { hasStoredSession, WEB_LOGIN_ENABLED } from '../data/webAuth';

/**
 * Botón de cuenta en la barra. Decide con lo que hay en localStorage, SIN cargar
 * supabase-js (las páginas públicas no pagan su peso). Es solo presentación: quien
 * decide si la sesión vale es el servidor al abrir /perfil.
 */
export default function AccountButton() {
  const { pathname } = useLocation();
  const [stored, setStored] = useState(() => (typeof window === 'undefined' ? null : hasStoredSession()));
  // Al entrar o salir el SPA no se recarga: se vuelve a mirar en cada cambio de página
  // y cuando otra pestaña inicia o cierra sesión.
  useEffect(() => {
    const sync = () => setStored(hasStoredSession());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    const id = window.setTimeout(() => setStored(hasStoredSession()), 0);
    return () => window.clearTimeout(id);
  }, [pathname]);
  return stored ? (
    <a href="/perfil" className="nav-account nav-account--in" aria-label="Mi perfil">
      <span aria-hidden="true">{stored.initial}</span>
    </a>
  ) : WEB_LOGIN_ENABLED ? (
    <a href="/ingresar" className="nav-account">Ingresar</a>
  ) : null;
}
