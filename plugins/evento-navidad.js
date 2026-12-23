/**
 * 🎄 EVENTO NAVIDAD - NaufraZapp-MD
 *
 * Todo pasa EN EL GRUPO (el bot nunca escribe por privado) y los juegos se
 * animan EDITANDO un solo mensaje, cuadro por cuadro.
 *
 * Se juntan 🍪 galletas, que se canjean por 🎟️ tickets para el sorteo de bots.
 *
 *  🎁 Galletas:    #calcetin (diario) · #abrirregalo · #hornear → #ya
 *  🦌 Grupales:    #trineo → #subir · #guerranieve → #equipo rojo|verde
 *                  #arbol → #adornar · #krampus → #atrapar · #amigosecreto → #participar
 *                  #emojinavidad (el primero que escribe la respuesta gana)
 *  ❄️ Entre dos:   #bolanieve @usuario · #regalargalletas @usuario 50
 *  ⭐ Apuesta:     #estrella 50 → #elegir 1|2|3
 *  🎅 Diversión:   #listasanta [@usuario] · #cuentaregresiva
 *  📊 Info:        #navidad · #galletas · #navperfil · #topnavidad
 *  🎟️ Tickets:     #tickets [cantidad] · #sorteonavidad [ganadores] (dueño)
 */

const FIN_EVENTO = new Date('2026-12-29T05:00:00Z'); // termina el 28 de diciembre a las 23:59 (hora Perú)
const PRECIO_TICKET = 300;

const SEG = 1000;
const MIN = 60 * SEG;
const ESPERAS = {
  calcetin: 20 * 60 * MIN,
  regalo: 30 * MIN,
  hornear: 10 * MIN,
  bolanieve: 5 * MIN,
  listasanta: 2 * MIN,
  adornar: 2 * 60 * MIN,
  estrella: 2 * MIN,
};

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
const mezclar = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const numero = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
const tag = (jid) => '@' + numero(jid);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const barra = (p, n = 10) => {
  const k = Math.max(0, Math.min(n, Math.round(p * n)));
  return '▓'.repeat(k) + '░'.repeat(n - k);
};
function tiempo(ms) {
  const m = Math.ceil(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

const CABECERA = `╭•───────────────────◊
┆ 🎄 *NAUFRAZAPP NAVIDAD* 🎅
╰•───────────────────◊`;

/* ─────────────── Animación: editar un solo mensaje ─────────────── */

async function animar(conn, m, cuadros, {mentions = [], pausa = 900} = {}) {
  const msg = await conn.sendMessage(m.chat, {text: cuadros[0], mentions}, {quoted: m});
  const key = msg?.key;
  for (const c of cuadros.slice(1)) {
    await dormir(pausa);
    if (key) await conn.sendMessage(m.chat, {text: c, edit: key, mentions}).catch(() => {});
  }
  return key;
}
const editar = (conn, chat, key, text, mentions = []) => conn.sendMessage(chat, {text, edit: key, mentions}).catch(() => {});

/* ─────────────── Datos del usuario ─────────────── */

function datos(user) {
  for (const k of ['galletas', 'ticketsNav', 'regalosNav', 'nievesNav', 'adornosNav', 'carbonNav']) if (typeof user[k] !== 'number') user[k] = 0;
  if (!user.esperasNav || typeof user.esperasNav !== 'object') user.esperasNav = {};
  return user;
}
const usuario = (jid) => {
  const users = global.db.data.users;
  return datos(users[jid] || (users[jid] = {}));
};
function ganar(user, n) {
  user.galletas += n;
  return n;
}
function perder(user, n) {
  const real = Math.min(user.galletas, n);
  user.galletas -= real;
  return real;
}
/** Revisa la espera. Lanza el mensaje si todavía falta. */
function esperar(user, clave, mensaje) {
  const falta = (user.esperasNav[clave] || 0) + ESPERAS[clave] - Date.now();
  if (falta > 0) throw `${mensaje} Vuelve en *${tiempo(falta)}*.`;
  user.esperasNav[clave] = Date.now();
}

/* ─────────────── Estado de los juegos por grupo ─────────────── */

global.navidad = global.navidad || {trineo: {}, guerra: {}, krampus: {}, amigo: {}, hornos: {}, estrella: {}, emoji: {}, arbol: {}};
const G = global.navidad;
// El árbol se guarda en la base de datos del grupo (no se pierde al reiniciar)
function arbolDe(chat) {
  const chats = global.db.data.chats;
  const c = chats[chat] || (chats[chat] = {});
  if (!c.arbolNav || typeof c.arbolNav !== 'object') c.arbolNav = {nivel: 1, adornos: [], quienes: {}};
  return c.arbolNav;
}

/* ─────────────── Textos ─────────────── */

const RENOS = ['Relámpago', 'Copito', 'Brillante', 'Canela', 'Turrón', 'Chispa', 'Galleta', 'Bombón', 'Ventisca', 'Cometa'];
const ADORNOS = ['🔴', '🟡', '🔵', '🟣', '🎀', '🔔', '🍭', '🕯️', '🧦', '🍬', '❄️', '🎁'];
const REGALOS = [
  {r: 'Común', e: '⚪', items: ['🧦 Unas medias navideñas', '🍬 Un bastón de caramelo', '🧣 Una bufanda tejida por la abuela', '📓 Una agenda 2027'], g: [15, 30], peso: 50},
  {r: 'Raro', e: '🟢', items: ['🎮 Un control de videojuegos', '🎧 Unos audífonos', '🧸 Un oso de peluche gigante', '⌚ Un reloj brillante'], g: [40, 70], peso: 30},
  {r: 'Épico', e: '🟣', items: ['💎 Un diamante del Polo Norte', '🛹 Una patineta con luces', '📱 Un celular nuevo', '🎸 Una guitarra eléctrica'], g: [90, 140], peso: 14},
  {r: 'Legendario', e: '🟠', items: ['🎟️ Un TICKET DORADO envuelto en oro', '👑 La corona del Rey de la Navidad'], g: [150, 200], ticket: 1, peso: 5},
  {r: 'Mítico', e: '🔴', items: ['🎅 ¡SANTA EN PERSONA salió de la caja!'], g: [300, 300], ticket: 2, peso: 1},
];
const BUENO = [
  'Ayudó a decorar sin romper ninguna esfera 🎄', 'Comparte sus memes con todo el grupo 😂', 'Saluda a todos los que entran 👋',
  'Nunca deja a nadie en visto 💬', 'Le dio galletas a los renos 🦌', 'Responde los audios en menos de un día 🎧',
];
const MALO = [
  'Se comió las galletas de Santa 🍪', 'Deja a todos en visto 👀', 'Manda stickers a las 3 a. m. 🌙',
  'Dijo "ya voy" y nunca fue 🏃', 'Escondió el control remoto en Navidad 📺', 'Envolvió un regalo con papel periódico 📰',
  'Se robó la estrella del árbol ⭐',
];
const EMOJIS = [
  {e: '🎅🛷', r: ['trineo']}, {e: '⛄❄️', r: ['muñeco de nieve', 'muneco de nieve', 'monigote']}, {e: '🌟🎄', r: ['estrella']},
  {e: '🦌🔴👃', r: ['rodolfo', 'reno', 'nariz roja']}, {e: '🧦🎁', r: ['calcetin', 'media', 'bota']}, {e: '🍪🥛', r: ['galletas con leche', 'galleta', 'galletas']},
  {e: '🔔🔔', r: ['campanas', 'campana', 'cascabel', 'cascabeles']}, {e: '👶🌟🐑', r: ['nacimiento', 'pesebre', 'belen', 'belén']},
  {e: '🎆🥂🕛', r: ['año nuevo', 'ano nuevo', 'fin de año']}, {e: '👑👑👑🐪', r: ['reyes magos', 'reyes']}, {e: '🍗🍷🎄', r: ['cena navideña', 'cena de navidad', 'cena']},
  {e: '🎁📜✍️', r: ['carta a santa', 'carta', 'lista de regalos']}, {e: '🧝🔨🎁', r: ['duende', 'elfo', 'taller']}, {e: '🏠🔥🧱', r: ['chimenea']},
  {e: '❄️🌨️☃️', r: ['nieve', 'nevada', 'invierno']}, {e: '🍞🍫', r: ['panetón', 'paneton', 'panettone']}, {e: '🥛🍫☕', r: ['chocolatada', 'chocolate caliente', 'chocolate']},
  {e: '🌿💋', r: ['muérdago', 'muerdago']}, {e: '🎶⛪🌙', r: ['misa de gallo', 'villancico', 'villancicos']}, {e: '🎇🎆', r: ['fuegos artificiales', 'cohetes', 'pirotecnia']},
];
const DESEOS = ['un abrazo de 10 segundos 🤗', 'un panetón entero 🍞', 'una chocolatada caliente ☕', 'un meme dedicado 😂', 'un sticker personalizado 🎨',
  'una canción con su nombre 🎶', 'un elogio sincero 💬', 'un reno de peluche 🦌', 'un viaje imaginario al Polo Norte ✈️', 'pizza para todo el grupo 🍕'];

/* ─────────────── Juegos grupales ─────────────── */

// 🦌 Carrera de trineos
async function correrTrineo(conn, chat, key) {
  const t = G.trineo[chat];
  const META = 16;
  const corredores = t.jugadores.map((jid, i) => ({jid, reno: RENOS[i % RENOS.length], pos: 0, congelado: 0}));
  const mentions = t.jugadores;
  const pista = (c) => {
    const p = Math.min(META, c.pos);
    return `${c.congelado ? '🧊' : '🛷'}${'·'.repeat(p)}🦌${'·'.repeat(META - p)}🏁`;
  };
  const tablero = (evento, ronda) => `${CABECERA}\n\n🦌 *CARRERA DE TRINEOS* · vuelta ${ronda}\n\n${corredores.map((c) => `${pista(c)}\n*${c.reno}* ${tag(c.jid)}`).join('\n\n')}${evento ? `\n\n📣 ${evento}` : ''}`;
  let ronda = 0;
  let llegada = [];
  while (llegada.length < corredores.length && ronda < 25) {
    ronda++;
    let evento = '';
    for (const c of corredores) {
      if (c.pos >= META) continue;
      if (c.congelado) {
        c.congelado--;
        continue;
      }
      c.pos += rand(0, 3);
    }
    const quien = elegir(corredores.filter((c) => c.pos < META) || corredores);
    const s = Math.random();
    if (quien && s < 0.18) {
      quien.congelado = 1;
      evento = `❄️ ¡Una ventisca congeló a *${quien.reno}*!`;
    } else if (quien && s < 0.36) {
      quien.pos += 3;
      evento = `🍪 *${quien.reno}* comió una galleta mágica: ¡TURBO! 🚀`;
    } else if (quien && s < 0.46) {
      quien.pos = Math.max(0, quien.pos - 2);
      evento = `🎁 *${quien.reno}* chocó con un regalo y retrocedió`;
    }
    for (const c of corredores) if (c.pos >= META && !llegada.includes(c)) llegada.push(c);
    await editar(conn, chat, key, tablero(evento, ronda), mentions);
    if (llegada.length) break;
    await dormir(1300);
  }
  // orden final: los que llegaron primero, después por posición
  const orden = [...llegada, ...corredores.filter((c) => !llegada.includes(c)).sort((a, b) => b.pos - a.pos)];
  const premios = [100 + 25 * corredores.length, 60, 30];
  const lineas = orden.map((c, i) => {
    const g = premios[i] || 10;
    ganar(usuario(c.jid), g);
    return `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} *${c.reno}* ${tag(c.jid)} · +${g} 🍪`;
  });
  await dormir(1200);
  await editar(conn, chat, key, `${CABECERA}\n\n🏁 *¡CARRERA TERMINADA!*\n\n${lineas.join('\n')}\n\n🎉 ¡Felicidades a ${tag(orden[0].jid)} y su reno *${orden[0].reno}*!`, mentions);
  delete G.trineo[chat];
}

// ❄️ Guerra de bolas de nieve por equipos
async function pelearGuerra(conn, chat, key) {
  const g = G.guerra[chat];
  const rojo = g.rojo;
  const verde = g.verde;
  const mentions = [...rojo, ...verde];
  let vr = 100;
  let vv = 100;
  const log = [];
  const panel = (titulo) => `${CABECERA}\n\n❄️ *GUERRA DE BOLAS DE NIEVE*\n\n🔴 Rojo (${rojo.length}) ${barra(vr / 100)} ${Math.max(0, vr)}%\n🟢 Verde (${verde.length}) ${barra(vv / 100)} ${Math.max(0, vv)}%\n\n${titulo}\n${log.slice(-3).join('\n')}`;
  let ronda = 0;
  while (vr > 0 && vv > 0 && ronda < 12) {
    ronda++;
    const atacaRojo = Math.random() < 0.5;
    const equipo = atacaRojo ? rojo : verde;
    const rival = atacaRojo ? verde : rojo;
    const a = elegir(equipo);
    const b = elegir(rival);
    const s = Math.random();
    let d = 0;
    let txt;
    if (s < 0.15) {
      txt = `💨 ${tag(b)} esquivó la bola de ${tag(a)}`;
    } else if (s < 0.30) {
      d = rand(25, 35);
      txt = `💥 ¡${tag(a)} le dio en la cara a ${tag(b)}! *CRÍTICO* (-${d}%)`;
    } else if (s < 0.38) {
      d = rand(30, 40);
      txt = `☃️ ¡${tag(a)} lanzó un MUÑECO DE NIEVE entero! (-${d}%)`;
    } else {
      d = rand(10, 20);
      txt = `❄️ ${tag(a)} acertó a ${tag(b)} (-${d}%)`;
    }
    if (atacaRojo) vv -= d;
    else vr -= d;
    log.push(`${atacaRojo ? '🔴' : '🟢'} ${txt}`);
    await editar(conn, chat, key, panel(`⚔️ Ronda ${ronda}`), mentions);
    await dormir(1400);
  }
  const ganaRojo = vr === vv ? Math.random() < 0.5 : vr > vv;
  const ganadores = ganaRojo ? rojo : verde;
  for (const j of ganadores) ganar(usuario(j), 80);
  for (const j of ganaRojo ? verde : rojo) ganar(usuario(j), 15);
  await editar(conn, chat, key, `${panel('🏳️ ¡Se acabó la nieve!')}\n\n🏆 *¡GANA EL EQUIPO ${ganaRojo ? '🔴 ROJO' : '🟢 VERDE'}!*\n${ganadores.map((j) => `• ${tag(j)} +80 🍪`).join('\n')}\n\n_El equipo perdedor se lleva +15 🍪 por participar._`, mentions);
  delete G.guerra[chat];
}

// 🎁 Amigo secreto: ceremonia de intercambio, todo en el grupo
async function ceremoniaAmigo(conn, chat, key) {
  const a = G.amigo[chat];
  const jugadores = mezclar(a.jugadores);
  const mentions = jugadores;
  const pares = jugadores.map((j, i) => [j, jugadores[(i + 1) % jugadores.length]]);
  const hechos = [];
  for (const [da, recibe] of pares) {
    const deseo = elegir(DESEOS);
    const base = `${CABECERA}\n\n🎁 *INTERCAMBIO DE AMIGO SECRETO*\n\n${hechos.join('\n')}${hechos.length ? '\n\n' : ''}`;
    await editar(conn, chat, key, `${base}🥁 ${tag(da)} le regala a... ❓❓❓`, mentions);
    await dormir(1500);
    await editar(conn, chat, key, `${base}🥁 ${tag(da)} le regala a... 🎀🎀🎀`, mentions);
    await dormir(1000);
    hechos.push(`🎁 ${tag(da)} ➜ ${tag(recibe)}\n   _le regala ${deseo}_`);
    ganar(usuario(da), 30);
  }
  await editar(conn, chat, key, `${CABECERA}\n\n🎁 *INTERCAMBIO DE AMIGO SECRETO*\n\n${hechos.join('\n')}\n\n✨ ¡Todos ganaron +30 🍪 por participar!\n🎄 _Ahora cumplan sus regalos en el grupo 😄_`, mentions);
  delete G.amigo[chat];
}

// 👹 Krampus: el que lo invocó arriesga galletas
async function finKrampus(conn, chat, key) {
  const k = G.krampus[chat];
  const atrapan = k.atrapan;
  const mentions = [k.quien, ...atrapan];
  let texto;
  if (atrapan.length >= 3) {
    for (const j of atrapan) ganar(usuario(j), 60);
    ganar(usuario(k.quien), 40);
    texto = `⛓️ *¡ATRAPARON AL KRAMPUS!*\n\n${atrapan.map((j) => `• ${tag(j)} +60 🍪`).join('\n')}\n• ${tag(k.quien)} (lo invocó) +40 🍪\n\n🎉 El Krampus soltó su saco de galletas.`;
  } else {
    const n = perder(usuario(k.quien), 50);
    for (const j of atrapan) ganar(usuario(j), 20);
    texto = `👹 *EL KRAMPUS ESCAPÓ…*\n\nSolo ${atrapan.length} lo intentaron (necesitaban 3).\n${n ? `Se llevó *${n}* 🍪 de ${tag(k.quien)} por invocarlo 😈` : `Quiso llevarse las galletas de ${tag(k.quien)}… pero no tenía ni una 😅`}${atrapan.length ? `\n\n${atrapan.map((j) => `• ${tag(j)} +20 🍪 por valiente`).join('\n')}` : ''}`;
  }
  await editar(conn, chat, key, `${CABECERA}\n\n${texto}`, mentions);
  delete G.krampus[chat];
}

/* ─────────────── Hornear galletas (juego de reflejos) ─────────────── */

const HORNO_MS = 16000; // de 0% a 100%
const zona = (p) => p >= 74 && p <= 82 ? 'perfecta' : p >= 64 && p <= 89 ? 'buena' : p < 64 ? 'cruda' : 'quemada';
function dibujoHorno(p) {
  const color = p < 40 ? '⚪' : p < 64 ? '🟡' : p <= 89 ? '🟠' : '⚫';
  return `🔥 *HORNO*\n\n  ${color}${color}${color}\n  ${color}🍪${color}\n  ${color}${color}${color}\n\n🌡️ ${barra(p / 100, 12)} *${Math.min(100, Math.round(p))}%*\n_Zona dorada: 74% – 82%_`;
}

/* ─────────────── Handler ─────────────── */

const handler = async (m, {conn, args, text, usedPrefix, command, participants, isOwner, isROwner}) => {
  const p = usedPrefix;
  const cmd = command.toLowerCase();
  if (!m.isGroup) return; // por si acaso: nunca en privado
  const terminado = Date.now() > FIN_EVENTO.getTime();
  if (terminado && !/^(navidad|menunavidad|galletas|misgalletas|topnavidad|sorteonavidad|cuentaregresiva)$/.test(cmd)) {
    throw `${CABECERA}\n\n🎄 El evento de Navidad ya terminó. ¡Gracias por participar!`;
  }
  const user = usuario(m.sender);
  const pie = () => `\n\n> 🍪 *${user.galletas}*  ·  🎟️ *${user.ticketsNav}*`;
  const chat = m.chat;

  switch (cmd) {
    /* ───── Menú ───── */
    case 'navidad':
    case 'menunavidad': {
      return m.reply(`${CABECERA}

🍪 *Junta galletas, juega con tu grupo y gana*
*tickets para el sorteo de bots.*

╭─ 🎁 \`GANAR GALLETAS\`
│ \`${p}calcetin\` · abre tu calcetín (diario)
│ \`${p}abrirregalo\` · abre un regalo (cada 30 min)
│ \`${p}hornear\` · ¡sácalas en el punto exacto con \`${p}ya\`!
╰───────────────

╭─ 🦌 \`JUEGOS DEL GRUPO\`
│ \`${p}trineo\` · carrera de renos (\`${p}subir\`)
│ \`${p}guerranieve\` · rojo vs verde (\`${p}equipo rojo\`)
│ \`${p}arbol\` · el árbol del grupo (\`${p}adornar\`)
│ \`${p}krampus\` · ¡atrápenlo entre 3! (\`${p}atrapar\`)
│ \`${p}amigosecreto\` · intercambio (\`${p}participar\`)
│ \`${p}emojinavidad\` · adivina el emoji
╰───────────────

╭─ ❄️ \`ENTRE USUARIOS\`
│ \`${p}bolanieve @usuario\` · róbale galletas
│ \`${p}regalargalletas @usuario 50\`
│ \`${p}estrella 50\` · ¿dónde quedó la estrella?
╰───────────────

╭─ 🎅 \`DIVERSIÓN\`
│ \`${p}listasanta @usuario\` · ¿bueno o malo?
│ \`${p}cuentaregresiva\` · cuánto falta
╰───────────────

╭─ 🎟️ \`TICKETS Y SORTEO\`
│ \`${p}galletas\` · \`${p}navperfil\` · \`${p}topnavidad\`
│ \`${p}tickets\` · ${PRECIO_TICKET} 🍪 = 1 🎟️
╰───────────────

🎁 *Más tickets = más probabilidades de ganar tu bot.*
⏳ El evento termina el *28 de diciembre* a medianoche.`);
    }

    /* ───── Calcetín diario ───── */
    case 'calcetin':
    case 'calcetín':
    case 'media': {
      esperar(user, 'calcetin', '🧦 Tu calcetín todavía está vacío.');
      const s = Math.random();
      let final;
      if (s < 0.05) {
        user.ticketsNav += 1;
        final = `🎟️ *¡UN TICKET DORADO!*\nSanta dejó un ticket al fondo del calcetín.`;
      } else if (s < 0.15) {
        user.carbonNav++;
        const n = ganar(user, 10);
        final = `🪨 *Carbón…*\nAlguien se portó mal este año 😅\n_Igual Santa te dejó +${n} 🍪 de consuelo._`;
      } else {
        const n = ganar(user, rand(50, 120));
        final = `🍪 *¡${n} galletas recién horneadas!*`;
      }
      await animar(conn, m, [
        `${CABECERA}\n\n🧦 Descuelgas tu calcetín de la chimenea...`,
        `${CABECERA}\n\n🧦 Metes la mano...\n🤏 Sientes algo al fondo...`,
        `${CABECERA}\n\n🧦 Lo sacas despacio...\n✨ ✨ ✨`,
        `${CABECERA}\n\n🧦 *TU CALCETÍN NAVIDEÑO*\n\n${final}${pie()}`,
      ]);
      return;
    }

    /* ───── Regalo con rarezas ───── */
    case 'abrirregalo':
    case 'regalonavidad': {
      esperar(user, 'regalo', '🎁 Los duendes aún están envolviendo tu regalo.');
      const total = REGALOS.reduce((s, r) => s + r.peso, 0);
      let x = Math.random() * total;
      const R = REGALOS.find((r) => (x -= r.peso) < 0) || REGALOS[0];
      const item = elegir(R.items);
      const n = ganar(user, rand(...R.g));
      if (R.ticket) user.ticketsNav += R.ticket;
      user.regalosNav++;
      await animar(conn, m, [
        `${CABECERA}\n\n🎁 Agitas el regalo... *suena algo adentro*`,
        `${CABECERA}\n\n🎀 Le quitas el lazo...\n${barra(0.3)}`,
        `${CABECERA}\n\n📦 Rompes el papel...\n${barra(0.7)}`,
        `${CABECERA}\n\n${R.e}${R.e}${R.e} *${R.r.toUpperCase()}* ${R.e}${R.e}${R.e}\n${barra(1)}`,
        `${CABECERA}\n\n${R.e} *REGALO ${R.r.toUpperCase()}*\n\n${item}\n+${n} 🍪${R.ticket ? `  ·  +${R.ticket} 🎟️` : ''}${pie()}`,
      ], {pausa: 950});
      return;
    }

    /* ───── Hornear (reflejos) ───── */
    case 'hornear': {
      if (G.hornos[m.sender]) throw `🍪 Ya tienes galletas en el horno. ¡Sácalas con \`${p}ya\`!`;
      esperar(user, 'hornear', '🔥 El horno se está enfriando.');
      const inicio = Date.now() + 1500;
      const msg = await conn.sendMessage(chat, {text: `${CABECERA}\n\n🍪 Metes las galletas al horno...\n\n👉 Escribe *${p}ya* cuando lleguen a la *zona dorada* (74% – 82%).\n¡Ni crudas ni quemadas!`}, {quoted: m});
      const h = G.hornos[m.sender] = {inicio, key: msg.key, chat, listo: false};
      (async () => {
        await dormir(1500);
        while (!h.listo) {
          const pct = (Date.now() - h.inicio) / HORNO_MS * 100;
          if (pct > 104) break;
          await editar(conn, chat, h.key, `${CABECERA}\n\n${dibujoHorno(pct)}\n\n👉 *${p}ya*`);
          await dormir(1300);
        }
        if (!h.listo) {
          h.listo = true;
          delete G.hornos[m.sender];
          const n = perder(user, 15);
          await editar(conn, chat, h.key, `${CABECERA}\n\n${dibujoHorno(100)}\n\n💨🔥 *¡SE QUEMARON!*\nTe olvidaste de sacarlas y perdiste *${n}* 🍪${pie()}`);
        }
      })().catch(() => {});
      return;
    }

    case 'ya':
    case 'sacarhorno': {
      const h = G.hornos[m.sender];
      if (!h || h.listo) throw `🍪 No tienes nada en el horno. Empieza con \`${p}hornear\``;
      h.listo = true;
      delete G.hornos[m.sender];
      const pct = Math.max(0, (Date.now() - h.inicio) / HORNO_MS * 100);
      const z = zona(pct);
      let res;
      if (z === 'perfecta') res = `🌟 *¡PERFECTAS!* Doradas y crujientes.\n+${ganar(user, 90)} 🍪`;
      else if (z === 'buena') res = `😋 *¡Ricas!* Casi perfectas.\n+${ganar(user, 45)} 🍪`;
      else if (z === 'cruda') res = `🥣 *Crudas...* Todavía era masa.\n+${ganar(user, 10)} 🍪`;
      else res = `💨 *Quemadas...* Huelen a carbón.\nPerdiste *${perder(user, 15)}* 🍪`;
      await editar(conn, h.chat, h.key, `${CABECERA}\n\n${dibujoHorno(pct)}\n\n🧤 Las sacaste al *${Math.min(100, Math.round(pct))}%*\n${res}${pie()}`);
      return;
    }

    /* ───── Carrera de trineos ───── */
    case 'trineo':
    case 'carreratrineo': {
      if (G.trineo[chat]) throw `🦌 Ya hay una carrera. Súbete con \`${p}subir\``;
      G.trineo[chat] = {jugadores: [m.sender], abierta: true};
      const t = G.trineo[chat];
      const msg = await conn.sendMessage(chat, {text: `${CABECERA}\n\n🦌 *CARRERA DE TRINEOS*\n\n🛷 ${tag(m.sender)} prepara su trineo.\n👉 Escribe *${p}subir* para correr (máx. 8)\n⏳ Sale en *40 segundos*\n\n🏆 1.º +${100 + 25 * 2} 🍪 o más · 2.º +60 · 3.º +30`, mentions: [m.sender]}, {quoted: m});
      t.key = msg.key;
      setTimeout(async () => {
        t.abierta = false;
        if (t.jugadores.length < 2) {
          await editar(conn, chat, t.key, `${CABECERA}\n\n🦌 Nadie más se subió… la carrera se canceló ❄️`);
          delete G.trineo[chat];
          return;
        }
        await editar(conn, chat, t.key, `${CABECERA}\n\n🚦 ¡EN SUS MARCAS!`, t.jugadores);
        await dormir(900);
        await editar(conn, chat, t.key, `${CABECERA}\n\n🚦 ¡LISTOS!`, t.jugadores);
        await dormir(900);
        correrTrineo(conn, chat, t.key).catch(() => delete G.trineo[chat]);
      }, 40 * SEG);
      return;
    }

    case 'subir': {
      const t = G.trineo[chat];
      if (!t || !t.abierta) throw `🦌 No hay ninguna carrera abierta. Empieza una con \`${p}trineo\``;
      if (t.jugadores.includes(m.sender)) throw '🛷 Ya estás en la carrera.';
      if (t.jugadores.length >= 8) throw '🛷 La carrera está llena (8 trineos).';
      t.jugadores.push(m.sender);
      await editar(conn, chat, t.key, `${CABECERA}\n\n🦌 *CARRERA DE TRINEOS*\n\n${t.jugadores.map((j, i) => `🛷 *${RENOS[i]}* — ${tag(j)}`).join('\n')}\n\n👉 Escribe *${p}subir* para correr (máx. 8)\n⏳ ¡Sale en unos segundos!`, t.jugadores);
      return m.react('🛷');
    }

    /* ───── Guerra de bolas de nieve ───── */
    case 'guerranieve':
    case 'guerradenieve': {
      if (G.guerra[chat]) throw `❄️ Ya hay una guerra. Únete con \`${p}equipo rojo\` o \`${p}equipo verde\``;
      G.guerra[chat] = {rojo: [], verde: [], abierta: true};
      const g = G.guerra[chat];
      const panelLobby = () => `${CABECERA}\n\n❄️ *GUERRA DE BOLAS DE NIEVE*\n\n🔴 *Equipo Rojo:* ${g.rojo.map(tag).join(', ') || '—'}\n🟢 *Equipo Verde:* ${g.verde.map(tag).join(', ') || '—'}\n\n👉 \`${p}equipo rojo\` o \`${p}equipo verde\`\n⏳ Empieza en *45 segundos*\n🏆 El equipo ganador: +80 🍪 cada uno`;
      const msg = await conn.sendMessage(chat, {text: panelLobby()}, {quoted: m});
      g.key = msg.key;
      g.panel = panelLobby;
      setTimeout(async () => {
        g.abierta = false;
        if (!g.rojo.length || !g.verde.length) {
          await editar(conn, chat, g.key, `${CABECERA}\n\n❄️ Hace falta al menos 1 persona en cada equipo. La guerra se canceló.`);
          delete G.guerra[chat];
          return;
        }
        pelearGuerra(conn, chat, g.key).catch(() => delete G.guerra[chat]);
      }, 45 * SEG);
      return;
    }

    case 'equipo': {
      const g = G.guerra[chat];
      if (!g || !g.abierta) throw `❄️ No hay ninguna guerra abierta. Empieza una con \`${p}guerranieve\``;
      const lado = sinTildes(args[0]);
      if (!['rojo', 'verde'].includes(lado)) throw `❄️ Elige: \`${p}equipo rojo\` o \`${p}equipo verde\``;
      g.rojo = g.rojo.filter((j) => j !== m.sender);
      g.verde = g.verde.filter((j) => j !== m.sender);
      g[lado].push(m.sender);
      await editar(conn, chat, g.key, g.panel(), [...g.rojo, ...g.verde]);
      return m.react(lado === 'rojo' ? '🔴' : '🟢');
    }

    /* ───── Árbol del grupo ───── */
    case 'arbol':
    case 'árbol':
    case 'adornar': {
      const a = arbolDe(chat);
      const tam = 3 + a.nivel; // filas
      const total = tam * tam; // 1 + 3 + 5 + ... = filas²
      const dibujar = (adornos, estrella, luces = 0) => {
        const filas = [];
        let k = 0;
        for (let f = 0; f < tam; f++) {
          const ancho = 2 * f + 1;
          let fila = '';
          for (let c = 0; c < ancho; c++) {
            const ad = adornos[k++];
            fila += ad ? (luces ? elegir(['🔴', '🟡', '🔵', '🟢', '🟣', '✨']) : ad) : '🌲';
          }
          filas.push('　'.repeat(tam - 1 - f) + fila);
        }
        return `${'　'.repeat(tam - 1)}${estrella ? '⭐' : '☆'}\n${filas.join('\n')}\n${'　'.repeat(tam - 1)}🟫`;
      };
      if (cmd !== 'adornar') {
        return m.reply(`${CABECERA}\n\n🎄 *EL ÁRBOL DEL GRUPO* · nivel ${a.nivel}\n\n${dibujar(a.adornos, false)}\n\n✨ Adornos: *${a.adornos.length}/${total}*\n👉 Cada uno puede colgar un adorno cada 2 horas con \`${p}adornar\`\n🎁 Cuando el árbol se llene, TODOS los que ayudaron ganan galletas.`);
      }
      esperar(user, 'adornar', '🎄 Ya colgaste un adorno hace poco.');
      const ad = elegir(ADORNOS);
      a.adornos.push(ad);
      a.quienes[m.sender] = (a.quienes[m.sender] || 0) + 1;
      user.adornosNav++;
      const n = ganar(user, 15);
      if (a.adornos.length < total) {
        await animar(conn, m, [
          `${CABECERA}\n\n🎄 ${tag(m.sender)} sube a la escalera con un ${ad}...`,
          `${CABECERA}\n\n🎄 *EL ÁRBOL DEL GRUPO* · nivel ${a.nivel}\n\n${dibujar(a.adornos, false)}\n\n${ad} ¡${tag(m.sender)} colgó un adorno! +${n} 🍪\n✨ Adornos: *${a.adornos.length}/${total}*\n👉 \`${p}adornar\``,
        ], {mentions: [m.sender]});
        return;
      }
      // ¡Completo! Se encienden las luces
      const ayudantes = Object.keys(a.quienes);
      const premio = 60 + 20 * a.nivel;
      for (const j of ayudantes) ganar(usuario(j), premio);
      const cuadros = [
        `${CABECERA}\n\n🎄 ${tag(m.sender)} colgó el ÚLTIMO adorno...\n\n${dibujar(a.adornos, false)}`,
        `${CABECERA}\n\n⭐ ¡Alguien sube la estrella!\n\n${dibujar(a.adornos, true)}`,
        `${CABECERA}\n\n💡 ¡SE ENCIENDEN LAS LUCES!\n\n${dibujar(a.adornos, true, 1)}`,
        `${CABECERA}\n\n💡 ¡SE ENCIENDEN LAS LUCES!\n\n${dibujar(a.adornos, true, 1)}`,
        `${CABECERA}\n\n🎉 *¡EL ÁRBOL DEL GRUPO ESTÁ COMPLETO!* 🎉\n\n${dibujar(a.adornos, true, 1)}\n\n🎁 Todos los que ayudaron ganan *+${premio}* 🍪:\n${ayudantes.map((j) => `• ${tag(j)} (${a.quienes[j]} adorno${a.quienes[j] > 1 ? 's' : ''})`).join('\n')}\n\n🌲 Ahora pueden decorar un árbol más grande (nivel ${a.nivel + 1}).`,
      ];
      a.nivel++;
      a.adornos = [];
      a.quienes = {};
      await animar(conn, m, cuadros, {mentions: [m.sender, ...ayudantes], pausa: 1100});
      return;
    }

    /* ───── Krampus ───── */
    case 'krampus': {
      if (G.krampus[chat]) throw `👹 ¡El Krampus ya está aquí! Atrápenlo con \`${p}atrapar\``;
      const ultimo = (global.db.data.chats[chat] || {}).krampusNav || 0;
      if (Date.now() - ultimo < 30 * MIN) throw `👹 El Krampus está descansando. Vuelve en *${tiempo(ultimo + 30 * MIN - Date.now())}*.`;
      (global.db.data.chats[chat] || (global.db.data.chats[chat] = {})).krampusNav = Date.now();
      G.krampus[chat] = {quien: m.sender, atrapan: []};
      const k = G.krampus[chat];
      k.key = await animar(conn, m, [
        `${CABECERA}\n\n🌫️ ${tag(m.sender)} dijo su nombre tres veces...`,
        `${CABECERA}\n\n🌫️ Algo se mueve en el tejado...\n⛓️ Se escuchan cadenas...`,
        `${CABECERA}\n\n👹 *¡EL KRAMPUS APARECIÓ!* 👹\n\n🎒 Trae un saco lleno de galletas robadas.\n👉 ¡Escriban *${p}atrapar*! Necesitan *3 personas* en *30 segundos*.\n\n⚠️ Si escapa, se lleva galletas de ${tag(m.sender)} 😈`,
      ], {mentions: [m.sender], pausa: 1100});
      setTimeout(() => finKrampus(conn, chat, k.key).catch(() => delete G.krampus[chat]), 30 * SEG);
      return;
    }

    case 'atrapar': {
      const k = G.krampus[chat];
      if (!k) throw `👹 No hay ningún Krampus suelto. Invócalo con \`${p}krampus\` (si te atreves)`;
      if (k.atrapan.includes(m.sender)) throw '⛓️ Ya lo estás sujetando.';
      k.atrapan.push(m.sender);
      await editar(conn, chat, k.key, `${CABECERA}\n\n👹 *¡EL KRAMPUS ESTÁ EN EL GRUPO!*\n\n⛓️ Sujetándolo (${k.atrapan.length}/3):\n${k.atrapan.map((j) => `• ${tag(j)}`).join('\n')}\n\n👉 ¡Más rápido! *${p}atrapar*`, [k.quien, ...k.atrapan]);
      return m.react('⛓️');
    }

    /* ───── Amigo secreto ───── */
    case 'amigosecreto': {
      if (G.amigo[chat]) throw `🎁 Ya hay un intercambio. Entra con \`${p}participar\``;
      G.amigo[chat] = {jugadores: [m.sender], abierta: true};
      const a = G.amigo[chat];
      const msg = await conn.sendMessage(chat, {text: `${CABECERA}\n\n🎁 *AMIGO SECRETO DEL GRUPO*\n\nEl bot sortea quién le regala a quién y lo revela aquí mismo, uno por uno 🥁\n\n👉 Escribe *${p}participar* (mínimo 3)\n⏳ El sorteo es en *60 segundos*\n🍪 Todos ganan +30 galletas`}, {quoted: m});
      a.key = msg.key;
      setTimeout(async () => {
        a.abierta = false;
        if (a.jugadores.length < 3) {
          await editar(conn, chat, a.key, `${CABECERA}\n\n🎁 Hacían falta al menos 3 personas. El amigo secreto se canceló.`);
          delete G.amigo[chat];
          return;
        }
        ceremoniaAmigo(conn, chat, a.key).catch(() => delete G.amigo[chat]);
      }, 60 * SEG);
      return;
    }

    case 'participar': {
      const a = G.amigo[chat];
      if (!a || !a.abierta) throw `🎁 No hay ningún amigo secreto abierto. Empieza uno con \`${p}amigosecreto\``;
      if (a.jugadores.includes(m.sender)) throw '🎁 Ya estás participando.';
      a.jugadores.push(m.sender);
      await editar(conn, chat, a.key, `${CABECERA}\n\n🎁 *AMIGO SECRETO DEL GRUPO*\n\n👥 Participan (${a.jugadores.length}):\n${a.jugadores.map((j) => `🎀 ${tag(j)}`).join('\n')}\n\n👉 *${p}participar* · ⏳ ¡El sorteo es pronto!`, a.jugadores);
      return m.react('🎁');
    }

    /* ───── Emoji navideño ───── */
    case 'emojinavidad':
    case 'adivinaemoji': {
      const actual = G.emoji[chat];
      if (actual && Date.now() < actual.vence) throw `🧩 Ya hay uno activo: ${actual.e}\n> Escribe la respuesta directamente en el chat.`;
      const e = elegir(EMOJIS);
      const msg = await conn.sendMessage(chat, {text: `${CABECERA}\n\n🧩 *ADIVINA EL EMOJI NAVIDEÑO*\n\n         ${e.e}\n\n✍️ ¡El primero que *escriba la respuesta* en el chat gana *50* 🍪!\n⏳ 60 segundos`}, {quoted: m});
      G.emoji[chat] = {...e, key: msg.key, vence: Date.now() + 60 * SEG};
      const yo = G.emoji[chat];
      setTimeout(async () => {
        if (G.emoji[chat] !== yo) return;
        delete G.emoji[chat];
        await editar(conn, chat, yo.key, `${CABECERA}\n\n🧩 *ADIVINA EL EMOJI NAVIDEÑO*\n\n         ${yo.e}\n\n⏰ ¡Se acabó el tiempo! Era: *${yo.r[0]}*`);
      }, 60 * SEG);
      return;
    }

    /* ───── Bola de nieve ───── */
    case 'bolanieve':
    case 'boladenieve': {
      const v = m.mentionedJid?.[0] || m.quoted?.sender;
      if (!v) throw `❄️ Menciona a quién le lanzas la bola.\n> Ejemplo: \`${p}bolanieve @usuario\``;
      if (numero(v) === numero(m.sender)) throw '❄️ No puedes lanzarte una bola a ti mismo... bueno, sí, pero duele 😅';
      esperar(user, 'bolanieve', '🧤 Tus manos están congeladas.');
      const vu = usuario(v);
      const s = Math.random();
      let final;
      if (s < 0.2) {
        final = `💨 ${tag(v)} *¡LA ESQUIVÓ!* con un salto de ninja 🥷`;
      } else if (s < 0.35) {
        const n = perder(user, rand(10, 25));
        vu.galletas += n;
        final = `🔄 ${tag(v)} la atrapó en el aire y te la devolvió 😱\nTe quitó *${n}* 🍪`;
      } else if (s < 0.5) {
        const n = perder(vu, rand(25, 45));
        user.galletas += n;
        vu.nievesNav++;
        final = `💥 *¡EN TODA LA CARA!* 🥶\n${tag(v)} soltó *${n}* 🍪 y tú las recogiste`;
      } else {
        const n = perder(vu, rand(8, 20));
        user.galletas += n;
        vu.nievesNav++;
        final = `❄️ *¡IMPACTO!* Le diste a ${tag(v)}\nSe le cayeron *${n}* 🍪`;
      }
      const ida = (k) => `🫲${'·'.repeat(k)}❄️${'·'.repeat(6 - k)}🧍`;
      await animar(conn, m, [
        `${CABECERA}\n\n☃️ ${tag(m.sender)} hace una bola de nieve...`,
        `${CABECERA}\n\n🎯 Apunta a ${tag(v)}...\n\n${ida(0)}`,
        `${CABECERA}\n\n🎯 ¡La lanza!\n\n${ida(3)}`,
        `${CABECERA}\n\n🎯 ¡La lanza!\n\n${ida(6)}`,
        `${CABECERA}\n\n❄️ *BOLA DE NIEVE*\n${tag(m.sender)} ➜ ${tag(v)}\n\n${final}${pie()}`,
      ], {mentions: [m.sender, v], pausa: 750});
      return;
    }

    /* ───── Estrella (¿dónde quedó?) ───── */
    case 'estrella': {
      if (G.estrella[m.sender]) throw `⭐ Ya estás jugando. Responde con \`${p}elegir 1\`, \`2\` o \`3\``;
      const apuesta = parseInt(args[0]);
      if (!apuesta || apuesta < 10) throw `⭐ Apuesta al menos 10 🍪.\n> Ejemplo: \`${p}estrella 50\`\nGanas *x2.5* si adivinas dónde quedó la estrella.`;
      if (apuesta > 500) throw '⭐ Máximo *500* 🍪 por juego.';
      if (user.galletas < apuesta) throw `⭐ No tienes suficientes galletas. Tienes *${user.galletas}*.`;
      esperar(user, 'estrella', '⭐ Los duendes están barajando.');
      user.galletas -= apuesta;
      let pos = rand(0, 2);
      const fila = (mostrar, swap) => [0, 1, 2].map((i) => mostrar && i === pos ? '⭐' : '🎁').join('   ') + (swap ? `\n${swap}` : '');
      const cuadros = [`${CABECERA}\n\n⭐ Mira bien dónde está la estrella...\n\n${fila(true)}\n1️⃣   2️⃣   3️⃣`, `${CABECERA}\n\n🎀 La tapamos...\n\n${fila(false)}\n1️⃣   2️⃣   3️⃣`];
      for (let i = 0; i < 5; i++) {
        const a = rand(0, 2);
        let b = rand(0, 1);
        if (b >= a) b++;
        if (pos === a) pos = b;
        else if (pos === b) pos = a;
        const flecha = `${'　　 '.repeat(Math.min(a, b))}↔️ ${Math.min(a, b) + 1} con ${Math.max(a, b) + 1}`;
        cuadros.push(`${CABECERA}\n\n🌀 ¡Barajando! (${i + 1}/5)\n\n${fila(false, flecha)}`);
      }
      cuadros.push(`${CABECERA}\n\n❓ *¿DÓNDE QUEDÓ LA ESTRELLA?*\n\n${fila(false)}\n1️⃣   2️⃣   3️⃣\n\n👉 Responde \`${p}elegir 1\`, \`${p}elegir 2\` o \`${p}elegir 3\` (30 s)\n💰 Apuesta: *${apuesta}* 🍪 · premio *${Math.floor(apuesta * 2.5)}* 🍪`);
      const key = await animar(conn, m, cuadros, {pausa: 800});
      G.estrella[m.sender] = {pos, apuesta, key, chat};
      setTimeout(async () => {
        const e = G.estrella[m.sender];
        if (!e || e.key !== key) return;
        delete G.estrella[m.sender];
        await editar(conn, chat, key, `${CABECERA}\n\n⏰ No elegiste a tiempo...\nLa estrella estaba en el *${pos + 1}*: ${[0, 1, 2].map((i) => i === pos ? '⭐' : '🎁').join('   ')}\nPerdiste *${apuesta}* 🍪`);
      }, 30 * SEG);
      return;
    }

    case 'elegir': {
      const e = G.estrella[m.sender];
      if (!e) throw `⭐ No estás jugando. Empieza con \`${p}estrella 50\``;
      const n = parseInt(args[0]);
      if (![1, 2, 3].includes(n)) throw `⭐ Elige 1, 2 o 3: \`${p}elegir 2\``;
      delete G.estrella[m.sender];
      const abre = [0, 1, 2].map((i) => i === n - 1 ? (i === e.pos ? '⭐' : '💨') : '🎁').join('   ');
      const todo = [0, 1, 2].map((i) => i === e.pos ? '⭐' : '🎁').join('   ');
      await editar(conn, e.chat, e.key, `${CABECERA}\n\n🎀 Abres el regalo *${n}*...\n\n${abre}`);
      await dormir(1200);
      let res;
      if (n - 1 === e.pos) {
        const premio = Math.floor(e.apuesta * 2.5);
        user.galletas += premio;
        res = `🌟 *¡LA ENCONTRASTE!* +${premio} 🍪`;
      } else res = `😢 Ahí no estaba. Perdiste *${e.apuesta}* 🍪`;
      await editar(conn, e.chat, e.key, `${CABECERA}\n\n${todo}\n\n${res}${pie()}`);
      return;
    }

    /* ───── Lista de Santa ───── */
    case 'listasanta':
    case 'buenoomalo': {
      const v = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
      esperar(user, 'listasanta', '📜 Santa está revisando otras listas.');
      const pct = rand(0, 100);
      const bueno = pct >= 50;
      const razones = mezclar(bueno ? BUENO : MALO).slice(0, 2);
      await animar(conn, m, [
        `${CABECERA}\n\n🎅 Santa saca su lista gigante...\n📜📜📜`,
        `${CABECERA}\n\n🔎 Buscando a ${tag(v)}...\n${barra(0.4)}`,
        `${CABECERA}\n\n🔎 Buscando a ${tag(v)}...\n${barra(0.8)}`,
        `${CABECERA}\n\n🎅 *LA LISTA DE SANTA*\n\n👤 ${tag(v)}\n${bueno ? '😇' : '😈'} *${bueno ? 'NIÑO BUENO' : 'NIÑO MALO'}* · ${bueno ? pct : 100 - pct}%\n${barra(pct / 100)} 😇\n\n📝 *Notas de Santa:*\n${razones.map((r) => `• ${r}`).join('\n')}\n\n${bueno ? '🎁 Este año sí recibe regalo.' : '🪨 Este año... carbón. ¡Todavía está a tiempo!'}`,
      ], {mentions: [v], pausa: 950});
      return;
    }

    /* ───── Cuenta regresiva ───── */
    case 'cuentaregresiva':
    case 'cuantofalta': {
      const ahora = Date.now();
      const nav = new Date('2026-12-25T05:00:00Z').getTime();
      const anio = new Date('2027-01-01T05:00:00Z').getTime();
      const fmt = (ms) => {
        const d = Math.floor(ms / 86400000);
        const h = Math.floor(ms % 86400000 / 3600000);
        const mi = Math.floor(ms % 3600000 / 60000);
        return `*${d}* días · *${h}* h · *${mi}* min`;
      };
      const relojes = ['🕛', '🕒', '🕕', '🕘'];
      const fin = `${CABECERA}\n\n⏳ *CUENTA REGRESIVA* (hora Perú)\n\n🎄 Navidad: ${ahora < nav ? fmt(nav - ahora) : '*¡YA LLEGÓ! 🎉*'}\n🎆 Año Nuevo: ${ahora < anio ? fmt(anio - ahora) : '*¡FELIZ 2027! 🥂*'}`;
      await animar(conn, m, [...relojes.map((r) => `${CABECERA}\n\n${r} Calculando...`), fin], {pausa: 500});
      return;
    }

    /* ───── Regalar ───── */
    case 'regalargalletas':
    case 'dargalletas': {
      const destino = m.mentionedJid?.[0] || m.quoted?.sender;
      const cantidad = parseInt(args.find((a) => /^\d+$/.test(a)));
      if (!destino || !cantidad) throw `🎁 Uso: \`${p}regalargalletas @usuario 50\``;
      if (numero(destino) === numero(m.sender)) throw '🎁 No puedes regalarte galletas a ti mismo.';
      if (cantidad < 1 || user.galletas < cantidad) throw `🍪 No tienes suficientes. Tienes *${user.galletas}*.`;
      user.galletas -= cantidad;
      usuario(destino).galletas += cantidad;
      return conn.reply(chat, `${CABECERA}\n\n🎁 ${tag(m.sender)} le regaló *${cantidad}* 🍪 a ${tag(destino)}\n🎄 ¡Así se vive la Navidad!`, m, {mentions: [m.sender, destino]});
    }

    /* ───── Info ───── */
    case 'galletas':
    case 'misgalletas': {
      return m.reply(`${CABECERA}\n\n🍪 Galletas: *${user.galletas}*\n🎟️ Tickets: *${user.ticketsNav}*\n\n> Canjea ${PRECIO_TICKET} 🍪 por 1 🎟️ con \`${p}tickets\``);
    }

    case 'navperfil':
    case 'navidadperfil': {
      const v = m.mentionedJid?.[0] || m.sender;
      const u = usuario(v);
      return conn.reply(chat, `${CABECERA}

🎄 *PERFIL NAVIDEÑO*
👤 ${tag(v)}

🍪 Galletas: *${u.galletas}*
🎟️ Tickets: *${u.ticketsNav}*
🎁 Regalos abiertos: *${u.regalosNav}*
🎄 Adornos colgados: *${u.adornosNav}*
❄️ Bolas de nieve recibidas: *${u.nievesNav}*
🪨 Carbón recibido: *${u.carbonNav}*`, m, {mentions: [v]});
    }

    case 'topnavidad':
    case 'topgalletas': {
      const users = global.db.data.users;
      const miembros = new Set((participants || []).map((u) => numero(u.id)));
      const puntos = (u) => (u.ticketsNav || 0) * PRECIO_TICKET + (u.galletas || 0);
      const top = Object.entries(users)
          .filter(([jid, u]) => miembros.has(numero(jid)) && puntos(u) > 0)
          .sort(([, a], [, b]) => puntos(b) - puntos(a))
          .slice(0, 10);
      if (!top.length) throw `🍪 Nadie tiene galletas todavía. ¡Usa \`${p}calcetin\`!`;
      const lista = top.map(([jid, u], i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} ${tag(jid)} — ${u.galletas || 0} 🍪 · ${u.ticketsNav || 0} 🎟️`).join('\n');
      return conn.reply(chat, `${CABECERA}\n\n🏆 *TOP NAVIDAD DEL GRUPO*\n\n${lista}`, m, {mentions: top.map(([jid]) => jid)});
    }

    /* ───── Tickets y sorteo ───── */
    case 'tickets':
    case 'canjeargalletas': {
      if (!args[0]) return m.reply(`${CABECERA}\n\n🎟️ Tienes *${user.ticketsNav}* ticket(s).\n🍪 Tienes *${user.galletas}* galletas.\n\n> Canjea con \`${p}tickets 1\` (${PRECIO_TICKET} 🍪 cada uno)`);
      const cantidad = Math.max(1, parseInt(args[0]) || 1);
      const costo = cantidad * PRECIO_TICKET;
      if (user.galletas < costo) throw `🍪 Necesitas *${costo}* galletas para ${cantidad} ticket(s). Tienes *${user.galletas}*.`;
      user.galletas -= costo;
      user.ticketsNav += cantidad;
      return m.reply(`${CABECERA}\n\n🎟️ Canjeaste *${cantidad}* ticket(s).${pie()}`);
    }

    case 'sorteonavidad': {
      if (!isOwner && !isROwner) throw '🔒 Solo el dueño del bot puede hacer el sorteo.';
      const users = global.db.data.users;
      const cuantos = Math.max(1, Math.min(20, parseInt(args[0]) || 1));
      const miembros = new Set((participants || []).map((u) => numero(u.id)));
      const bolsa = Object.entries(users)
          .filter(([jid, u]) => miembros.has(numero(jid)) && (u.ticketsNav || 0) > 0)
          .map(([jid, u]) => ({jid, tickets: u.ticketsNav}));
      if (!bolsa.length) throw '🎟️ Nadie en este grupo tiene tickets todavía.';
      const totalTickets = bolsa.reduce((s, b) => s + b.tickets, 0);
      const todos = bolsa.map((b) => b.jid);
      const ganadores = [];
      while (ganadores.length < cuantos && bolsa.length) {
        const total = bolsa.reduce((s, b) => s + b.tickets, 0);
        let r = Math.random() * total;
        const i = bolsa.findIndex((b) => (r -= b.tickets) < 0);
        ganadores.push(bolsa.splice(i < 0 ? 0 : i, 1)[0]);
      }
      const cuadros = [`${CABECERA}\n\n🎅 Santa mete todos los tickets en su saco...\n🎟️ En juego: *${totalTickets}*`];
      for (let i = 0; i < 4; i++) cuadros.push(`${CABECERA}\n\n🎡 Girando el saco...\n\n🎟️ ${mezclar(todos).slice(0, 3).map(tag).join('  ·  ')}\n${barra((i + 1) / 4)}`);
      const lista = ganadores.map((g, i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} ${tag(g.jid)} (${g.tickets} 🎟️)`).join('\n');
      cuadros.push(`${CABECERA}

🎉 *¡GRAN SORTEO DE NAVIDAD!* 🎉
🎟️ Tickets en juego: *${totalTickets}*

🏆 *GANADORES:*
${lista}

👑 Escríbanle al dueño para reclamar su bot.
> ¡Gracias a todos por participar! 🎄🎅`);
      await animar(conn, m, cuadros, {mentions: todos, pausa: 1000});
      return;
    }
  }
};

/* ─────────────── Respuestas sin comando (adivina el emoji) ─────────────── */

// ⚠️ En este bot, si "before" devuelve true se SALTAN los comandos de este plugin.
// Por eso siempre devuelve false: solo mira si alguien acertó el emoji y deja pasar todo.
handler.before = async function(m) {
  if (!m.isGroup || !m.text || m.fromMe) return false;
  const e = global.navidad?.emoji?.[m.chat];
  if (!e || Date.now() > e.vence) return false;
  const t = sinTildes(m.text);
  if (/^[#./!]/.test(t)) return false;
  if (!e.r.some((r) => t === sinTildes(r) || t.includes(sinTildes(r)))) return false;
  delete global.navidad.emoji[m.chat];
  const user = usuario(m.sender);
  user.galletas += 50;
  await this.sendMessage(m.chat, {text: `${CABECERA}\n\n🧩 *ADIVINA EL EMOJI NAVIDEÑO*\n\n         ${e.e}\n\n🎉 ¡${tag(m.sender)} acertó: *${e.r[0]}*!\n+50 🍪`, edit: e.key, mentions: [m.sender]}).catch(() => {});
  await m.react('🎉').catch(() => {});
  return false;
};

handler.help = ['navidad', 'calcetin', 'abrirregalo', 'hornear', 'trineo', 'guerranieve', 'arbol', 'adornar', 'krampus', 'amigosecreto', 'emojinavidad', 'bolanieve', 'estrella', 'listasanta', 'cuentaregresiva', 'regalargalletas', 'galletas', 'navperfil', 'topnavidad', 'tickets', 'sorteonavidad'];
handler.tags = ['navidad'];
handler.command = /^(navidad|menunavidad|calcet[ií]n|media|abrirregalo|regalonavidad|hornear|ya|sacarhorno|trineo|carreratrineo|subir|guerranieve|guerradenieve|equipo|[aá]rbol|adornar|krampus|atrapar|amigosecreto|participar|emojinavidad|adivinaemoji|bolanieve|boladenieve|estrella|elegir|listasanta|buenoomalo|cuentaregresiva|cuantofalta|regalargalletas|dargalletas|galletas|misgalletas|navperfil|navidadperfil|topnavidad|topgalletas|tickets|canjeargalletas|sorteonavidad)$/i;
handler.group = true;
export default handler;
