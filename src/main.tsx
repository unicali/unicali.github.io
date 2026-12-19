import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { preloadRoute } from './lib/prerenderedPages'

registerSW({ immediate: true })

// El build prerenderiza title/canonical/OG/JSON-LD por ruta (scripts/prerender.mjs)
// para que crawlers sin JS vean el meta correcto. React monta con createRoot
// (no hydrateRoot) y <Helmet> no sabe que esos tags ya existen, así que los
// volvería a insertar duplicados. Se limpian antes de montar; Helmet los
// recrea de inmediato con el mismo contenido.
document.querySelectorAll('[data-prerendered]').forEach((el) => el.remove())

// Se monta cuando ya bajó el chunk de la página prerenderizada: así el primer
// render reemplaza su HTML por la misma página y el contenido no salta.
// Si la carga falla, se monta igual y React.lazy lo vuelve a intentar.
const mount = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HelmetProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </HelmetProvider>
    </StrictMode>,
  )

preloadRoute(window.location.pathname).then(mount, mount)
