# Mallas incorporadas en el segundo lote

La siguiente integración está documentada en el [tercer lote](lote-3.md).

Una consulta posterior a las cargas contó 22 planes, 1.499 filas de itinerario y 1.157 relaciones de prerrequisito en Supabase. Dos planes están publicados y veinte están en revisión. El recuento de filas excluye las alternativas guardadas en el catálogo de un plan o dentro de un cupo electivo.

## Universidad La Salle

| Plan | Estado en Supabase | Filas de la malla | Créditos para egresar |
|---|---|---:|---:|
| [Ingeniería de Software 2024](https://www.unicali.app/malla/ulasalle/ingenieria-de-software) | Publicado | 67 | 218 |
| [Ingeniería Comercial 2024](https://www.unicali.app/malla/ulasalle/ingenieria-comercial) | Publicado | 68 | 220 |
| Ciencias de la Comunicación 2024 | En revisión | 55 | 209 |
| Relaciones Internacionales 2023 | En revisión | 57 | 201 |
| Arquitectura y Urbanismo 2025 | En revisión | 60 | 202 |
| Ingeniería Industrial 2025 | En revisión | 63 | 205 |
| Psicología 2024 | En revisión | 61 | El documento declara 195. Las filas suman 201. |

Las dos mallas publicadas reúnen 135 asignaturas y 77 relaciones de prerrequisito. El verificador recuperó ambas páginas con y sin JavaScript. Confirmó los conteos en el HTML, los enlaces a los PDF, los títulos, la URL canónica y la presencia en el sitemap. La consulta de indexación efectiva en Google queda pendiente. [Manifiesto de verificación](planes-lote-2.tsv)

En Software, la ficha pública de MiMalla identifica el PDF y recoge 217 créditos para egresar. La tabla oficial suma 218, incluidos 12 electivos. Los diez subtotales de créditos y de horas cuadran con sus filas. La tabla y el catálogo colocan Electivo I en VII, aunque la explicación en la página 23 cita VIII. Las seis opciones conservan los códigos y las horas de laboratorio de la página 28. En Comercial se conservó el prerrequisito de Finanzas Públicas en el mismo semestre, confirmado por la sumilla. Ambos cursos se pueden ordenar respetando la dependencia. [Software, pp. 20–28](https://www.ulasalle.edu.pe/transparencia/plan_estudios_software.pdf#page=20) · [Ficha de MiMalla](https://mimalla.lat/universidades/ulasalle/3-2024) · [Comercial, p. 45](https://www.ulasalle.edu.pe/transparencia/plan_estudios_comercial.pdf#page=45)

Los cinco planes en revisión tienen su programa inactivo y carecen de marca de vigencia. Se conservaron los cupos electivos en el itinerario y las alternativas en sus metadatos, con el código de origen, incluso cuando dos opciones lo comparten. Las diferencias por carrera están documentadas en la carpeta `docs/curriculum/ulasalle` del repositorio de la app. La adscripción de Ingeniería de Software, Industrial y Arquitectura y Urbanismo se verificó en el acta del Consejo Superior. [Actas de 2025-I](https://www.ulasalle.edu.pe/transparencia/actas/actas_consejo_superior_2025_I.pdf)

## Universidad Católica San Pablo

Quedaron en revisión siete ediciones históricas con 564 asignaturas y 542 relaciones de prerrequisito. Ciencia de la Computación abarca 2011 y 2016. Derecho abarca 2004 y 2016. Educación Inicial, Educación Primaria e Ingeniería Civil corresponden a 2014. La edición histórica conserva el enlace institucional, la copia archivada, la huella del PDF y los requisitos literales. Ninguna figura como vigente. El informe por edición está en `docs/curriculum/ucsp/README.md` del repositorio de la app.

## Universidad de Lima

Se cargaron seis planes del periodo 2026-1 en revisión. Corresponden a Contabilidad y Finanzas, Economía, Ingeniería Civil, Ingeniería de Sistemas, Ingeniería Mecatrónica y Negocios Internacionales. De las 442 asignaturas codificadas, 385 tienen nivel y 57 se conservan en el catálogo electivo sin nivel asignado. La carga registra además 18 espacios de elección y 267 relaciones de prerrequisito. Se usó el registro existente asociado al dominio oficial del alumnado. Las carreras permanecen inactivas. El desglose de fuentes y cifras está en `docs/curriculum/ulima/README.md` del repositorio de la app.

## Universidad de San Martín de Porres

Se cargaron dos ediciones presenciales de Ingeniería Industrial en revisión. La de 2023-II tiene 60 obligatorias y exige 211 créditos obligatorios y 11 electivos. La de 2025-II tiene 59 obligatorias y exige 210 y 12. Cada edición conserva doce alternativas sin ciclo asignado y 61 relaciones entre obligatorias. La edición 2025-II cita un código de prerrequisito ausente de la propia malla. El informe con ambos PDF está en `docs/curriculum/usmp.md` del repositorio de la app.

## Contraste reproducible con MiMalla

El comando `mimalla contrastar` compara el enlace institucional, la oferta de cursos, los créditos de egreso, los créditos ofertados y las relaciones de prerrequisito con una ficha pública. Para los dos planes publicados coincidieron los PDF de origen y los recuentos de asignaturas. El archivo guarda cada diferencia con los valores de ambas fuentes. [Resultados completos del lote](contraste-mimalla-lote-2.json)
