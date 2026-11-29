import { useState } from 'react';
import { hasStoredSession, WEB_LOGIN_ENABLED } from '../data/webAuth';

/**
 * Botón de cuenta en la barra. Decide con lo que hay en localStorage, SIN cargar
 * supabase-js (las páginas públicas no pagan su peso). Es solo presentación: quien
 * decide si la sesión vale es el servidor al abrir /perfil.
 */
export default function AccountButton() {
  const [stored] = useState(() => (typeof window === 'undefined' ? null : hasStoredSession()));
  return stored ? (
    <a href="/perfil" className="nav-account nav-account--in" aria-label="Mi perfil">
      <span aria-hidden="true">{stored.initial}</span>
    </a>
  ) : WEB_LOGIN_ENABLED ? (
    <a href="/ingresar" className="nav-account">Ingresar</a>
  ) : null;
}
