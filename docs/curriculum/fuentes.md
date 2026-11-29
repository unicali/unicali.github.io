# Fuentes oficiales de planes de estudio — 8 universidades privadas

Investigación hecha el 28–29/11/2026. Solo fuentes **oficiales y públicas** (sin login).
No se usó mimalla.lat ni otros agregadores (existen, pero no son fuente).

**Cómo se verificó.** Cada URL marcada como *verificada* se descargó y se pasó por
`pdfinfo` / `pdftotext` / `pdfimages` (o se renderizó en Chrome si el HTML depende de
JS). Lo que no se pudo abrir desde esta red se marca **no verificado** y se dice por qué.
Tres sitios (UTP, USIL, UCSP) bloquean o no responden desde la red usada. Para ellos se
revisaron copias del **Wayback Machine** de las URLs oficiales. Esas copias muestran
cómo es el formato, pero no confirman la versión vigente.

## Resumen

| Universidad | Listado oficial | Formato | Carreras (pregrado) | Años | Créd./curso | Ciclo | Prerreq. | Códigos | Electivos | Total créditos | Dificultad parser | Acceso desde aquí |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **UCSM** | Página de cada carrera en `www2.ucsm.edu.pe` (no en Transparencia) | PDF de texto vectorial (reporte DevExpress) dentro de una resolución del CU | 25 con PDF (28 páginas de carrera) | Vigente desde 2026 | Sí | Sí | Sí (por **código**) | Sí | Sí (O/E) | Sí | **Baja–media** | OK con curl |
| **U. de Lima** | Transparencia (mallas) y página de cada carrera (planes) | PDF Word (plan) y PDF Illustrator (malla) | 15 | 2026-1 (y versiones anteriores) | Sí | Sí (Nivel) | Sí (por **nombre**) | Sí | Sí (O/E) | Por nivel; total no verificado | **Media** | OK con curl |
| **La Salle (AQP)** | Portal de Transparencia | PDF Word, texto | 11 (+3 maestrías) | 2023–2025 | Sí | Sí | Sí (por nombre) | Sí | Parcial (columna TIPO) | Sí | **Media–alta** | OK con curl |
| **Continental** | Página de cada carrera `/carrera/<slug>/plan-de-estudios/` | HTML del servidor | 32 de 33 | Vigente (no dice el año) | Sí | Sí | **No** | **No** | Solo como "Electivo N" | Por ciclo (suma) | **Baja** | OK con curl |
| **UTP** | Transparencia → `curricula-pregrado` | PDF Word, 1 página de malla (formato verificado con la versión 2025) | 119 PDFs (presencial, semipresencial y a distancia) | 2026 (`/2026-04/`) | Sí | Sí | **No** | No | Solo como "Electivo N" | Sí | **Media–alta** | **Bloqueado** (403 WAF, también en Chrome) |
| **UCSP** | Transparencia `/archivos/transparencia-docs/` | Excel→PDF (2020) / Illustrator (2023+) | ~15 (histórico) | 2011–2025 | Sí en 2020; no en malla 2023 | Sí | Sí en 2020 | No verificado | Sí en 2020 | Sí en 2020 | **Media / alta** | **Sin conexión** (timeout 443/80) |
| **USMP** | Transparencia → `mallas-curriculares` | PDF **escaneado** (resolución rectoral) + malla como **imagen** | 30 PDFs (14 carreras × modalidades) | Currículo 2025/2026 | Imagen (OCR) | Imagen | Flechas en diagrama | "Código SAP" del plan | No verificado | No verificado | **Alta** | Cloudflare (solo navegador) |
| **USIL** | Transparencia → Información académica | Folleto Illustrator | ~30 | 2022–2025 | **No** | Sí | No | No | Solo como "Electivo N" | No | Baja de parsear, pero **casi sin datos** | **Bloqueado** (403); el folleto en `files.usil.edu.pe` sí abre |

---

## 1. UCSM — Universidad Católica de Santa María (Arequipa)

- **Portal de Transparencia:** `https://ucsm.edu.pe/transparencia/` (protegido por un desafío de Cloudflare; se
  abrió en Chrome). **No publica planes de estudio**: tiene normatividad, actas, plana docente, número de alumnos y
  modelo educativo, pero no planes.
- **Listado real:** `https://www2.ucsm.edu.pe/escuelas-profesionales/` → 28 páginas de carrera
  (`/ciencias-.../<carrera>/`). Cada página trae:
  1. una tabla HTML de la malla (`<figure class="wp-block-table malla ...">`) con **solo los nombres** de los
     cursos por año y semestre, y
  2. un PDF `NNNN-CU-2026-<CARRERA>.pdf`: la resolución del Consejo Universitario con la **"MALLA CURRICULAR
     VIGENTE DESDE 2026"**.
- **Ejemplos verificados:**
  - https://www2.ucsm.edu.pe/wp-content/uploads/2026/04/9731-CU-2026-PSICOLOGIA.pdf (10 págs., HTTP 200)
  - https://www2.ucsm.edu.pe/wp-content/uploads/2026/04/9743-CU-2026-INGENIERIA-CIVIL.pdf (6 págs., HTTP 200)
- **Formato:** PDF con texto **vectorial** (fuentes `DEVEXP+MicrosoftSansSerif`, sin imágenes), aunque el
  `Creator` diga `KM_C450i` (Konica Minolta). Es un reporte de sistema, no un escaneo, así que no hay errores de OCR.
- **Cobertura:** 25 de 28 carreras tienen PDF 2026. **Sin PDF:** Tecnología Médica, Ingeniería Biomédica e
  Ingeniería en Inteligencia Artificial (solo tienen la tabla HTML). En Medicina Humana el PDF aparece mezclado con
  reglamentos: hay que filtrar los nombres de archivo con `-CU-2026-`.
- **Campos:** columnas `COD.` (7 dígitos), `ASIGNATURA`, área, `TIP` (O = obligatorio, E = electivo), `CRE`,
  horas teóricas y prácticas (presenciales y virtuales), `PREREQUISITOS` (como **código – nombre**),
  `EQUIVALENCIAS` (con el plan anterior) y `DPTO`. Agrupa por `CICLO : NN`, con `TOTALES DEL SEMESTRE : CREDITOS`,
  `TOTALES GENERALES` (p. ej. 242 en Psicología) y un `CUADRO RESUMEN` por ciclo.
- **robots.txt** (`ucsm.edu.pe` y `www2`): gestionado por Cloudflare. `User-agent: * Allow: /` con
  `Content-Signal: search=yes, ai-train=no, use=reference`. Bloquea por nombre a ClaudeBot, GPTBot, CCBot y otros.
  Un scraper propio con un UA identificable no está bloqueado, pero conviene respetar `ai-train=no`.
- **Dificultad: baja–media.** Hay texto real, códigos únicos y prerrequisitos por código. Lo que complica:
  - nombres largos partidos en dos líneas;
  - prerrequisitos y equivalencias que se mezclan en columnas vecinas en `-layout` (mejor extraer con
    coordenadas, p. ej. `pdfplumber`);
  - los electivos (E) se listan todos, pero el semestre suma siempre 22, así que hay que elegir.
- **Trampas:**
  - El PDF es un **extracto** de un compilado mayor ("PAG.: 191/245"): hay páginas de resolución antes de la malla.
  - Encabezado `MODALIDAD DE ESTUDIOS: PRESENCIAL`. Existe UCSM Virtual (`www2.ucsm.edu.pe/virtual/`), cuyos planes
    a distancia **no se revisaron**.
  - Las equivalencias apuntan a códigos del plan anterior, lo que sirve para migrar alumnos antiguos.

## 2. Universidad de Lima

- **Portal de Transparencia:** https://www.ulima.edu.pe/la-universidad/transparencia-universitaria. Enlaza 13 mallas
  2026 (`/sites/default/files/2026-02/malla_<carrera>_2026*.pdf`).
- **Plan de estudios detallado:** en la página de cada carrera `https://www.ulima.edu.pe/pregrado/<carrera>`,
  bloque "PLAN DE ESTUDIOS" (`/sites/default/files/career/files/*.pdf`).
- **Ejemplos verificados:**
  - Plan: https://www.ulima.edu.pe/sites/default/files/career/files/plan_de_estudios_eegg-2026-1.pdf (Ing. de
    Sistemas, 6 págs., Word)
  - Malla: https://www.ulima.edu.pe/sites/default/files/2026-02/malla_ing_sistemas_2026.pdf (2 págs., Illustrator)
- **Formato:**
  - El **plan** es un PDF de Word con tabla por `Nivel N`: `COD`, `Asignatura`, `TA` (O/E), `CRED`, horas
    TEO/PRA/TOT, `MOD` (PRESENCIAL) y `Requisito` (por **nombre**), más `TOTAL DE CRÉDITOS OBLIGATORIOS` por nivel.
  - La **malla** es un póster de Illustrator: tiene texto, pero en disposición gráfica, con nombre y créditos de
    cada curso y una lista de "Asignaturas electivas".
- **Cobertura:** 15 carreras (Administración, Arquitectura, Comunicación, Contabilidad y Finanzas, Derecho,
  Economía, Ing. Ambiental, Civil, Industrial, Mecatrónica, Sistemas, Marketing, Negocios Internacionales,
  Psicología). Estudios Generales está aparte.
- **robots.txt:** solo bloquea `/admin/`, `/search/`, `/user/*`, `/core/`, `/profiles/` y READMEs.
  `/sites/default/files/` y `/pregrado/` están permitidos.
- **Dificultad: media.** La tabla es regular, pero con `-layout` las horas y los requisitos se desalinean, y los
  prerrequisitos van por nombre, no por código. El problema mayor es **descubrir los archivos**.
- **Trampas:**
  - **Nombres de archivo sin convención** y **varias versiones a la vez** en la misma página: `2_plan_de_estudios_formato_web.pdf`,
    `7100_plan_de_estudios_2024-1.pdf` y `cic_plan_de_estudios_2026-1.pdf` en Civil; `planestudio.pdf` en Marketing;
    `malla_psicologia_2027-1.pdf` (ya hay un plan 2027). Hay que tomar el texto del enlace ("PLAN DE ESTUDIOS 2026-1"),
    no el nombre del archivo.
  - Hay también tablas de equivalencias, planes de diplomas de especialidad y "normas curriculares" que se pueden
    confundir con el plan.
  - Las URLs `departamento/informacion-academica/plan-de-estudios-vigente` son **trámites de certificación
    (de pago)**, no planes, y devuelven 404.

## 3. Universidad La Salle (Arequipa)

- **Portal de Transparencia:** https://www.ulasalle.edu.pe/portal-de-transparencia/ (`/transparencia` redirige
  ahí con 301).
- **Ejemplos verificados:**
  - https://www.ulasalle.edu.pe/transparencia/plan_estudios_software.pdf (96 págs., Google Docs)
  - https://www.ulasalle.edu.pe/transparencia/plan_estudios_empresarial.pdf (8 págs., Word)
- **Los 14 PDFs** se llaman `plan_estudios_<x>.pdf`, con `<x>` en: administracion, arquitectura, comercial,
  comunicacion, derecho, empresarial, industrial, psicologia, relaciones, software (pregrado) y ment, mina, mupac
  (**maestrías**: hay que excluirlas). Todos devuelven 200 y tienen texto (Word 2016/2019 y Google Docs).
- **Años:** Administración 2024, Arquitectura 2025, Comercial 2024, Comunicación 2024, Derecho 2024
  (Res. 110-CS-ULASALLE-2023), Industrial 2025, Psicología 2024, Relaciones Internacionales 2023, Software 2024.
  Ing. Empresarial no muestra el año en la portada (los códigos terminan en `.23`, así que posiblemente es el plan
  2023; **no verificado**).
- **Campos:** `SEMESTRE`, `CÓDIGO` (p. ej. `3.1.1.24` = carrera.semestre.n.año), `CURSO`, `CRÉDITOS`, horas
  HT/HP/HL/TH, `TIPO DE CURSO` (O…) / `ÁREA` (EG, EE, CB, CC, IS…), `PRE-REQUISITO` (**por nombre**, "Ninguno"),
  total por semestre. Requisito de egreso explícito: p. ej. "Haber aprobado 215 créditos" (Empresarial) y 243
  (Derecho). También trae perfil, sumillas y bibliografía, por eso los documentos llegan a 145 págs.
- **robots.txt:** Yoast, `Disallow:` vacío (todo permitido).
- **Dificultad: media–alta.** Hay texto real, pero en `pdftotext -layout` **las columnas se separan de las filas**:
  códigos y nombres en un bloque, créditos y horas en otro, desplazados verticalmente. Hay que extraer con
  coordenadas o emparejar por orden. Además, cada carrera usa una maqueta distinta (Word frente a Google Docs, con o
  sin columna ITEM).
- **Trampas:**
  - `-enc UTF-8` es obligatorio en Windows: por defecto salió en Latin-1, con `�`.
  - Algunos documentos se titulan "PROPUESTA DEL PLAN DE ESTUDIOS 2024" (Comercial, Psicología), lo que obliga a
    confirmar que esa sea la versión aprobada.
  - El PDF de Software muestra "MALLA CURRICULAR 2023" y "2024" en el mismo documento.

## 4. Universidad Continental (Huancayo, Arequipa, Cusco, Lima)

- **Transparencia:** https://ucontinental.edu.pe/informacion-institucional/ (subpáginas de admisión, docentes,
  estudiantes, etc.). **No publica planes de estudio**; se revisaron `acceso-a-la-informacion-publica-y-transparencia/`
  e `informacion-postulantes-estudiantes-egresados/`.
- **Listado real:** https://ucontinental.edu.pe/carrera/ (33 carreras). Cada una tiene una pestaña
  `/carrera/<slug>/plan-de-estudios/` **renderizada en el servidor** (Tailwind + htmx; las partes htmx son solo el
  menú, el formulario y el pie).
- **Ejemplos verificados:**
  - https://ucontinental.edu.pe/carrera/ingenieria-civil/plan-de-estudios/
  - https://ucontinental.edu.pe/carrera/psicologia/plan-de-estudios/
  - 32 de 33 carreras devuelven el bloque "Total de créditos"; la que falta no se identificó.
- **Campos:** ciclo `01`…`10` (`14` en Medicina), "Total de créditos NN" por ciclo y por curso `Nombre` + `C.N`
  (créditos). Los electivos aparecen como espacios genéricos ("Electivo General 1", "Electivo 1 de Especialidad o
  Interdisciplinario"), **sin la lista de opciones**. **No tiene** códigos, prerrequisitos ni año del plan. El total
  de la carrera hay que sumarlo.
- **robots.txt:** `Disallow: /*.pdf`, `/documentos/`, `/wp-*` y otros. **`/carrera/` está permitido.** El antiguo
  `/documentos/malla_curricular/<carrera>.pdf` devuelve 404.
- **Dificultad: baja** (HTML estable, un nodo por curso).
- **Trampas:**
  - Es una página **comercial** (admisión), no un documento normativo, y no indica año ni resolución. Hay que
    tratarla con menos confianza que un PDF aprobado.
  - Hay sedes y modalidades (semipresencial, a distancia en `adistancia.ucontinental.edu.pe`) cuyos planes **no se
    revisaron**.

## 5. UTP — Universidad Tecnológica del Perú

- **Portal de Transparencia:** https://www.utp.edu.pe/transparencia/curricula-pregrado
- **Acceso:** **bloqueado desde esta red.** El AWS ELB/WAF devuelve 403 a curl, a WebFetch e incluso a Chrome real
  (posible bloqueo por IP o región). Lo de abajo sale de la copia Wayback de la página (18/05/2026) y de un PDF
  archivado.
- **Listado (según Wayback, 05/2026):** 119 PDFs en `/sites/default/files/2026-04/`, nombrados `P<NN>-<Carrera>-<Modalidad>.pdf`
  (34 semipresencial, 35 a distancia/virtual, el resto presencial). Ejemplos de URL (**no verificado** que carguen
  hoy):
  - https://www.utp.edu.pe/sites/default/files/2026-04/P22-Ingenieria-de-Sistemas-e-Informatica-Presencial.pdf
  - https://www.utp.edu.pe/sites/default/files/2026-04/P41-Ingenieria-Civil-Presencial.pdf
  - Un buscador también indexa `.../Transparencia/Curriculas-pregrado-2026/P42 - Arquitectura - Presencial.pdf`:
    hay más de una ruta para 2026.
- **Formato (verificado con la versión 2025 archivada):**
  `http://web.archive.org/web/20250713144707id_/https://www.utp.edu.pe/sites/default/files/Transparencia/curricula-pg/P02%20-%20Administracio%CC%81n%20de%20Empresas.pdf`
  Es 1 página de Word con texto. Encabezado "Código: GCU – CU002 / Versión: 02-2024", cuadrícula `CICLO 1…10` con
  nombre de curso + créditos, totales por ciclo y resumen (FG/FE/ES: n.º de cursos y créditos; **total 200
  créditos**). Electivos como "ELECTIVO I/II/III". **Sin códigos ni prerrequisitos.**
- **robots.txt:** no se pudo leer (403).
- **Dificultad: media–alta.** Es una cuadrícula visual sin bordes legibles en texto: nombres en varias líneas y el
  número de créditos pegado a la celda vecina. Se puede hacer con coordenadas por columna de ciclo, pero es frágil.
  Además el acceso exige una red o IP que no esté bloqueada.
- **Trampas:**
  - Rutas cambiantes por año (`malla-curricular/` 2020–2023, `Transparencia/curricula-pg/` 2024–2025, `2026-04/` y
    `Curriculas-pregrado-2026/` en 2026). Hay que guardar la URL y la fecha de cada ingesta.
  - Hay un PDF por modalidad: la misma carrera aparece 2–3 veces con mallas distintas.

## 6. UCSP — Universidad Católica San Pablo (Arequipa)

- **Acceso:** **no verificado en vivo.** `www.ucsp.edu.pe` (72.167.151.68) no respondió en el puerto 443 ni en el 80
  desde esta red (timeout en curl, ECONNREFUSED en WebFetch). Todo lo de abajo viene de **Wayback** (CDX de
  `ucsp.edu.pe/*`).
- **Listado histórico:** carpeta de transparencia `https://ucsp.edu.pe/archivos/transparencia-docs/`, con planes
  `Plan-estudios-<Carrera>-<año>-<fecha>.pdf` (2011–2020) y mallas `Malla-curricular-<Carrera>.pdf`.
- **Ejemplos (revisados vía Wayback):**
  - `https://ucsp.edu.pe/archivos/transparencia-docs/Plan-estudios-Mecatronica-2020-25052020.pdf`: Excel→PDF,
    2 págs., columnas `SEM.`, `CURSO`, `TIPO`, `HORAS`, `CRÉDITOS`, `PREREQUISITO`, con totales de obligatorios y
    electivos. Datos completos (códigos **no verificados**).
  - `https://ucsp.edu.pe/archivos/transparencia-docs/Malla-curricular-2023-administracion-negocios.pdf`: póster de
    Illustrator por ciclo I–X, **solo nombres** (sin créditos ni prerrequisitos), con ramas de especialidad.
  - `https://ucsp.edu.pe/archivos/publicaciones/psicologia/Plan-Estudios-2025-Psicologia-UCSP.pdf`: folleto de
    13 págs. que explica la migración de la Malla 2014 a la 2025 (equivalencias). No es una tabla de plan.
- **Cobertura:** unas 15 carreras con plan o malla en distintos años. **No verificado** qué publica hoy el portal.
- **robots.txt:** no se pudo leer.
- **Dificultad:** media para los planes Excel (2020 o antes, tabla limpia) y alta o insuficiente para las mallas
  2023+ (sin créditos).
- **Trampas:** convivencia de planes viejos (Derecho 2004 y 2016, Psicología 2014 y 2025) y nombres con fecha de
  publicación incrustada.

## 7. USMP — Universidad de San Martín de Porres

- **Portal de Transparencia:** https://usmp.edu.pe/transparencia/mallas-curriculares/. Detrás de un desafío
  anti-bot ("Checking your browser…"): curl recibe 403 y en Chrome abre bien.
- **Listado (verificado en Chrome):** 147 PDFs en `/wp-content/uploads/2026/10/`: **30 de pregrado**, 40 maestrías,
  11 doctorados y 66 segundas especialidades (SEG). En pregrado, las carreras de Administración van en 3
  modalidades (presencial `P01–P04`, semipresencial `P119–P122` y a distancia `P208–P211`).
- **Ejemplos verificados (HTTP 200 en navegador):**
  - https://usmp.edu.pe/wp-content/uploads/2026/10/P15_Ingenieria-Civil_Presencial.pdf (3 págs.)
  - https://usmp.edu.pe/wp-content/uploads/2026/10/P16-INGENIERIA-DE-COMPUTACION-Y-SISTEMAS-Presencial.pdf
- **Formato:** **escaneo** de la Resolución Rectoral (p. ej. RR 1045-2024-CU-R-USMP, currículo 2025, "Malla
  Curricular Programa de Ingeniería Civil – 2026", "Código SAP E090707…") seguido de la malla como **imagen**:
  diagrama de cajas coloreadas por ciclo con flechas de prerrequisito. El visor de Chrome no extrae texto.
  Productor: "iLovePDF" / Word con imágenes.
- **Campos:** a simple vista, ciclo, nombre y (en letra muy pequeña) créditos y código por caja, con prerrequisitos
  como flechas. **No verificado** a nivel de campo porque requiere OCR.
- **robots.txt:** no se pudo leer (desafío anti-bot).
- **Dificultad: alta.** Requiere OCR de alta resolución y reconstruir el grafo de flechas, o transcribir a mano.
- **Trampas:** nombres de archivo sin convención (`P05_CURRICULO-...Modalidad-presencial`,
  `P08_CONTABLIDAD-Y-FINANZAS-2022_...`, `P10-Economia-Presencial-y-RR`) y varias modalidades por carrera.

## 8. USIL — Universidad San Ignacio de Loyola

- **Portal de Transparencia:** https://usil.edu.pe/transparencia/informacion-academica/. **Bloqueado desde esta
  red** (403 en curl y en Chrome). Se leyó la copia Wayback del 06/08/2026.
- **Listado:** la sección enlaza un **folleto por carrera** en `https://files.usil.edu.pe/wp-content/uploads/2025/09/<carrera>.pdf`
  (unas 30 de pregrado, más CPEL y posgrado). Ese host **sí** responde.
- **Ejemplos verificados (HTTP 200):**
  - https://files.usil.edu.pe/wp-content/uploads/2025/09/ingenieria-de-software.pdf (1 pág., Illustrator)
  - https://files.usil.edu.pe/wp-content/uploads/2025/09/derecho.pdf (1 pág.)
- **Formato:** folleto publicitario con la sección "UNA MALLA CURRICULAR POTENTE Y ACTUALIZADA": cursos por ciclo
  01–10, **solo nombres**. Electivos como "Electivo 1…5". Nota del propio folleto: "Malla curricular sujeta a
  cambios". **Sin créditos, códigos, prerrequisitos ni totales.**
- El *Reglamento de Estudios de Pregrado* (jul. 2025) dice que los planes especifican nombre, código, créditos,
  horas y prerrequisitos, pero **no se encontró** dónde se publica ese detalle.
- **robots.txt** (`files.usil.edu.pe`): Cloudflare, `Allow: /` con `ai-train=no`, y bloquea ClaudeBot, GPTBot y
  otros por nombre.
- **Dificultad:** baja de parsear, pero el dato **no alcanza** para un plan útil: no hay créditos.

---

## Orden recomendado de ingesta

Criterio: completitud del dato × facilidad del parser × demanda estudiantil. La demanda pesa más para Arequipa,
porque la base actual de usuarios es de la UNSA, y para las universidades de mayor matrícula.

| # | Universidad | Completitud | Facilidad | Demanda | Comentario |
|---|---|---|---|---|---|
| 1 | **UCSM** | Alta (códigos, créditos, O/E, prerreq. por código, totales, equivalencias) | Alta | Alta (Arequipa) | Fuente ideal: 25 PDFs vigentes 2026 con texto real. Empezar aquí. |
| 2 | **Continental** | Media (créditos y ciclo; sin prerreq. ni códigos) | Muy alta (HTML) | Alta (sede Arequipa, matrícula grande) | Rápido de ingerir. Marcar como "fuente comercial, sin año" y no inventar prerrequisitos. |
| 3 | **U. de Lima** | Alta (códigos, O/E, créditos, prerreq. por nombre) | Media | Media | Lo difícil es descubrir el PDF correcto entre varias versiones; el parseo es manejable. |
| 4 | **La Salle** | Alta (incluye total para egresar) | Media–baja | Baja–media (Arequipa, universidad pequeña) | Pocas carreras (11), así que vale la pena aunque haya que hacer extracción por coordenadas. |
| 5 | **UTP** | Media (créditos, ciclo y total; sin prerreq.) | Media–baja | Muy alta (mayor matrícula del país, sede Arequipa) | Bloqueada desde esta red: hace falta otra IP o red, o descarga manual. Lo frena el acceso, no el dato. |
| 6 | **UCSP** | Variable (2020 completo; 2023+ sin créditos) | Media / baja | Media (Arequipa) | Primero confirmar en vivo qué publica hoy. No ingerir desde Wayback. |
| 7 | **USMP** | Probablemente media–alta, dentro de imágenes | Baja (OCR + diagrama) | Alta (Lima) | Solo con OCR y revisión humana, o transcripción manual por carrera. |
| 8 | **USIL** | Baja (sin créditos) | Alta | Media (Lima) | No sirve para cálculos de créditos. Como mucho, lista de cursos por ciclo. |

**Notas transversales**

- Ninguna fuente salvo UCSM da prerrequisitos **por código**. En Lima y La Salle van por nombre, y hay que
  normalizarlos contra la lista de cursos del mismo plan.
- Varias publican **un plan por modalidad** (UTP, USMP, Continental, UCSM Virtual). En el esquema, la clave natural
  es `(universidad, carrera, modalidad, versión del plan)`.
- Guardar siempre la URL, el hash del archivo y la fecha de descarga: las rutas cambian cada año (UTP, ULima).
- Siguiendo la regla de `docs/seo-programatico.md`, ninguna cifra de Continental, UTP ni USIL debe publicarse como
  "créditos para egresar" sin un documento normativo que la respalde. Continental y USIL son páginas comerciales.
Actualización del 29 de noviembre. El [registro de carga](avance-2026-11-29.md) recoge los planes incorporados y las nuevas fuentes oficiales de USMP, USIL y UTP.
