# Vida digital

Tus suscripciones, cuentas, apps, dispositivos, licencias, copias de seguridad y webs en un solo sitio, enlazados entre sí, con el gasto total, lo que vence en los próximos 30 días, qué cuentas no tienen verificación en dos pasos, qué copias tocan y cómo va el cambio de móvil. HTML, CSS y JavaScript vanilla: sin dependencias, sin build, offline, con los datos en `localStorage`.

***Versión documentada: 2.17.0** (31-12-2026) · esquema de datos **1**.

| Versión | Cambios |
|---|---|
| 2.17.0 | **Vida de cada dispositivo**: una barra con los años que tiene y los que suele durar, en la fila y en la ficha (campo nuevo *Duración prevista*). **Completar de uno en uno**: la app pregunta los datos que faltan y se contesta con un toque. **Elegir varios** en cualquier lista para cambiarles a la vez la categoría, el estado, el dueño o una etiqueta, o archivarlos, con Deshacer. **Modo enseñar** (*Ajustes → Apariencia*): se puede mirar, pero no cambiar nada ni ver importes, correos o notas |
| 2.16.0 | **Resumen nuevo**. Arriba, el **inventario**: una fila por sección (y otra de Correos) con cuánto tienes y cómo está, en verde, ámbar o rojo. Debajo, el **mosaico**: hasta 12 datos que eliges tú, entre 14 calculados (gasto, próximo cobro, nube, copias…) y cualquier cosa tuya (un dispositivo, un correo, una suscripción). Las tarjetas de siempre quedan plegadas en **Más detalles**. Los recuadros de antes siguen en *Ajustes → Apariencia → Menú del Resumen* |
| 2.15.0 | **Aviso de espacio** al 70 % y al 90 % del almacén que comparten todas las apps, y botón *Espacio de todas tus apps* (Ajustes → Esta instalación) con lo que ocupa cada una en `localStorage` y en IndexedDB. Sale de `js/almacen.js`, común a todas (guía `Plantillas\Indicador-almacenamiento.md`) |
| 2.14.1 | Arreglos de la revisión: el **Resumen se salía por la derecha** en el móvil con nombres largos (pruebas gratis, ¿las usas?, espacio en la nube). Unos **datos dañados que no caben en las copias de rescate** ya no se pisan: se quedan donde están y no se guarda nada hasta descargarlos y borrarlos en Ajustes. Con contraseña, los datos de una versión más nueva tampoco se pisan. Importar **más de 1.000 por sección** avisa de lo que se queda fuera. La plantilla de Excel trae ejemplo de Documentos |
| 2.14.0 | **Tarjeta para compartir**: una imagen limpia de cualquier elemento (logo, nombre y los datos que elijas) para mandarla a alguien. Lo privado (usuario, nº de serie, importes, dónde está, notas…) empieza siempre sin marcar. Desde la ficha (*Tarjeta*) o el menú de la fila; en el móvil se comparte, en el ordenador se descarga, y también se puede copiar como texto. **Filas más limpias**: el nombre entero en su línea con el importe a la derecha, los datos debajo y el estado y las etiquetas al final (en el móvil los nombres salían cortados) |
| 2.13.0 | **Entras con Google, Apple…**: campo *Cómo entras* en las cuentas, etiqueta azul «Con Google» (o «Sin Google») en cada fila y tarjeta «Si pierdes tu cuenta de Google, caen estas N» con cómo está protegida esa cuenta. **Bajas en curso**: fecha en que pediste la baja, si te la confirmaron y el último cobro; si pasa y sigue activa, «¿Te han vuelto a cobrar?». **Espacio en la nube**: GB usados y totales con barra, aviso al 90 % y aviso si pagas dos nubes. **Mapa de tus datos**: dónde están tus fotos, contactos, documentos, chats y contraseñas y si tienen copia. **De quién es** en todas las secciones, con filtro y agrupación. **Cambios sin copia**: puntito en la cabecera que hace la copia. **Alto contraste** en *Ajustes → Apariencia*. **Antes de un viaje**: documentos que caducan antes de volver y lista para marcar. **Limpieza de cuentas** una a una. **Pulsación larga** en una fila (Editar, Duplicar, Archivar, Copiar usuario, Abrir web). **Botones grandes** arriba en la ficha. **Barra de «completo»** en cada fila. **Iconos propios** en SVG. **Dos columnas** en tablet y ordenador (lista y ficha al lado) |
| 2.12.0 | Sección **Documentos** (DNI, pasaporte, carnet, certificado digital… con aviso 3 meses antes de caducar; sin números). **Último cambio de contraseña** en las cuentas (aviso al año en las importantes, botón «He cambiado la contraseña hoy»). **Cambio de correo**: lista de todo lo que usa el correo antiguo y «✓ Pasada» lo cambia al nuevo. **¿Tienes cuenta en…?**: 97 servicios habituales en España para descubrir cuentas olvidadas. **Agrupar las listas** por categoría, correo, estado, método de pago o sin grupos. **Barra inferior** opcional en el móvil. Marca **Nuevo / Editado** de esta semana. **Arrastrar para ordenar** en *Ajustes → Resumen*. Categorías de cuenta nuevas: viajes y suministros |
| 2.11.0 | **¿Las usas?**: una pregunta al mes por suscripción (Sí / No); con 2 meses sin usarla, sugiere la baja con lo que ahorrarías, y la ficha enseña el historial. **Salud digital**: nota de 0 a 100 (verificación, recuperación, correos, copias, copia de la app y revisión) con las tareas que más suman. **¿Y si pierdo el móvil?**: pasos en orden y qué cuentas dependen del teléfono. **Legado digital**: campo *Si me pasa algo* en las cuentas, persona de confianza y página imprimible. **Franja «Hoy»** arriba del Resumen. **Modo discreto** (difumina importes, correos y notas; 👁 los enseña). **Tema automático** como el del móvil |
| 2.10.0 | **Usado y Cargado solo donde hacen falta**: campo *Seguimiento de uso y carga* en dispositivos (automático según el tipo, uso y carga, solo uso, solo carga o nada). Un monitor o un router ya no llevan botones ni avisos. Tipo nuevo **Monitores y periféricos** |
| 2.9.0 | **Ficha de detalle**: tocar cualquier elemento abre su ficha con cada dato en su fila y con su etiqueta, las notas enteras, botón *Copiar* (usuario, cuenta, nº de serie, modelo), lo enlazado, «Todo lo de este correo» y lo que falta por apuntar; *Editar* abre el formulario encima y la ficha se actualiza al guardar. **Tamaño del menú del Resumen** (grande, normal, pequeño) en *Ajustes → Apariencia*. **Tarjetas del Resumen plegables** con un botón ▾: plegadas dejan una línea con lo esencial y se recuerdan. **Cuenta atrás** grande en las pruebas gratis (tarjeta, lista y Próximos 30 días), en verde, ámbar o rojo. Filas con 👤 para el usuario, 🛟 para la recuperación y 📝 si hay notas |
| 2.8.0 | **Ajustes con la receta `Ajustes-plegados.md`**: cada apartado con icono de color, título y una línea que resume lo elegido («Tema claro · Turquesa · listas cómodas», «Última hace 3 días · aviso cada 2 semanas»…). **Chincheta 📌**: fija el apartado arriba y siempre abierto (varios, en el orden en que los fijes); se guarda en los ajustes y va en la copia. Al cambiar un ajuste, el apartado en el que estás no se cierra. *Copias de rescate*, cuando las hay, van arriba y sin plegar |
| 2.7.0 | **Darse de baja en un toque**: campo *Dónde darla de baja* en suscripciones, con botón *Baja* en las pruebas gratis (tarjeta y fila) y en la revisión. **Deslizar a la derecha una suscripción** la pausa o la reactiva (insignia *Pausada*). **Ficha de emergencia** imprimible (correos, cuentas importantes y cómo recuperarlas, números de serie, lo que se cobra y con qué, copias y licencias; sin contraseñas). **Revisión trimestral por sección**. Todo en castellano: «2FA» pasa a «verificación en dos pasos» (*Sin verificación*, *Llave de acceso (passkey)*); los CSV antiguos se siguen entendiendo |
| 2.6.0 | **Pruebas gratis visibles**: no suman al gasto mientras duran («+ X €/mes si te quedas»), tarjeta propia con los días que quedan, filas resaltadas («Gratis», «🎁 Quedan N días») arriba de su grupo, y botón 📅 que descarga el aviso para el calendario el día antes (o lo crea en Google Calendar). **Revisión trimestral** guiada: uno a uno, lo que lleva más de 3 meses sin tocarse (sigue igual / editar / archivar / saltar). **Tus correos**: qué cuelga de cada email y si el propio correo tiene 2FA. **Dispositivos**: dónde está, accesorios, valor estimado y tarjeta *Dispositivos parados* con lo que suma lo guardado. **Deslizar las filas** en el móvil (derecha: ✓ / Hecha hoy / Usado hoy; izquierda: archivar). **Modo compacto**. Cifra del gasto más pequeña. **Ajustes plegables**. Las tarjetas nuevas entran en el Resumen junto a sus vecinas, no al final |
| 2.5.0 | **Cuidado de dispositivos**: último uso, última carga y aviso para cargar; botones *Usado* y *Cargado* en cada fila; tarjeta en el Resumen con lo que toca cargar y lo que lleva más de 6 meses sin usarse. Fechas largas en meses («hace 10 meses») |
| 2.4.0 | Revisión completa. Arreglos: nombres como «constructor» rompían la app; importar Excel juntaba filas con el mismo nombre; «1.299» se leía como 1,30 €; cerrar el formulario perdía los cambios sin avisar; dos ventanas se pisaban los datos; más de 30 enlaces borraban enlaces ajenos; tarjetas que no volvían a salir; recarga por versión nueva a mitad de algo; fórmulas en el CSV; contraste del tema claro. Nuevo: **autobloqueo** a los 5 min con contraseña, **copias de rescate** en Ajustes, columna **Id** en el CSV, menú del Resumen en dos columnas en el móvil |
| 2.3.1 | **Guardar copia en Drive** rehecho con las reglas de Chrome Android: se comparte en el mismo toque (la copia, también la cifrada, ya está hecha), solo el archivo, siempre `.txt`; solo en pantallas táctiles, en el ordenador se descarga |
| 2.3.0 | **Contraseña** (datos y copias cifrados con AES-256). **Guardar copia en Drive** con el menú Compartir. **Duplicar**. **Selector visual de logos** con vista previa. **Resumen a tu gusto** (ordenar y ocultar tarjetas y secciones). **Botón + flotante**. **Color de acento** |
| 2.2.0 | **Buscador global** en el Resumen. Sección **Programas** con su tarjeta *Cambio de ordenador*. **Etiquetas** libres con filtro en cada lista. **Archivar**. **Importar desde Excel** (pegar celdas o CSV) con plantilla |
| 2.1.0 | Secciones **Licencias y claves** y **Copias de seguridad** (con «Hecha hoy» y tarjeta en el Resumen). **Enlaces** entre elementos de cualquier sección, con sugerencias |
| 2.0.0 | Sin barra de navegación: el Resumen es el menú y cada sección vuelve con ‹. Logos de marca en todas las listas. Pruebas gratuitas, suscripciones compartidas (tu parte) y cuentas para borrar |
| 1.1.0 | Sección **Apps** con el estado de cada una en el cambio de móvil, botón ✓ y tarjeta de progreso en el Resumen |
| 1.0.0 | Suscripciones, cuentas, dispositivos y webs |

Sigue la estructura de `../Base-app-web.md`.

## Archivos

```
index.html             Marcado: vistas, formulario y navegación
manifest.json          Metadatos PWA
sw.js                  Service worker (caché offline, prefijo vida-digital-v)
icon.svg               Icono (navegador y escritorio)
icon-180.png           iPhone
icon-192.png           Android
icon-512.png           Android
icon-maskable-512.png  Android, a sangre
css/styles.css         Estilos en 13 secciones; tokens en :root
js/utils.js            Fechas, dinero, DOM, catálogos, KINDS y LA VERSIÓN
js/logos.js            Logos de marca (Simple Icons, CC0) y cómo encontrar el de cada elemento
js/icons.js            Iconos de línea propios (SVG) para secciones, menús y botones
js/card.js             La tarjeta en imagen: qué datos ofrece y cómo se dibuja
js/store.js            localStorage: carga, saneado, migraciones y escritura
js/calc.js             Gasto, próximos cobros, caducidades, seguridad, copias y cambios de equipo
js/sheet.js            Formato Excel: columnas, plantilla y lectura de lo pegado o importado
js/show.js             Modo enseñar: qué se ve, qué se puede tocar y cómo se sale
js/select.js           Elegir varios en una lista y la ventana para cambiarlos
js/complete.js         Completar de uno en uno: la pregunta y las respuestas de un toque
js/home.js             Inventario y mosaico del Resumen, y la ventana para elegir datos
js/ui.js               El resto del DOM
js/app.js              Eventos, exportación/importación y arranque
```

Orden de carga = orden de dependencia: `utils → logos → icons → card → store → calc → sheet → home → ui → app`.

## Pantallas

**Resumen (el menú).** Arriba, el **buscador global**: busca en todas las secciones a la vez (archivados incluidos, marcados como tal) y, mientras tiene texto, sustituye al resto del Resumen por los resultados. `#trabajo` filtra por etiqueta y se combina con texto (`#trabajo google`); Esc lo vacía. Debajo, un recuadro por sección con su dato principal (gasto al mes, cuentas sin verificación, apps migradas…); tocarlo abre la sección. No hay barra de navegación: cada sección vuelve con ‹ (o con el botón atrás del móvil) y el logo de la cabecera también lleva aquí. Si hay apps apuntadas, debajo sale **Cambio de móvil**: cuántas están migradas, una barra de progreso y la lista de las que faltan (primero las instaladas a medias). Cuando están todas, aparece *Empezar otro cambio de móvil*, que las devuelve a «Pendiente». Después, el gasto al mes y al año de las suscripciones activas (más el coste anual de los dominios, prorrateado), desglosado por categoría. Debajo, lo que pasa en los próximos 30 días: cobros, pruebas gratis que acaban, renovaciones, dominios y licencias que caducan y garantías que se acaban. Después, cuántas cuentas no tienen verificación en dos pasos (empezando por las importantes) y, solo si hay algo que hacer, las copias de seguridad que tocan y las cuentas para borrar.

**Inventario, mosaico y Más detalles (2.16.0).** El **inventario** dice de cada sección lo que hay que atender (rojo o ámbar) o, si no hay nada, lo que mejor la describe («56,87 € al mes», «2 en uso, 1 guardado»); usa el orden y las secciones ocultas de *Ajustes → Resumen*. **Correos** no es una sección: sale de los emails de tus cuentas y suscripciones, y lleva a su tarjeta. El **mosaico** se elige con *Elegir datos* y se guarda al momento; tocar una ficha abre lo que enseña. Si borras o archivas algo que estaba puesto, su ficha desaparece sola. **Más detalles** guarda las tarjetas y recuerda si lo dejaste abierto; un dato que lleva a una tarjeta lo abre.

**Tarjetas nuevas del Resumen (2.6.0).** **🎁 Pruebas gratis**: cada prueba en curso con los días que quedan y lo que costará, y un botón 📅 para el calendario; también las que acabaron hace menos de una semana y siguen activas («ya cobra · ¿te diste de baja?»). **Revisión trimestral**: cuántas cosas llevan más de 3 meses sin tocarse y *Empezar la revisión*, que las enseña una a una con *Sigue igual*, *Editar*, *Archivar* y *Saltar*; ✕ la deja en pausa. **Tus correos**: cada email con cuántas cosas dependen de él, cuántas importantes y si el propio correo tiene verificación en dos pasos; tocarlo busca ese email en todo. **Dispositivos parados**: lo guardado o sin usar en 6 meses, con dónde está y su valor sumado. Todas salen solo cuando tienen algo, y se ordenan u ocultan en *Ajustes → Resumen*. La cifra del **Gasto** es más pequeña y no cuenta las pruebas en curso (las enseña aparte).

**Novedades de la 2.13.0.**
- **Cómo entras** (cuentas): *Usuario y contraseña propios*, *Con Google*, *Con Apple*, *Con Facebook*, *Con Microsoft* u *Otra cuenta*. En la fila, «Con Google» va en azul y «Sin Google» en verde; en la ficha, si no lo has dicho, sale «Cómo entras: sin indicar». En las apps cuenta el campo *Cómo se entra*. La tarjeta **Entras con Google, Apple…** lista lo que depende de cada una y dice si tu propia cuenta de Google (la que se llama Google o Gmail) tiene verificación y recuperación; la ficha de esa cuenta enseña «Si pierdes esta cuenta, caen estas N». Las listas de cuentas y apps se pueden agrupar por *Cómo entras*.
- **Bajas en curso** (suscripciones): *Pediste la baja el*, *Te han confirmado la baja* y *Último cobro esperado*. En la ficha, *He pedido la baja hoy* apunta la fecha. La tarjeta enseña cada baja con *Confirmada* y *De baja* (la pausa); si el último cobro ya pasó y sigue activa, sale en rojo «¿Te han vuelto a cobrar?» y en la franja *Hoy*.
- **Espacio en la nube**: *Espacio usado* y *Espacio total* (GB) en suscripciones y cuentas. La tarjeta pone una barra por nube (ámbar desde el 75 %, roja desde el 90 %), cuándo lo mediste, y avisa si pagas más de una nube de «Nube y almacenamiento».
- **Mapa de tus datos** (*Ajustes → Fichas y listas* o la tarjeta): para fotos, contactos, documentos, chats y contraseñas eliges dónde están y la app mira qué copias los cubren por su categoría («Tus fotos y vídeos solo están en el móvil, sin copia»). Se guarda en los ajustes.
- **De quién es**: campo en todas las secciones (vacío = tuyo; sustituye al «De quién» de Documentos, que se pasa solo). Filtro *Todo · Tuyo · Ana…* encima de la lista y agrupación *De quién es*.
- **Cambios sin copia**: el contador sube con cada cambio en los datos y vuelve a cero al exportar una copia; tocarlo la hace (Drive en el móvil, descarga en el ordenador).
- **Alto contraste** y **Barra de «completo»** en *Ajustes → Apariencia*. La barra se llena con lo apuntado de `U.KEY_FIELDS` (en cuentas: usuario, cómo entras, recuperación y verificación).
- **Antes de un viaje**: fechas de ida y vuelta y «Salgo de la UE». Documentos (DNI, pasaporte, carnet, tarjeta sanitaria, seguros) en rojo si caducan antes de volver; el pasaporte, en ámbar si caduca menos de 6 meses después. Lista para marcar con dispositivos en uso y sus accesorios, apps de *Transporte y viajes*, cuentas de *Viajes* y lo de siempre. Lo marcado se guarda hasta *Empezar otro viaje*. Si el viaje es en 2 semanas o menos, sale en la franja *Hoy*.
- **Limpieza de cuentas**: las no importantes que no has revisado ni editado en un año, una a una: *Sí, la uso* (revisada), *No: a borrar* (pasa a *Cuentas para borrar*) o *Saltar*.
- **Pulsación larga** (o clic derecho) en una fila: Editar, Duplicar, Archivar, Copiar usuario y Abrir web.
- **Ficha**: *Abrir web*, *Darse de baja* y *Copiar usuario* en botones grandes arriba.
- **Dos columnas** desde 1024 px de ancho: en una lista, la ficha se abre a la derecha sin ventana encima y la fila abierta queda marcada.
- **Iconos propios** (`js/icons.js`): secciones, barra inferior, menú del +, Ajustes, estados vacíos y el ojo del modo discreto. Las categorías siguen con emoji porque van dentro de desplegables.

**Documentos.** DNI, pasaporte, carnet de conducir, certificado digital, tarjeta sanitaria, seguros… con de quién es, cuándo caduca y se expidió, dónde está, cómo se renueva y la web para pedir cita. Sin número del documento: no hace falta. Avisa en *Próximos 30 días* desde **3 meses antes** de caducar (las citas tardan) y hasta un mes después. Sale también en la ficha de emergencia.

**Último cambio de contraseña** (cuentas). Solo la fecha. En las cuentas importantes, al pasar un año sale en la tarjeta *Seguridad* y en su fila («🔑 Contraseña cambiada hace 14 meses»). En la ficha de la cuenta, *🔑 He cambiado la contraseña hoy* la apunta en un toque.

**Cambio de correo** (en *Cuentas*, en *Tus correos* o en la ficha de una cuenta con email). Eliges el correo antiguo y escribes el nuevo: sale todo lo que usa el antiguo (usuario de cuentas, cuenta asociada de suscripciones, apps, programas y licencias) con una barra de progreso. *✓ Pasada* cambia el email en ese elemento (con Deshacer). La cuenta del propio correo antiguo va aparte: conviene conservarla unos meses. Se recuerda entre visitas hasta *Terminar este cambio*.

**¿Tienes cuenta en…?** (en *Cuentas*). 97 servicios habituales en España por categoría: correo, administración (Cl@ve, Hacienda, Seguridad Social, DGT…), bancos, compras, redes, ocio, viajes y suministros. Lo que ya tienes sale marcado; *Sí* la apunta (y ofrece completarla), *No* la quita de la lista (se puede deshacer).

**Agrupar las listas.** Encima de cada lista, *Agrupar por*: la categoría o tipo (de serie), el correo o cuenta, el estado (en prueba / activas / pausadas, migrada o no, caducados / caducan pronto…), el método de pago (suscripciones) o sin grupos, de la A a la Z. Se recuerda por sección.

**Barra inferior** (*Ajustes → Apariencia*, solo en el móvil). Resumen y cuatro accesos que eliges (cualquier sección, *Buscar* o *Ajustes*); el de la pantalla actual sale marcado.

**Nuevo / Editado.** Junto al nombre, «Nuevo» si lo apuntaste esta semana y «Editado» si lo guardaste desde el formulario esta semana (los botones rápidos como *Usado* o *Hecha hoy* no cuentan).

**Arrastrar para ordenar** (*Ajustes → Resumen*). Cada fila tiene un asa ⠿ para arrastrar con el dedo o el ratón; las flechas ↑ ↓ siguen para el teclado.

**Franja «Hoy»** (arriba del Resumen; se quita en *Ajustes → Resumen*). Hasta cuatro datos que se tocan: pruebas que acaban esta semana, copias atrasadas, lo que se cobra hasta fin de mes, la nota de salud y lo que falta por contestar en *¿Las usas?*. Cada uno lleva a su tarjeta (y la despliega si estaba plegada).

**Salud digital** (tarjeta). Una nota de 0 a 100 en un anillo de color, con seis partes: verificación en dos pasos (30 %, las importantes valen doble), cómo recuperar las importantes (10 %), tus correos (20 %: su cuenta apuntada, con verificación y recuperación), copias de seguridad al día (20 %), copia de los datos de la app en el último mes (10 %) y revisión trimestral (10 %). Solo cuentan las partes que aplican. Debajo, las tres tareas que más puntos suman; tocar una abre esa cuenta o copia, o hace la acción (guardar copia, revisar, apuntar).

**¿Las usas?** (tarjeta). Una vez al mes, *Sí* o *No* por cada suscripción activa. Las que llevan 2 meses seguidos sin usarse salen arriba con lo que ahorrarías al año y su botón *Baja*. Un *Sí* también cuenta como revisada. La ficha de la suscripción enseña los últimos 6 meses (✓ / ✗).

**¿Y si pierdo el móvil?** (*Ajustes → Fichas para imprimir*). Los pasos en orden, con casillas para ir marcando en el momento (no se guardan): localizar o borrar el móvil, bloquear la SIM y pedir el duplicado, recuperar los correos, avisar al banco, entrar con los códigos de respaldo, cerrar sesiones y denunciar con el IMEI. Debajo, las cuentas que dependen del teléfono: verificación por SMS, por app autenticadora y recuperación por el móvil, y las que no tienen apuntado cómo recuperarlas.

**Legado digital** (*Ajustes → Fichas para imprimir*). Cada cuenta tiene *Si me pasa algo* (cerrarla, descargar y cerrar, conservarla, pasarla a alguien) e instrucciones. La página junta la persona de confianza y su mensaje, las cuentas con lo decidido, lo que se cobra (para darlo de baja), dominios, dónde están las fotos y las copias, los dispositivos y lo que falta por decidir. Se imprime como la ficha de emergencia.

**Vida de cada dispositivo**. Con la fecha de compra, la fila y la ficha enseñan los años que tiene sobre los que debería durar: verde, ámbar desde el 80 % y rojo al pasarse. Sin *Duración prevista*, usa la habitual de su tipo (`U.DEVICE_LIFE`, orientativa).

**Completar**. Se entra desde *Completar (n)* en cada lista, la ficha, la tarjeta *Datos por apuntar* o el mosaico. *Saltar* la deja para luego; *No hace falta* no la vuelve a preguntar.

**Elegir varios**. El botón está encima de cada lista (o mantén pulsada una fila). *Todos* marca lo que se ve con el filtro puesto.

**Modo enseñar** (*Ajustes → Apariencia*). Para dejarle la app a alguien. Se sale con la contraseña de la app o, si no tiene, manteniendo pulsado el botón: sin contraseña evita despistes, no a quien quiera salir.

**Modo discreto** (*Ajustes → Apariencia*). Difumina importes, correos, notas y detalles; los nombres de los servicios se siguen viendo. El 👁 de la cabecera lo enseña todo hasta volver a pulsarlo o salir de la app.

**Tema automático** (*Ajustes → Apariencia → Tema*). Claro u oscuro según el móvil, y cambia solo cuando el móvil cambia.

**Ficha de detalle** (tocar cualquier elemento, en las listas, el Resumen o el buscador). Arriba, el estado (importe, insignia o la cuenta atrás de la prueba gratis); debajo, cada dato con su etiqueta en su propia fila, *Copiar* junto al usuario, la cuenta, el modelo y el nº de serie, las notas enteras, lo enlazado (tocar abre su ficha), las etiquetas, un botón con todo lo que depende de su email y «Sin apuntar: …» con lo que conviene rellenar. *Editar* abre el formulario encima.

**Tarjetas plegables.** Cada tarjeta del Resumen tiene un botón ▾ pequeño junto al título. Plegada se queda en una fila con lo esencial («22,98 € al mes», «Disney+: acaba mañana · +2», «4 avisos · Disney+ mañana»). Se recuerda cuáles plegaste.

**Menú del Resumen** (Ajustes → Apariencia). *Inventario* (de serie) o recuadros en tres tamaños. *Grande*: una columna, iconos y letra mayores. *Normal*: dos columnas en el móvil. *Pequeño*: cuatro por fila, solo icono y nombre.

**Deslizar** (en el móvil). En cualquier lista, deslizar una fila a la izquierda la archiva (o desarchiva), con *Deshacer*; a la derecha hace su acción rápida: pausar o reactivar en Suscripciones, ✓ migrada en Apps y Programas, *Hecha hoy* en Copias, *Usado hoy* en Dispositivos. Detrás de la fila se ve qué va a pasar.

**Ficha de emergencia** (Ajustes → Ficha de emergencia, o desde la tarjeta *Tus correos*). Una página para imprimir o guardar en PDF con lo que necesitas si pierdes el móvil: tus correos (verificación, cómo recuperarlos y cuánto depende de cada uno), las cuentas importantes y cómo recuperarlas, los dispositivos con su número de serie y dónde están, lo que se cobra (importe, con qué se paga y dónde darlo de baja), dónde están las copias y dónde encontrar cada clave de licencia. Sin contraseñas. Lo archivado no sale. En el móvil cada fila se apila con sus etiquetas; al imprimir salen tablas en blanco y negro, sin cabecera ni botones.

**Revisión por sección.** Si lo pendiente de revisar es de varias secciones, la tarjeta *Revisión trimestral* tiene un botón por sección («💳 Suscripciones 3») para hacerla a ratos.

**Modo compacto** (Ajustes → Apariencia → Listas). Filas, logos y tarjetas más bajos, una sola línea de detalle y sin etiquetas en las filas: caben más en la pantalla.

**Suscripciones.** Servicio, categoría, precio, periodicidad, próximo cobro, fin de la prueba gratis, con quién se comparte y tu parte, cuenta asociada, método de pago, si está activa, web, logo y notas. Las pausadas (sin *Activa*, insignia *Pausada*) no suman al gasto y van al final de su grupo. Las que están **en prueba gratis** van arriba, resaltadas en ámbar, con una **cuenta atrás** grande a la derecha (el número de días; «HOY» el último; verde con margen, ámbar la última semana, rojo los dos últimos días), «Gratis hasta el jue 20 nov», lo que costarán después y los botones *Baja* y *Aviso*; no suman al gasto hasta que acaba la prueba. También salen en «Próximos 30 días».

**Cuentas.** Servicio, categoría, usuario o email, tipo de verificación en dos pasos (sin verificación, llave de acceso, llave física, app autenticadora, SMS o código por email), cómo recuperarla, si es importante, estado (la uso / quiero borrarla / ya la he borrado), web, logo y notas. Sin contraseñas (ver Decisiones). Las marcadas «Quiero borrarla» salen en la tarjeta *Cuentas para borrar* del Resumen; las borradas no cuentan en Seguridad.

**Apps.** Las aplicaciones del móvil: nombre, categoría, estado en el cambio de móvil (pendiente, instalada, migrada, no la paso), cómo se entra (teléfono, email, Google, Apple…), cuenta o usuario, qué hay que pasar a mano (chats, autenticador, partidas…) y notas. El círculo ✓ de cada fila la marca como migrada sin abrir el formulario.

**Programas.** Lo instalado en el ordenador: nombre, categoría, estado en el cambio de ordenador (pendiente, instalado, migrado, no lo paso), de dónde se instala, cuenta, qué hay que pasar (ajustes, extensiones, partidas, activar la licencia…), web de descarga y notas. Funciona igual que Apps: ✓ en cada fila y la tarjeta **Cambio de ordenador** en el Resumen con *Empezar otro cambio de ordenador*. Las licencias se enlazan al programa para tenerlas a mano al reinstalar.

**Dispositivos (Equipos).** Nombre, tipo, marca y modelo, número de serie, fecha de compra, fin de garantía, precio, estado, **dónde está**, **accesorios**, **valor estimado** (lo que sacarías vendiéndolo; sale a la derecha de la fila), **último uso**, **última carga**, **aviso para cargarlo** (sin aviso, cada mes, cada 3 o 6 meses) y notas. Cada fila tiene dos botones, **✋ Usado** y **🔋 Cargado**, que apuntan la fecha de hoy con *Deshacer* (no salen en lo vendido o roto). La insignia dice *Toca cargar* o *Cargar en N días* si tiene aviso, *Sin usar* si lleva más de 6 meses sin usarse, y si no, el estado. La tarjeta **Cuidado de dispositivos** del Resumen sale cuando hay algo de eso.

**Licencias y claves.** Programa o juego, categoría, dónde está la clave (nunca la clave en sí), cuenta asociada, dónde se compró, fecha de compra, caducidad (vacía = para siempre), precio y notas. Las que caducan salen en «Próximos 30 días».

**Copias de seguridad.** Qué se copia, categoría, dónde se guarda, si la haces tú o es automática (y solo hay que comprobarla), cada cuánto y la última vez. Cada fila tiene un botón **✓ Hoy** que apunta la copia como hecha (o comprobada) hoy, con *Deshacer*. Estados: *Sin hacer*, *Atrasada*, *Toca en N d* (menos de una semana) y *Al día*. Las que no están al día salen en la tarjeta *Copias de seguridad* del Resumen.

**Dominios y webs.** Nombre, tipo (dominio, web, app publicada, repositorio), dirección, proveedor, caducidad, coste anual, si se renueva sola y notas.

**Etiquetas.** Todos los formularios tienen *Etiquetas* («trabajo, familia, compartido…», separadas por comas), con las ya usadas debajo para añadirlas de un toque. En cada lista sale una fila de etiquetas con cuántos elementos tiene cada una: tocar una filtra la lista; tocarla otra vez quita el filtro. Las filas enseñan sus etiquetas.

**Archivar.** El formulario tiene *Archivar* (y *Desarchivar*), con Deshacer. Lo archivado se conserva pero deja de contar: no suma al gasto, no avisa en Próximos, Seguridad ni Copias, y no cuenta en los cambios de equipo. Va al final de su lista, plegado en *Archivados (N)*.

**Importar desde Excel** (en Ajustes y en la bienvenida). Se pegan celdas copiadas de Excel (cabecera incluida) o se elige un CSV. El formato es el mismo de *Exportar a Excel*: una columna `tipo` con la sección (suscripción, cuenta, app, programa, dispositivo, licencia, copia o web; singular o plural) y una columna por campo, con el nombre de la etiqueta del formulario. Solo es obligatoria la del nombre («Servicio» o «Nombre»). Se entienden fechas `18/12/2026`, `18-12-26` o `2026-12-18`, importes `13,99` o `1.234,56 €`, casillas `sí`/`x`, y los desplegables por su texto («Cada mes», «App autenticadora»), sin importar tildes ni mayúsculas. Antes de importar dice cuántas filas entran, cuáles se saltan y por qué, y qué columnas no reconoce. Si ya existe algo con el mismo nombre en la misma sección, se completa con la fila (las celdas vacías no borran nada) en vez de duplicarlo. Sin columna `tipo`, se elige la sección en el desplegable. El enlace *plantilla* descarga un CSV con la cabecera y un ejemplo por sección.

**Contraseña** (Ajustes → Contraseña). *Poner contraseña* (mínimo 8 caracteres, dos veces) cifra los datos guardados y, desde entonces, la app arranca en una pantalla de candado que la pide. *Cambiar* y *Quitar* piden la actual. Las copias que se descargan o comparten también salen cifradas; al importarlas se pide la contraseña que tenía la app al exportarlas. *He olvidado la contraseña* (en el candado) empieza de cero y guarda el sobre cifrado aparte por si la recuerdas. El CSV de *Exportar a Excel* no va cifrado.

**Guardar copia en Drive** (solo en el móvil y otras pantallas táctiles). Abre el menú *Compartir* del sistema con la copia como `vida-digital-AAAA-MM-DD.txt`: Drive, OneDrive, un correo o un chat contigo mismo. Cerrar el menú no es un error y no avisa; cualquier otro fallo descarga la copia como `.json`. En el ordenador el botón no sale: el menú de compartir de Windows no ofrece Drive, así que *Descargar copia* pasa a ser el principal. El aviso de copia pendiente usa la misma lógica. *Importar copia* acepta `.json` y `.txt`.

**Duplicar** (en el formulario). Abre un elemento nuevo con todo lo del original, enlaces y etiquetas incluidos, y «(copia)» en el nombre. No se guarda hasta pulsar Guardar.

**Selector de logos.** Junto al campo *Logo* hay una vista previa del logo que saldrá (cambia mientras escribes el nombre, la web…) y el botón *Elegir*, que abre una cuadrícula con buscador de todas las marcas. *Automático* vuelve a dejar que la app lo adivine.

**Resumen a tu gusto** (Ajustes → Resumen). Dos listas, *Secciones del menú* y *Tarjetas*, con ↑ ↓ para ordenar y una casilla para mostrar u ocultar. Una sección oculta sigue existiendo y sale en el buscador. Las tarjetas que dependen de los datos (cambios de equipo, copias, cuentas para borrar) solo aparecen cuando tienen algo, aunque estén marcadas.

**Botón + flotante** (abajo a la derecha). En una sección añade a esa sección; en el Resumen abre un menú para elegir dónde. En Ajustes no sale. En el móvil sustituye al *+ Añadir* de la cabecera.

**Color de acento** (Ajustes → Apariencia). Ocho colores, cada uno ajustado para el tema oscuro y el claro.

**Ajustes** (receta `Plantillas\Ajustes-plegados.md`). Cada apartado es una fila con icono, título y una línea que resume lo elegido, calculada en cada pintado con los valores de ahora (tema y color, cuántas secciones y tarjetas ves, si hay contraseña, cuándo fue la última copia, la versión…). Tocarla abre o cierra el apartado. La **📌** lo fija: sube arriba del todo, con borde de color, y se queda siempre abierto; si fijas varios, van en el orden en que los fijaste; tocarla otra vez lo devuelve plegado a su sitio. Los fijados se guardan en `settings.pinnedFolds` (van en la copia). Al guardar un ajuste no se cierra el apartado en el que estás; al volver a entrar en la app todo empieza plegado salvo lo fijado. Tema, color y modo compacto, Resumen, contraseña, recordatorio de copia, guardar en Drive, descargar e importar copia, exportar CSV, importar desde Excel, botón *Instalar*, línea de versión y espacio (`Version-y-espacio.md`) y borrar todo.

Cada elemento lleva el logo de su marca: se busca por el campo *Logo* si lo rellenas, luego por el nombre, la web y cada palabra del nombre o del modelo («Pixel 8» → Google). Si la app no conoce la marca, salen las iniciales sobre un color fijo para ese nombre.

**Enlaces.** Todos los formularios tienen *Enlazado con*: un desplegable para enlazar el elemento con otros de cualquier sección (la suscripción de Netflix con su cuenta y su app; Office con el portátil donde está activado). Arriba salen como *Sugeridos* los que tienen el mismo logo o el mismo nombre. Los enlazados se ven como pastillas con su logo; tocar una abre ese elemento (si hay cambios sin guardar, pregunta antes) y ✕ quita el enlace. En las listas, cada fila acaba con «🔗 Gmail, Netflix +2».

Cada lista se agrupa por categoría en el orden del catálogo, y a partir de 6 elementos aparece un buscador (sin tildes ni mayúsculas). El enlace ↗ de cada fila abre la web del elemento.

## Instalación

- **Ordenador:** doble clic en `index.html`. Funciona con `file://`, aunque sin caché offline ni instalación. Si quieres un acceso directo como el de *Mis cuentas*: `msedge.exe --app="file:///…/VidaDigital/index.html"`.
- **GitHub Pages, la primera vez:** repositorio público, *Add file → Upload files*, entra **dentro** de la carpeta `VidaDigital`, selecciona todo y arrástralo. *Settings → Pages*: rama `main`, carpeta `/ (root)`.
- **Móvil:** abre la dirección en Chrome y pulsa *Ajustes → Instalar la app* (el menú ⋮ de Chrome dirá que ya está instalada por culpa de Hábitos; ver `PWA-Android-ya-instalada.md`).

> ⚠️ **No subas nunca a GitHub un `vida-digital-*.json` o `.csv`**: el repositorio es público y llevan tus cuentas. El `.gitignore` los excluye, pero la subida desde la web de GitHub no lo mira: asegúrate de no arrastrarlos.

**Cada versión nueva:** sube la versión en los tres sitios, sube **todos** los archivos juntos en un solo commit y titúlalo `vX.Y.Z`.

## La versión, en tres sitios

| Dónde | Qué |
|---|---|
| `js/utils.js` | `VERSION = '2.16.0'` y `BUILD_DATE` — la fuente de verdad |
| `sw.js` | `CACHE = 'vida-digital-v2.16.0'` |
| `index.html` | `<html data-build="2.16.0">` |

Si no coinciden, la app avisa al arrancar de que el navegador ha mezclado versiones.

## Personalización

- **Colores:** variables de `:root` en `css/styles.css`; el tema claro solo las redefine en `:root[data-theme="light"]`.
- **Catálogos** (categorías, tipos, periodicidades, verificación en dos pasos, estados): arrays en `js/utils.js`. El formulario y el saneado leen los mismos.
- **Ventana de "próximos"**: el `30` de `C.upcoming(state, today, 30)` en `ui.js`.
- **Punto de corte** móvil/escritorio: `900px` en la sección 13 del CSS.

## Estructura de datos

Clave `vidaDigital.v1` (copia de rescate en `vidaDigital.corrupt-backup`).

```jsonc
{
  "version": 1,                       // esquema de datos
  "settings": {
    "theme": "dark",                  // dark | light
    "backupDays": 14,                 // 0 | 7 | 14 | 30 (0 = no recordar)
    "lastExport": "2026-10-28"        // o null
  },
  "subs": [{
    "id": "subs_k3j2h1a", "createdAt": "2026-10-28", "updatedAt": "2026-10-28",
    "name": "Netflix", "category": "streaming",
    "price": 13.99,                   // null = sin precio (≠ 0 €)
    "period": "mensual",              // mensual | anual | trimestral | semestral | semanal
    "nextDate": "2026-11-12",         // puede quedar en el pasado: calc.js calcula el siguiente
    "trialEnd": null,                 // fin de la prueba gratis
    "sharedWith": "Ana, Luis",
    "myPrice": 6,                     // tu parte; null = pagas todo, 0 = te la pagan
    "account": "yo@gmail.com", "payment": "Tarjeta",
    "active": true, "url": "netflix.com",
    "logo": "",                       // vacío = automático; si no, el nombre de la marca
    "notes": ""
  }],
  "accounts": [{ "…": "…", "user": "", "twofa": "no", "recovery": "", "important": false,
                 "status": "uso",     // uso | borrar | borrada
                 "url": "", "logo": "", "notes": "" }],
  "apps":     [{ "…": "…", "migration": "pendiente",   // pendiente | instalada | lista | no
                 "login": "nose", "account": "", "transfer": "", "notes": "" }],
  "licenses": [{ "…": "…", "keyWhere": "Correo de compra", "account": "", "seller": "",
                 "purchaseDate": null, "expires": null, "price": null }],   // expires null = para siempre
  "copies":   [{ "…": "…", "where": "Google Fotos", "method": "auto",   // manual | auto
                 "frequency": "mensual", "lastDate": "2026-11-10" }],
  "programs": [{ "…": "…", "migration": "pendiente", "source": "Web oficial", "account": "",
                 "transfer": "", "url": "" }],
  // Todos los elementos llevan además "links": ["accounts:accounts_x1y2z3a", …],
  // "tags": ["trabajo", "familia"] y "archived": false
}
// settings además: "accent": "teal", "homeCards" y "homeSections": { "order": [ids], "hidden": [ids] }

// Con contraseña, lo guardado (y las copias) es un sobre en vez de lo de arriba:
{ "app": "vida-digital", "enc": 1, "iter": 600000,
  "salt": "…base64…", "iv": "…base64…", "data": "…base64: el JSON de arriba cifrado…"
  "devices":  [{ "…": "…", "model": "", "serial": "", "purchaseDate": null, "warrantyUntil": null, "lifeYears": null,
                 "price": null, "status": "uso", "notes": "" }],
  "webs":     [{ "…": "…", "url": "", "provider": "", "expires": null, "price": null, "autoRenew": false, "notes": "" }]
}
```

Las fechas son siempre `"YYYY-MM-DD"` en hora local.

## Saneado y migraciones

Todo lo que se carga o se importa pasa por `cleanState()` en `store.js`, que recorre los campos de `utils.KINDS`: los que faltan toman su valor por defecto, los que no encajan se corrigen y los desconocidos se descartan. Un elemento sin nombre o con un `id` repetido se descarta. El estado inicial también sale de `cleanState({})`.

| Esquema | Función | Qué hace |
|---|---|---|
| 1 | — | Esquema inicial. Ni la lista `apps` (1.1.0) ni los campos `trialEnd`, `sharedWith`, `myPrice`, `status` de cuentas y `logo` (2.0.0) ni las listas `licenses` y `copies` y el campo `links` (2.1.0) ni la lista `programs` y los campos `tags` y `archived` (2.2.0) ni `reviewedAt`, `location`, `accessories`, `value` de dispositivos y el ajuste `density` (2.6.0) necesitaron migración: el saneado les da su valor por defecto en los datos antiguos. |

## Cómo extender

- **Un campo nuevo:** una línea en `fields` del tipo en `utils.KINDS`. El formulario, el saneado y el CSV lo recogen solos. Si debe verse en la lista, añádelo a `describe()` en `ui.js`. No necesita migración.
- **Una categoría nueva:** una línea en su catálogo de `utils.js`.
- **Un logo nuevo:** en `js/logos.js`, copia de simpleicons.org su slug, título, color y trazado a `ICONS`; si no está allí, añádelo a `TEXT` con unas siglas y su color. Otros nombres para la misma marca van en `ALIASES`.
- **Un tipo nuevo de elemento:** una entrada en `utils.KINDS`, su `<section class="view" id="view-x">` en `index.html` con los ids `xList`, `xEmpty`, `xSearch`, `xCount` y `xAdd`, su botón en la navegación, `VIEWS` en `ui.js`, su rama en `describe()` y `countLine()`, y, si lleva fechas o dinero, en `calc.js`.
- **Transformar datos existentes:** sube `VERSION` del esquema en `store.js` y añade la migración en `migrate()`.

## Decisiones que conviene conocer

- **No hay campos de contraseñas, PIN ni números de tarjeta.** Sin contraseña, `localStorage` no va cifrado: cualquier extensión del navegador o quien abra el ordenador podría leerlo. Con contraseña sí va cifrado, pero sigue sin ser un gestor de contraseñas (no rellena, no genera, no se sincroniza): aquí se apunta *dónde* tienes cuenta y *cómo* se recupera.
- **Cómo se cifra** (`store.js`). La clave sale de la contraseña con PBKDF2-SHA-256, 600 000 vueltas (lo que recomienda OWASP) y una sal aleatoria de 16 bytes; se cifra con AES-GCM de 256 bits y un IV nuevo en cada guardado. GCM detecta cualquier cambio: una contraseña mala o un archivo manipulado dan error, nunca datos a medias. La contraseña no se guarda; en memoria solo vive la clave derivada, no extraíble. Todo con la Web Crypto del navegador, sin librerías. Derivar la clave tarda medio segundo o un segundo: es a propósito, para que probar contraseñas a ciegas sea lento.
- **Con cifrado, guardar es asíncrono.** Las escrituras se encadenan para que una vieja no pise a una nueva, y además de en `pagehide` se guarda al pasar a segundo plano (`visibilitychange`), que en el móvil llega antes y da tiempo a cifrar.
- **Olvidar la contraseña = perder los datos.** Es la condición de que el cifrado sirva para algo. *He olvidado la contraseña* no descifra nada: empieza de cero y guarda el sobre cifrado en `vidaDigital.corrupt-backup` por si la recuerdas.
- **Compartir y no solo descargar.** En el móvil, una descarga se queda en *Descargas* y se pierde con el móvil. El menú Compartir (Web Share API) la lleva directamente a Drive. Las reglas, o no funciona (`app.js`, `shareBackup`):
  - **En el mismo toque, sin esperas.** Si antes hay una promesa, Chrome lo bloquea con `NotAllowedError`. Por eso la copia sale de `store.exportNow()`, que es síncrono: sin contraseña se genera al momento, y con contraseña es el último sobre cifrado que se escribió al guardar. Si el último cambio aún no se ha cifrado (medio segundo), avisa «vuelve a pulsar» en vez de mandar una copia vieja.
  - **Solo el archivo**, sin `title` ni `text`: con texto, Drive se queda con el texto y tira el archivo.
  - **Siempre `.txt`.** Chrome en Android no deja compartir `.json`: `canShare` dice que sí y `share` falla después.
  - **Solo en pantallas táctiles** (`pointer: coarse`); en el ordenador, descarga.
  - **`AbortError` = cerraste el menú**, no un fallo; cualquier otro error descarga el `.json`.
- **El acento va en el `style` de `<html>`**, no en el CSS: manda sobre los tokens de los dos temas sin repetir cada color en la hoja de estilos.
- **Claves heredadas.** Los catálogos (logos, alias, cabeceras de Excel) son objetos literales: `ICONS['constructor']` devuelve la función `Object`. Toda búsqueda por texto del usuario pasa por `U.own()` (hasOwnProperty), y los mapas que se rellenan con datos se crean con `Object.create(null)`. Antes, una suscripción llamada «Constructor de webs» dejaba la app sin arrancar.
- **Importes españoles** (`U.parseMoney`, lo usan el formulario y Excel): con coma, la coma es el decimal y los puntos son miles (`1.234,56`); sin coma, un punto seguido de grupos de tres cifras es de miles (`1.299` = 1299), y si no, decimal (`13.99`).
- **Importar Excel empareja con cuidado** (`store.importItems`). Por la columna *Id* si la trae (el CSV exportado la lleva); si no, por nombre, y si hay varios con ese nombre, por usuario o cuenta. Nunca con algo creado en la misma importación ni con lo ya emparejado: dos filas «Gmail» son dos cuentas.
- **Al guardar, solo se borran del otro lado los enlaces que quitaste** en el formulario (comparando con los de antes). Antes se limpiaba todo lo que no venía en la lista, y el tope de 30 enlaces hacía que editar una cuenta con 35 la desenlazara de 5.
- **Otra ventana** (`store.js`, evento `storage`). Si la app instalada y una pestaña de Chrome están abiertas y una guarda, la otra deja de escribir (lo suyo es viejo y pisaría lo nuevo) y se recarga en cuanto no tengas nada a medias.
- **Nunca se recarga a mitad de algo.** Una versión nueva, otra ventana o el autobloqueo esperan si hay un formulario, un diálogo o la contraseña a medio escribir: avisan con *Recargar*. Antes de recargar, `store.flush()` espera a que lo cifrado esté escrito.
- **Autobloqueo.** Con contraseña, tras 5 minutos en segundo plano la app recarga y vuelve a pedirla (`AUTOLOCK_MIN` en `app.js`): en Android una app puede seguir viva días.
- **Cerrar con cambios pregunta.** Cancelar, ✕, el fondo, Esc y el gesto atrás de Android (`cancel` del `<dialog>`) piden confirmación si el formulario se ha tocado.
- **Copias de rescate** (`vidaDigital.rescue`, hasta 3). Lo que no se pudo abrir y no se debe perder: el sobre cifrado de *He olvidado la contraseña* y unos datos dañados al cargar. Se descargan o borran en *Ajustes → Copias de rescate*. Si no hay sitio para guardar el sobre, *He olvidado* no borra nada. *Borrar todos los datos* las borra también.
- **Datos de una versión más nueva** (esquema mayor que el de la app, p. ej. una copia en caché vieja): se enseñan pero no se guarda nada, para no tirar lo que esta versión no conoce. Importar una copia así se rechaza.
- **No todo se usa ni se carga** (`calc.deviceTrack`). Un monitor, la TV o el router están siempre enchufados: los botones *Usado* y *Cargado* y los avisos de carga y de «sin usar» solo salen en lo que se sigue. *Automático* decide por el tipo (`U.DEVICE_TRACK_AUTO`: móviles, portátiles, tablets, relojes y audio, uso y carga; consolas, solo uso; el resto, nada) y suma la carga si le pones *Avisar para cargarlo*. Si un tipo no encaja (una consola portátil, una batería externa en «Otros»), se elige a mano en el dispositivo.
- **Cargar lo guardado.** Una batería de litio que se queda a cero meses en un cajón se estropea; cargarla cada pocos meses lo evita. Por eso el aviso de carga es por dispositivo y viene apagado: un móvil que usas a diario no lo necesita. «Sin usar» son 6 meses (`IDLE_DAYS` en `calc.js`): lo bastante para preguntarse si guardarlo, venderlo o archivarlo.
- **Una prueba gratis no es gasto todavía.** Una suscripción activa con *Fin de la prueba* de hoy en adelante está en prueba (`calc.inTrial`): no suma al gasto ni a su sección, y su «próximo cobro» es el fin de la prueba. Se enseña aparte lo que costaría. El día que acaba, ya cuenta; si sigue activa una semana después, la tarjeta pregunta «¿te diste de baja?».
- **El aviso de la prueba es un `.ics`**, no una notificación: una web no puede avisar con la app cerrada, el calendario sí. Evento de día completo el día antes, con alarma a las 9:00 (`TRIGGER:PT9H`). Las líneas se parten a 75 bytes, como pide el estándar. El toast ofrece además *Google Calendar*, porque la app de Google Calendar en Android no abre `.ics`; ese botón sí manda el nombre de la suscripción a Google (solo si lo pulsas).
- **Revisión trimestral** (`calc.reviewQueue`, `REVIEW_DAYS` 91). Cuenta la última vez que se tocó algo: creado, editado o «Sigue igual» (`reviewedAt`, que no cambia `updatedAt`). La cola se calcula al empezar y cada paso salta lo que ya no hace falta (lo editaste o archivaste mientras). Las cuentas borradas y los equipos vendidos no se revisan.
- **Tus correos** (`calc.emails`) buscan un email en el *Usuario* de las cuentas y en la *Cuenta asociada* de suscripciones, apps, programas y licencias, sin distinguir mayúsculas y aunque lleve texto alrededor. La cuenta «del propio correo» es la de categoría *Correo* o la que se llama como el dominio (Gmail para @gmail.com).
- **Deslizar** (`ui.initSwipe`) solo con el dedo (`pointerType` no `mouse`), con `touch-action: pan-y` para que el desplazamiento vertical siga siendo del navegador. Hay que pasar 80 px; hacia un lado sin acción la fila apenas se mueve. El clic que el navegador manda al soltar se descarta. Archivar deslizando tiene *Deshacer*, como siempre.
- **Documentos sin número** por lo mismo que no hay contraseñas: para saber cuándo caduca un DNI no hace falta su número, y así no está en el navegador.
- **«Editado» va aparte de «cambiado»** (`item.editedAt` solo lo pone el formulario): los botones rápidos cambian `updatedAt` a diario y llenarían la lista de marcas.
- **El cambio de correo reescribe el texto**, no solo el email: sustituye el correo antiguo por el nuevo dentro del campo (sin distinguir mayúsculas), así «yo@gmail.com (personal)» queda «nuevo@… (personal)».
- **Agrupar no toca los datos**: `settings.groupBy` solo dice cómo pintar cada lista; dentro de cada grupo se ordena como siempre (pruebas arriba, lo inactivo al final).
- **¿Las usas? se guarda en cada suscripción** (`item.usage`, `{ 'AAAA-MM': 'si' | 'no' }`, los 12 últimos meses), como `reviewedAt`: no es un campo del formulario y no cambia «cambiado el». La racha de meses sin usar cuenta desde este mes o, si aún no se ha contestado, desde el anterior (`calc.unusedStreak`).
- **La nota de salud es una media con pesos**, no una lista de logros: así una app con 3 cuentas y otra con 60 se comparan igual. Los puntos de cada tarea son lo que subiría la nota al hacerla (`calc.health`).
- **«Si pierdo el móvil» no guarda nada**: las casillas son para el momento, y la página se calcula siempre de lo apuntado (`calc.phoneRisk`). Cuenta como «depende del móvil» la verificación por SMS o app y la recuperación que menciona móvil, teléfono, SMS o número.
- **Modo discreto con CSS**: el atributo `data-discreet` de `<html>` difumina una lista de clases (sección 11n de la hoja); `data-reveal` lo quita. Al ocultar la app (`visibilitychange`) se vuelve a difuminar.
- **Tema automático** (`theme: 'auto'`): `ui.resolveTheme` mira `prefers-color-scheme` al pintar, y app.js escucha su cambio para repintar.
- **Tocar abre la ficha, no el formulario.** Leer es lo más habitual y el formulario corta las notas y obliga a ir campo a campo; editar queda a un toque (*Editar*). La ficha sale de los mismos campos que el formulario (`U.KINDS`), así que un campo nuevo aparece solo. Desde la revisión trimestral, *Editar* sigue abriendo el formulario directamente.
- **Copiar necesita un toque de verdad.** El portapapeles solo deja escribir dentro del gesto del usuario; si la API falla (http, navegador viejo) se prueba con `execCommand('copy')` y, si tampoco, avisa de que se mantenga pulsado el texto.
- **El modo enseñar va por capas** (`js/show.js`): `store.js` no escribe (`guarded`), `describe()` y la ficha solo sacan una lista corta de datos, un `MutationObserver` tapa cualquier correo o importe antes de que se pinte y solo responden los botones de mirar. Un campo nuevo no sale hasta añadirlo a `FIELDS`. No cifra: los datos siguen en `localStorage`.
- **Cambiar varios es un solo guardado** (`store.updateMany`), y Deshacer devuelve solo los campos cambiados.
- **«No hace falta» se guarda en `settings.completeSkip`** (`tipo:id:campo`) y ese dato deja de contar en la barra de «completo». Contestar «Sin verificación» también va ahí: es una respuesta, aunque el valor no cambie.
- **El mosaico guarda claves, no datos** (`settings.mosaic`: `stat:month`, `item:devices:abc`, `mail:yo@correo.es`; `null` = el de serie). Lo que ya no existe no se pinta, pero su clave no se quita hasta que cambias el mosaico: así *Deshacer* un borrado devuelve también la ficha. Un dato calculado nuevo se añade en `U.MOSAIC_STATS` y en `statTile` (home.js); una sección nueva necesita su línea en `INVENTORY` (calc.js).
- **Tarjetas plegadas** (`settings.foldedCards`): la línea corta de cada una sale de `renderHome` (`cardPeek`), con los mismos datos que la tarjeta abierta. Plegar no es ocultar: lo oculto en *Ajustes → Resumen* no sale; lo plegado sale en una fila.
- **Ajustes plegados sin repintar el HTML.** Los apartados son `<details data-fold>` fijos en `index.html`; `ui.buildFolds()` les pone la cabecera una vez desde `U.SETTINGS_FOLDS` y `renderFolds()` solo cambia textos, la clase `is-pinned` y el orden (mueve los nodos solo si el orden cambia, para no quitar el foco). Por eso lo abierto sigue abierto sin tener que apuntarlo. Un fijado sigue siendo un `<details>` abierto al que se le cancela el clic de la cabecera (la receta usa una `<section>`): así no hay que mover el contenido de sitio. La 📌 está dentro del `<summary>` y su clic hace `preventDefault()` para no plegar a la vez.
- **Nombres antiguos de las opciones** (`alt` en los catálogos de `utils.js`, p. ej. «Sin 2FA» → «Sin verificación»). Los datos guardan el id, así que cambiar el nombre visible no toca nada; `alt` es solo para que un CSV exportado antes siga importándose bien.
- **La ficha de emergencia se imprime con `window.print()`** y una hoja `@media print` que quita cabecera, botones y avisos y pasa a blanco y negro. No se genera ningún archivo: el PDF lo hace el diálogo de imprimir del sistema, así que nada sale de la app.
- **CSV sin fórmulas.** Una celda que empieza por `= + - @` sale con un apóstrofo delante, para que Excel no la ejecute; al importar se quita.
- **La app empieza vacía y tus datos no van en el código.** El repositorio de GitHub Pages es público; meter tus cuentas como datos de partida las publicaría. Se cargan importando un JSON que no se sube.
- **El próximo cobro no se reescribe.** Se guarda la fecha que pusiste y `calc.nextCharge()` le suma periodos enteros hasta hoy, siempre desde la fecha original: un cobro el día 31 pasa por el 28 de febrero y vuelve al 31 en marzo.
- **Un dominio caducado que no se renueva solo se sigue enseñando** (hasta 60 días) en el resumen: es justo lo que hay que ver.
- **Precio vacío ≠ 0 €.** Vacío es "no lo sé"; 0 es gratis. Lo mismo con *Tu parte*: vacía es "pago todo", 0 es "me la pagan".
- **El gasto cuenta lo que pagas tú.** En una suscripción compartida suma tu parte, no el precio entero; el cobro de «Próximos 30 días» enseña los dos.
- **Sin barra de navegación.** Con seis secciones no cabían bien en el móvil, y el Resumen ya enseña lo importante de cada una: es mejor menú que una fila de iconos.
- **Logos incluidos y no descargados.** Van dentro de `logos.js` (unos 200 KB), así funcionan sin conexión y la app no avisa a ningún servicio de qué cuentas tienes. Los trazados son de Simple Icons (CC0); las marcas que no tiene llevan siglas. El repositorio es público, pero un logo de marca no revela nada tuyo.
- **Las apps van aparte de las cuentas.** Una cuenta es dónde estás registrado; una app es lo que hay que reinstalar y volver a configurar en el móvil nuevo. Instagram puede estar en las dos, y no pasa nada.
- **«Instalada» no es «migrada».** Lo que se olvida al cambiar de móvil no es instalar, sino entrar y pasar los datos: por eso hay un paso intermedio y el campo *Qué hay que pasar*.
- **Las de «No la paso» no cuentan en el progreso**: si no, el 100 % sería imposible.
- **Los enlaces se guardan en un lado y se ven desde los dos.** `store.getLinked()` junta lo que apunta un elemento y lo que le apunta a él; así no hay dos copias que mantener al día. Al guardar un formulario, lo que quitaste se borra también del otro lado. Los enlaces a elementos borrados se ignoran al leer y se limpian al volver a cargar (así *Deshacer* un borrado los recupera).
- **De las licencias se apunta dónde está la clave, no la clave.** Por el mismo motivo que no hay contraseñas.
- **Una copia automática también se revisa.** Si el móvil dejó de subir fotos hace meses, la copia automática no existe: por eso tiene frecuencia y «Comprobada hoy».
- **Archivar no es un campo del formulario**, sino un botón: es un estado del elemento, no un dato suyo. Todos los cálculos de `calc.js` empiezan por `live(state)`, que quita lo archivado; así no hay un sitio donde se olvide filtrarlo.
- **Exportar e importar comparten columnas** (`sheet.js`). Un CSV exportado se puede editar en Excel y volver a importar; por eso lleva también la columna *Archivado*.
- **Importar completa, no duplica ni borra.** Una fila con un nombre que ya existe en esa sección rellena lo que traiga y deja lo demás; el nombre se queda como lo tenías.
- **Excel guarda CSV en dos codificaciones** («CSV UTF-8» y «CSV delimitado por comas», que es Windows-1252). Se lee como UTF-8 y, si salen caracteres rotos, se relee como Windows-1252.
- **Un solo formulario para todos los tipos** (ahora nueve), generado desde `utils.KINDS`, que también usa el saneado: no pueden discrepar.
- **Las URLs se abren solo si son http o https.** `netflix.com` se convierte en `https://netflix.com`; un `javascript:` de una copia manipulada nunca acaba en un enlace.
- **La vista va en el hash** (`#subs`): recargar o el botón atrás del móvil te dejan donde estabas.
- **Prefijo de caché `vida-digital-v`**, único en `alexlobar.github.io`; el service worker solo borra las cachés que empiezan por él.

## Limitaciones

- Los datos solo existen en ese navegador: PC y móvil no se sincronizan. Exporta e importa para pasarlos.
- Una sola moneda (euros).
- No hay avisos con la app cerrada: una web no puede prometer recordatorios fiables. Los vencimientos se ven al abrirla; para las pruebas gratis, el 📅 pone el aviso en tu calendario.
- El tope es el de `localStorage`, 5 MB compartidos con tus otras apps de GitHub Pages; con cientos de elementos se queda muy lejos.
