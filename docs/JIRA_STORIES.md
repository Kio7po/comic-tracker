# Guía de las historias de Jira

Este documento define cómo se escribe una historia del proyecto `TFG` en Jira. Complementa a `docs/GIT.md`, que define las ramas y los commits que salen de ellas. Es un borrador: se ajusta según se vea qué funciona.

## 1. Qué es una historia

Explica **qué se quiere y para qué**, desde el punto de vista de quien lo usa. No explica cómo se construye: las decisiones técnicas y de diseño (entidades, campos, estrategia de refresco, disposición de la interfaz) no corresponden a la historia.

## 2. Estructura

1. **Título:** corto, sin dos puntos ni subtítulo. Dice qué se logra, no cómo.
2. **Historia de usuario:** una frase con la forma «Como [quién], quiero [qué], para [por qué]». Es lo primero del cuerpo y debe bastar para entender la historia.
3. **Contexto:** solo si hace falta aclarar algo que la historia no deja claro (un problema actual, una limitación que condiciona el resultado). Una historia que se explica sola no lo lleva.
4. **Criterios de aceptación:** lista de comportamientos que se pueden comprobar al terminar.

No hay apartados de alcance ni de «fuera de alcance» (a menos que se consideren necesarios por claridad): lo que queda para otra historia se deja en esa otra historia.

## 3. Criterios de aceptación

- Cada criterio es algo observable (lo que el usuario ve o puede hacer), no una tarea de implementación.
- Se incluyen los casos límite que cambian el comportamiento: lo que pasa si falta un dato, si el cómic no está en la biblioteca, si el sitio no responde.
- Lo que cabe en un criterio sobre el diseño se queda en lo general («funciona en móvil», «los textos largos se truncan»), sin fijar medidas ni componentes.
- Deben ser concisos y no busca ser una lista completa.

## 4. Tamaño

Una historia debe poder cerrarse en una rama. Si dos partes son independientes y una puede entregarse sin la otra, son dos historias (por ejemplo, mejorar cómo se muestran las entradas y mostrar sus capítulos). Si una depende de la otra, se ordenan y se hace primero la que desbloquea.

## 5. Formato

- Se entrega en un bloque de código, para copiarla tal cual a Jira.
- Se propone primero en el chat y se ajusta con quien la pide.
- La clave de Jira (`TFG-XX`) la asigna Jira al crearla, y de ahí sale el nombre de la rama (`feature/TFG-XX-descripcion-corta`).

## 6. Ejemplos

Con contexto, porque hacía falta aclarar el problema:

```
Título: Distinguir y elegir la entrada preferida desde la lista

Como usuario que sigue un cómic disponible en varios sitios, quiero distinguir fácilmente cada entrada de lectura y elegir la preferida directamente desde la lista, para poder decidir dónde leer sin tener que abrir el diálogo de estado de lectura.

Contexto
En la ficha del cómic cuesta distinguir las entradas de lectura, sobre todo cuando un mismo sitio tiene varias. La entrada preferida solo se ve dentro del diálogo de estado de lectura.

Criterios de aceptación
- Dos entradas del mismo sitio se distinguen a simple vista en la lista.
- La entrada preferida está marcada en la lista sin abrir ningún diálogo.
- Elegir la preferida desde la lista la guarda y se refleja al momento, sin modificar el resto del estado de lectura.
- Si el cómic no está en la biblioteca, la lista no ofrece elegir la preferida.
```

Sin contexto, porque la historia es directa:

```
Título: Ver los capítulos de una entrada y saltar al siguiente por leer

Como usuario que sigue un cómic, quiero ver los capítulos de una entrada de lectura y poder ir directamente al siguiente capítulo que me falta desde mi biblioteca, para retomar la lectura sin buscar por mi cuenta dónde lo dejé.

Criterios de aceptación
- Desde una entrada se puede abrir una pantalla con sus capítulos, mostrando número, título, fecha de publicación y enlace al capítulo en el sitio.
- Desde la biblioteca se puede ir directamente al siguiente capítulo por leer de la entrada preferida.
- Si la entrada preferida no tiene un capítulo siguiente, o no se han podido obtener sus capítulos, la biblioteca lleva a la propia entrada.
```
