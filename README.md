<p align="center"><img src="assets/logo.svg" alt="Desafío Trivia" width="560"></p>

# Desafío Trivia

Un juego de trivia por equipos para repasar contenidos en el aula. Armás un tablero con tus categorías y preguntas, lo proyectás y los equipos juegan por turnos.

Es gratis, no pide registro y no hay que instalar nada. Las preguntas se guardan en tu navegador: no se envían a ningún servidor.

**Jugar ahora:** https://it-pablo.github.io/desafio-trivia/

También funciona sin internet: descargá el proyecto (botón verde **Code** → **Download ZIP**), descomprimilo y abrí `index.html` con doble clic.

## Probalo en un minuto

1. Abrí el juego y pulsá **Cargar preguntas de ejemplo** (16 preguntas de cultura general).
2. Elegí cuántos equipos juegan, de 2 a 6.
3. Pulsá **Jugar**.

## Cómo se juega

1. El juego anuncia a qué equipo le toca elegir.
2. Ese equipo elige una tarjeta del tablero y responde la pregunta antes de que se agote el tiempo.
3. Si acierta, suma todos los puntos de la tarjeta.
4. El turno pasa al equipo siguiente, siempre en el mismo orden.
5. Al terminar las tarjetas, o cuando pulses **Finalizar juego**, aparece el podio.

Durante la partida podés pausar el tiempo, sumar 10 segundos, revelar la respuesta y corregir puntajes. Los botones `+` y `−` de cada equipo ajustan de a poco. Si tocás el puntaje, podés escribir otro.

### Robo de puntos

Se activa o desactiva en el panel, con **Permitir robo de puntos cuando un equipo responde mal**.

- Si el equipo de turno falla o se queda sin tiempo, los demás tienen **un solo intento** para responder.
- Quien roba suma **la mitad del puntaje** de la tarjeta. Por ejemplo, 150 puntos en una de 300. Si la mitad no es un número entero, se redondea: 25 da 13.
- Después de una respuesta correcta, el juego pregunta qué equipo la robó.
- Si el segundo intento también falla, nadie suma.
- **Solo vale para preguntas de 3 o 4 opciones.** En las de 2 opciones, como Verdadero/Falso, no hay robo, porque al fallar la respuesta queda a la vista.

## Cómo cargar tus preguntas

### Con el asistente

Pulsá **Abrir asistente** y seguí los tres pasos: categorías, puntajes y preguntas. También podés tocar cualquier casilla del tablero para editarla directamente.

Cada pregunta lleva un enunciado, entre 2 y 4 opciones y una respuesta correcta. La explicación es opcional y se muestra al cerrar la pregunta. Todo se guarda mientras escribís.

### Con Excel o Google Sheets

1. Pulsá **Descargar plantilla CSV**, o usá [la que está en este repositorio](ejemplos/plantilla_desafio_trivia.csv).
2. Completá una pregunta por fila, sin cambiar los títulos de las columnas.
3. Guardá el archivo como CSV:
   - **Excel:** Archivo → Guardar como → **CSV UTF-8 (delimitado por comas)**.
   - **Google Sheets:** Archivo → Descargar → **Valores separados por comas (.csv)**.
4. Pulsá **Importar CSV**. Vas a ver un resumen con las preguntas válidas y los errores, con su número de fila, antes de confirmar.
5. Elegí si querés reemplazar el tablero o agregar las preguntas a lo que ya tenés.

| Columna | ¿Obligatoria? | Qué va |
|---|---|---|
| `categoria` | Sí | Nombre de la columna del tablero |
| `puntaje` | Sí | Número entero mayor que 0 |
| `pregunta` | Sí | Enunciado |
| `opcion_a` | Sí | Primera opción |
| `opcion_b` | Sí | Segunda opción |
| `opcion_c` | No | Tercera opción |
| `opcion_d` | No | Cuarta opción |
| `correcta` | Sí | Letra (`A` a `D`), número (`1` a `4`) o el texto exacto de la opción |
| `explicacion` | No | Dato extra que se muestra al final |

Ejemplos con 4 y con 2 opciones:

| categoria | puntaje | pregunta | opcion_a | opcion_b | opcion_c | opcion_d | correcta | explicacion |
|---|---|---|---|---|---|---|---|---|
| Naturaleza | 200 | ¿Qué gas absorben las plantas durante la fotosíntesis? | Oxígeno | Dióxido de carbono | Nitrógeno | Helio | B | A cambio, liberan oxígeno. |
| Naturaleza | 100 | Los murciélagos son mamíferos. | Verdadero | Falso | | | A | Son los únicos mamíferos capaces de volar. |

A tener en cuenta:

- Si las opciones son números, indicá la correcta con la **letra**. Un `3` podría ser la tercera opción o la opción que dice «3», y en ese caso el juego rechaza la fila.
- No puede haber dos preguntas con la misma categoría y el mismo puntaje.
- El tablero admite hasta 8 categorías y 8 puntajes distintos.

**Exportar CSV** descarga tu tablero para guardarlo, pasarlo a otra computadora o compartirlo con colegas.

> Las preguntas quedan guardadas solo en el navegador donde las cargaste. Si borrás los datos de navegación, se pierden: exportá el CSV como respaldo.

## Lectura en voz alta

El juego puede leer cada pregunta y sus opciones con las voces de tu sistema. En el panel, dentro de **Lectura en voz alta**, activá la opción, elegí la voz y la velocidad, y pulsá **Probar voz**.

- Si no aparecen voces en español, instalá una desde los ajustes de idioma de tu sistema. En Windows: Configuración → Hora e idioma → Voz.
- Algunas voces, como las de Google en Chrome, necesitan internet. Si vas a jugar sin conexión, elegí una instalada en el equipo.

## Atajos de teclado

| Tecla | Qué hace |
|---|---|
| `1` a `4` | Elige la opción A, B, C o D |
| `Espacio` | Pausa o reanuda el tiempo |
| `Esc` | Sale de pantalla completa o cierra la ventana abierta |

## Publicá tu propia copia

Solo necesitás una cuenta gratuita de GitHub:

1. En esta página, pulsá **Fork** (arriba a la derecha) y después **Create fork**.
2. En tu copia, entrá a **Settings** → **Pages**.
3. En **Source** elegí **Deploy from a branch**. En **Branch** elegí `main` y `/ (root)`, y pulsá **Save**.
4. Esperá un par de minutos. Tu juego queda en `https://TU-USUARIO.github.io/desafio-trivia/`.

Cada persona que abra ese enlace ve el tablero vacío: compartile también tu CSV para que lo importe.

## Para quien quiera modificarlo

Es HTML, CSS y JavaScript sin dependencias ni compilación. Editá los archivos y recargá la página.

| Archivo | Contenido |
|---|---|
| `js/modelo.js` | Valores por defecto, validación de preguntas y regla de robo |
| `js/ejemplos.js` | Preguntas de ejemplo |
| `js/csv.js` | Importación y exportación |
| `js/storage.js` | Guardado en el navegador |
| `js/audio.js` | Sonidos y lectura en voz alta |
| `js/ui.js` | Botones, diálogos e íconos |
| `js/panel.js` y `js/asistente.js` | Panel de configuración y asistente |
| `js/juego.js` | Partida |
| `js/app.js` | Arranque y pantalla de carga |
