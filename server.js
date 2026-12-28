// Exit online: camere cu cod de patru litere. Serverul ține regulile, paginile doar desenează.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const zlib = require('zlib'), GZ = new Map();
const E = require('./engine.js');
const PUB = path.join(__dirname, 'public'), PORT = process.env.PORT || 8430;
const AB = 'ABCDEFGHJKLMNPRSTUVXZ', rooms = new Map();
// Voce: adresa unui releu (TURN), dacă e pus în setările serverului; fără el, vocea merge doar direct între jucători
const ICE = process.env.TURN_URL ? [{ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USER || '', credential: process.env.TURN_PASS || '' }] : undefined;
const TYPES = { '.html': 'text/html; charset=utf-8', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.js': 'text/javascript; charset=utf-8' };

const newCode = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += AB[crypto.randomInt(AB.length)]; if (!rooms.has(c)) return c; } };
const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
const seat = (r, name, bot) => {
  const tk = [0, 1, 2, 3, 4, 5].find(k => !r.players.some(p => p.tk === k));
  const p = { n: name, tk, bot: !!bot, token: bot ? null : crypto.randomBytes(18).toString('base64url'), conns: new Set() };
  r.players.push(p); return p;
};
// Copia camerei: criptată cu cheia serverului, o păstrează fiecare pagină și o dă înapoi după o repornire
const KEY = crypto.createHash('sha256').update(process.env.SECRET || crypto.randomBytes(32)).digest();
const seal = r => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const d = Buffer.concat([c.update(JSON.stringify({ code: r.code, host: r.host, short: r.short, camp: r.camp, rid: r.rid, seq: r.seq, G: r.G, players: r.players.map(p => ({ n: p.n, tk: p.tk, bot: p.bot, token: p.token })) })), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url');
};
const unseal = t => {
  try {
    const b = Buffer.from(String(t), 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
  } catch { return null; }
};
const VER = E.newGame([{ n: 'a', bot: false, tk: 0 }, { n: 'b', bot: false, tk: 1 }], false, false).v;
const CRE = new Map();
const BOTS = ['Investitorul', 'Inventatorul', 'Negustorul', 'Meșterul', 'Strategul', 'Fondatorul'];
// corpul mesajului e același pentru toți jucătorii; doar «me» diferă și se pune în față
const corp = (r, save, slab) => JSON.stringify({
  rid: r.rid, room: r.code, save, lg: slab ? 1 : undefined,
  lobby: { host: r.host, short: r.short, camp: r.camp, players: r.players.map(p => ({ n: p.n, tk: p.tk, bot: p.bot, on: p.bot || p.conns.size > 0 })) },
  G: r.G ? { ...r.G, deck: undefined, log: slab ? undefined : r.G.log } : null
}).slice(1) + '\n';
const view = (r, me, save) => '{"me":' + me + ',' + corp(r, save, false);
// un flux care nu-și citește mesajele (peste 1 MB în așteptare) e închis, ca să nu umple memoria serverului
const send = (p, res, line) => { if (res.writableLength > 1048576) { p.conns.delete(res); res.destroy(); return; } res.write(line); };
const cast = r => {
  const G = r.G, lk = G ? G.log.length + '|' + (G.log[0] || '') : '', slab = !!G && G.phase === 'move' && lk === r.logK; r.logK = lk;
  if (!r.players.some(p => p.conns.size)) return;
  const save = G && G.phase === 'move' ? undefined : seal(r); let plin = null, mic = null;
  // cât merge pionul, jurnalul neschimbat nu se mai trimite la fiecare pas paginilor care au anunțat că îl țin minte
  r.players.forEach((p, i) => p.conns.forEach(res => send(p, res, '{"me":' + i + ',' + (slab && res.lg ? (mic || (mic = corp(r, save, true))) : (plin || (plin = corp(r, save, false)))))));
};
const humans = r => r.players.filter(p => !p.bot);
function drop(r) { clearTimeout(r.timer); r.players.forEach(p => p.conns.forEach(res => res.end(JSON.stringify({ gone: true }) + '\n'))); rooms.delete(r.code); }

// Mută pionul pas cu pas și joacă în locul calculatorului sau al celui plecat
function pump(r) {
  clearTimeout(r.timer); r.timer = null; r.seen = Date.now(); r.seq++; cast(r);
  const G = r.G; if (!G || G.phase === 'over') return;
  if (G.phase === 'move') { r.timer = setTimeout(() => { E.step(G); pump(r); }, 170); return; }
  const i = E.answerer(G), p = r.players[i];
  const away = !p.bot && p.conns.size === 0;
  if (!p.bot && !away) return;
  const ms = away && G.ask && G.ask.k === 'auc' ? 800 /* licitația nu așteaptă după cine nu mai e conectat */ : away ? (p.afk ? 6000 : 60000) : G.ask && G.ask.k === 'loz' ? 1600 : G.phase === 'end' ? 600 : 450; // pauzele calculatorului: destul cât să vezi ce a făcut, fără să aștepți după el
  r.timer = setTimeout(() => {
    if (!p.bot && p.conns.size > 0) return pump(r);
    if (away && !(G.ask && G.ask.k === 'auc')) p.afk = true;
    if (G.ask && G.ask.k === 'offer') E.choose(G, 'no'); else if (G.ask && G.ask.k === 'auc' && !p.bot) E.choose(G, 'pass'); /* omul plecat nu licitează */ else { const roll = G.phase === 'roll'; E.bot(G); if (roll) r.rid++; }
    pump(r);
  }, ms);
}

function act(r, me, b) {
  r.acted = true;
  const a = String(b.a || ''), p = r.players[me], host = me === r.host, G = r.G, hostP = r.players[r.host];
  const rehost = () => { const k = r.players.indexOf(hostP); r.host = k >= 0 && !hostP.bot ? k : r.players.findIndex(q => !q.bot); };
  const amt = Math.max(0, Math.floor(+b.amt || 0)), op = Math.max(0, Math.floor(+b.op || 0)), t = Math.floor(+b.t), fxa = Math.max(0, Math.floor(+b.fx || 0));
  if (a.startsWith('kick:')) { // gazda scoate din joc un jucător care nu mai e conectat
    const k = +a.slice(5), q = r.players[k];
    if (!host || !G || G.phase === 'over' || !q || k === me || q.bot || q.conns.size > 0 || G.p[k].out) return { err: 'Nu poți scoate jucătorul acesta.' };
    E.retire(G, k); q.bot = true; q.token = null; G.p[k].bot = true; pump(r); return {};
  }
  if (a === 'leave') {
    if (G && G.phase !== 'over') { E.retire(G, me); p.bot = true; p.token = null; G.p[me].bot = true; } // retragere cu faliment: nu-i mai ia locul calculatorul
    else if (!G) r.players.splice(me, 1);
    else { p.bot = true; p.token = null; }
    p.conns.forEach(res => res.end()); p.conns.clear();
    if (!humans(r).length) { drop(r); return {}; }
    rehost();
    pump(r); return {};
  }
  if (!G) {
    if (a === 'name') { // fiecare își poate schimba numele până pornește jocul
      const n = clean(b.name); if (!n) return { err: 'Scrie un nume.' };
      if (r.players.some((q, i) => i !== me && q.n === n)) return { err: 'Numele ăsta e deja luat în cameră.' };
      p.n = n; pump(r); return {};
    }
    if (!host) return { err: 'Doar gazda poate schimba camera.' };
    if (a === 'addbot' && r.players.length < 6) seat(r, BOTS.find(n => !r.players.some(q => q.n === n)) || 'Calculator', true);
    else if (a === 'rembot') { const k = r.players.map(q => q.bot).lastIndexOf(true); if (k >= 0) r.players.splice(k, 1); rehost(); }
    else if (a === 'start') {
      if (r.players.length < 2) return { err: 'E nevoie de cel puțin doi jucători.' };
      r.short = !!b.short; r.camp = !!b.camp; r.auc = !!b.auc; r.rid = 0;
      r.G = E.newGame(r.players.map(q => ({ n: q.n, bot: q.bot, tk: q.tk })), r.short, r.camp, r.auc);
    }
    pump(r); return {};
  }
  if (G.phase === 'over') {
    if (a === 'rematch' && host) { r.G = null; pump(r); return {}; }
    return {};
  }
  if (a === 'endcamp') { if (!host) return { err: 'Doar gazda poate încheia campania.' }; E.endCamp(G); pump(r); return {}; }
  if (G.phase === 'move') return {};
  if (G.ask && G.ask.k === 'auc') {
    if (me !== E.answerer(G) || (a !== 'c:bid' && a !== 'c:pass')) return { err: 'E o licitație în curs. Așteaptă-ți rândul la licitat.' };
    E.choose(G, a.slice(2));
  } else if (G.ask && G.ask.k === 'offer') {
    if (me !== E.answerer(G) || (a !== 'c:yes' && a !== 'c:no')) return { err: 'Așteaptă răspunsul la ofertă.' };
    E.choose(G, a.slice(2));
  } else {
    if (me !== G.turn) return { err: 'Nu e rândul tău.' };
    if (a === 'roll') { if (G.phase === 'roll') { E.roll(G); r.rid++; } }
    else if (a === 'end') E.endTurn(G);
    else if (a === 'exit') E.exit(G);
    else if (a.startsWith('up:')) E.upgrade(G, +a.slice(3));
    else if (a.startsWith('pr:')) E.expand(G, +a.slice(3));
    else if (a === 'dep') E.deposit(G, amt);
    else if (a === 'out') E.takeOut(G, amt);
    else if (a === 'fxb') { if (!E.buyLei(G, fxa)) return { err: 'Nu ai atâția euro.' }; }
    else if (a === 'fxs') { if (!E.sellLei(G, fxa)) return { err: 'Nu ai atâția lei.' }; }
    else if (a === 'repay') E.repay(G, 1e12);
    else if (a.startsWith('bk:')) E.sellBank(G, +a.slice(3));
    else if (a === 'putup') E.putUp(G, Math.floor(+b.sf), Math.floor(+b.st), Math.max(0, Math.floor(+b.sp || 0)));
    else if (a.startsWith('sb:')) E.buyStock(G, a.slice(3), 1);
    else if (a.startsWith('ss:')) E.sellStock(G, a.slice(3), 1);
    else if (a.startsWith('sa:')) E.sellStock(G, a.slice(3), 1e6);
    else if (a === 'offer') { if (!(t >= 0 && t < 40) || !E.offer(G, t, op)) return { err: 'Nu ai destui bani pentru oferta asta.' }; }
    else if (a.startsWith('c:') && G.phase === 'ask') E.choose(G, a.slice(2));
    else if (a.startsWith('it:')) E.buyItem(G, a.slice(3));
    else if (a.startsWith('on:')) E.buyItem(G, a.slice(3), true);
  }
  pump(r); return {};
}

const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const body = req => new Promise((ok, no) => { let s = ''; req.on('data', d => { s += d; if (s.length > 65536) { no(); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { no(); } }); req.on('error', no); });
const find = b => { const r = rooms.get(String(b.room || '').toUpperCase()); if (!r) return []; const me = r.players.findIndex(p => p.token && p.token === b.token); return me < 0 ? [] : [r, me]; };

const handle = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const k = url.pathname.slice(5);
    if (k === 'ping') return json(res, 200, { ok: true, ice: ICE });
    if (req.method !== 'POST') return json(res, 405, { err: 'Metodă greșită.' });
    let b; try { b = await body(req); } catch { return json(res, 400, { err: 'Cerere greșită.' }); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return json(res, 400, { err: 'Cerere greșită.' });
    if (k === 'create') {
      { const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), now = Date.now(), l = (CRE.get(ip) || []).filter(t => t > now - 600e3); if (l.length >= 12) return json(res, 200, { err: 'Ai deschis prea multe camere. Încearcă peste câteva minute.' }); l.push(now); CRE.set(ip, l); if (CRE.size > 5000) CRE.clear(); }
      if (rooms.size > 500) return json(res, 200, { err: 'Sunt prea multe camere deschise. Încearcă mai târziu.' });
      const r = { code: newCode(), players: [], host: 0, short: false, camp: false, G: null, rid: 0, seq: 0, timer: null, seen: Date.now() };
      rooms.set(r.code, r); const p = seat(r, clean(b.name) || 'Gazda');
      return json(res, 200, { room: r.code, token: p.token, me: 0 });
    }
    if (k === 'join') {
      const r = rooms.get(String(b.room || '').toUpperCase());
      if (!r) return json(res, 200, { err: 'Nu există nicio cameră cu codul ăsta.' });
      if (r.G) return json(res, 200, { err: 'Partida din camera asta a început deja.' });
      if (r.players.length > 5) return json(res, 200, { err: 'Camera e plină: sunt deja șase jucători.' });
      let n = clean(b.name) || 'Jucător'; if (r.players.some(p => p.n === n)) n = (n.slice(0, 13) + ' ' + (r.players.length + 1));
      const p = seat(r, n); pump(r);
      return json(res, 200, { room: r.code, token: p.token, me: r.players.indexOf(p) });
    }
    if (k === 'restore') {
      const o = unseal(b.save);
      // o partidă salvată de o versiune mai veche a jocului nu se mai reia: pagina de acum nu o poate desena
      if (!o || !/^[A-Z]{4}$/.test(o.code) || !Array.isArray(o.players) || !o.players.some(p => p.token && p.token === b.token) || (o.G && o.G.v !== VER)) return json(res, 200, { err: 'Camera nu mai poate fi recuperată.' });
      const old = rooms.get(o.code);
      // după o repornire, primul jucător întors poate avea o salvare mai veche; timp de două minute, o salvare mai nouă a altui jucător o înlocuiește, chiar dacă între timp s-a mutat ceva pe cea veche
      if (!old || (old.back && Date.now() - old.back < 120000 && o.seq > old.seq0)) {
        const r = old || { code: o.code, players: [], timer: null };
        const conns = new Map(r.players.map(p => [p.token, p.conns]));
        Object.assign(r, { host: o.host, short: o.short, camp: !!o.camp, rid: o.rid, G: o.G, seq: o.seq, seq0: o.seq, seen: Date.now(), players: o.players.map(p => ({ ...p, conns: (p.token && conns.get(p.token)) || new Set() })) });
        if (r.G && !r.G.deck) r.G.deck = [];
        r.acted = false; r.back = Date.now(); rooms.set(r.code, r); pump(r);
      }
      return json(res, 200, { ok: true });
    }
    const [r, me] = find(b);
    if (!r) return json(res, 404, { err: 'Camera s-a închis.' });
    if (k === 'act') { let out; try { out = act(r, me, b); } catch (e) { console.error('act', e); out = { err: 'Mutarea nu a putut fi făcută.' }; } return json(res, 200, out); }
    if (k === 'rtc') { // voce: serverul doar duce semnalele de legătură de la un jucător la altul (după culoarea pionului)
      const from = r.players[me].tk, line = JSON.stringify({ rtc: { from, d: b.d } }) + '\n', to = Math.floor(+b.to);
      if (!b.d || typeof b.d !== 'object' || line.length > 20000) return json(res, 200, { err: 'Semnal greșit.' });
      r.players.forEach((q, i) => { if (i !== me && !q.bot && (to < 0 || q.tk === to)) q.conns.forEach(c => send(q, c, line)); });
      return json(res, 200, {});
    }
    if (k === 'events') {
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      const p = r.players[me]; while (p.conns.size >= 3) { const v = p.conns.values().next().value; p.conns.delete(v); v.end(); }
      res.lg = b.v >= 2; const nou = p.conns.size === 0; p.conns.add(res); p.afk = false;
      const beat = setInterval(() => res.write('\n'), 15000);
      // «close» pe răspuns: pe versiunile noi de Node, cel de pe cerere vine imediat după citirea corpului
      res.on('close', () => { clearInterval(beat); if (!p.conns.delete(res)) return; if (rooms.get(r.code) === r) pump(r); });
      // primul flux al jucătorului schimbă «conectat» pentru toți; altfel starea merge doar la fluxul nou, fără să repornească cronometrul turei
      if (nou || !r.timer) pump(r); else res.write(view(r, me, r.G && r.G.phase === 'move' ? undefined : seal(r)));
      return;
    }
    return json(res, 404, { err: 'Nu există.' });
  }
  const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const file = path.join(PUB, rel);
  if (!file.startsWith(PUB + path.sep) || !TYPES[path.extname(file)]) { res.writeHead(404); return res.end('Nu există.'); }
  fs.stat(file, (e0, st) => {
   if (e0 || !st.isFile()) { res.writeHead(404); return res.end('Nu există.'); }
   const ext = path.extname(file), tag = '"' + st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36) + '"';
   // fișierul neschimbat nu se mai descarcă: browserul întreabă cu eticheta și primește «304»; adresele cu ?v= se țin un an
   const head = { 'Content-Type': TYPES[ext], 'Cache-Control': ext === '.html' ? 'no-cache' : url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400', 'Vary': 'Accept-Encoding', 'ETag': tag };
   if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
   fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); return res.end('Nu există.'); }
    // textul (pagina și scena 3D) pleacă comprimat; rezultatul se ține minte cât timp fișierul nu se schimbă
    if ((ext === '.html' || ext === '.js' || ext === '.svg') && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      // comprimarea se face în fundal, o singură dată pe fișier: modelele 3D au câțiva MB și altfel ar ține serverul pe loc, cu tot cu camerele online
      let z = GZ.get(file); if (!z || z.n !== d.length) { z = { n: d.length, p: new Promise(ok => zlib.gzip(d, { level: 6 }, (er, b) => ok(er ? null : b))) }; GZ.set(file, z) }
      return z.p.then(b => { if (!b) { res.writeHead(200, head); return res.end(d) } head['Content-Encoding'] = 'gzip'; res.writeHead(200, head); res.end(b) });
    }
    res.writeHead(200, head); res.end(d);
   });
  });
};
http.createServer((req, res) => { handle(req, res).catch(e => { console.error('cerere', e && e.message); try { if (!res.headersSent) json(res, 400, { err: 'Cerere greșită.' }); else res.end(); } catch { } }); }).listen(PORT, () => console.log('Exit online pe portul ' + PORT));

process.on('uncaughtException', e => console.error('eroare', e));
process.on('unhandledRejection', e => console.error('eroare', e));

// Camerele nefolosite de șase ore se închid
setInterval(() => { const now = Date.now(); rooms.forEach(r => { if (r.seen < now - (r.camp && r.G ? 30 * 24 : 6) * 3600e3 || (!r.G && r.seen < now - 1800e3 && !r.players.some(p => p.conns.size))) drop(r); }); }, 600e3).unref();
