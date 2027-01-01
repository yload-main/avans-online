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
  const d = Buffer.concat([c.update(JSON.stringify({ code: r.code, host: r.host, set: r.set, rid: r.rid, seq: r.seq, G: r.G, players: r.players.map(p => ({ n: p.n, tk: p.tk, bot: p.bot, token: p.token })) })), c.final()]);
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
  lobby: { host: r.host, set: r.set, players: r.players.map(p => ({ n: p.n, tk: p.tk, bot: p.bot, on: p.bot || p.conns.size > 0, pilot: !!p.pilot })) },
  G: r.G ? { ...r.G, deck: undefined, log: slab ? undefined : r.G.log } : null
}).slice(1) + '\n';
const view = (r, me, save) => '{"me":' + me + ',' + corp(r, save, false);
// un flux care nu-și citește mesajele (peste 1 MB în așteptare) e închis, ca să nu umple memoria serverului
const send = (p, res, line) => { if (res.writableLength > 1048576) { p.conns.delete(res); res.destroy(); return; } res.write(line); };
const cast = r => {
  const G = r.G, lk = G ? G.log.length + '|' + (G.log[0] || '') : '', slab = !!G && G.phase === 'move' && lk === r.logK; r.logK = lk;
  if (r.tv && r.tv.size) { /* televizoarele din cameră primesc aceeași stare, fără loc la masă și fără cheia de salvare */ const l = '{"me":-1,"tv":1,' + corp(r, undefined, false); r.tv.forEach(res => { if (res.writableLength > 1048576) { r.tv.delete(res); res.destroy(); } else res.write(l); }); }
  if (!r.players.some(p => p.conns.size)) return;
  const save = G && G.phase === 'move' ? undefined : seal(r); let plin = null, mic = null;
  // cât merge pionul, jurnalul neschimbat nu se mai trimite la fiecare pas paginilor care au anunțat că îl țin minte
  r.players.forEach((p, i) => p.conns.forEach(res => send(p, res, '{"me":' + i + ',' + (slab && res.lg ? (mic || (mic = corp(r, save, true))) : (plin || (plin = corp(r, save, false)))))));
};
const humans = r => r.players.filter(p => !p.bot);
// Jurnalul serverului: câte o linie pentru fiecare lucru care se întâmplă într-o cameră, ca să se poată urmări un joc în direct din jurnalul de pe Render. Nu se scriu niciodată cheile jucătorilor.
const LOG = process.env.JURNAL !== '0';
const jl = (r, ev, o) => { if (!LOG) return; try { console.log(`[${r ? r.code : '----'}] ${ev}${o ? ' ' + (typeof o === 'string' ? o : JSON.stringify(o)) : ''}`); } catch { } };
const stare = r => { const G = r.G; if (!G) return { faza: 'sala', jucatori: r.players.map(p => p.n + (p.bot ? ' (calc)' : p.conns.size ? '' : ' (plecat)')) }; return { faza: G.phase, rand: G.p[G.turn] && G.p[G.turn].n, intrebare: G.ask ? G.ask.k : null, runda: G.rounds, j: G.p.map((p, i) => ({ n: p.n, euro: p.c, lei: p.l || 0, depozit: p.d || 0, credit: p.loan || 0, pos: p.pos, comp: p.it.length, firme: Object.values(G.own).filter(o => o === i).length, eval: E.valuation ? E.valuation(G, i) : undefined, exit: E.canExit ? E.canExit(G, i) : undefined, ...(p.out ? { iesit: 1 } : {}), ...(r.players[i] && !r.players[i].bot && !r.players[i].conns.size ? { plecat: 1 } : {}) })) }; };
// Clasamentul: fiecare partidă terminată într-o cameră se ține minte (cine a jucat, cine a câștigat, cu cât). Se păstrează într-un fișier lângă server; calculatoarele nu intră în clasament.
const DATE = process.env.DATE_DIR || path.join(__dirname, 'date'), FCL = path.join(DATE, 'clasament.json');
let PARTIDE = []; try { const v = JSON.parse(fs.readFileSync(FCL, 'utf8')); if (Array.isArray(v)) PARTIDE = v; } catch { }
let scrieT = null; const scrie = () => { clearTimeout(scrieT); scrieT = setTimeout(() => { try { fs.mkdirSync(DATE, { recursive: true }); fs.writeFileSync(FCL + '.tmp', JSON.stringify(PARTIDE)); fs.renameSync(FCL + '.tmp', FCL); } catch (e) { console.error('clasament', e && e.message); } }, 300);  ghScrie(); };
/* Pe Render fișierul de lângă server se pierde la fiecare repornire, așa că clasamentul se ține și într-un fișier dintr-un depozit GitHub separat: se citește la pornire și se scrie după fiecare partidă. Fără GH_TOKEN și GH_REPO rămâne doar fișierul local. */
const GH = process.env.GH_TOKEN && process.env.GH_REPO ? { api: process.env.GH_API || 'https://api.github.com', repo: process.env.GH_REPO, f: process.env.GH_FILE || 'clasament.json', sha: null, gata: false, lucru: false, iar: false, t: null } : null;
const ghCer = (met, extra, body) => fetch(GH.api + '/repos/' + GH.repo + '/contents/' + GH.f, { method: met, headers: Object.assign({ authorization: 'Bearer ' + process.env.GH_TOKEN, 'user-agent': 'joc-clasament', 'x-github-api-version': '2022-11-28', accept: 'application/vnd.github+json' }, extra || {}), body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
async function ghCiteste() {
  const a = await ghCer('GET'); if (a.status === 404) { GH.sha = null; return []; } if (!a.ok) throw new Error('GitHub ' + a.status);
  const o = await a.json(); GH.sha = o.sha; let txt = o.content ? Buffer.from(o.content, 'base64').toString('utf8') : '';
  if (!txt && o.size) { const b = await ghCer('GET', { accept: 'application/vnd.github.raw+json' }); if (!b.ok) throw new Error('GitHub ' + b.status); txt = await b.text(); }
  let v = []; try { v = JSON.parse(txt || '[]'); } catch { } return Array.isArray(v) ? v : [];
}
function ghAduna(v) { const are = new Set(PARTIDE.map(g => g.t + '|' + g.camera)); let n = 0; for (const g of v) if (g && Array.isArray(g.j) && !are.has(g.t + '|' + g.camera)) { PARTIDE.push(g); n++; } if (n) { PARTIDE.sort((x, y) => x.t - y.t); if (PARTIDE.length > 5000) PARTIDE = PARTIDE.slice(-5000); topC = null; } return n; }
async function ghTrimite() {
  if (GH.lucru) { GH.iar = true; return; } GH.lucru = true;
  try {
    for (let k = 0; k < 4; k++) {
      if (!GH.gata) { ghAduna(await ghCiteste()); GH.gata = true; }
      const a = await ghCer('PUT', null, Object.assign({ message: 'clasament: ' + PARTIDE.length + ' partide', content: Buffer.from(JSON.stringify(PARTIDE)).toString('base64') }, GH.sha ? { sha: GH.sha } : {}));
      if (a.ok) { GH.sha = (await a.json()).content.sha; console.log('[clasament] salvat pe GitHub: ' + PARTIDE.length + ' partide'); break; }
      if (a.status === 409 || a.status === 422) { GH.gata = false; continue; } /* fișierul s-a schimbat între timp: îl citesc din nou, adun și încerc iar */
      throw new Error('GitHub ' + a.status);
    }
  } catch (e) { console.error('[clasament] GitHub: ' + (e && e.message)); clearTimeout(GH.t); GH.t = setTimeout(ghTrimite, 60000); }
  GH.lucru = false; if (GH.iar) { GH.iar = false; ghScrie(); }
}
function ghScrie() { if (!GH) return; clearTimeout(GH.t); GH.t = setTimeout(ghTrimite, 1500); }
if (GH) ghCiteste().then(v => { const n = ghAduna(v); GH.gata = true; console.log('[clasament] citit de pe GitHub: ' + v.length + ' partide, ' + n + ' noi față de fișierul local'); if (PARTIDE.length > v.length) ghScrie(); }).catch(e => { console.error('[clasament] GitHub la pornire: ' + (e && e.message)); });
function tinMinte(r) {
  const G = r.G; if (!G || G.phase !== 'over' || G.rec || G.win === null || G.win === undefined) return; G.rec = 1;
  const ord = G.p.map((p, i) => ({ i, a: p.out ? -1e15 : E.wealth(G, p) + E.valuation(G, i) + (p.av || 0) })).sort((x, y) => (y.i === G.win) - (x.i === G.win) || y.a - x.a);
  const j = ord.map((o, loc) => { const p = G.p[o.i]; return { n: p.n, calc: !!p.calc, loc: loc + 1, avere: p.out ? 0 : Math.round(E.wealth(G, p)), exit: Math.round((p.st && p.st.ex) || 0), firme: Object.values(G.own).filter(x => x === o.i).length, iesit: p.out ? 1 : 0 }; });
  if (!j.some(x => !x.calc)) return;
  PARTIDE.push({ t: Date.now(), camera: r.code, runde: G.rounds + 1, fel: G.camp ? 'campanie' : G.max ? 'scurt' : 'exit', ...(!G.camp && ((G.ex || E.R.exit) !== E.R.exit || (G.st || E.R.start) !== E.R.start) ? { ex: G.ex, st: G.st } : {}), j }); if (PARTIDE.length > 5000) PARTIDE = PARTIDE.slice(-5000);
  scrie(); jl(r, 'clasament', { castigator: j[0].n, runde: G.rounds + 1 });
}
let topC = null, topN = -1;
function clasament() {
  if (topC && topN === PARTIDE.length) return topC;
  const m = new Map();
  for (const g of PARTIDE) { const set = g.fel === 'campanie' ? null : [g.ex || E.R.exit, g.st || E.R.start]; for (const x of g.j) { if (x.calc) continue; const k = x.n.trim().toLowerCase(); let o = m.get(k); if (!o) m.set(k, o = { n: x.n, jocuri: 0, victorii: 0, exit: 0, runde: 0, avere: 0 }); o.n = x.n; o.jocuri++; /* victoria se numără la exit, la puncte sau în campanie; când ceilalți doar au ieșit din joc, numai dacă s-au jucat măcar cinci runde */ if (x.loc === 1 && (x.exit > 0 || g.fel !== 'exit' || g.runde >= 5)) { o.victorii++; if (g.fel !== 'campanie' && x.exit > 0 && (!o.runde || g.runde < o.runde)) { o.runde = g.runde; o.rundeS = set; } } /* recordurile numără toate partidele; lângă fiecare se trimite cu ce prag și cu câți bani de start s-a jucat */ if (x.exit > o.exit) { o.exit = x.exit; o.exitS = set; } if (x.avere > o.avere) o.avere = x.avere; } }
  const top = [...m.values()].sort((a, b) => b.victorii - a.victorii || b.exit - a.exit || a.jocuri - b.jocuri).slice(0, 100);
  topN = PARTIDE.length; return topC = { partide: PARTIDE.length, top, ultimele: PARTIDE.slice(-12).reverse().map(g => ({ t: g.t, runde: g.runde, fel: g.fel, j: g.j.map(x => ({ n: x.n, calc: x.calc, loc: x.loc, exit: x.exit, avere: x.avere })) })) };
}
// Camerele live de pe prima pagină: doar cele cu măcar un om conectat. Codul se dă numai la partidele pornite, unde se poate doar privi; la o cameră care își așteaptă jucătorii nu se dă, ca să nu intre oricine.
let livC = null, livT = 0;
function live() {
  if (livC && Date.now() - livT < 2000) return livC;
  const l = [...rooms.values()].filter(r => r.players.some(p => !p.bot && p.conns.size) && !(r.G && r.G.phase === 'over')).sort((a, b) => !!b.G - !!a.G || b.seen - a.seen);
  livT = Date.now(); return livC = { n: l.length, camere: l.slice(0, 12).map(r => { const G = r.G; return { cod: G ? r.code : undefined, runda: G ? G.rounds + 1 : 0, max: (G && G.max) || 0, camp: G && G.camp ? 1 : 0, j: r.players.map((p, i) => ({ n: p.n, calc: p.bot && !(G && !G.p[i].calc) ? 1 : 0, pilot: p.pilot ? 1 : 0, iesit: G && G.p[i].out ? 1 : 0, val: G ? Math.round(E.valuation(G, i)) : 0 })) }; }) };
}
const jlog = r => { const G = r.G; if (!LOG || !G) { r.jTop = undefined; return; } const nou = []; for (let k = 0; k < G.log.length && k < 25 && G.log[k] !== r.jTop; k++) nou.push(G.log[k]); if (nou.length) { r.jTop = G.log[0]; nou.reverse().forEach(l => jl(r, 'joc', String(l).split('\t')[0])); } if (G.phase === 'over' && !r.jOver) { r.jOver = true; jl(r, 'sfarsit', stare(r)); } if (G.phase !== 'over') r.jOver = false; };
function drop(r) { jl(r, 'camera-inchisa'); clearTimeout(r.timer); r.players.forEach(p => p.conns.forEach(res => res.end(JSON.stringify({ gone: true }) + '\n'))); if (r.tv) r.tv.forEach(res => res.end(JSON.stringify({ gone: true }) + '\n')); rooms.delete(r.code); }

const PAUZA_INS = 9500;
// Mută pionul pas cu pas și joacă în locul calculatorului sau al celui plecat
function pump(r) {
  clearTimeout(r.timer); r.timer = null; r.seen = Date.now(); r.seq++; if (r.G && E.autoExit(r.G)) jl(r, r.G.phase === 'over' ? 'exit-automat' : 'exit-anuntat', (r.G.p[r.G.phase === 'over' ? r.G.win : r.G.turn] || {}).n); jlog(r); tinMinte(r); cast(r);
  const G = r.G; if (!G || G.phase === 'over') return;
  if (G.ins && G.ins.k !== G.insV) { G.insV = G.ins.k; r.stop = Date.now() + PAUZA_INS; jl(r, 'insolventa', { cine: (G.p[G.ins.i] || {}).n, firme: G.ins.t.length }); } // la insolvență jocul stă pe loc, cât vede toată camera ce s-a întâmplat
  const stop = Math.max(0, (r.stop || 0) - Date.now());
  if (G.phase === 'move') { r.timer = setTimeout(() => { E.step(G); darVerif(r); pump(r); }, stop || 170); return; }
  const i = E.answerer(G), p = r.players[i];
  const auto = p.bot || p.pilot; /* pilot automat: omul a cerut ca serverul să joace în locul lui până îl oprește */
  const away = !auto && p.conns.size === 0;
  if (!auto && !away) return;
  const ms = stop + (away && G.ask && G.ask.k === 'auc' ? 800 /* licitația nu așteaptă după cine nu mai e conectat */ : away ? (p.afk ? 6000 : 60000) : G.ask && ['loz', 'sc', 'imp', 'impr'].includes(G.ask.k) ? 1600 : G.phase === 'end' ? 600 : 450); // pauzele calculatorului: destul cât să vezi ce a făcut, fără să aștepți după el
  r.timer = setTimeout(() => {
    if (!(p.bot || p.pilot) && p.conns.size > 0) return pump(r);
    if (away && !(G.ask && G.ask.k === 'auc')) p.afk = true;
    jl(r, 'automat', { cine: p.n, de: p.bot ? 'calculator' : p.pilot ? 'pilot' : 'plecat', faza: G.phase, intrebare: G.ask ? G.ask.k : null });
    if (G.ask && G.ask.k === 'offer') E.choose(G, 'no'); else if (G.ask && G.ask.k === 'auc' && !p.bot && !p.pilot) E.choose(G, 'pass'); /* omul plecat nu licitează */ else { const roll = G.phase === 'roll'; E.bot(G); if (roll) r.rid++; }
    pump(r);
  }, ms);
}

/* TEMPORAR, de scos la următoarea urcare: o singură dată, în camera FNST, Amalia ajunge pe „Știrea zilei” și trage știrea cu 150.000 €. Cerut de proprietarul jocului. */
const DAR = { cod: process.env.DAR_COD || 'FNST', nume: /^amalia$/i, stire: 45 };
function darZar(r, G, me) { // chemată imediat după aruncare: pune zarurile cât trebuie până la cea mai apropiată „Știrea zilei” și știrea deasupra pachetului
  if (r.code !== DAR.cod || G.dar || !G.p[me] || !DAR.nume.test(String(G.p[me].n || '').trim())) return;
  const pos = G.p[me].pos, d = E.T.map((t, i) => t.k === 'loz' ? (i - pos + 40) % 40 : 0).filter(x => x >= 3 && x <= 11).sort((x, y) => x - y)[0];
  if (!d) return; // nicio „Știrea zilei” la 3–11 căsuțe: rămâne pe aruncarea următoare
  let x = Math.ceil(d / 2), y = d - x; if (x === y) { x++; y--; }
  G.dice = [x, y]; G.left = d; G.again = 0; G.deck.push(DAR.stire); G.dar = 2;
}
function darVerif(r) { // după mutare: dacă știrea a fost trasă, gata; dacă a intervenit altceva (un scandal), știrea se scoate din pachet și se încearcă la aruncarea următoare
  const G = r.G; if (!G || G.dar !== 2 || G.phase === 'move') return;
  if (G.ask && G.ask.k === 'loz' && G.ask.i === DAR.stire) { G.dar = 1; return; }
  if (G.deck[G.deck.length - 1] === DAR.stire) G.deck.pop();
  G.dar = 0;
}
function act(r, me, b) {
  r.acted = true;
  darVerif(r);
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
    if (a.startsWith('set:')) { const [, x, v] = a.split(':'), s = { ...r.set }; if (x === 'var' && E.VARI[v]) Object.assign(s, E.VARI[v], { camp: 0 }); else if (x === 'max' && v === 'camp') s.camp = 1; else if (x === 'auc') s.auc = +v ? 1 : 0; else if (x === 'scan') s.scan = +v ? 1 : 0; else if (E.SET[x] && E.SET[x].includes(+v)) { s[x] = +v; if (x === 'max') s.camp = 0; } else return { err: 'Setare necunoscută.' }; r.set = E.setari(s); }
    else if (a === 'addbot' && r.players.length < 6) seat(r, BOTS.find(n => !r.players.some(q => q.n === n)) || 'Calculator', true);
    else if (a === 'rembot') { const k = r.players.map(q => q.bot).lastIndexOf(true); if (k >= 0) r.players.splice(k, 1); rehost(); }
    else if (a === 'start') {
      if (r.players.length < 2) return { err: 'E nevoie de cel puțin doi jucători.' };
      if (b.short !== undefined || b.camp !== undefined || b.auc !== undefined) r.set = E.setari({ ...r.set, max: b.short ? 12 : 0, camp: b.camp, auc: !!b.auc }); /* pagina veche trimite bifele la pornire */ r.rid = 0; r.players.forEach(q => { q.pilot = false; });
      r.G = E.newGame(r.players.map(q => ({ n: q.n, bot: q.bot, tk: q.tk })), false, r.set.camp, r.set.auc, r.set); jl(r, 'setari', r.set);
      r.G.p.forEach((q, i) => { if (r.players[i].bot) q.calc = 1; }); /* cine a pornit ca jucător al calculatorului nu intră în clasament, nici dacă un om plecat devine între timp «calculator» */
    }
    pump(r); return {};
  }
  if (a === 'pilot') { // pilot automat: îl pornește și îl oprește doar jucătorul însuși
    if (G.phase === 'over' || G.p[me].out) return {};
    p.pilot = !p.pilot; const pv = E.NIV[+b.nv] ? +b.nv : 2; if (p.pilot) G.p[me].pv = pv; else delete G.p[me].pv; jl(r, p.pilot ? 'pilot-pornit' : 'pilot-oprit', { cine: p.n, ...(p.pilot ? { nivel: E.NIV[pv] } : {}) });
    G.log.unshift(p.pilot ? `${p.n} a pornit pilotul automat, nivel ${E.NIV[pv]}: calculatorul joacă în locul lui.` : `${p.n} a oprit pilotul automat și joacă din nou.`);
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
  } else if (G.ask && ['sc', 'imp', 'impr'].includes(G.ask.k)) {
    if (me !== E.answerer(G) || !/^c:(presa|anaf|proc|avocat|yes|no|0|1|2)$/.test(a)) return { err: G.ask.k === 'sc' ? 'E un scandal în curs. Așteaptă decizia.' : 'E un proces în curs. Așteaptă răspunsul.' };
    E.choose(G, a.slice(2));
  } else {
    if (me !== G.turn) return { err: 'Nu e rândul tău.' };
    if (a === 'roll') { if (G.phase === 'roll') { E.roll(G); darZar(r, G, me); r.rid++; } }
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
const DIAG = [];
// Versiunea paginii: se schimbă la orice publicare care schimbă jocul. O primesc doar paginile care o cer (v >= 3); cele mai vechi ar lua-o drept stare de joc
let BUILD = ''; try { BUILD = crypto.createHash('sha256').update(fs.readFileSync(path.join(PUB, 'index-lux.html'))).digest('hex').slice(0, 12); } catch { }
const zi = (res, b) => { if (BUILD && b.v >= 3) res.write('{"ver":"' + BUILD + '"}\n'); };
const find = b => { const r = rooms.get(String(b.room || '').toUpperCase()); if (!r) return []; const me = r.players.findIndex(p => p.token && p.token === b.token); return me < 0 ? [] : [r, me]; };

const handle = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const k = url.pathname.slice(5);
    if (k === 'ping') return json(res, 200, { ok: true, ice: ICE, ver: BUILD });
    if (k === 'top') return json(res, 200, clasament());
    if (k === 'live') return json(res, 200, live());
    if (req.method !== 'POST') return json(res, 405, { err: 'Metodă greșită.' });
    let b; try { b = await body(req); } catch { return json(res, 400, { err: 'Cerere greșită.' }); }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return json(res, 400, { err: 'Cerere greșită.' });
    if (k === 'diag') { // de ce a căzut grafica: doar ecran, browser și momentul; fără nume, cameră sau adresă
      const now = Date.now(); while (DIAG.length && DIAG[0] < now - 3600e3) DIAG.shift(); if (DIAG.length < 200) { DIAG.push(now); const o = {}; for (const x of ['n', 'w', 'h', 'dpr', 'pr', 'tr', 'lux', 's']) o[x] = Math.round((+b[x] || 0) * 100) / 100; jl(null, 'GRAFICA', { ce: String(b.ce).replace(/[^a-z-]/g, '').slice(0, 20), nav: String(b.nav).replace(/[^a-z]/g, '').slice(0, 10), ...o }); }
      return json(res, 200, {});
    }
    if (k === 'create') {
      { const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(), now = Date.now(), l = (CRE.get(ip) || []).filter(t => t > now - 600e3); if (l.length >= 12) return json(res, 200, { err: 'Ai deschis prea multe camere. Încearcă peste câteva minute.' }); l.push(now); CRE.set(ip, l); if (CRE.size > 5000) CRE.clear(); }
      if (rooms.size > 500) return json(res, 200, { err: 'Sunt prea multe camere deschise. Încearcă mai târziu.' });
      const r = { code: newCode(), players: [], host: 0, set: E.setari(b.set && typeof b.set === 'object' ? b.set : {}), G: null, rid: 0, seq: 0, timer: null, seen: Date.now() };
      rooms.set(r.code, r); const p = seat(r, clean(b.name) || 'Gazda'); jl(r, 'camera-noua', { gazda: p.n });
      return json(res, 200, { room: r.code, token: p.token, me: 0 });
    }
    if (k === 'info') { const r = rooms.get(String(b.room || '').toUpperCase()); return json(res, 200, r ? { room: r.code, set: r.set, gazda: r.players[r.host] ? r.players[r.host].n : '', n: r.players.length, inceput: !!r.G } : {}); } // setările se văd înainte să intri
    if (k === 'join') {
      const r = rooms.get(String(b.room || '').toUpperCase());
      if (!r) return json(res, 200, { err: 'Nu există nicio cameră cu codul ăsta.' });
      if (r.G) return json(res, 200, { err: 'Partida din camera asta a început deja.' });
      if (r.players.length > 5) return json(res, 200, { err: 'Camera e plină: sunt deja șase jucători.' });
      let n = clean(b.name) || 'Jucător'; if (r.players.some(p => p.n === n)) n = (n.slice(0, 13) + ' ' + (r.players.length + 1));
      const p = seat(r, n); jl(r, 'intra', { cine: p.n, loc: r.players.indexOf(p) }); pump(r);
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
        Object.assign(r, { host: o.host, set: E.setari(o.set || { max: o.short ? 12 : 0, camp: o.camp }), rid: o.rid, G: o.G, seq: o.seq, seq0: o.seq, seen: Date.now(), players: o.players.map(p => ({ ...p, conns: (p.token && conns.get(p.token)) || new Set() })) });
        if (r.G && !r.G.deck) r.G.deck = [];
        if (r.G && r.G.phase === 'over') r.G.rec = 1; /* o partidă readusă gata terminată nu se mai numără o dată în clasament */
        r.acted = false; r.back = Date.now(); rooms.set(r.code, r); jl(r, 'camera-recuperata', stare(r)); pump(r);
      }
      // camera există, dar jucătorul nu mai are loc în ea (a ieșit): fără răspunsul ăsta pagina ar cere la nesfârșit
      if (!find({ room: o.code, token: b.token }).length) return json(res, 200, { err: 'Nu mai ai loc în camera asta.' });
      return json(res, 200, { ok: true });
    }
    if (k === 'watch') { // televizor: oricine are codul camerei o poate privi, fără să primească un loc și fără să poată muta ceva
      const r = rooms.get(String(b.room || '').toUpperCase());
      if (!r) return json(res, 404, { err: 'Nu există nicio cameră cu codul ăsta.' });
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      r.tv = r.tv || new Set(); while (r.tv.size >= 40) { const v = r.tv.values().next().value; r.tv.delete(v); v.end(); }
      r.tv.add(res); jl(r, 'televizor-conectat', { ecrane: r.tv.size });
      const beat = setInterval(() => res.write('\n'), 15000);
      res.on('close', () => { clearInterval(beat); if (r.tv.delete(res)) jl(r, 'televizor-deconectat', { ecrane: r.tv.size }); });
      zi(res, b); res.write('{"me":-1,"tv":1,' + corp(r, undefined, false));
      return;
    }
    const [r, me] = find(b);
    if (!r) { jl(null, 'REFUZAT', { cerere: k, motiv: 'camera nu există sau cheia nu se potrivește', camera: String(b.room || '').slice(0, 6) }); return json(res, 404, { err: 'Camera s-a închis.' }); }
    if (k === 'act') {
      let out; const G0 = r.G, inainte = G0 ? G0.phase + (G0.ask ? ':' + G0.ask.k : '') : 'sala', cine = r.players[me] ? r.players[me].n : '?', extra = {};
      for (const x of ['amt', 'op', 't', 'fx', 'sf', 'st', 'sp', 'short', 'camp', 'auc']) if (b[x] !== undefined && b[x] !== '' && b[x] !== false) extra[x] = b[x];
      try { out = act(r, me, b); } catch (e) { console.error('act', e); out = { err: 'Mutarea nu a putut fi făcută.' }; }
      const G1 = r.G, viu = rooms.get(r.code) === r;
      jl(r, out && out.err ? 'REFUZAT' : 'mutare', { cine, a: String(b.a || '').slice(0, 40), ...extra, inainte, dupa: G1 ? G1.phase + (G1.ask ? ':' + G1.ask.k : '') : 'sala', ...(out && out.err ? { motiv: out.err } : {}) });
      if (viu && (out && out.err || /^(start|exit|end|leave|kick|rematch|endcamp)/.test(String(b.a || '')))) jl(r, 'stare', stare(r));
      return json(res, 200, out);
    }
    if (k === 'rtc') { // voce: serverul doar duce semnalele de legătură de la un jucător la altul (după culoarea pionului)
      const from = r.players[me].tk, line = JSON.stringify({ rtc: { from, d: b.d } }) + '\n', to = Math.floor(+b.to);
      if (!b.d || typeof b.d !== 'object' || line.length > 20000) return json(res, 200, { err: 'Semnal greșit.' });
      r.players.forEach((q, i) => { if (i !== me && !q.bot && (to < 0 || q.tk === to)) q.conns.forEach(c => send(q, c, line)); });
      return json(res, 200, {});
    }
    if (k === 'events') {
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      const p = r.players[me]; while (p.conns.size >= 3) { const v = p.conns.values().next().value; p.conns.delete(v); v.end(); }
      res.lg = b.v >= 2; const nou = p.conns.size === 0; p.conns.add(res); p.afk = false; jl(r, 'conectat', { cine: p.n, fluxuri: p.conns.size });
      const beat = setInterval(() => res.write('\n'), 15000);
      // «close» pe răspuns: pe versiunile noi de Node, cel de pe cerere vine imediat după citirea corpului
      res.on('close', () => { clearInterval(beat); if (!p.conns.delete(res)) return; jl(r, 'deconectat', { cine: p.n, fluxuri: p.conns.size }); if (rooms.get(r.code) === r) pump(r); });
      zi(res, b);
      // primul flux al jucătorului schimbă «conectat» pentru toți; altfel starea merge doar la fluxul nou, fără să repornească cronometrul turei
      if (nou || !r.timer) pump(r); else res.write(view(r, me, r.G && r.G.phase === 'move' ? undefined : seal(r)));
      return;
    }
    return json(res, 404, { err: 'Nu există.' });
  }
  const rel = url.pathname === '/' ? 'acasa.html' : decodeURIComponent(url.pathname.slice(1));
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
      let z = GZ.get(file); if (!z || z.n !== tag) { z = { n: tag, p: new Promise(ok => zlib.gzip(d, { level: 6 }, (er, b) => ok(er ? null : b))) }; GZ.set(file, z) }
      return z.p.then(b => { if (!b) { res.writeHead(200, head); return res.end(d) } head['Content-Encoding'] = 'gzip'; res.writeHead(200, head); res.end(b) });
    }
    // sunetele se dau și pe bucăți (Range): fără asta, iPhone-ul trece muzica prin mixerul de volum fără niciun sunet
    if (ext === '.mp3') {
      head['Accept-Ranges'] = 'bytes';
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''), ir = req.headers['if-range'];
      if (m && (m[1] || m[2]) && (!ir || ir === tag)) {
        const n = d.length, i = m[1] ? +m[1] : Math.max(0, n - +m[2]), j = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
        if (i >= n || i > j) { res.writeHead(416, { 'Content-Range': 'bytes */' + n }); return res.end(); }
        head['Content-Range'] = 'bytes ' + i + '-' + j + '/' + n; head['Content-Length'] = j - i + 1;
        res.writeHead(206, head); return res.end(req.method === 'HEAD' ? undefined : d.subarray(i, j + 1));
      }
      head['Content-Length'] = d.length;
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
