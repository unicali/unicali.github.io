# UniCali web → web app: hoja de ruta (2026-11-29)

La web deja de ser solo la vitrina de la app Android y pasa a ser **la otra cara del producto**.
Se avanza por capas, cada una desplegable y útil por sí sola. Nunca se reescribe todo de golpe.

## Capa 0 — Herramientas públicas sin cuenta (HECHA)
Mallas (`/malla`), buscador (Ctrl/⌘+K), calculadoras, biblioteca, muro y fichas. Todo se renderiza en el
servidor y es indexable. El avance de la malla se guarda en `localStorage`.

## Capa 1 — Carcasa de app (HECHA 2026-11-29)
- Barra de módulos persistente (Mallas · Biblioteca · Muro · Calculadora), estilo app en móvil (barra inferior).
- PWA instalable con el manifiesto actual. Sin conexión: las mallas ya visitadas (caché del SW **solo para
  datos públicos**; nunca para respuestas de usuario).

## Capa 2 — Sesión, solo lectura (HECHA: perfil, mi malla, biblioteca de miembro, muro de miembro + me gusta)
- Supabase Auth del **proyecto de la app** (`akxtzpcauoowumglbcdm`), con los mismos proveedores
  (Microsoft/Google) y **la misma verificación del emisor por universidad** (constitución §3, nOAuth).
  Prohibido aceptar un correo solo por su dominio.
- En la web no existe App Check: **cada RPC que use la web debe ser segura por sí misma** (RLS + validación),
  justo lo que la constitución ya exige. Antes de exponer una RPC de la app a la web se audita con
  `unicali-tools` como si App Check estuviera roto.
- Primer caso: «mi malla» sincronizada (`user_study_plans` + aprobados del record), sustituyendo
  `localStorage` cuando hay sesión.

## Capa 3 — Escritura
**Hecho (2026-11-29):** registro desde la web (CAMBIO-0067), publicar, comentar y borrar lo propio en el
muro (CAMBIO-0068) con fotos y videos; buscar en la biblioteca (CAMBIO-0069), lo más descargado, visto
recientemente y subir materiales (`/subir`); la cuenta se pide al interactuar. **Pendiente:** menciones,
recortar/convertir videos en el navegador (hoy solo MP4 H.264 ≤ 720p ≤ 30 s) y reseñas.

Publicar en el muro, subir materiales y reseñas. Cada una reutiliza las RPCs de la app (un solo escritor;
ver INV-33 como patrón) y sus topes, moderación y telemetría. La web no duplica reglas de negocio.

## Reglas que no cambian
- Lo que importa para SEO existe en el HTML del servidor Y en React (`verify-rendered.mjs`).
- La clave de la base de la app solo vive en el servidor de la web (`api/*`). Con sesión, el navegador
  usa el JWT del usuario, nunca una clave de servicio.
- Imágenes de terceros solo a través de nuestro dominio (`/logos/*`), nunca desde el navegador.
