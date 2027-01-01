/* ============================================================
   utils.js — Utilidades puras: fechas, dinero, DOM, catálogos
   y LA VERSIÓN. No conoce el estado ni toca localStorage.
   ============================================================ */
window.VD = window.VD || {};

VD.utils = (function () {
  'use strict';

  /* ── Versión ──────────────────────────────────────────────
     Fuente única de la versión: MAYOR.MENOR.PARCHE.
       · PARCHE (1.0.1) → correcciones y retoques visuales.
       · MENOR  (1.1.0) → funcionalidad nueva compatible.
       · MAYOR  (2.0.0) → rediseño o cambio de datos incompatible.
     Aparece en otros dos sitios: CACHE en sw.js (un service worker no
     puede leer este archivo) y data-build en index.html. Si se
     desincronizan, la app lo avisa al arrancar. ──────────────── */
  const VERSION = '2.17.0';
  const BUILD_DATE = '2026-12-31';
  /* Igual que PREFIX en sw.js. Único en alexlobar.github.io: no puede ser
     el comienzo del prefijo de otra app (ver Service-worker-cache.md). */
  const CACHE_PREFIX = 'vida-digital-v';

  /* ── Colores de acento ────────────────────────────────────
     Cada uno con su versión para el tema oscuro y el claro: el mismo
     color no se lee igual sobre negro que sobre blanco. `on` es el color
     del texto encima de un botón relleno. ui.applyTheme() los pasa a los
     tokens --accent*; ningún componente escribe un color de marca. ── */
  const ACCENTS = [
    { id: 'teal',    name: 'Turquesa', dark: ['#2dd4bf', '#5eead4', '#04211d'], light: ['#0f766e', '#115e59', '#ffffff'] },
    { id: 'blue',    name: 'Azul',     dark: ['#60a5fa', '#93c5fd', '#0b1b33'], light: ['#1d4ed8', '#1e40af', '#ffffff'] },
    { id: 'violet',  name: 'Violeta',  dark: ['#a78bfa', '#c4b5fd', '#1b1036'], light: ['#6d28d9', '#5b21b6', '#ffffff'] },
    { id: 'pink',    name: 'Rosa',     dark: ['#f472b6', '#f9a8d4', '#2d0a1c'], light: ['#be185d', '#9d174d', '#ffffff'] },
    { id: 'red',     name: 'Rojo',     dark: ['#f87171', '#fca5a5', '#2b0707'], light: ['#b91c1c', '#991b1b', '#ffffff'] },
    // En claro, naranja, ámbar y verde van algo más oscuros de lo "natural":
    // como texto sobre su fondo suave (etiquetas) no llegaban a 4,5:1.
    { id: 'orange',  name: 'Naranja',  dark: ['#fb923c', '#fdba74', '#2a1204'], light: ['#b23a0a', '#9a3412', '#ffffff'] },
    { id: 'amber',   name: 'Ámbar',    dark: ['#fbbf24', '#fcd34d', '#2a1a02'], light: ['#9a4a07', '#7c3d06', '#ffffff'] },
    { id: 'green',   name: 'Verde',    dark: ['#4ade80', '#86efac', '#052e16'], light: ['#16703a', '#14532d', '#ffffff'] }
  ];

  /* ── Tarjetas del Resumen ─────────────────────────────────
     El orden de partida. Cada una vive en index.html con el id
     `<id>Card`; desde Ajustes se reordenan y se ocultan. ───── */
  const HOME_CARDS = [
    { id: 'trials',    name: 'Pruebas gratis' },
    { id: 'cancels',   name: 'Bajas en curso' },
    { id: 'health',    name: 'Salud digital' },
    { id: 'usage',     name: '¿Las usas?' },
    { id: 'migration', name: 'Cambio de móvil' },
    { id: 'pc',        name: 'Cambio de ordenador' },
    { id: 'upcoming',  name: 'Próximos 30 días' },
    { id: 'spend',     name: 'Gasto' },
    { id: 'cloud',     name: 'Espacio en la nube' },
    { id: 'review',    name: 'Revisión trimestral' },
    { id: 'security',  name: 'Seguridad' },
    { id: 'signin',    name: 'Entras con Google, Apple…' },
    { id: 'emails',    name: 'Tus correos' },
    { id: 'datamap',   name: 'Mapa de tus datos' },
    { id: 'copies',    name: 'Copias de seguridad' },
    { id: 'care',      name: 'Cuidado de dispositivos' },
    { id: 'stored',    name: 'Dispositivos parados' },
    { id: 'cleanup',   name: 'Cuentas para borrar' },
    { id: 'tidy',      name: 'Limpieza de cuentas' },
    { id: 'complete',  name: 'Datos por apuntar' }
  ];

  /* ── Mosaico del Resumen ──────────────────────────────────
     Los datos calculados que se pueden poner (home.js los calcula).
     settings.mosaic guarda claves: 'stat:month', 'item:devices:abc'
     o 'mail:yo@correo.es', en el orden elegido. ─────────────── */
  const MOSAIC_STATS = [
    { id: 'month',    name: 'Gasto al mes' },
    { id: 'due',      name: 'Queda por pagar' },
    { id: 'next',     name: 'Próximo cobro' },
    { id: 'event',    name: 'Próximo aviso' },
    { id: 'trial',    name: 'Prueba gratis' },
    { id: 'cloud',    name: 'Nube más llena' },
    { id: 'health',   name: 'Salud digital' },
    { id: 'security', name: 'Seguridad' },
    { id: 'copies',   name: 'Copias' },
    { id: 'accounts', name: 'Cuentas' },
    { id: 'devices',  name: 'Dispositivos' },
    { id: 'value',    name: 'Tus equipos valen' },
    { id: 'doc',      name: 'Documento que caduca' },
    { id: 'backup',   name: 'Copia de la app' },
    { id: 'life',     name: 'Lo próximo a cambiar' },
    { id: 'missing',  name: 'Datos por apuntar' }
  ];
  const MOSAIC_DEFAULT = ['stat:month', 'stat:next', 'stat:copies', 'stat:health'];
  const MOSAIC_MAX = 12;

  /* ── Apartados de Ajustes ─────────────────────────────────
     Cada uno es un <details data-fold="id"> en index.html; ui.js le pone
     la cabecera: icono sobre su color (tone), título y una línea con lo
     elegido (si sale vacía, `hint`). Con 📌 se fija arriba y abierto; los
     fijados se guardan en settings.pinnedFolds. ──────────────── */
  const SETTINGS_FOLDS = [
    { id: 'apariencia',  name: 'Apariencia',          glyph: 'palette', tone: 'accent', hint: 'Tema, color, contraste y tamaño de las listas' },
    { id: 'resumen',     name: 'Resumen',             glyph: 'layout',  tone: 'ok',     hint: 'Qué tarjetas y secciones ves, y en qué orden' },
    { id: 'contrasena',  name: 'Contraseña',          glyph: 'lock',    tone: 'warn',   hint: 'Cifrar tus datos y tus copias' },
    { id: 'emergencia',  name: 'Fichas y listas',     glyph: 'buoy',    tone: 'danger', hint: 'Emergencia, móvil perdido, legado, viaje y mapa de tus datos' },
    { id: 'copias',      name: 'Copias de seguridad', glyph: 'download', tone: 'accent', hint: 'Guardar, descargar e importar tus datos' },
    { id: 'instalacion', name: 'Esta instalación',    glyph: 'install', tone: 'muted',  hint: 'Versión e instalar la app' },
    { id: 'borrar',      name: 'Borrar',              glyph: 'trash',   tone: 'danger', hint: 'Empezar de cero en este navegador' }
  ];

  /* ── Catálogos ────────────────────────────────────────────
     Un elemento guarda solo el `id`; el nombre y el icono salen de aquí.
     Están en JS y no en el HTML para que el desplegable del formulario y
     el saneado del store lean la misma lista y no puedan discrepar.
     Los emojis van sueltos, nunca en una cadena que luego se parte:
     algunos ocupan dos unidades y se romperían. ─────────────── */
  const SUB_CATEGORIES = [
    { id: 'streaming', name: 'Vídeo y streaming',      icon: '📺' },
    { id: 'musica',    name: 'Música y audio',          icon: '🎵' },
    { id: 'nube',      name: 'Nube y almacenamiento',   icon: '☁️' },
    { id: 'software',  name: 'Software y apps',         icon: '🧩' },
    { id: 'ia',        name: 'Inteligencia artificial', icon: '🤖' },
    { id: 'lectura',   name: 'Prensa y lectura',        icon: '📰' },
    { id: 'juegos',    name: 'Juegos',                  icon: '🎮' },
    { id: 'telefonia', name: 'Móvil e internet',        icon: '📶' },
    { id: 'otros',     name: 'Otras',                   icon: '📦' }
  ];

  const ACCOUNT_CATEGORIES = [
    { id: 'correo',         name: 'Correo',             icon: '✉️' },
    { id: 'redes',          name: 'Redes y mensajería', icon: '💬' },
    { id: 'banca',          name: 'Banca y pagos',      icon: '🏦' },
    { id: 'compras',        name: 'Compras',            icon: '🛒' },
    { id: 'trabajo',        name: 'Trabajo',            icon: '💼' },
    { id: 'administracion', name: 'Administración',     icon: '🏛️' },
    { id: 'ocio',           name: 'Ocio',               icon: '🎬' },
    { id: 'desarrollo',     name: 'Desarrollo',         icon: '🛠️' },
    { id: 'viajes',         name: 'Viajes y transporte', icon: '✈️' },
    { id: 'suministros',    name: 'Luz, móvil e internet', icon: '💡' },
    { id: 'otros',          name: 'Otras',              icon: '🔑' }
  ];

  /* Documentos: lo que caduca y hay que renovar con tiempo. Sin número
     del documento a propósito: para saber cuándo caduca no hace falta. */
  const DOC_TYPES = [
    { id: 'dni',         name: 'DNI',                  icon: '🪪' },
    { id: 'pasaporte',   name: 'Pasaporte',            icon: '🛂' },
    { id: 'carnet',      name: 'Carnet de conducir',   icon: '🚗' },
    { id: 'certificado', name: 'Certificado digital',  icon: '🔏' },
    { id: 'sanitaria',   name: 'Tarjeta sanitaria',    icon: '🏥' },
    { id: 'seguro',      name: 'Seguros',              icon: '📄' },
    { id: 'otro',        name: 'Otros',                icon: '📁' }
  ];

  /* ¿Tienes cuenta en…?: servicios habituales en España para descubrir
     cuentas olvidadas. [nombre, categoría de cuenta, web]. */
  const DISCOVER = [
    ['Gmail', 'correo', 'gmail.com'], ['Outlook / Hotmail', 'correo', 'outlook.com'], ['iCloud', 'correo', 'icloud.com'],
    ['Yahoo', 'correo', 'yahoo.com'], ['Proton Mail', 'correo', 'proton.me'],
    ['Cl@ve', 'administracion', 'clave.gob.es'], ['Agencia Tributaria', 'administracion', 'agenciatributaria.gob.es'],
    ['Seguridad Social', 'administracion', 'seg-social.es'], ['miDGT', 'administracion', 'dgt.es'],
    ['Carpeta Ciudadana', 'administracion', 'carpetaciudadana.gob.es'], ['Correos', 'administracion', 'correos.es'],
    ['SEPE', 'administracion', 'sepe.es'], ['Salud de tu comunidad', 'administracion', ''],
    ['Santander', 'banca', 'bancosantander.es'], ['BBVA', 'banca', 'bbva.es'], ['CaixaBank', 'banca', 'caixabank.es'],
    ['Banco Sabadell', 'banca', 'bancsabadell.com'], ['Bankinter', 'banca', 'bankinter.com'], ['ING', 'banca', 'ing.es'],
    ['Openbank', 'banca', 'openbank.es'], ['Unicaja', 'banca', 'unicajabanco.es'], ['Abanca', 'banca', 'abanca.com'],
    ['Kutxabank', 'banca', 'kutxabank.es'], ['Revolut', 'banca', 'revolut.com'], ['N26', 'banca', 'n26.com'],
    ['PayPal', 'banca', 'paypal.com'], ['Wise', 'banca', 'wise.com'],
    ['Amazon', 'compras', 'amazon.es'], ['AliExpress', 'compras', 'aliexpress.com'], ['El Corte Inglés', 'compras', 'elcorteingles.es'],
    ['Wallapop', 'compras', 'wallapop.com'], ['Vinted', 'compras', 'vinted.es'], ['eBay', 'compras', 'ebay.es'],
    ['MediaMarkt', 'compras', 'mediamarkt.es'], ['PcComponentes', 'compras', 'pccomponentes.com'], ['Zara', 'compras', 'zara.com'],
    ['IKEA', 'compras', 'ikea.com'], ['Decathlon', 'compras', 'decathlon.es'], ['Shein', 'compras', 'shein.com'],
    ['Temu', 'compras', 'temu.com'], ['Carrefour', 'compras', 'carrefour.es'], ['Glovo', 'compras', 'glovoapp.com'],
    ['Just Eat', 'compras', 'just-eat.es'], ['Uber Eats', 'compras', 'ubereats.com'],
    ['WhatsApp', 'redes', 'whatsapp.com'], ['Instagram', 'redes', 'instagram.com'], ['Facebook', 'redes', 'facebook.com'],
    ['X (Twitter)', 'redes', 'x.com'], ['TikTok', 'redes', 'tiktok.com'], ['LinkedIn', 'redes', 'linkedin.com'],
    ['Telegram', 'redes', 'telegram.org'], ['Discord', 'redes', 'discord.com'], ['Reddit', 'redes', 'reddit.com'],
    ['Pinterest', 'redes', 'pinterest.com'], ['Snapchat', 'redes', 'snapchat.com'],
    ['Netflix', 'ocio', 'netflix.com'], ['Spotify', 'ocio', 'spotify.com'], ['Disney+', 'ocio', 'disneyplus.com'],
    ['Max', 'ocio', 'max.com'], ['Movistar Plus+', 'ocio', 'movistarplus.es'], ['DAZN', 'ocio', 'dazn.com'],
    ['Twitch', 'ocio', 'twitch.tv'], ['Steam', 'ocio', 'steampowered.com'], ['PlayStation Network', 'ocio', 'playstation.com'],
    ['Xbox', 'ocio', 'xbox.com'], ['Nintendo', 'ocio', 'nintendo.com'], ['Epic Games', 'ocio', 'epicgames.com'],
    ['Cuenta de Google', 'otros', 'google.com'], ['Cuenta de Microsoft', 'otros', 'microsoft.com'], ['Apple ID', 'otros', 'apple.com'],
    ['Dropbox', 'trabajo', 'dropbox.com'], ['Zoom', 'trabajo', 'zoom.us'], ['Notion', 'trabajo', 'notion.so'],
    ['Slack', 'trabajo', 'slack.com'], ['GitHub', 'desarrollo', 'github.com'],
    ['Renfe', 'viajes', 'renfe.com'], ['Iryo', 'viajes', 'iryo.eu'], ['Ouigo', 'viajes', 'ouigo.com'],
    ['Booking', 'viajes', 'booking.com'], ['Airbnb', 'viajes', 'airbnb.es'], ['Ryanair', 'viajes', 'ryanair.com'],
    ['Vueling', 'viajes', 'vueling.com'], ['Iberia', 'viajes', 'iberia.com'], ['Uber', 'viajes', 'uber.com'],
    ['Cabify', 'viajes', 'cabify.com'], ['BlaBlaCar', 'viajes', 'blablacar.es'],
    ['Iberdrola', 'suministros', 'iberdrola.es'], ['Endesa', 'suministros', 'endesa.com'], ['Naturgy', 'suministros', 'naturgy.es'],
    ['Repsol', 'suministros', 'repsol.es'], ['Movistar', 'suministros', 'movistar.es'], ['Vodafone', 'suministros', 'vodafone.es'],
    ['Orange', 'suministros', 'orange.es'], ['Digi', 'suministros', 'digimobil.es'], ['MásMóvil', 'suministros', 'masmovil.es'],
    ['Yoigo', 'suministros', 'yoigo.com'], ['O2', 'suministros', 'o2online.es']
  ].map(function (d) { return { name: d[0], category: d[1], url: d[2] }; });

  const APP_CATEGORIES = [
    { id: 'mensajeria',    name: 'Mensajería',            icon: '💬' },
    { id: 'redes',         name: 'Redes sociales',        icon: '📸' },
    { id: 'juegos',        name: 'Juegos',                icon: '🎮' },
    { id: 'deporte',       name: 'Deporte y salud',       icon: '🏃' },
    { id: 'banca',         name: 'Banca y pagos',         icon: '🏦' },
    { id: 'compras',       name: 'Compras y comida',      icon: '🛒' },
    { id: 'transporte',    name: 'Transporte y viajes',   icon: '🚗' },
    { id: 'ocio',          name: 'Música, vídeo y ocio',  icon: '🎬' },
    { id: 'productividad', name: 'Trabajo y organización', icon: '🗂️' },
    { id: 'utilidades',    name: 'Utilidades',            icon: '🔧' },
    { id: 'otros',         name: 'Otras',                 icon: '📦' }
  ];

  /* Cómo se entra en una app. Al cambiar de móvil es lo primero que hay
     que saber: con el número de teléfono basta el SMS, con email hace
     falta la contraseña a mano. */
  const LOGIN_METHODS = [
    { id: 'nose',     name: 'No lo sé' },
    { id: 'telefono', name: 'Número de teléfono' },
    { id: 'email',    name: 'Email y contraseña' },
    { id: 'google',   name: 'Con Google' },
    { id: 'apple',    name: 'Con Apple' },
    { id: 'facebook', name: 'Con Facebook' },
    { id: 'sin',      name: 'No necesita cuenta' }
  ];

  /* Estado de una app en el cambio de móvil, en el orden en que se avanza.
     "Instalada" no es "migrada": falta entrar o pasar los datos (chats,
     partidas, el autenticador…), que es justo lo que se olvida. */
  const MIGRATION = [
    { id: 'pendiente', name: 'Pendiente' },
    { id: 'instalada', name: 'Instalada, falta entrar o pasar datos' },
    { id: 'lista',     name: 'Migrada' },
    { id: 'no',        name: 'No la paso' }
  ];

  const DEVICE_TYPES = [
    { id: 'movil',     name: 'Móviles',          icon: '📱' },
    { id: 'portatil',  name: 'Portátiles',       icon: '💻' },
    { id: 'sobremesa', name: 'Sobremesa',        icon: '🖥️' },
    { id: 'tablet',    name: 'Tablets',          icon: '📲' },
    { id: 'reloj',     name: 'Relojes',          icon: '⌚' },
    { id: 'audio',     name: 'Audio',            icon: '🎧' },
    { id: 'consola',   name: 'Consolas',         icon: '🎮' },
    { id: 'tv',        name: 'TV y streaming',   icon: '📺' },
    { id: 'red',       name: 'Router y red',     icon: '📡' },
    { id: 'perifericos', name: 'Monitores y periféricos', icon: '🖱️' },
    { id: 'otro',      name: 'Otros',            icon: '🔌' }
  ];

  /* Qué se sigue de cada dispositivo: los botones «Usado» y «Cargado»
     y sus avisos. Un monitor siempre enchufado no necesita ninguno.
     «Automático» decide por el tipo (DEVICE_TRACK_AUTO) y, si tiene
     aviso de carga puesto, también la carga. */
  const DEVICE_TRACK = [
    { id: 'auto',  name: 'Automático según el tipo' },
    { id: 'ambos', name: 'Uso y carga' },
    { id: 'uso',   name: 'Solo el uso' },
    { id: 'carga', name: 'Solo la carga' },
    { id: 'no',    name: 'Nada: siempre enchufado o fijo' }
  ];
  const DEVICE_TRACK_AUTO = {
    movil: 'ambos', portatil: 'ambos', tablet: 'ambos', reloj: 'ambos', audio: 'ambos',
    consola: 'uso', sobremesa: 'no', tv: 'no', red: 'no', perifericos: 'no', otro: 'no'
  };

  /* Cuántos años suele durar cada tipo de dispositivo. Es orientativo: si
     en su ficha pones «Duración prevista», manda lo tuyo. */
  const DEVICE_LIFE = {
    movil: 4, portatil: 6, sobremesa: 7, tablet: 5, reloj: 4, audio: 4,
    consola: 8, tv: 8, red: 5, perifericos: 8, otro: 5
  };

  const WEB_TYPES = [
    { id: 'dominio', name: 'Dominios',        icon: '🔗' },
    { id: 'web',     name: 'Webs',            icon: '🌐' },
    { id: 'app',     name: 'Apps publicadas', icon: '📲' },
    { id: 'repo',    name: 'Repositorios',    icon: '📁' },
    { id: 'otro',    name: 'Otros',           icon: '🧷' }
  ];

  /* Periodicidad de un cobro. `months` o `weeks`, nunca los dos: el
     semanal no cabe en meses enteros y se prorratea aparte (calc.js). */
  const PERIODS = [
    { id: 'mensual',    name: 'Cada mes',       short: 'mes',       months: 1 },
    { id: 'anual',      name: 'Cada año',       short: 'año',       months: 12 },
    { id: 'trimestral', name: 'Cada 3 meses',   short: 'trimestre', months: 3 },
    { id: 'semestral',  name: 'Cada 6 meses',   short: 'semestre',  months: 6 },
    { id: 'semanal',    name: 'Cada semana',    short: 'semana',    weeks: 1 }
  ];

  /* Verificación en dos pasos. Ordenados de más a menos seguro, salvo
     "Sin verificación", que va primero porque es el valor por defecto y el
     que la app señala. `alt`: nombres de versiones anteriores (Excel). */
  const TWOFA = [
    { id: 'no',      name: 'Sin verificación', alt: ['Sin 2FA'] },
    { id: 'passkey', name: 'Llave de acceso (passkey)', alt: ['Passkey'] },
    { id: 'llave',   name: 'Llave física' },
    { id: 'app',     name: 'App autenticadora' },
    { id: 'sms',     name: 'SMS' },
    { id: 'email',   name: 'Código por email' }
  ];

  /* Una cuenta que ya no usas sigue siendo una puerta abierta con tus
     datos dentro: "Quiero borrarla" la apunta en la lista de limpieza. */
  /* Legado digital: qué hacer con una cuenta si un día no puedes tú.
     Sale en la página «Legado digital» para tu persona de confianza. */
  const LEGACY = [
    { id: '',          name: 'Sin decidir' },
    { id: 'cerrar',    name: 'Cerrarla' },
    { id: 'descargar', name: 'Descargar lo que tenga y cerrarla' },
    { id: 'conservar', name: 'Conservarla (o dejarla en conmemoración)' },
    { id: 'pasar',     name: 'Pasarla a alguien' }
  ];

  const ACCOUNT_STATUS = [
    { id: 'uso',     name: 'La uso' },
    { id: 'borrar',  name: 'Quiero borrarla' },
    { id: 'borrada', name: 'Ya la he borrado' }
  ];

  /* Cómo entras en una cuenta. «Con Google» quiere decir que si pierdes
     la cuenta de Google pierdes también esta: es lo que enseña la tarjeta
     «Entras con Google, Apple…». Vacío = aún no lo has dicho. */
  const SIGNIN = [
    { id: '',          name: 'Sin indicar' },
    { id: 'propio',    name: 'Usuario y contraseña propios' },
    { id: 'google',    name: 'Con Google' },
    { id: 'apple',     name: 'Con Apple' },
    { id: 'facebook',  name: 'Con Facebook' },
    { id: 'microsoft', name: 'Con Microsoft' },
    { id: 'otra',      name: 'Con otra cuenta' }
  ];
  /* Los «Entrar con…» que se vigilan: la marca (logos.js) y cómo
     reconocer su propia cuenta entre las tuyas. Las apps usan
     LOGIN_METHODS, con los mismos ids para Google, Apple y Facebook. */
  const PROVIDERS = [
    { id: 'google',    name: 'Google',    logo: 'Google',    re: /google|gmail/ },
    { id: 'apple',     name: 'Apple',     logo: 'Apple',     re: /apple|icloud/ },
    { id: 'facebook',  name: 'Facebook',  logo: 'Facebook',  re: /facebook/ },
    { id: 'microsoft', name: 'Microsoft', logo: 'Microsoft', re: /microsoft|outlook|hotmail/ }
  ];

  /* Mapa de tus datos: dónde vive cada tipo de dato y qué copias lo
     cubren (por la categoría de la copia). `glyph`: su icono (icons.js). */
  const DATA_TYPES = [
    { id: 'fotos',      name: 'Fotos y vídeos',        glyph: 'photo', copyCats: ['fotos', 'movil', 'ordenador'],
      hint: 'Google Fotos, iCloud, la galería del móvil…' },
    { id: 'contactos',  name: 'Contactos',             glyph: 'users', copyCats: ['movil'],
      hint: 'Suelen ir en tu cuenta de Google o de iCloud.' },
    { id: 'documentos', name: 'Documentos',            glyph: 'file', copyCats: ['documentos', 'ordenador'],
      hint: 'Carpeta Documentos, Drive, OneDrive…' },
    { id: 'chats',      name: 'Chats',                 glyph: 'chat', copyCats: ['chats', 'movil'],
      hint: 'WhatsApp, Telegram… (la copia de WhatsApp va en Drive o iCloud).' },
    { id: 'claves',     name: 'Contraseñas y códigos', glyph: 'licenses', copyCats: ['claves'],
      hint: 'Tu gestor de contraseñas y los códigos de respaldo.' }
  ];
  const PLACES = [
    { id: '',          name: 'Sin decir' },
    { id: 'movil',     name: 'Solo en el móvil' },
    { id: 'ordenador', name: 'Solo en el ordenador' },
    { id: 'nube',      name: 'En la nube' },
    { id: 'disco',     name: 'En un disco o pendrive' },
    { id: 'varios',    name: 'En varios sitios' },
    { id: 'no',        name: 'No uso esto' }
  ];

  /* Lo que conviene tener apuntado en cada sección: llena la barra de
     «completo» de las filas y la línea «Sin apuntar» de la ficha. Un
     desplegable cuenta como vacío si sigue en «Sin indicar» o «No lo sé». */
  const KEY_FIELDS = {
    subs: ['price', 'nextDate', 'account', 'payment', 'cancelUrl'],
    accounts: ['user', 'signin', 'recovery', 'twofa'],
    apps: ['account', 'login'],
    programs: ['source', 'account'],
    devices: ['model', 'serial', 'purchaseDate', 'location'],
    licenses: ['keyWhere', 'account', 'purchaseDate'],
    docs: ['expires', 'where', 'renew'],
    copies: ['where', 'lastDate'],
    webs: ['url', 'provider', 'expires']
  };

  /* De quién es: vacío = tuyo. Texto libre con sugerencias (datalist
     ownerList, la rellena ui.js con lo ya usado). En todas las secciones. */
  const OWNER_FIELD = {
    key: 'owner', label: 'De quién es', type: 'text', list: 'ownerList', half: true,
    placeholder: 'Vacío = tuyo', hint: 'Para llevar también lo de tu familia: Ana, papá, el niño…'
  };

  /* Espacio de una nube, en GB. Tipo money (número con coma) con unidad:
     la ficha lo enseña como «15 GB» y no como euros. */
  const STORAGE_FIELDS = [
    { key: 'storageUsed', label: 'Espacio usado (GB)', type: 'money', unit: 'GB', half: true },
    { key: 'storageTotal', label: 'Espacio total (GB)', type: 'money', unit: 'GB', half: true }
  ];

  /* Campo común a todos los tipos: casi siempre el logo sale solo por el
     nombre o la web, y esto es para cuando no ("Móvil personal" → Apple). */
  const LOGO_FIELD = {
    key: 'logo', label: 'Logo', type: 'text', list: 'logoTitles', placeholder: 'Automático',
    hint: 'Si no sale solo, escribe la marca: Apple, Google, BBVA…'
  };

  /* Enlaces con otros elementos: la suscripción de Netflix con su cuenta y
     su app, una licencia con el equipo donde está activada… Se guardan en
     un lado y se ven desde los dos (store.getLinked). */
  const LINKS_FIELD = { key: 'links', label: 'Enlazado con', type: 'links' };

  /* Etiquetas libres ("trabajo", "familia", "compartido con Ana"): cruzan
     las secciones, que las categorías no. */
  const TAGS_FIELD = {
    key: 'tags', label: 'Etiquetas', type: 'tags', placeholder: 'trabajo, familia, compartido…',
    hint: 'Separadas por comas. Filtran en cada sección y en el buscador.'
  };

  const PROGRAM_CATEGORIES = [
    { id: 'navegador',    name: 'Navegadores',           icon: '🌐' },
    { id: 'ofimatica',    name: 'Ofimática',             icon: '📝' },
    { id: 'comunicacion', name: 'Comunicación',          icon: '💬' },
    { id: 'multimedia',   name: 'Música y vídeo',        icon: '🎬' },
    { id: 'juegos',       name: 'Juegos',                icon: '🎮' },
    { id: 'creatividad',  name: 'Diseño, foto y vídeo',  icon: '🎨' },
    { id: 'desarrollo',   name: 'Desarrollo',            icon: '🛠️' },
    { id: 'seguridad',    name: 'Seguridad',             icon: '🛡️' },
    { id: 'utilidades',   name: 'Utilidades',            icon: '🔧' },
    { id: 'trabajo',      name: 'Trabajo',               icon: '💼' },
    { id: 'otros',        name: 'Otros',                 icon: '📦' }
  ];

  /* Igual que MIGRATION, en masculino: "el programa". Mismos ids, así el
     cálculo del progreso es el mismo para el móvil y el ordenador. */
  const MIGRATION_PC = [
    { id: 'pendiente', name: 'Pendiente' },
    { id: 'instalada', name: 'Instalado, falta configurar o pasar datos' },
    { id: 'lista',     name: 'Migrado' },
    { id: 'no',        name: 'No lo paso' }
  ];

  /* Cada cuánto cargar un dispositivo. Una batería de litio que se queda
     a cero meses en un cajón se estropea: guardada, conviene cargarla
     (hasta la mitad, más o menos) cada pocos meses. Por defecto, sin aviso. */
  const CHARGE_FREQ = [
    { id: 'no',         name: 'Sin aviso' },
    { id: 'mensual',    name: 'Cada mes',     days: 30 },
    { id: 'trimestral', name: 'Cada 3 meses', days: 91 },
    { id: 'semestral',  name: 'Cada 6 meses', days: 182 }
  ];

  const DEVICE_STATUS = [
    { id: 'uso',      name: 'En uso' },
    { id: 'guardado', name: 'Guardado' },
    { id: 'prestado', name: 'Prestado' },
    { id: 'vendido',  name: 'Vendido' },
    { id: 'roto',     name: 'Roto' }
  ];

  const LICENSE_CATEGORIES = [
    { id: 'sistema',     name: 'Sistema operativo',      icon: '🖥️' },
    { id: 'ofimatica',   name: 'Ofimática',              icon: '📝' },
    { id: 'juegos',      name: 'Juegos',                 icon: '🎮' },
    { id: 'creatividad', name: 'Diseño, foto y vídeo',   icon: '🎨' },
    { id: 'seguridad',   name: 'Antivirus y VPN',        icon: '🛡️' },
    { id: 'desarrollo',  name: 'Desarrollo',             icon: '🛠️' },
    { id: 'otros',       name: 'Otras',                  icon: '📦' }
  ];

  const COPY_CATEGORIES = [
    { id: 'fotos',       name: 'Fotos y vídeos',             icon: '📷' },
    { id: 'documentos',  name: 'Documentos',                 icon: '📄' },
    { id: 'movil',       name: 'Móvil completo',             icon: '📱' },
    { id: 'ordenador',   name: 'Ordenador',                  icon: '💻' },
    { id: 'chats',       name: 'Chats',                      icon: '💬' },
    { id: 'claves',      name: 'Contraseñas y códigos', alt: ['Contraseñas y 2FA'],          icon: '🔐' },
    { id: 'apps',        name: 'Datos de apps',              icon: '🗂️' },
    { id: 'otros',       name: 'Otras',                      icon: '📦' }
  ];

  /* Cada cuánto hay que hacer (o comprobar, si es automática) una copia. */
  const COPY_FREQ = [
    { id: 'mensual',    name: 'Cada mes',     days: 30 },
    { id: 'semanal',    name: 'Cada semana',  days: 7 },
    { id: 'diaria',     name: 'Cada día',     days: 1 },
    { id: 'trimestral', name: 'Cada 3 meses', days: 91 },
    { id: 'semestral',  name: 'Cada 6 meses', days: 182 },
    { id: 'anual',      name: 'Cada año',     days: 365 }
  ];

  /* Una copia automática también se revisa: si el móvil dejó de subir
     fotos hace medio año, la copia "automática" no existe. */
  const COPY_METHODS = [
    { id: 'manual', name: 'La hago yo' },
    { id: 'auto',   name: 'Automática (solo comprobarla)' }
  ];

  /* ── Tipos de elemento ────────────────────────────────────
     Cada tipo tiene su lista de campos. De esta tabla salen a la vez el
     formulario (ui.js), el saneado (store.js) y la exportación CSV: añadir
     un campo es añadir una línea aquí y nada más.
     Tipos de campo: text, textarea, url, select, money, date, check, tags, links.
     No hay campo de contraseña a propósito: localStorage no va cifrado y
     cualquier extensión o quien abra el navegador podría leerlo. ── */
  const KINDS = [
    {
      id: 'subs', name: 'Suscripciones', nav: 'Suscrip.', one: 'suscripción',
      add: 'Nueva suscripción', edit: 'Editar suscripción', icon: '💳',
      cats: SUB_CATEGORIES,
      fields: [
        { key: 'name', label: 'Servicio', type: 'text', required: true, placeholder: 'Netflix, Spotify, iCloud…' },
        { key: 'category', label: 'Categoría', type: 'select', options: SUB_CATEGORIES, default: 'otros' },
        OWNER_FIELD,
        { key: 'price', label: 'Precio (€)', type: 'money', half: true },
        { key: 'period', label: 'Se paga', type: 'select', options: PERIODS, half: true },
        { key: 'nextDate', label: 'Próximo cobro', type: 'date', half: true },
        { key: 'trialEnd', label: 'Fin de la prueba gratis', type: 'date', half: true },
        { key: 'sharedWith', label: 'Compartida con', type: 'text', half: true, placeholder: 'Ana, Luis…' },
        { key: 'myPrice', label: 'Tu parte (€)', type: 'money', half: true,
          hint: 'Vacío: pagas el precio entero. 0: te la pagan otros. Es lo que cuenta en tu gasto.' },
        { key: 'account', label: 'Cuenta asociada', type: 'text', placeholder: 'email o usuario' },
        { key: 'payment', label: 'Método de pago', type: 'text', placeholder: 'Tarjeta, PayPal, factura del móvil…',
          hint: 'Solo el nombre: nunca el número de la tarjeta.' },
        { key: 'active', label: 'Activa: cuenta en el gasto', type: 'check', default: true },
        { key: 'url', label: 'Web', type: 'url', placeholder: 'netflix.com' },
        { key: 'cancelUrl', label: 'Dónde darla de baja', type: 'url', placeholder: 'netflix.com/cancelplan',
          hint: 'La página para cancelarla: la tendrás a un toque cuando acabe la prueba.' },
        { key: 'cancelAsked', label: 'Pediste la baja el', type: 'date', half: true },
        { key: 'lastCharge', label: 'Último cobro esperado', type: 'date', half: true,
          hint: 'Después de esa fecha no debería cobrarte más: si sigue activa, la app te avisa.' },
        { key: 'cancelConfirmed', label: 'Te han confirmado la baja (correo o mensaje)', type: 'check', default: false },
        Object.assign({}, STORAGE_FIELDS[0]),
        Object.assign({}, STORAGE_FIELDS[1], {
          hint: 'Para nubes (Google One, iCloud+, OneDrive…): la app avisa cuando se llena.' }),
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea', placeholder: 'Plan, pasos para darla de baja…' }
      ]
    },
    {
      id: 'accounts', name: 'Cuentas', nav: 'Cuentas', one: 'cuenta',
      add: 'Nueva cuenta', edit: 'Editar cuenta', icon: '🔑',
      cats: ACCOUNT_CATEGORIES,
      fields: [
        { key: 'name', label: 'Servicio', type: 'text', required: true, placeholder: 'Gmail, Amazon, banco…' },
        { key: 'category', label: 'Categoría', type: 'select', options: ACCOUNT_CATEGORIES, default: 'otros' },
        OWNER_FIELD,
        { key: 'user', label: 'Usuario o email', type: 'text' },
        { key: 'signin', label: 'Cómo entras', type: 'select', options: SIGNIN,
          hint: 'Si entras con Google, Apple o Facebook, perder esa cuenta te deja también sin esta.' },
        { key: 'twofa', label: 'Verificación en dos pasos', type: 'select', options: TWOFA },
        { key: 'recovery', label: 'Cómo recuperarla', type: 'text',
          placeholder: 'móvil, email alternativo, códigos guardados en…' },
        { key: 'pwChanged', label: 'Último cambio de contraseña', type: 'date', half: true,
          hint: 'Solo la fecha: la contraseña, en tu gestor. En las importantes avisa al cumplir un año.' },
        { key: 'important', label: 'Importante: perderla sería un problema', type: 'check', default: false },
        { key: 'status', label: 'Estado', type: 'select', options: ACCOUNT_STATUS },
        { key: 'legacy', label: 'Si me pasa algo', type: 'select', options: LEGACY,
          hint: 'Qué debería hacer tu persona de confianza con esta cuenta. Sale en Ajustes → Fichas → Legado digital.' },
        { key: 'legacyNote', label: 'Instrucciones para esa persona', type: 'text',
          placeholder: 'Pasársela a Ana, descargar las fotos antes…' },
        Object.assign({}, STORAGE_FIELDS[0]),
        Object.assign({}, STORAGE_FIELDS[1], {
          hint: 'Si la cuenta trae nube gratis (Google 15 GB, OneDrive 5 GB…). Si pagas más, apúntalo en la suscripción.' }),
        { key: 'url', label: 'Web', type: 'url' },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea',
          hint: 'No apuntes contraseñas aquí: para eso, un gestor de contraseñas.' }
      ]
    },
    {
      id: 'apps', name: 'Apps', nav: 'Apps', one: 'app',
      add: 'Nueva app', edit: 'Editar app', icon: '📲',
      cats: APP_CATEGORIES,
      fields: [
        { key: 'name', label: 'App', type: 'text', required: true, placeholder: 'WhatsApp, Instagram, Steam, Playtomic…' },
        { key: 'category', label: 'Categoría', type: 'select', options: APP_CATEGORIES, default: 'otros' },
        OWNER_FIELD,
        { key: 'migration', label: 'Cambio de móvil', type: 'select', options: MIGRATION },
        { key: 'login', label: 'Cómo se entra', type: 'select', options: LOGIN_METHODS, half: true },
        { key: 'account', label: 'Cuenta o usuario', type: 'text', half: true },
        { key: 'transfer', label: 'Qué hay que pasar', type: 'text',
          placeholder: 'Copia de chats, autenticador, partidas…',
          hint: 'Lo que no se recupera solo al iniciar sesión.' },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea',
          placeholder: 'Pasos para migrarla, dónde está la copia…' }
      ]
    },
    {
      id: 'programs', name: 'Programas', nav: 'Programas', one: 'programa',
      add: 'Nuevo programa', edit: 'Editar programa', icon: '🖥️',
      cats: PROGRAM_CATEGORIES,
      fields: [
        { key: 'name', label: 'Programa', type: 'text', required: true, placeholder: 'Chrome, Office, Steam, VS Code…' },
        { key: 'category', label: 'Categoría', type: 'select', options: PROGRAM_CATEGORIES, default: 'otros' },
        OWNER_FIELD,
        { key: 'migration', label: 'Cambio de ordenador', type: 'select', options: MIGRATION_PC },
        { key: 'source', label: 'De dónde se instala', type: 'text', half: true,
          placeholder: 'Web oficial, Microsoft Store…' },
        { key: 'account', label: 'Cuenta o usuario', type: 'text', half: true },
        { key: 'transfer', label: 'Qué hay que pasar', type: 'text',
          placeholder: 'Ajustes, extensiones, partidas, activar la licencia…',
          hint: 'Si tiene licencia, enlázala abajo y la tendrás a mano al reinstalar.' },
        { key: 'url', label: 'Web de descarga', type: 'url' },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea', placeholder: 'Versión, plugins, pasos de instalación…' }
      ]
    },
    {
      id: 'devices', name: 'Dispositivos', nav: 'Equipos', one: 'dispositivo',
      add: 'Nuevo dispositivo', edit: 'Editar dispositivo', icon: '💻',
      cats: DEVICE_TYPES,
      fields: [
        { key: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'Móvil personal, portátil del trabajo…' },
        { key: 'category', label: 'Tipo', type: 'select', options: DEVICE_TYPES, default: 'otro' },
        OWNER_FIELD,
        { key: 'model', label: 'Marca y modelo', type: 'text', placeholder: 'Pixel 8, MacBook Air M2…' },
        { key: 'serial', label: 'Número de serie', type: 'text' },
        { key: 'purchaseDate', label: 'Fecha de compra', type: 'date', half: true },
        { key: 'warrantyUntil', label: 'Garantía hasta', type: 'date', half: true },
        { key: 'price', label: 'Precio de compra (€)', type: 'money', half: true },
        { key: 'status', label: 'Estado', type: 'select', options: DEVICE_STATUS, half: true },
        { key: 'lifeYears', label: 'Duración prevista (años)', type: 'money', unit: 'años', placeholder: '5',
          hint: 'Vacío: lo habitual en su tipo (móvil 4, portátil 6, tele 8…). Con la fecha de compra, dice cuánto le queda.' },
        { key: 'location', label: 'Dónde está', type: 'text', placeholder: 'Cajón del escritorio, casa de mis padres, prestado a Ana…' },
        { key: 'accessories', label: 'Accesorios', type: 'text', placeholder: 'Cargador, funda, caja, factura…',
          hint: 'Lo que va con él: para encontrarlo o venderlo completo.' },
        { key: 'value', label: 'Valor estimado (€)', type: 'money', half: true,
          hint: 'Lo que sacarías vendiéndolo hoy.' },
        { key: 'track', label: 'Seguimiento de uso y carga', type: 'select', options: DEVICE_TRACK,
          hint: 'Decide si salen los botones «Usado» y «Cargado» y sus avisos. Automático: los móviles, portátiles, tablets, relojes y auriculares sí; los monitores, la TV o el router no.' },
        { key: 'lastUsed', label: 'Último uso', type: 'date', half: true },
        { key: 'lastCharged', label: 'Última carga', type: 'date', half: true },
        { key: 'chargeEvery', label: 'Avisar para cargarlo', type: 'select', options: CHARGE_FREQ,
          hint: 'Para lo que guardas: una batería que se queda a cero mucho tiempo se estropea. Cada 3 meses va bien.' },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea', placeholder: 'Dónde está la factura, estado de la batería…' }
      ]
    },
    {
      id: 'licenses', name: 'Licencias y claves', nav: 'Licencias', one: 'licencia',
      add: 'Nueva licencia', edit: 'Editar licencia', icon: '🎟️',
      cats: LICENSE_CATEGORIES,
      fields: [
        { key: 'name', label: 'Programa o juego', type: 'text', required: true,
          placeholder: 'Office 2021, Windows 11 Pro, un juego…' },
        { key: 'category', label: 'Categoría', type: 'select', options: LICENSE_CATEGORIES, default: 'otros' },
        OWNER_FIELD,
        { key: 'keyWhere', label: 'Dónde está la clave', type: 'text',
          placeholder: 'Correo de compra, caja, gestor de contraseñas…',
          hint: 'Solo dónde encontrarla: la clave en sí, en un gestor de contraseñas.' },
        { key: 'account', label: 'Cuenta asociada', type: 'text', half: true, placeholder: 'email o usuario' },
        { key: 'seller', label: 'Dónde se compró', type: 'text', half: true, placeholder: 'Microsoft Store, Steam…' },
        { key: 'purchaseDate', label: 'Fecha de compra', type: 'date', half: true },
        { key: 'expires', label: 'Caduca', type: 'date', half: true },
        { key: 'price', label: 'Precio (€)', type: 'money', half: true },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea',
          placeholder: 'Cuántos equipos admite, cómo se desactiva al cambiar de equipo…',
          hint: 'Sin fecha de caducidad es una licencia para siempre.' }
      ]
    },
    {
      id: 'docs', name: 'Documentos', nav: 'Documentos', one: 'documento',
      add: 'Nuevo documento', edit: 'Editar documento', icon: '🪪',
      cats: DOC_TYPES,
      fields: [
        { key: 'name', label: 'Documento', type: 'text', required: true,
          placeholder: 'DNI, pasaporte, certificado digital FNMT…' },
        { key: 'category', label: 'Tipo', type: 'select', options: DOC_TYPES, default: 'otro' },
        OWNER_FIELD,
        { key: 'expires', label: 'Caduca', type: 'date', half: true,
          hint: 'Avisa 3 meses antes: las citas para renovar tardan.' },
        { key: 'issued', label: 'Expedido', type: 'date', half: true },
        { key: 'where', label: 'Dónde está', type: 'text',
          placeholder: 'Cartera, carpeta de papeles, instalado en el navegador del portátil…' },
        { key: 'renew', label: 'Cómo se renueva', type: 'text',
          placeholder: 'Cita previa en la comisaría, sede de la FNMT…',
          hint: 'Solo dónde y cómo. No apuntes el número del documento: no hace falta.' },
        { key: 'url', label: 'Web para renovarlo', type: 'url', placeholder: 'citapreviadnie.es' },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea', placeholder: 'Qué llevar a la cita, cuánto cuesta…' }
      ]
    },
    {
      id: 'copies', name: 'Copias de seguridad', nav: 'Copias', one: 'copia',
      add: 'Nueva copia de seguridad', edit: 'Editar copia de seguridad', icon: '💾',
      cats: COPY_CATEGORIES,
      fields: [
        { key: 'name', label: 'Qué se copia', type: 'text', required: true,
          placeholder: 'Fotos del móvil, carpeta Documentos, chats de WhatsApp…' },
        { key: 'category', label: 'Categoría', type: 'select', options: COPY_CATEGORIES, default: 'otros' },
        OWNER_FIELD,
        { key: 'where', label: 'Dónde se guarda', type: 'text',
          placeholder: 'Google Fotos, disco externo, OneDrive…',
          hint: 'Lo ideal: 3 copias, en 2 sitios distintos, 1 de ellas fuera de casa.' },
        { key: 'method', label: 'Cómo se hace', type: 'select', options: COPY_METHODS },
        { key: 'frequency', label: 'Hacerla o revisarla', type: 'select', options: COPY_FREQ, half: true },
        { key: 'lastDate', label: 'Última vez', type: 'date', half: true },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea', placeholder: 'Pasos, qué carpetas, dónde está el disco…' }
      ]
    },
    {
      id: 'webs', name: 'Dominios y webs', nav: 'Webs', one: 'web',
      add: 'Nueva web o dominio', edit: 'Editar web o dominio', icon: '🌐',
      cats: WEB_TYPES,
      fields: [
        { key: 'name', label: 'Nombre', type: 'text', required: true, placeholder: 'midominio.com, Hábitos…' },
        { key: 'category', label: 'Tipo', type: 'select', options: WEB_TYPES, default: 'otro' },
        OWNER_FIELD,
        { key: 'url', label: 'Dirección', type: 'url', placeholder: 'alexlobar.github.io/Habitos/' },
        { key: 'provider', label: 'Proveedor', type: 'text', placeholder: 'GitHub Pages, Namecheap, Hostinger…' },
        { key: 'expires', label: 'Caduca o se renueva', type: 'date', half: true },
        { key: 'price', label: 'Coste al año (€)', type: 'money', half: true },
        { key: 'autoRenew', label: 'Se renueva sola', type: 'check', default: false },
        LOGO_FIELD,
        TAGS_FIELD,
        LINKS_FIELD,
        { key: 'notes', label: 'Notas', type: 'textarea' }
      ]
    }
  ];

  function byId(list, id) {
    return list.filter(function (x) { return x.id === id; })[0] || null;
  }

  function kindById(id) { return byId(KINDS, id); }
  function periodById(id) { return byId(PERIODS, id); }

  /** Nombre visible de un valor de catálogo: optionName(TWOFA, 'app') → "App autenticadora". */
  function optionName(list, id) {
    const o = byId(list, id);
    return o ? o.name : '';
  }

  /* ── Fechas ───────────────────────────────────────────────
     Toda la app identifica un día con una clave "YYYY-MM-DD"
     construida en HORA LOCAL. Usar toISOString() aquí sería un
     bug: convierte a UTC y desplaza un día entero a quien apunte
     algo de madrugada. ─────────────────────────────────────── */

  /** Date → "YYYY-MM-DD" en hora local. */
  function toKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  /** "YYYY-MM-DD" → Date a medianoche local. */
  function fromKey(key) {
    const parts = String(key).split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function isValidKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(key))) return false;
    const d = fromKey(key);
    return !isNaN(d.getTime()) && toKey(d) === key;   // descarta 2025-02-30
  }

  function todayKey() {
    return toKey(new Date());
  }

  /** Suma días respetando cambios de mes, año bisiesto y horario de verano. */
  function addDaysKey(key, n) {
    const d = fromKey(key);
    return toKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
  }

  /**
   * Suma meses sin desbordar: el 31 de enero + 1 mes es el 28 (o 29) de
   * febrero, no el 3 de marzo, que es lo que haría new Date(y, m + 1, 31).
   */
  function addMonthsKey(key, n) {
    const d = fromKey(key);
    const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return toKey(new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last)));
  }

  /** Días naturales entre dos claves (b - a). Inmune al horario de verano. */
  function daysBetween(keyA, keyB) {
    return Math.round((fromKey(keyB) - fromKey(keyA)) / 86400000);
  }

  const fmtShort = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
  const fmtFull = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  /** "12 nov" este año; "12 nov 2027" si es de otro. */
  function formatDate(key) {
    if (!isValidKey(key)) return '';
    const d = fromKey(key);
    return (d.getFullYear() === new Date().getFullYear() ? fmtShort : fmtFull).format(d);
  }

  /** Fecha de esta versión: "28/10/2026" */
  function buildDate() {
    const d = fromKey(BUILD_DATE);
    return String(d.getDate()).padStart(2, '0') + '/' +
           String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  }

  /* ── Dinero ───────────────────────────────────────────────── */

  const fmtMoney = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

  function money(n) {
    return fmtMoney.format(Number(n) || 0);
  }

  const fmtNum = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

  /** 15.5 → "15,5" (los GB de una nube). */
  function formatNum(n) {
    return fmtNum.format(Number(n) || 0);
  }

  /**
   * ¿Está sin apuntar? Vacío, o un desplegable que sigue en «Sin indicar»
   * (cómo entras), «No lo sé» (cómo se entra en una app) o «Sin
   * verificación» (para la barra de completo, cuenta como hueco).
   */
  function isBlank(key, value) {
    if (value === null || value === undefined || value === '') return true;
    return (key === 'login' && value === 'nose') || (key === 'twofa' && value === 'no');
  }

  /**
   * Importe escrito a la española → número; "" → null; basura → NaN.
   *   "13,99" · "1.234,56 €" · "13.99" → decimales como se esperan
   *   "1.299" · "12.500" → miles: un punto seguido de grupos de tres
   *   cifras es separador de miles, no decimal (antes "1.299" era 1,30 €).
   * Lo usan el formulario y la importación desde Excel.
   */
  function parseMoney(text) {
    let raw = String(text).replace(/[\s€]|eur(os?)?$/gi, '');
    if (!raw) return null;
    if (raw.indexOf(',') >= 0) raw = raw.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN;
  }

  /**
   * ¿Tiene `obj` la clave `key` como propia? Los catálogos son objetos
   * literales: sin esto, "constructor" o "toString" se encontraban como
   * claves heredadas de Object y rompían la app (una suscripción llamada
   * "Constructor de webs" la dejaba sin arrancar).
   */
  function own(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  /* ── Texto ────────────────────────────────────────────────── */

  /** Para buscar: sin tildes ni mayúsculas, "Japón" y "japon" caen igual. */
  function plain(s) {
    return String(s || '').toLowerCase().normalize('NFD')
      .replace(/[̀-ͯ]/g, '').trim();
  }

  /**
   * Convierte lo que escribió el usuario en un enlace seguro, o null.
   * "netflix.com" → "https://netflix.com". Solo http y https: un
   * "javascript:" guardado (a mano o en una copia importada) no puede
   * acabar en un href.
   */
  function safeUrl(value) {
    const s = String(value || '').trim();
    if (!s) return null;
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : 'https://' + s;
    try {
      const u = new URL(withScheme);
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch (e) {
      return null;
    }
  }

  /** "https://www.netflix.com/es/" → "netflix.com/es" para enseñarlo corto. */
  function shortUrl(value) {
    const href = safeUrl(value);
    if (!href) return String(value || '');
    const u = new URL(href);
    return (u.host.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
  }

  /* ── DOM ──────────────────────────────────────────────────── */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /** createEl('button', { class:'btn', text:'Hola' }, [hijos]) — siempre textContent, nunca innerHTML. */
  function createEl(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        const v = attrs[k];
        if (v === null || v === false || v === undefined) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.slice(0, 2) === '--') node.style.setProperty(k, v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  /* ── Varios ───────────────────────────────────────────────── */

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  }

  function debounce(fn, wait) {
    let t = null;
    function wrapped() {
      const args = arguments;
      const self = this;
      clearTimeout(t);
      t = setTimeout(function () { t = null; fn.apply(self, args); }, wait);
    }
    wrapped.cancel = function () { clearTimeout(t); t = null; };
    /** ¿Hay una llamada esperando? (store.exportNow lo usa para saber si la copia está al día). */
    wrapped.pending = function () { return t !== null; };
    return wrapped;
  }

  return {
    version: VERSION, buildDate: buildDate, CACHE_PREFIX: CACHE_PREFIX,
    ACCENTS: ACCENTS, HOME_CARDS: HOME_CARDS, MOSAIC_STATS: MOSAIC_STATS, MOSAIC_DEFAULT: MOSAIC_DEFAULT, MOSAIC_MAX: MOSAIC_MAX,
    SETTINGS_FOLDS: SETTINGS_FOLDS,
    KINDS: KINDS, kindById: kindById,
    PERIODS: PERIODS, periodById: periodById,
    TWOFA: TWOFA, DEVICE_STATUS: DEVICE_STATUS, ACCOUNT_STATUS: ACCOUNT_STATUS, LOGIN_METHODS: LOGIN_METHODS, MIGRATION: MIGRATION,
    COPY_FREQ: COPY_FREQ, COPY_METHODS: COPY_METHODS, MIGRATION_PC: MIGRATION_PC, CHARGE_FREQ: CHARGE_FREQ,
    DEVICE_TRACK: DEVICE_TRACK, DEVICE_TRACK_AUTO: DEVICE_TRACK_AUTO, DEVICE_LIFE: DEVICE_LIFE, LEGACY: LEGACY,
    DOC_TYPES: DOC_TYPES, DISCOVER: DISCOVER, ACCOUNT_CATEGORIES: ACCOUNT_CATEGORIES,
    SIGNIN: SIGNIN, PROVIDERS: PROVIDERS, DATA_TYPES: DATA_TYPES, PLACES: PLACES, KEY_FIELDS: KEY_FIELDS,
    COPY_CATEGORIES: COPY_CATEGORIES, isBlank: isBlank, formatNum: formatNum,
    optionName: optionName, byId: byId,
    toKey: toKey, fromKey: fromKey, isValidKey: isValidKey, todayKey: todayKey,
    addDaysKey: addDaysKey, addMonthsKey: addMonthsKey, daysBetween: daysBetween,
    formatDate: formatDate,
    money: money, parseMoney: parseMoney, own: own, plain: plain, safeUrl: safeUrl, shortUrl: shortUrl,
    $: $, $$: $$, createEl: createEl,
    uid: uid, debounce: debounce
  };
})();
