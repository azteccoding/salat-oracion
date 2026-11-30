---
name: ilustracion-salat-ibn-hazm
description: Escribir el prompt de una ilustración de una postura del ṣalāt y verificar que la imagen generada corresponde fielmente al texto del Muḥallá de Ibn Ḥazm, por el método ẓāhirí (solo lo que el texto dice, distinguiendo farḍ, sunna y lo que no fija). Úsala cuando haya que pedir, revisar, aprobar o integrar una figura del maniquí en la página /salat (data/steps.js), o cuando se pregunte si una imagen «está bien» según Ibn Ḥazm.
---

# Ilustraciones del ṣalāt según Ibn Ḥazm

Las figuras de la página `/salat` muestran lo que dice el Muḥallá, nada más. Esta skill sirve para dos cosas: **escribir el prompt** de una figura y **verificar** la imagen que llega antes de ponerla en el sitio.

## Fuentes (y solo estas)

1. `public/pdf/La_oracion_de_acuerdo_al_Coran_y_la_Sunna.pdf`: el texto de cada paso con su número de masʾala (`m. 358 · vol. 2, p. 264`), sus hadices y fuentes. La sección **14. Ilustraciones de las posturas** (pp. 27–28) fija la vista y lo que debe verse en cada figura.
2. `data/steps.js`: el texto del paso tal como sale en la página.

Extrae el texto con `pypdf` (`PYTHONIOENCODING=utf-8`). Si el PDF y la página difieren, manda el PDF y avisa de la diferencia.

## El método: qué cuenta como «lo que dice el texto»

Ibn Ḥazm es ẓāhirí: obliga solo lo que un texto (Corán o hadiz auténtico) dice de forma expresa, y no deduce por analogía (qiyās) ni rellena con la opinión de una escuela. Para una figura eso se traduce así:

- **Farḍ (obligatorio):** la imagen **tiene** que mostrarlo, y mostrarlo bien. Un error aquí invalida la figura.
- **Sunna (recomendado):** se muestra, porque la figura enseña la forma completa, pero se marca como recomendado en el texto de la página, nunca como obligatorio.
- **Lo que el texto no fija** (una altura, un ángulo, la separación de los pies): la figura debe elegir una forma **neutra** que no parezca tomar partido, y el prompt debe decir que es libre. Nunca se presenta como regla.
- **Varias formas transmitidas** (p. ej. las orejas con Mālik b. al-Ḥuwayriṯ y los hombros con Ibn ʿUmar): son válidas todas. Cada una va en su propia figura, con su narrador y su fuente (`versiones` en `data/steps.js`).
- **Āṯār que Ibn Ḥazm transmite sin hacerlos suyos** (p. ej. «bajo el ombligo» de Abū Hurayra y Anas, en la m. 448): no fijan nada. No los dibujes como la forma correcta.
- **Lo que no aparece en ningún texto** (p. ej. «sobre el pecho», en la m. 448): no se dibuja como norma, y si la imagen lo muestra, se señala.
- No inventes detalles ni los tomes de otra escuela, de otra página o de la costumbre. Si algo no está en las fuentes, dilo.

## Estilo fijo de todas las figuras

Tómalo de las figuras actuales (`public/img/salat/takbir-*.webp`) y repítelo en cada prompt:

- Un maniquí 3D liso, sin rostro y sin género: cabeza esférica sin rasgos, y manos redondeadas tipo manopla con el pulgar separado.
- Una túnica lisa de una pieza hasta los tobillos, sin pliegues marcados ni adornos, y pies redondeados visibles.
- Material mate color arena o beige claro, el mismo en todo el cuerpo y sin texturas.
- Fondo blanco liso, luz de estudio suave y frontal, sombras suaves y sin sombra en el suelo.
- Cuerpo entero centrado, formato vertical 2:3 (1024×1536) y la misma escala que las demás figuras.
- **Vistas:** la de frente y la de perfil. En la de perfil la figura mira **a la derecha**, porque es la dirección de la qibla según el PDF, p. 27. El taslīm se ve desde atrás.

**Negativo (siempre):** rostro, ojos, boca, nariz, orejas dibujadas, pelo, rasgos de género, dedos separados o detallados, joyas, texto, letras, logotipos, marcas de agua, alfombra, mezquita, otros objetos, fondo de color, sombra proyectada en el suelo, perspectiva desde arriba o desde abajo, recortes del cuerpo, más de una figura.

## Escribir el prompt de un paso

1. Localiza el paso en el PDF (sección 3) y en la p. 27–28, y anota sus masʾalas.
2. Haz una tabla **Qué fija el texto / Qué no fija**, con la cita literal y su masʾala en cada fila.
3. Escribe el prompt: la descripción de la postura (solo lo que fija el texto, en términos físicos precisos: qué mano, sobre qué parte, a qué altura, con qué orientación), luego el estilo fijo, la vista y el negativo. Lo que no fija se resuelve con una forma neutra, y se dice que es neutra.
4. Si el paso tiene varias formas transmitidas, escribe un prompt por cada una.
5. Entrega a Jorge: la tabla, los prompts (frente y perfil) y el negativo.

## Verificar una imagen

Mira la imagen con Read. Después responde con esta tabla, una fila por cada requisito:

| Requisito (cita · masʾala) | Rango | ¿Se ve en la imagen? | Veredicto |
|---|---|---|---|

Los veredictos posibles son:

- ✅ **Cumple**
- ❌ **No cumple** (si es farḍ, la figura se rechaza)
- ⚠️ **Añade algo que el texto no dice** (p. ej. una altura que parece regla)
- ➖ **Libre** (el texto no lo fija y la imagen eligió una forma neutra)

**Lateralidad (obligatorio siempre que una mano o un pie se distinga del otro).** Error real: el 2026-11-29 se leyó mal qué mano sujetaba en el paso 3 y se reflejó una figura que ya estaba bien.

- Amplía la zona (recórtala con PIL y mírala a tamaño grande); no juzgues con la imagen completa.
- Sigue cada brazo sin saltos: hombro → codo → antebrazo → muñeca → mano. La mano de arriba pertenece al antebrazo que entra por **su muñeca**, no al que tiene más cerca.
- Pista: una mano que sujeta curva los dedos hacia el lado **contrario** a su propio antebrazo, y su muñeca queda del lado de donde viene su brazo.
- En la vista de frente, la derecha de la figura queda a la **izquierda del espectador**. En la vista de espaldas, coinciden. En el perfil, el brazo más cercano a la cámara es el del lado que mira a la cámara. Comprobado: si la figura mira hacia la DERECHA de la imagen, el lado cercano a la cámara es su lado DERECHO; si mira a la IZQUIERDA, es su lado izquierdo (piensa: alguien mira al este y tú estás al sur; ves su costado derecho).
- Escribe la frase explícita: «La mano de arriba sale del hombro ___ del espectador, que es el hombro ___ de la figura; por lo tanto es la mano ___ sobre la muñeca ___». Sin esta frase no hay veredicto.
- Antes de corregir (p. ej. reflejar la imagen), repite el rastreo en la imagen corregida. Si no coincide con lo esperado, no apruebes.

Revisa también el estilo: sin rostro ni género, la misma túnica y color, el fondo, la vista (en el perfil, mirando a la derecha) y nada extra en la escena.

Cierra con un veredicto global: **aprobada**, **aprobada con observaciones** o **rehacer**. Si es «rehacer», da el cambio concreto para el prompt. No integres al sitio una figura que no cumpla un farḍ.

## Integrar una figura aprobada

1. Prepárala con el script de la skill, que quita el fondo, recorta, escala y lleva el color al patrón HSV (la figura de perfil de Mālik):

   ```
   python .claude/skills/ilustracion-salat-ibn-hazm/scripts/preparar_figura.py original.png public/img/salat/<paso>-<narrador>-<vista>.webp <carpeta-de-previas>
   ```

   Revisa la vista previa `-oscuro.png`: el sitio pasa a tema oscuro desde el magrib, así que no deben quedar halos blancos.
2. Agrégala en `data/steps.js`, en `versiones[].imagenes` (`src`, `vista`, `width`, `height` con las medidas reales del webp), o como versión única si el texto da una sola forma.
3. Los textos de la página (altura, narrador, cita, fuente) se copian del PDF, sin redactar nada nuevo.
4. Abre `http://localhost:3000/salat#paso-N` para que Jorge lo revise. No hagas commit hasta que Jorge dé su visto bueno, y no pongas atribución a Claude.
