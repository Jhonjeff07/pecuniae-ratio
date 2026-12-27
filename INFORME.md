# Pecuniae Ratio v21: rediseño «cuentas claras»

Trabajé sobre una copia. No subí nada a GitHub ni desplegué. `firebase-config.js` no viene en el zip: no se leyó ni se copió.

## Resumen

| | v20 (antes) | v21 (después) |
|---|---|---|
| Puntos de saturación (suma de pantallas) | 287 | 0 |
| Pantallas limpias | 0 de 31 | 41 de 41 |
| Gestos que funcionan | 78 de 78 | 126 de 126 |
| Flujos que funcionan | 24 de 30 | 30 de 30 |
| Errores de consola | 0 | 0 |
| Botones en barras fijas (máx.) | 16 | 7 |

Medido con el mismo bot en 320, 390 y 768 px, claro y oscuro.

---

## Fase 1. Mapa de la app (v20, antes)

**Tecnología real:** no es React. Es JavaScript sin framework (módulos ES), Firebase 10.12.2 desde la CDN de Google (Auth con ventana de Google y Firestore con caché local), publicada en GitHub Pages. La mantuve así: es más liviana y no necesita compilar.

**Pantallas y pestañas (9, en una sola fila que se desplazaba):** Hoy, Ingresos, Egresos (antes “Gastos”), Tarjetas y cupos, Créditos, Préstamos, Ahorros, Metas, Comparar meses. Pestañas escondibles con “Más ▾”.

**Hojas y diálogos:** menú de la foto (12 botones), Ayuda (25 preguntas), Guía paso a paso (7 pasos), Novedades, Calendario, Clave de acceso (teclado), Instalar en el celular (9 navegadores), Aviso de privacidad, aceptación del aviso, Restaurar copia.

**Gestos:** deslizar la pantalla a los lados para cambiar de pestaña; deslizar un pago a la izquierda para marcarlo pagado y a la derecha para deshacer; tocar una fila para abrir su cuadro de edición.

**Dónde viven los datos:**
- Firestore: `users/{uid}/meses/{AAAA-MM}` (ingresos, gastos, movimientos, pagados) y `users/{uid}/perfil/deudas` (tarjetas, créditos, pagos, préstamos, ahorros, metas, topes, guía, clave cifrada, novedades, pestañas ocultas).
- En el celular (localStorage): tema, paleta (nueva), última pestaña, avisos vistos, recordatorio de instalar, intentos de clave.

**Lo que encontré (medido por el bot en 320, 390 y 768 px, claro y oscuro):** 287 puntos de saturación, 0 de 31 pantallas limpias.
- Hoy tenía 45 acciones y 7 pantallas de alto: resumen, anotar, días, pagos, “Cómo va todo”, detalle del mes y movimientos, con varios números repetidos.
- Botones “?” de 22 px en casi todas las secciones, segmentos de 32 px, íconos de 37×32 px: decenas de toques menores a 44 px.
- 54 textos de menos de 12 px solo en Hoy.
- Textos largos: Instalar (264 palabras a la vista), privacidad (203), Tarjetas y Créditos (más de 130).
- Etiquetas repetidas sin contexto: “Borrar” ×8, “Ayuda sobre esta sección” ×3, “Google Calendar” ×8.
- Azul con blanco, 238 emojis como íconos, letras de Google sin conexión a internet.

Capturas de cada pantalla: `informes/antes/capturas/` (320, 390 y 768 px, claro y oscuro).

---

## Fase 2. Identidad

**Concepto «cuentas claras»:** un libro de cuentas romano. Renglones finos en vez de tarjetas con sombra, totales con doble raya como en contabilidad, y una sola cosa llamativa por pantalla: la cifra de “Hoy puedes gastar” en serif dorada.

### Paleta principal: Tinta y oro

| Uso | Oscuro | Claro |
|---|---|---|
| Fondo (tinta verde casi negra / pergamino) | `#111A15` | `#F1E7D3` |
| Superficie | `#18241D` | `#FAF4E6` |
| Texto | `#EFE6D2` | `#1D2620` |
| Metal: botón principal, cifra de hoy, foco | `#C9A24A` oro antiguo | `#7E5E17` |
| Apoyo: alertas fuertes, borrar | `#DA896E` | `#9C3F2A` ladrillo |
| Ingreso (verdín) | `#7FBFA6` | `#2F6B58` |
| Gasto (ladrillo) | `#E28E72` | `#9C3F2A` |
| Ahorro (oro) | `#D6B25C` | `#7A5B16` |
| Alerta (púrpura de Tiro) | `#D79BCB` | `#7A3268` |

Nada es blanco puro ni gris frío. Los estados no usan el verde y rojo de siempre.

### Paletas en Ajustes → Colores (6, todas AA en claro y oscuro)
Tinta y oro, Bronce, Cobre y verdín, Púrpura imperial, Olivo, Mármol y vino. Un script (`herramientas/paletas.py`) comprueba el contraste de cada color contra fondo, superficie y superficie hundida (texto 4,5:1, bordes de campos 3:1, texto del botón sobre el metal 4,5:1) y ajusta lo que no cumple. Tabla completa: `herramientas/paletas.md`. Hex de todas:

| Paleta | Modo | Fondo | Texto | Metal | Apoyo | Ingreso | Gasto | Ahorro | Alerta |
|---|---|---|---|---|---|---|---|---|---|
| Tinta y oro | oscuro | `#111A15` | `#EFE6D2` | `#C9A24A` | `#DA896E` | `#7FBFA6` | `#E28E72` | `#D6B25C` | `#D79BCB` |
| Tinta y oro | claro | `#F1E7D3` | `#1D2620` | `#7E5E17` | `#9C3F2A` | `#2F6B58` | `#9C3F2A` | `#7A5B16` | `#7A3268` |
| Bronce | oscuro | `#17110D` | `#F0E4D0` | `#C28A4E` | `#D7866A` | `#86BFA0` | `#E08A6E` | `#D3AE62` | `#D69CC6` |
| Bronce | claro | `#F3E6D2` | `#2A1E15` | `#83511F` | `#A0422B` | `#2E6A52` | `#A0422B` | `#7A5A16` | `#7A3366` |
| Cobre y verdín | oscuro | `#0F1B18` | `#ECE5D4` | `#CF875A` | `#D2A85A` | `#86C4AA` | `#E38E74` | `#D6B160` | `#D69DCB` |
| Cobre y verdín | claro | `#EFE6D4` | `#16241F` | `#8E4A22` | `#785812` | `#2B6956` | `#9B3E2B` | `#785812` | `#783267` |
| Púrpura imperial | oscuro | `#1A121B` | `#F0E6DA` | `#D0AA55` | `#DE8E7E` | `#86C2A8` | `#E59079` | `#D7B460` | `#E0A3D3` |
| Púrpura imperial | claro | `#F2E8DC` | `#25172A` | `#7C5C16` | `#9E3D33` | `#2C6A55` | `#9E3D33` | `#7A5A16` | `#7B2F6B` |
| Olivo | oscuro | `#16180F` | `#EEE8D2` | `#C4AA52` | `#DA8C6B` | `#8AC2A2` | `#E08C6F` | `#D8B75E` | `#D69DC8` |
| Olivo | claro | `#EEE8D2` | `#1F2214` | `#6E5D14` | `#9A4128` | `#2D6850` | `#9A4128` | `#6E5D14` | `#773167` |
| Mármol y vino | oscuro | `#1C1816` | `#F1E8DE` | `#CB9A7A` | `#D98B95` | `#88C1A6` | `#E39079` | `#D6B262` | `#D9A0CC` |
| Mármol y vino | claro | `#F2EBE3` | `#2A2220` | `#8A4F33` | `#8E2F3E` | `#2D6955` | `#9B3B2E` | `#7A5A18` | `#7A3068` |

### Íconos propios
76 íconos SVG en `iconos.js`: trazo de 1,6, puntas y esquinas redondeadas, retícula de 24. Incluyen las secciones (hoy, cuentas, deudas con balanza, ahorro con ánfora, ajustes, historial), dinero (ingreso, gasto, moneda, efectivo, tarjeta, crédito con templo, préstamo, meta con banderín, tope), acciones y todas las categorías (comida, mercado, transporte, vivienda, servicios, salud…) y de hormiga (tinto, gaseosa, snack, domicilio, pasaje…). Se quitaron todos los emojis de la app (238 en la v20; quedan 0).

### Logo e íconos de la app
Moneda con canto de perlas y una balanza dibujada a mano, oro sobre tinta. Versión simplificada para 16–32 px. Generados: `icon-192/512` (normal), `icon-maskable-192/512` (zona segura de Android), `icon-monochrome-512` (íconos temáticos de Android 13+), `apple-touch-icon`, `favicon.ico`, `favicon.svg`, `favicon-32/48/96`.

### Tipografía (funciona sin internet)
Cardo para títulos y cifras grandes, Source Sans 3 para el texto, con números tabulares. Recortadas a los caracteres del español y guardadas en `fonts/` (108 KB en total, licencia OFL incluida). Texto base de 16 px; nada menor a 12 px.

### Bienvenida, vacíos y movimiento
- Pantalla de entrada en tinta y oro: logo, nombre, lema “Cuentas claras”, tres frases y “Entrar con Google”.
- Al cargar, la moneda y la balanza se dibujan solas.
- Seis ilustraciones propias para pantallas vacías: tablilla de cera (sin movimientos), miliario (metas), ánfora (ahorros), balanza (sin deudas), corona de laurel (todo pagado), pergamino (cuentas).
- Hojas que suben desde abajo, pestañas que se deslizan, cuadros que se abren suave. Si el celular pide menos movimiento, se apaga.

---

## Fase 3. Auditoría de saturación

### Reglas aplicadas
Una acción principal por pantalla, máximo 6 acciones a la vista, nada repetido sin motivo, textos cortos, un objetivo por pantalla.

### Problema, Dónde, Arreglo (por impacto). Todos aplicados.

| # | Problema | Dónde | Arreglo |
|---|---|---|---|
| 1 | 9 pestañas en una fila que se desplaza; no se ve todo y se pierde | Barra de arriba | 5 secciones abajo (Hoy, Cuentas, Deudas, Ahorro, Ajustes) y un selector de 2–3 pestañas arriba cuando la sección tiene varias |
| 2 | Hoy con 45 acciones y 7 pantallas de alto, números repetidos | Hoy | Una cifra (hoy puedes gastar), un botón principal (Anotar), un renglón Entra/Sale/Queda, 3 pagos siguientes y 4 movimientos. Se movieron: días del mes a Meses, detalle del mes y % de ahorro a Ajustes; se quitaron “Cómo va todo” y el resumen duplicado |
| 3 | Cabecera con 7 controles (guía, ?, tema, nuevo mes, foto, mes, estado) | Barra de arriba | Logo, mes (toca para cambiar o crear el siguiente) y puntito de guardado. Lo demás pasó a Ajustes |
| 4 | Menú de la foto con 12 botones mezclados | Menú de la foto | Ajustes con 6 filas que abren hojas cortas: Colores, Presupuesto, Recordatorios y seguridad, Tus datos, Ayuda, y el interruptor de modo oscuro |
| 5 | Toques de menos de 44 px (botones “?”, segmentos, íconos) | Toda la app | Todo botón, campo, ficha y plegable mide al menos 44 px; los “?” se quitaron (la ayuda está en Ajustes) |
| 6 | Letras de menos de 12 px (54 en Hoy) | Toda la app | Base de 16 px, mínimo 12 px |
| 7 | Cuadro para anotar siempre abierto, con 9 atajos y fichas | Hoy | Botón Anotar que abre una hoja: Gasto/Ingreso, campo con micrófono y 2 atajos (lo que más anotas) |
| 8 | Cuadros de edición con 10 a 16 campos a la vista | Tarjetas, créditos, ahorros, metas, préstamos, gastos | Solo 2–3 campos clave a la vista; lo demás en “Más detalles”, “Registrar un pago”, “Compras”, “Próximos meses” |
| 9 | Textos largos explicando cada pestaña (100–264 palabras) | Tarjetas, Créditos, Ahorros, Metas, Instalar, Privacidad | Una línea por pantalla; Instalar muestra solo tu navegador; privacidad abre con 3 puntos y el texto completo se despliega |
| 10 | Etiquetas repetidas (“Borrar” ×8, “Google Calendar” ×8, “?” ×3) | Movimientos, calendario, secciones | Cada botón dice qué hace y sobre qué: “Borrar almuerzo, $15.000”, “Agregar Netflix a Google Calendar”. Borrar movimientos ahora es un modo “Editar” |
| 11 | Lo secundario abierto todo el tiempo | Egresos, Meses, Deudas | Plegables: Suscripciones, Gastos hormiga, ¿En qué se va?, Topes, Comparar en tabla, Evaluación de deudas |
| 12 | Varios avisos a la vez en Hoy (novedades, instalar, guía) | Hoy | Un solo aviso de una línea a la vez |
| 13 | Ayuda de 25 preguntas abiertas | Hoja de ayuda | 5 preguntas principales y “Más preguntas” |
| 14 | Guía con 5 botones de paso de 30 px y 8–10 fichas por pregunta | Guía | Barra de avance + lista para ir a un paso; listas desplegables cuando hay más de 3 opciones |
| 15 | Textos cortados con “…” en 320 px | Filas de tarjetas, pagos, movimientos | Los textos bajan de línea en vez de cortarse |
| 16 | Avisos temporales tapando botones | Hojas y cuadros | El aviso se cierra al cambiar de pantalla o abrir una hoja, y sube arriba cuando hay una hoja abierta |
| 17 | Fechas y datos unidos con “·” | Filas | Comas y fechas cortas (“15 dic”) |
| 18 | Teclado de la clave con una tecla vacía sin nombre | Clave | La tecla vacía ya no es un botón |

---

## Fase 4. Bot de pruebas (Playwright, Python)

**Cómo se corre:** `python3 bot/bot.py CARPETA_APP CARPETA_SALIDA "etiqueta"` (agrega `--rapido` para solo 390 px). Usa una copia de la app con una configuración de Firebase falsa y datos de prueba; nunca toca tu Firebase.

**Qué hace en 320, 390 y 768 px, claro y oscuro:**
- Recorre todas las pestañas y abre cada hoja o diálogo de los botones (y los que se abren desde esas hojas), cada cuadro de edición, la bienvenida sin sesión, una cuenta nueva (guía, Hoy vacío y pestañas vacías) y el teclado de la clave.
- Mide por pantalla: botones, enlaces y campos; acciones en la primera pantalla; etiquetas repetidas; botones sin nombre; toques menores a 44 px; letras menores a 12 px; palabras a la vista; elementos cortados o que se salen; elementos tapados; alto dentro del contenedor que se desplaza (también dentro de las hojas).
- Gestos: deslizar un pago a la izquierda y a la derecha, deslizar la pantalla a los dos lados, desplazar una lista larga, abrir y cerrar cada hoja.
- Flujos: anotar un gasto, anotar un ingreso, crear una meta, cambiar de paleta, cambiar claro/oscuro (verifica que se guarde lo correcto).
- Guarda capturas y errores de consola.

**Puntaje de saturación por pantalla:**

| Medida | Bien | Aviso (puntos) | Mal (puntos) |
|---|---|---|---|
| Acciones a la vista | ≤ 6 | ≤ 8 (1) | más (3) |
| Palabras a la vista | ≤ 70 | ≤ 110 (1) | más (2) |
| Alto en pantallas | ≤ 4 | ≤ 6 (1) | más (2) |
| Etiquetas repetidas | 0 | ≤ 2 (1) | más (2) |
| Botones sin nombre | 0 | — | 1 o más (3) |
| Toques < 44 px | 0 | ≤ 3 (2) | más (4) |
| Letras < 12 px | 0 | ≤ 5 (1) | más (3) |
| Cortados | 0 | — | 1 o más (3) |
| Tapados | 0 | — | 1 o más (3) |

Una pantalla está limpia con 0 puntos. Los botones de las barras fijas (barra de abajo, cabecera, botón de cerrar de las hojas) se cuentan aparte. Un control compuesto, como el teclado numérico, cuenta como una acción.

### Antes y después

**Antes (v20), del peor al mejor:**

| Pantalla (antes) | Puntos antes | Acciones a la vista antes | Fallas antes |
|---|---|---|---|
| Hoy (cuenta nueva) | 16 | 17 | acciones_vista=17, toque_chico=7, texto_chico=35, cortados=1, tapados=2 |
| Pestaña gastos | 15 | 8 | acciones_vista=8 (aviso), palabras_vista=107 (aviso), alto_pantallas=4.3 (aviso), repetidas=2 (aviso), toque_chico=28, t |
| Editar en prestamos | 14 | 10 | acciones_vista=10, repetidas=1 (aviso), toque_chico=15, cortados=1, tapados=1 |
| Pestaña hoy | 13 | 3 | alto_pantallas=7.1, repetidas=2 (aviso), toque_chico=25, texto_chico=54, cortados=7 |
| Editar en tarjetas | 13 | 13 | acciones_vista=13, palabras_vista=108 (aviso), repetidas=2 (aviso), toque_chico=26, texto_chico=1 (aviso), tapados=2 |
| Editar en creditos | 13 | 10 | acciones_vista=10, toque_chico=16, cortados=1, tapados=1 |
| Hoja gAbrir | 12 | 10 | acciones_vista=10, repetidas=1 (aviso), toque_chico=10, texto_chico=5 (aviso), cortados=3 |
| Editar en metas | 11 | 7 | acciones_vista=7 (aviso), toque_chico=11, cortados=2, tapados=2 |
| Guía, paso de ingresos | 11 | 14 | acciones_vista=14, toque_chico=22, texto_chico=5 (aviso), cortados=3 |
| Hoja menu | 10 | 0 | alto_pantallas=7.1, toque_chico=10, texto_chico=1 (aviso), cortados=1 |
| Hoja cal | 10 | 6 | palabras_vista=111, repetidas=1 (aviso), toque_chico=9, cortados=1 |
| Hoja novVer | 10 | 5 | palabras_vista=128, repetidas=2 (aviso), toque_chico=10, cortados=1 |
| Pestaña ingresos | 10 | 4 | palabras_vista=79 (aviso), toque_chico=3 (aviso), texto_chico=2 (aviso), cortados=3, tapados=1 |
| Editar en gastos | 10 | 0 | toque_chico=11, cortados=2, tapados=2 |
| Editar en ahorros | 10 | 16 | acciones_vista=16, palabras_vista=100 (aviso), repetidas=1 (aviso), toque_chico=18, texto_chico=1 (aviso) |
| Hoja instalar | 9 | 7 | acciones_vista=7 (aviso), palabras_vista=196, toque_chico=1 (aviso), texto_chico=1 (aviso), cortados=1 |
| Vacío: tarjetas | 9 | 3 | palabras_vista=91 (aviso), toque_chico=3 (aviso), cortados=1, tapados=1 |
| Vacío: ahorros | 9 | 3 | palabras_vista=91 (aviso), toque_chico=3 (aviso), cortados=1, tapados=1 |
| Vacío: metas | 9 | 3 | palabras_vista=75 (aviso), toque_chico=3 (aviso), cortados=1, tapados=1 |
| Pestaña tarjetas | 8 | 3 | palabras_vista=136, toque_chico=2 (aviso), texto_chico=1 (aviso), cortados=1 |
| Pestaña creditos | 8 | 3 | palabras_vista=129, toque_chico=2 (aviso), texto_chico=1 (aviso), cortados=1 |
| Hoja privacidad | 7 | 0 | palabras_vista=186, toque_chico=1 (aviso), cortados=1 |
| Hoja help | 7 | 3 | palabras_vista=111, toque_chico=2 (aviso), cortados=1 |
| Editar en ingresos | 7 | 2 | toque_chico=8, cortados=2 |
| Pestaña prestamos | 7 | 5 | palabras_vista=71 (aviso), toque_chico=3 (aviso), texto_chico=2 (aviso), cortados=3 |
| Pestaña ahorros | 7 | 1 | palabras_vista=88 (aviso), toque_chico=2 (aviso), texto_chico=1 (aviso), cortados=2 |
| Pestaña historial | 7 | 1 | toque_chico=6, cortados=1 |
| Pestaña metas | 6 | 3 | toque_chico=2 (aviso), texto_chico=1 (aviso), cortados=3 |
| Hoja clave | 5 | 2 | toque_chico=1 (aviso), cortados=1 |
| Guía (cuenta nueva) | 3 | 1 | palabras_vista=83 (aviso), toque_chico=2 (aviso) |
| Bienvenida (sin sesión) | 1 | 2 | palabras_vista=76 (aviso) |

**Después (v21):** las 41 pantallas medidas (incluye bienvenida, cuenta nueva, pantallas vacías y teclado de la clave) quedaron en 0 puntos. Peor caso por medida: acciones a la vista 6, palabras a la vista 69, alto 2.2 pantallas. Fallaban antes: cambiar de paleta (no existía).

Informes completos (del peor al mejor): `informes/antes/` y `informes/despues/` (informe.json, informe.md y capturas).

---

## Cierre

### PWA
- Chrome no reporta errores de instalación: sí, ninguno. Manifiesto sin errores: sí.
- Service worker activo, con 28 archivos guardados (incluye letras, íconos y estilos).
- Abre sin internet: sí. El aviso “Sin internet” aparece al perder la conexión (probado con el evento del navegador; el simulador no cambia el estado al recargar).
- Manifiesto con íconos normales, maskable y monocromo, atajos (Anotar, Por pagar) y capturas para la ventana de instalación de Android.
- Versión del caché: presupuesto-v21.

### Para empaquetarla en Android
Detalle paso a paso en GUIA.md, sección *Empaquetar para Android*. Lo que falta:
1. Generar el proyecto TWA con PWABuilder o Bubblewrap y guardar la llave de firma.
2. Publicar `/.well-known/assetlinks.json` en la raíz del dominio. En GitHub Pages eso exige un repositorio aparte `Jhonjeff07.github.io` (o un dominio propio); sin eso la app abre con barra de dirección.
3. Cuenta de Google Play (pago único de 25 dólares) y, si es personal y nueva, prueba cerrada con 12 personas durante 14 días antes de publicar.
4. Ficha de la tienda: imagen destacada de 1024×500 y capturas.

### Aviso sobre claves
`firebase-config.js` contiene la clave web de Firebase de tu proyecto. No la leí ni la copié, y no viene en el zip. En las apps web de Firebase esa clave es pública por diseño (la protegen las reglas de Firestore y los dominios autorizados), pero mantenla fuera de capturas y documentos. No encontré archivos `.env`.
