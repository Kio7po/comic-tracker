# Guía del changelog de una rama

Este documento define cómo se escribe el changelog de una rama `feature/*`: el resumen de lo que aporta, pensado para la descripción de su PR. Complementa a `docs/GIT.md`, que define las ramas y los commits de los que sale.

## 1. Cuándo y de dónde sale

- Se genera al terminar la rama, cuando se va a abrir la PR.
- La fuente son los mensajes de commit (asunto y cuerpo) de la rama respecto a `develop` (`git log --reverse develop..HEAD`), no el diff.
- Se propone primero en el chat, se ajusta con quien lo pide y solo entonces se da por bueno.

## 2. Qué se cuenta: la rama, no cada commit

Cuenta la diferencia neta de la rama con `develop`, no el recorrido por sus commits. Si un commit añade un botón y uno posterior lo sustituye por otro, el changelog menciona solo el segundo: el primero nunca existió para quien lee la PR. Lo mismo con los nombres: se usan los finales, y un renombrado hecho dentro de la rama no se menciona, porque los nombres viejos nunca llegaron a `develop`.

## 3. Qué entra y qué no

**Entra:** lo relevante a nivel de rama, es decir, lo que alguien que revisa la PR necesita saber que ahora existe o se comporta de otra forma: funcionalidades, endpoints nuevos, errores nuevos, configuración nueva, componentes o puertos nuevos y relevantes.

**No entra:**
- los tests, que se dan por supuestos;
- la documentación (`TFG.md`, `CLAUDE.md`...);
- los ejemplos `.http`, la configuración del CI y las variables de entorno de ejemplo;
- los tipos de error espejados en el frontend;
- los renombrados internos;
- los ajustes pequeños (tamaños, colores, iconos, márgenes), salvo que sean centrales para la funcionalidad.

## 4. Nivel de detalle

Se mantienen los nombres de clases relevantes y los endpoints nuevos (con método y ruta), pero sin bajar al detalle de cada método ni de cada campo. Una viñeta por funcionalidad, no una por tipo o por archivo.

## 5. Limitaciones conocidas

Solo se listan si son fallos o carencias concretas de lo que implementa esa misma rama. Los problemas que ya existían o que son de otra parte del sistema no van en el changelog de esta rama, aunque se hayan descubierto mientras se trabajaba en ella.

## 6. Formato

- Sin título: la PR ya tiene el suyo.
- Dos apartados, `### Backend` y `### Frontend`, y solo los que la rama toque.
- Viñetas con el nombre de la funcionalidad en negrita seguido de dos puntos, y la explicación a continuación.
- Se entrega dentro de un bloque de código, para poder copiarlo tal cual a la PR.

## 7. Ejemplo (TFG-75)

```md
### Backend
- **Búsqueda en una fuente:** `GET /api/reading-sources/{id}/search?keywords=`, autenticado y solo sobre fuentes aprobadas. Devuelve las candidatas a entry (`ComicReadingEntryCandidate`) junto con la clave del provider que ejecutó la búsqueda (`ComicReadingEntryCandidateListing`).
- **Detalles de una candidata:** `GET /api/reading-sources/{id}/candidate-details`, que pide la obra al provider que hizo la búsqueda y no guarda nada. Los detalles ganan autor, estado y sinopsis, y los estados de Olympus y Suwayomi se mapean al nuestro.
- **Crear una entry desde una candidata:** `POST /api/comics/{slug}/reading-entries/from-candidate`. La entry se crea ya hidratada, pidiendo la obra al provider que hizo la búsqueda (`fetchFromProvider` en el registro). Si el provider no responde, se devuelve 502 y no se guarda nada.
- **Portadas:** cada candidata trae su portada. Olympus entrega su URL pública tal cual, y la de Suwayomi se sirve por `GET /api/covers/{token}`, un endpoint público protegido con una URL firmada con clave propia (`CoverUrlSigner`, `COVER_URL_SIGN_KEY`, con validez por tramos para que el navegador pueda cachearla). Servir portadas es un puerto aparte, `ComicReadingCoverProvider`.
- **Errores nuevos:** fuente no soportada por ningún provider (400), fallo del provider (502, `ComicReadingProviderFailedException`) y portada no disponible (502).
- **Timeouts de las llamadas HTTP salientes:** 5 s de conexión y 30 s de lectura para todos los providers, para que una fuente caída no deje la petición esperando más de un minuto.

### Frontend
- **Pantalla de búsqueda de candidatas** (`comics/:slug/find-sources`, `ComicReadingEntryCandidateSearchPage`), con sesión obligatoria. Busca al entrar el título del cómic, y permite cambiarlo a mano o con sus títulos alternativos.
- **Búsqueda sobre todas las fuentes aprobadas:** una petición por fuente con un máximo de 6 a la vez (`searchEntryCandidates`, `useComicReadingEntryCandidateSearch`, `runWithConcurrencyLimit`). Los resultados se muestran agrupados por fuente, en el orden en que llegan.
- **Resumen de la búsqueda** en chips pulsables: resultados, fuentes todavía buscando, sin resultados y fallidas. Al pulsar cada uno sale la lista de nombres.
- **Detalle de una candidata** (`ComicReadingEntryCandidateDialog`, diálogo en escritorio y cajón en móvil): se abre al instante con un loader y se cancela si se cierra. Muestra portada, autor, estado, capítulos, última actualización y sinopsis, con enlace «Abrir en el sitio».
- **Sugerir como entry:** con selector de idioma, aviso por toast cuando ya estaba sugerida y vuelta a la ficha del cómic cuando sale bien.
- **Accesos a la búsqueda:** un botón «Buscar en las fuentes» junto al de proponer una fuente en la ficha del cómic (que pasa a ser solo icono) y una opción en el menú rápido de la biblioteca.
- **Componentes compartidos nuevos:** `LanguageCombobox` (también usado en el diálogo de proponer una fuente), el popover de shadcn y la opción de dos líneas en `TruncatedText`.
```
