# Detección del idioma de una sinopsis

Este documento recoge **cómo se llegó** a la detección del idioma que se propone al sugerir una entrada desde un resultado de búsqueda (`detectLanguage`, en `frontend/src/common/lib/`): el método, los datos y los números. **Las decisiones y su razón están en `docs/TFG.md`** (apartado de fuentes colaborativas); aquí se guarda la evidencia, para poder revisarla y repetirla si cambian las fuentes, la librería o los parámetros. Las cifras son de diciembre de 2026.

## 1. Resultado

Una sinopsis se trocea y cada trozo vota por el idioma que detecta TinyLD (variante `light`), con un peso que depende de cuánto texto aporta y de lo claro que es. Gana el idioma con más peso si supera un mínimo y al segundo por un margen; si no, no se propone ninguno y el usuario elige.

| Parámetro | Valor | Qué hace |
|---|---|---|
| Trozo mínimo | 20 caracteres | Los trozos más cortos (etiquetas, títulos sueltos) no votan |
| Puntuación mínima de un trozo | 0,08 | Por debajo, el detector no tenía nada a lo que agarrarse |
| Peso de un fragmento sin punto final | 0,3 | Un título de una lista de nombres alternativos pesa menos que una frase de la descripción |
| Peso mínimo del ganador | 30 | |
| Ventaja sobre el segundo | 1,5 veces | |

Con la batería real: **36 de 37** en las sinopsis con las que se ajustó y **10 de 10** en 10 que no se usaron para ajustar. Después se aportaron dos casos que la variante `light` no resuelve (apartado 5, «Dos casos que la variante ligera no resuelve») y se decidió mantenerla. Nada de esto prueba que acierte en general (ver apartado 8).

## 2. El problema que hay detrás

Al sugerir una entrada desde un resultado de búsqueda, el idioma arrancaba con el preferido del usuario, y se aceptaba casi siempre sin mirarlo. La sinopsis de la obra, que el diálogo ya recibe, suele estar en el idioma en que se lee la obra en ese sitio, así que se puede deducir de ella.

Lo difícil es que **una sinopsis real no es solo la descripción**. Los textos de las fuentes pueden traer:

- una valoración al principio (`★★★★☆ 8.42 (4735)`, `Rating: 8.95 • Bookmarks: 17.9K`);
- la lista de los títulos de la obra en otros idiomas y alfabetos, al final, al principio o como único contenido, con etiquetas distintas (`Alternative Names:`, `**Alternative Names:**` con viñetas de markdown, `Alternative Titles:`, `Nombres alternativos:`, `Nombres Alternativos:`, `Alt name(s):`) y a veces en español dentro de una descripción inglesa o al revés;
- restos de la web (`Author Updating Rating 100% Status Ongoing Last Update 2021-11-20 Alternatives`), créditos (`(MangaUpdates)`), marcadores de relleno (`Coming soon...`) y los dos caracteres `\r\n` en lugar de un salto de línea.

Una detección sobre el texto entero se contagia de todo eso: una sinopsis inglesa con una cola de títulos coreanos, japoneses y rusos sale como coreano.

## 3. Cómo se obtuvo la batería

Se descargaron sinopsis reales a través de **nuestro backend** (no directamente de cada sitio), para que se respetaran los limitadores de peticiones de los providers y para pasar por el mismo camino que el diálogo (`GET /api/reading-sources/{id}/candidate-details` devuelve la sinopsis). Solo lectura: no se guarda nada.

1. Login con el administrador de desarrollo documentado en `backend/http/reading-source-search.http`. **El token de acceso caduca a los 15 minutos** (`expires_in: 899`); un 401 a mitad de la descarga no es un fallo de la fuente.
2. Listado de las fuentes aprobadas (16).
3. Por cada fuente, búsquedas con palabras genéricas de temas distintos y en dos idiomas (`love`, `sword`, `school`, `amor`, `king`, `espada`), con un máximo de 4 búsquedas y 8 peticiones de detalles, hasta reunir 5 obras con sinopsis. Las fuentes en paralelo y cada una en serie.

Anexo A tiene el script.

**Qué se obtuvo.** 47 sinopsis de 10 fuentes, en dos tandas:

| Tanda | Fuentes | Sinopsis | Uso |
|---|---|---|---|
| 1 | QiScans, VyvyManga, Manga Demon, ManhwaWeb, Vortex Scans, Mangafreak (5 cada una), LeerCapitulo (5) y MHScans (2) | 37 | **Ajuste**: con ella se eligieron los parámetros |
| 2 | Asura Scans (5), Inmortal Scan (5) | 10 | **Validación**: se descargó y etiquetó después de fijar los parámetros |

**Fuentes que no dieron nada** (6 de 16), por motivos ajenos a la detección: Olympus (502 al pedir los detalles; es el problema conocido del subdominio `panel.`, recogido en `.local/TODO.md`), MangaDex y Rncalation (502 en los detalles), y Manhwatop, Comix e Ikigai (403 al buscar). Asura e Inmortal fallaron la primera vez por un motivo que no se registró y respondieron al repetir.

**Etiquetas.** Cada sinopsis se etiquetó leyéndola, con el idioma que debería salir o «sin decisión» cuando no hay descripción de la que deducirlo. Tanda 1: 24 en inglés, 10 en español y 3 sin decisión (`Coming soon...` y dos textos que son solo una lista de títulos). Tanda 2: 5 en inglés y 5 en español. **Las etiquetas las puso una IA, no un hablante de cada idioma**; para estos idiomas y estos textos no hay duda, pero no están verificadas por una persona.

## 4. Enfoques evaluados

| Enfoque | Qué pasó |
|---|---|
| **Texto entero con un umbral** de puntuación y de margen sobre el segundo | Ajuste: 30 aciertan, 5 se abstienen cuando debían decidir y 2 se equivocan. Validación: 5 aciertan, 4 se abstienen y 1 se equivoca. Se equivoca con ventaja clara: una sinopsis inglesa sale coreana o japonesa por la cola de títulos. |
| **Quitar el ruido por marcadores** (cortar en `Alternative Names:`, quitar la valoración) | Arregla los 5 primeros casos que se vieron, pero codifica tres formatos. Se descartó antes de medirlo con la batería, al ver que no cubre la valoración al final, los títulos al principio ni un marcador en otro idioma, y que el catálogo real de ruido es más largo (apartado 2). |
| **Trocear por frases, cada trozo vota o se abstiene** | Una frase corta y ambigua (`fr 0,10` frente a `es 0,06`) se abstiene aunque apunte bien, y un texto japonés de 46 caracteres se rechazaba por un mínimo de 50 pensado en caracteres latinos. |
| **Trocear sin partir las frases** (por saltos de línea, viñetas y dos puntos) | Un título en cirílico y la descripción que le sigue quedan en el mismo trozo y se anulan; la etiqueta se queda pegada al final de la descripción y le quita el punto final, con lo que pesa la mitad; un texto bilingüe a partes iguales deja de abstenerse. |
| **Trocear por frases, voto proporcional y fragmentos con menos peso** (el elegido) | Ajuste: 36 de 37. Validación: 10 de 10. |

El enfoque elegido se parece a la idea de «detectar por partes y que decida la mayoría del texto» y no depende de dónde esté el ruido, de cómo se escriba su etiqueta ni de en qué idioma esté.

### Tres hallazgos que condicionan el diseño

- **La puntuación de TinyLD no es una probabilidad ni se compara entre idiomas.** Una frase inglesa correcta puntúa 0,12 donde la misma en español puntúa 1,00. Por eso no se pide una puntuación alta, sino que el primer candidato supere claramente al segundo (una razón, no una diferencia), más un mínimo muy bajo.
- **Un trozo corto y ambiguo no debe tirarse, sino pesar poco.** Con voto proporcional a lo claro que es, un `fr 0,10` frente a `es 0,06` aporta algo en vez de nada.
- **Los fragmentos sin punto final son, casi siempre, títulos.** Darles menos peso es lo que separa una descripción en español de una lista de títulos largos en inglés. Es la única decisión del enfoque que cambia los resultados (apartado 6).

## 5. Resultados con la batería

Cada columna cuenta aciertos / se abstiene cuando debía decidir / se equivoca (abstenerse cuando se esperaba «sin decisión» cuenta como acierto).

| | Ajuste (37) | Validación (10) |
|---|---|---|
| Texto entero con umbral | 30 / 5 / 2 | 5 / 4 / 1 |
| **Trozos y voto proporcional** | **36 / 0 / 1** | **10 / 0 / 0** |

El único error es una lista de títulos de LeerCapitulo (`10 Years That I Loved You the Most`) formada casi entera por títulos en inglés y sin descripción: sale `en`. No hay descripción de la que deducir nada y es indecidible por contenido.

Con los 5 primeros casos que se estudiaron (la versión `light`, antes y después de quitar valoración y lista de títulos), se ve de dónde viene el problema del texto entero:

| Caso | Texto entero | Solo la descripción |
|---|---|---|
| Lu Can (en) | `it 0,50` frente a `en 0,21` | `en 0,50` |
| Solo un título coreano | `ko 0,41` | sin texto |
| Shepherd (en) | `ro 0,73` frente a `en 0,13` | `en 0,64` |
| Berserker (en) | `en 0,30` frente a `ko 0,29` | `en 0,42` |
| Guts (es) | `es 0,60` frente a `th 0,32` | `es 0,90` |

Además de la batería real se probaron unos 20 casos inventados para romper los enfoques (valoración al final, títulos al principio, marcador en español o en francés, sin marcador, títulos en el mismo idioma, títulos largos en otro idioma, descripción japonesa con títulos en inglés, comillas y dos puntos, bilingüe, solo títulos). Los que son puntuables forman parte de los tests de `detectLanguage.test.ts`. **Se usaron para pulir las reglas, así que no cuentan como prueba independiente**; la validación independiente es la tanda 2.

### Dos casos que la variante ligera no resuelve

Al probarlo en el navegador aparecieron dos sinopsis reales en las que no se propone ningún idioma (`light`: sin decisión), y sí con la `normal`:

| Caso | Esperado | `light` | `normal` |
|---|---|---|---|
| Descripción española de una sola línea, repetida en dos de los títulos, entre títulos en japonés, inglés y chino | `es` | sin decisión | `es` |
| Descripción inglesa (*Hajime no Ippo*), sin ruido, pero con nombres japoneses (`Ippo`, `Takamura`) | `en` | sin decisión | `en` |

**Ippo.** No es el troceo ni el ruido: no hay ni lista de títulos. Al trocear por frases, dos frases cortas llenas de nombres japoneses salen `it 0,72` y `it 1,00`, y pesan casi lo mismo que todo el inglés, así que hay empate. Pero **tampoco con el párrafo entero** acierta la `light`: sale `it 0,34` frente a `en 0,18`. La `normal` lo ve `en 0,65`. Es un límite del modelo pequeño con inglés cargado de nombres propios, y el inglés es el idioma más habitual de las fuentes. (En una primera lectura se supuso que el párrafo entero saldría inglés; al medirlo no era cierto.)

**El profesor de educación física.** La descripción aparece tres veces (la línea inicial y dos títulos) y cada vez la `light` la ve `es 0,13` frente a `pt 0,09`, poco nítido. Con la claridad de 0,31 que eso supone y siendo fragmentos sin punto final (×0,3), las tres suman unos 25 de peso, por debajo del mínimo de 30. Los tres títulos en japonés salen `ja 1,00` y suman también unos 25, así que ni bajando el mínimo habría un ganador claro. Además dos títulos ingleses salen como rumano con 1,00 y uno en japonés romanizado como finés (idiomas fuera de los 20, que se ignoran, pero que muestran lo suelto del modelo con frases sin contexto).

**Ideas probadas** (prototipo con la `light` salvo la última fila, sobre las 37 + 10 + los 2 casos + los inventados):

| Variante | Ajuste (37) | Validación (10) | 2 casos | Inventados (19) |
|---|---|---|---|---|
| Actual (frases, fragmentos ×0,3) | 36 | 10 | 0 de 2 | 19 |
| Un primer puesto ajustado nunca vale menos de la mitad (suelo de claridad de 0,5) | 36 | 10 | **1 de 2** (el profesor) | 19 |
| Votar además por bloques sin partir las frases | 36 | 10 | 0 de 2, y **Ippo sale `it`** | 19 |
| Bloques y suelo de 0,5 juntos | 36 | 10 | 1 de 2, y **Ippo sale `it`** | 18 |
| **Variante `normal`, sin cambiar nada del algoritmo** | 36 | 10 | **2 de 2** | 19 |

**Decisión: se mantiene la `light`.** El suelo de claridad arreglaría solo uno de los dos casos y solo con la `light`, a costa de un parámetro más para un caso; votar por bloques empeora; y la `normal` lo arregla todo, pero pesa 258 KB comprimidos frente a 33 KB. Se prefiere esperar a ver si estos casos son frecuentes. **Cambiar a la `normal` es una sola importación (`tinyld/light` por `tinyld`)**; haría pasar a detectarse el ucraniano y el vietnamita, así que habría que convertir en tests normales los cuatro de «límite conocido» de `detectLanguage.test.ts` (que ahora fallarían, avisando de que ya acierta) y actualizar este documento y `docs/TFG.md`.

## 6. Sensibilidad a los parámetros

Se varió cada parámetro por separado alrededor de lo elegido, sobre las 37 sinopsis de ajuste y sobre los casos inventados puntuables:

- **Trozo mínimo**: entre 10 y 20 caracteres el resultado no cambia; con 30 o 40 se pierde un caso inventado (una abstención de más), aunque con 40 las 37 reales salen bien.
- **Peso mínimo**: con 30 y con 60 las sinopsis reales dan lo mismo; con 60 se pierde un caso inventado, con 10 se equivoca una real más y con 100 se abstiene de más en una real y en 6 de los inventados.
- **Ventaja sobre el segundo**: entre 1,2 y 2 no cambia nada; con 3 se abstiene de más en una sinopsis real y en un caso inventado.
- **Peso de los fragmentos**: es el que más importa. Con 1 (sin distinguir fragmentos) baja a 34 de 37; entre 0,3 y 0,6 da 36 de 37; con 0,2 da 37 de 37 y con 0,1 o menos pierde un caso inventado.
- La diferencia entre 0,2 y 0,5 es una sola sinopsis, la lista de títulos de LeerCapitulo, que es indecidible. Se eligió **0,3**, dentro de la meseta, y no 0,2 solo porque ese valor puntúe más con estos datos.

En conjunto, ninguno de los cuatro cambia de forma brusca alrededor de lo elegido, salvo el peso de los fragmentos cuando se le quita su efecto (valores próximos a 1).

## 7. La variante de TinyLD

TinyLD ofrece tres variantes en el navegador. Se descartó la `heavy` (2 MB) sin probarla porque la `normal` ya bastaba.

| | `light` | `normal` |
|---|---|---|
| Idiomas | 24 | 62 |
| Tamaño | 68 KB (33 KB comprimida) | 793 KB (258 KB comprimida) |
| Con una frase limpia en cada uno de los 20 idiomas del selector | falla en vietnamita (`it`), indonesio (`es`) y ucraniano (`ru`) | acierta los 20 |

Se eligió la `light`. Alargar el texto no arregla los tres idiomas que no soporta: con sinopsis de 205 a 270 caracteres siguen saliendo `it 0,77`, `pl 0,36` y `ru 1,00`. Cambiar a la `normal` es cambiar una importación (`tinyld/light` por `tinyld`).

**Revisado después de probarlo con sinopsis reales:** la `light` no solo falla en esos tres idiomas, sino también con **inglés lleno de nombres propios japoneses** y con frases españolas que le resultan ambiguas con el portugués (apartado 5). La `normal` acierta los dos casos con el mismo algoritmo y sin perder nada en el resto de la batería. Aun así se mantiene la `light` por el tamaño, a la espera de ver cuántas veces ocurre en la práctica.

## 8. Límites conocidos

- **La muestra son 47 sinopsis, solo en inglés y español**, de 10 de las 16 fuentes. No hay ninguna real en japonés, coreano, chino, francés ni otro idioma: esos casos solo los cubren los inventados.
- **Los parámetros se ajustaron con la tanda 1.** La tanda 2 los valida, pero 10 sinopsis de dos fuentes no son una prueba fuerte; conviene repetir la comprobación cuando se añadan fuentes o cambien sus formatos.
- **Vietnamita, indonesio y ucraniano no se detectan** con la `light` y salen como un idioma cercano (el ucraniano como ruso con seguridad total).
- **Inglés con muchos nombres propios japoneses puede no detectarse con la `light`**, que lo toma por italiano, incluso sobre el párrafo entero. Una frase española corta, ambigua con el portugués para la `light`, tampoco alcanza el peso mínimo si aparece como fragmentos (apartado 5). La `normal` resuelve ambos.
- **Una lista de títulos formada casi toda por un idioma** (sin descripción) se detecta como ese idioma.
- **Frases cortas llenas de nombres propios** no son fiables en ninguna dirección: «Luffy sueña con convertirse en el Rey de los Piratas y encontrar el One Piece.» se detectó como inglés con 1,00 en la `normal` y como español con 1,00 en la `light`. Con la batería real no apareció, pero puede aparecer.
- **Un texto genuinamente bilingüe** puede salir como cualquiera de los dos idiomas, o sin decisión.
- Por todo esto el idioma se muestra como **propuesto** y se puede cambiar, y si no se decide el usuario tiene que elegir.

## 9. Cómo repetirlo

1. Levantar la base de datos, Suwayomi y el backend (`docker compose up -d` y `spring-boot:run`) y tener las fuentes sincronizadas (`backend/http/sync.http`).
2. Iniciar sesión y ejecutar el script del anexo A, que deja las sinopsis en un fichero JSON. Si da 401, volver a iniciar sesión (el token caduca a los 15 minutos).
3. Etiquetar cada sinopsis con el idioma esperado (o «ninguno») añadiendo un campo `expected`.
4. Ejecutar el anexo B, que pasa `detectLanguage` (el código real, no una copia) por cada una y cuenta aciertos, abstenciones de más y errores.
5. Para cambiar un parámetro, hacerlo en `detectLanguage.ts` y repetir el paso 4, comparando tanda de ajuste y de validación.

Ni las sinopsis ni los scripts están en el repositorio: son texto de las webs y herramientas desechables. Los tests de `detectLanguage.test.ts` llevan una selección **recortada** de los formatos más feos como regresión.

## Anexo A. Descarga de sinopsis

Python 3, solo biblioteca estándar. Uso: `python3 -I harvest.py salida.json login.json fuentes.json`, donde `login.json` es la respuesta de `POST /api/auth/login` y `fuentes.json` la de `GET /api/reading-sources?statuses=APPROVED`.

```python
import json, sys, threading, urllib.parse, urllib.request

HOST = "http://localhost:8080"
OUT = sys.argv[1]
TOKEN = json.load(open(sys.argv[2]))["access_token"]
SOURCES = json.load(open(sys.argv[3]))
PER_SOURCE, MAX_SEARCHES, MAX_DETAILS = 5, 4, 8
KEYWORDS = ["love", "sword", "school", "amor", "king", "espada"]


def get(path, timeout=90):
    request = urllib.request.Request(HOST + path, headers={"Authorization": f"Bearer {TOKEN}"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.load(response)


def harvest(source, results, log):
    found, seen, searches, details = [], set(), 0, 0
    for keyword in KEYWORDS:
        if len(found) >= PER_SOURCE or searches >= MAX_SEARCHES:
            break
        searches += 1
        try:
            query = urllib.parse.urlencode({"keywords": keyword})
            search = get(f"/api/reading-sources/{source['id']}/search?{query}")
        except Exception as error:
            log.append(f"{source['name']}: búsqueda '{keyword}' falló: {error}")
            continue
        for item in search.get("results", []):
            if len(found) >= PER_SOURCE or details >= MAX_DETAILS:
                break
            if not item.get("externalId") or item["externalId"] in seen:
                continue
            seen.add(item["externalId"])
            details += 1
            try:
                query = urllib.parse.urlencode({"providerKey": search["providerKey"], "externalId": item["externalId"]})
                detail = get(f"/api/reading-sources/{source['id']}/candidate-details?{query}")
            except Exception as error:
                log.append(f"{source['name']}: detalles de '{item.get('title')}' fallaron: {error}")
                continue
            synopsis = detail.get("synopsis")
            if synopsis and synopsis.strip():
                found.append({"source": source["name"], "title": detail.get("title") or item.get("title"),
                              "keyword": keyword, "synopsis": synopsis})
    results[source["name"]] = found
    log.append(f"{source['name']}: {len(found)} sinopsis ({searches} búsquedas, {details} detalles)")


results, log = {}, []
threads = [threading.Thread(target=harvest, args=(s, results, log)) for s in SOURCES]
for thread in threads:
    thread.start()
for thread in threads:
    thread.join()
json.dump([item for items in results.values() for item in items], open(OUT, "w"), ensure_ascii=False, indent=1)
print("\n".join(sorted(log)))
```

## Anexo B. Evaluación con el código real

Un test temporal de Vitest (no se versiona) que lee la batería etiquetada y cuenta resultados. Se borra al terminar. Ajustar la ruta del JSON, que debe ser una lista de `{ synopsis, expected, source, title, batch }`, con `expected` igual a un código de idioma o a `none`.

```ts
// frontend/src/common/lib/tmpBattery.test.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { detectLanguage } from './detectLanguage';

it('battery', async () => {
  const data = JSON.parse(readFileSync('/ruta/a/battery.json', 'utf8')) as {
    synopsis: string; expected: string; source: string; title: string; batch: string;
  }[];
  const stats: Record<string, { ok: number; wrong: number; none: number; n: number }> = {};
  const lines: string[] = [];
  for (const [i, x] of data.entries()) {
    const expected = x.expected === 'none' ? null : x.expected;
    const got = await detectLanguage(x.synopsis);
    const s = (stats[x.batch] ??= { ok: 0, wrong: 0, none: 0, n: 0 });
    s.n++;
    if (got === expected) s.ok++;
    else if (got === null) s.none++;
    else s.wrong++;
    if (got !== expected) lines.push(`[${i}] ${x.batch} esperado ${x.expected} obtenido ${got ?? '∅'} · ${x.source} · ${x.title.slice(0, 40)}`);
  }
  writeFileSync('/ruta/a/resultado.txt', JSON.stringify(stats) + '\n' + lines.join('\n') + '\n');
});
```
