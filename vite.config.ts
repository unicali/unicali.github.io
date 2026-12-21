import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // registrado a mano en main.tsx via virtual:pwa-register
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        // Identidad de instalación: la Calculadora, no UniCali (la app nativa
        // real se promociona aparte en /descargar). Evita que el usuario
        // confunda este PWA ligero con la app Android completa.
        id: '/herramientas/calculadora-unsa',
        name: 'Calculadora de Notas UNSA',
        short_name: 'Calc. UNSA',
        description: 'Calcula tu promedio ponderado UNSA (evaluación continua + parcial) al instante, incluso sin conexión.',
        start_url: '/inicio',
        scope: '/herramientas/',
        display: 'standalone',
        orientation: 'portrait-primary',
        lang: 'es-PE',
        theme_color: '#8b0000',
        background_color: '#f5f5f5',
        categories: ['education', 'utilities', 'productivity'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          {
            src: '/screenshots/unicali-simulator.png',
            sizes: '1080x2400',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Calculadora de Notas UNSA',
          },
        ],
      },
      workbox: {
        // El bundle es único para todo el SPA — el precache de shell/JS/CSS
        // beneficia a todas las rutas, no solo a la calculadora (mejora de
        // performance/Core Web Vitals general del sitio).
        navigateFallback: '/index.html',
        // Las rutas que renderiza una función (api/*) deben llegar a la red: si el
        // SW sirviera index.html, la ficha /d/<id> saldría sin datos ni OG para
        // quien ya visitó el sitio, y assetlinks.json nunca debe ser un HTML.
        navigateFallbackDenylist: [
          /^\/elements\//,
          /^\/calculadora\//,
          /^\/api\//,
          /^\/d\//,
          /^\/biblioteca(\/|$)/,
          /^\/malla(\/|$)/,
          /^\/p\//,
          /^\/muro(\/|$)/,
          // Invitación al Ranking (api/ranking-invite). Faltaba: con el SW instalado
          // —todo el que ya visitó el sitio, y por eso todo el que tiene sesión—
          // /r/<código> salía como el 404 del SPA (2026-11-29). La lista se
          // contrasta con vercel.json en scripts/check-sw-denylist.mjs.
          /^\/r\//,
          // Invitación al ranking de tiempo de pantalla (api/screen-time-invite, CAMBIO-0097).
          /^\/t\//,
          /^\/sitemap/,
          /^\/\.well-known\//,
        ],
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        runtimeCaching: [
          {
            // SOLO imágenes del propio origen (2026-12-19). Interceptaba TODAS, y
            // las del Muro viven en https://media.unicali.app: el fetch que hace
            // el SW se rige por `connect-src` de la CSP (no por `img-src`), que no
            // incluye ese host, así que salían `net::ERR_FAILED` y la foto se veía
            // rota para todo el que ya tenía el SW instalado. Además, cachear aquí
            // una respuesta de otro origen es una respuesta OPACA: no se puede
            // validar y Chrome la cuenta como ~7 MB de cuota. media.unicali.app ya
            // tiene CDN + `Cache-Control: immutable` de 7 días; el SW sobra.
            urlPattern: ({ request, sameOrigin }) =>
              sameOrigin && request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
