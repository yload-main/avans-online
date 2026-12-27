// Regulile jocului, fără interfață. Starea G este JSON simplu, deci se poate salva oricând.
const R = { start: 100000, pay: 60000, payOn: 90000, int: 5, fee: 5, online: 15, prof: 100, vm: 20, exit: 2000000 };
// Fiecare firmă crește în două trepte, pe ideea ei de business (u: numele treptelor, s: domeniul).
// Cu ambele firme de aceeași culoare ai o multinațională: tarif dublu.
const TOP = 2, lvName = (t, l) => l ? T[t].u[l - 1] : 'La început';
const MULT = [1, 2.5, 6], UPC = [.75, 1.5];

const ITEMS = [ // competențele de antreprenor: se învață la curs sau online
  { id: 'ech', n: 'Echipă', c: 45000 },
  { id: 'mkt', n: 'Marketing', c: 35000 },
  { id: 'van', n: 'Vânzări', c: 6000 },
  { id: 'fin', n: 'Finanțe', c: 3000 },
  { id: 'jur', n: 'Contracte', c: 3000 },
  { id: 'neg', n: 'Negociere', c: 2500 }
];

// k: tipul căsuței; g: perechea; c: preț sau cost; r: tarif; s: domeniul; u: treptele de creștere
const T = [
  { k: 'start', n: 'Start: bilanțul anual', i: 'flag', d: 'O tură de tablă e un an. Treci pe aici și încasezi 60.000 lei din contracte, plus profitul firmelor tale. Te oprești fix aici și încasezi 90.000 lei.' },
  { k: 'biz', g: 0, n: 'Plimbări cu barca la Tulcea', i: 'boat', c: 32000, r: 4800, s: 'agrement', u: ['A doua barcă', 'Flotă de bărci'] },
  { k: 'bank', n: 'Dobânda', i: 'pct', d: 'Primești pe loc 5% din banii aflați în depozit.' },
  { k: 'biz', g: 0, n: 'Pensiune la Sfântu Gheorghe', i: 'bed', c: 36000, r: 5400, s: 'turism', u: ['Încă patru camere', 'Pensiune cu restaurant'] },
  { k: 'cost', n: 'Utilități la sediu', i: 'bolt', c: 5000, d: 'Curent, gaze, internet. Vin în fiecare lună, cu sau fără clienți.' },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'biz', g: 1, n: 'Librărie la Iași', i: 'book', c: 40000, r: 6000, s: 'comerț', u: ['Colț de cafea și evenimente', 'A doua librărie'] },
  { k: 'cost', n: 'Abonamente la programe', i: 'gym', c: 2500, d: 'Facturare, e-mail, stocare. Fiecare puțin, toate la un loc mult.' },
  { k: 'biz', g: 1, n: 'Ceainărie în Copou', i: 'tea', c: 44000, r: 6600, s: 'horeca', u: ['Terasă în grădină', 'A doua ceainărie'] },
  { k: 'gain', n: 'Incubator de afaceri', i: 'key', c: 10000, d: 'Ai fost acceptat în program și primești o bursă de pornire.' },
  { k: 'train', n: 'Pană de curent', i: 'bolt', d: 'Toată strada e în beznă și nu se poate lucra. Stai o tură.' },
  { k: 'shop', n: 'Școală de business', i: 'shopfurn', d: 'Înveți o competență de antreprenor la prețul de curs.' },
  { k: 'biz', g: 2, n: 'Căsuță la târgul din Craiova', i: 'hut', c: 48000, r: 7200, s: 'comerț', u: ['Trei căsuțe la târg', 'Magazin în centru'] },
  { k: 'cost', n: 'Site și găzduire', i: 'mask', c: 1500, d: 'Domeniul expiră exact când ai mai mult de lucru.' },
  { k: 'biz', g: 2, n: 'Atelier de ceramică la Horezu', i: 'pot', c: 52000, r: 7800, s: 'meșteșug', u: ['Al doilea cuptor', 'Magazin online și export'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'biz', g: 3, n: 'Biciclete de închiriat pe Bega', i: 'bike', c: 56000, r: 8400, s: 'agrement', u: ['Încă douăzeci de biciclete', 'Stații în tot orașul'] },
  { k: 'tax', n: 'Declarația unică', i: 'doc', d: 'Plătești 10% din banii din cont. Depozitul nu se atinge.' },
  { k: 'biz', g: 3, n: 'Terasă la Timișoara', i: 'terrace', c: 60000, r: 9000, s: 'horeca', u: ['Mai multe mese', 'Terasă acoperită cu bucătărie'] },
  { k: 'cost', n: 'Chiria sediului', i: 'key', c: 8000, d: 'Proprietarul a mărit-o iar, „după inflație”.' },
  { k: 'gain', n: 'Client mulțumit', i: 'sun', c: 5000, d: 'Te recomandă mai departe și revine cu o comandă.' },
  { k: 'biz', g: 4, n: 'Atelier de lemn la Bârsana', i: 'wood', c: 64000, r: 9600, s: 'meșteșug', u: ['Utilaje noi', 'Atelier cu zece angajați'] },
  { k: 'cost', n: 'Reparații neprevăzute', i: 'tooth', c: 4500, d: 'Ce se poate strica se strică în plin sezon.' },
  { k: 'biz', g: 4, n: 'Pensiune la Breb', i: 'bed', c: 68000, r: 10200, s: 'turism', u: ['Încă o casă de oaspeți', 'Sat de vacanță'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'gain', n: 'Proiect cu fonduri europene', i: 'star', c: 25000, d: 'Aprobat din a treia depunere.' },
  { k: 'biz', g: 5, n: 'Cafenea la Brașov', i: 'coffee', c: 72000, r: 10800, s: 'horeca', u: ['Prăjitorie proprie', 'A doua cafenea'] },
  { k: 'cost', n: 'Mașina firmei', i: 'car', c: 4500, d: 'Revizie, asigurare și, dacă tot ați venit, ceva la frâne.' },
  { k: 'biz', g: 5, n: 'Căsuțe în copac la Zărnești', i: 'treehouse', c: 76000, r: 11400, s: 'turism', u: ['Încă trei căsuțe', 'Parc de aventură'] },
  { k: 'gain', n: 'Investitor providențial', i: 'key', c: 20000, d: 'Cineva crede în ideea ta și pune bani.' },
  { k: 'desk', n: 'Control de la ANAF', i: 'folder', c: 5000, d: 'Inspectorii vor să vadă toate hârtiile. Plătești 5.000 lei amendă și scapi repede sau stai o tură cu ei prin dosare.' },
  { k: 'biz', g: 6, n: 'Studio de jocuri la Cluj', i: 'pad', c: 84000, r: 12600, s: 'IT', u: ['Echipă de zece oameni', 'Al doilea joc lansat'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'shop', n: 'Conferință de antreprenoriat', i: 'sale', d: 'Înveți o competență de antreprenor la prețul de curs.' },
  { k: 'biz', g: 6, n: 'Rulotă cu mâncare la Cluj', i: 'truck', c: 90000, r: 13500, s: 'horeca', u: ['A doua rulotă', 'Bucătărie centrală și trei rulote'] },
  { k: 'cost', n: 'Ieșire cu echipa', i: 'ring', c: 6000, d: 'Două zile la munte. Luni toată lumea vine cu chef de lucru.' },
  { k: 'cost', n: 'Târg la Sibiu', i: 'tower', c: 2500, d: 'Stand, drum și cazare. Pleci cu o listă de contacte.' },
  { k: 'biz', g: 7, n: 'Bistro în centrul Bucureștiului', i: 'bistro', c: 100000, r: 15000, s: 'horeca', u: ['Salon la etaj', 'Al doilea bistro'] },
  { k: 'biz', g: 7, n: 'Birouri de închiriat la București', i: 'desk', c: 112000, r: 16800, s: 'imobiliare', u: ['Încă un etaj', 'Clădire de birouri'] },
  { k: 'cost', n: 'Campanie de reclamă', i: 'key', c: 6000, d: 'Jumătate din buget merge. Nu se știe care jumătate.' }
];

// m: bani; g: mergi la; f: înainte; a: primești de la fiecare; e: plătești fiecăruia;
// q: pierzi % din cont; o: obiect; s: stai o tură; b: bani pe afacere
const L = [
  { t: 'Ai vândut tot stocul vechi printr-o campanie reușită.', m: 4000 },
  { t: 'Un client a plătit în avans pe tot anul.', m: 6000 },
  { t: 'Un clip cu produsul tău a prins la public.', m: 7000 },
  { t: 'Un prieten te recomandă unui client nou.', m: 2000 },
  { t: 'Un client mare semnează pe tot anul. Primești 5.000 lei pentru fiecare firmă a ta.', b: 5000 },
  { t: 'Ți s-a întors TVA-ul de recuperat.', m: 5000 },
  { t: 'Ai ținut un atelier plătit despre cum ai pornit.', m: 5000 },
  { t: 'Ai ridicat prețurile și clienții au rămas.', m: 10000 },
  { t: 'Ai negociat mai bine cu furnizorii. Primești 2.000 lei pentru fiecare firmă a ta.', b: 2000 },
  { t: 'Panourile solare de pe sediu au tăiat factura la curent.', m: 4000 },
  { t: 'Ai găsit o factură veche, neîncasată. Clientul o plătește.', m: 1500 },
  { t: 'Un client vechi și-a plătit, în sfârșit, datoria.', m: 8000 },
  { t: 'S-a spart o țeavă la sediu.', m: -6000 },
  { t: 'Amendă: ai uitat să afișezi programul la intrare.', m: -1000 },
  { t: 'Laptopul a cedat fix înainte de termen.', m: -4000 },
  { t: 'Ai schimbat programul de facturare. Datele vechi nu s-au mutat singure.', m: -5000 },
  { t: 'Un client nu și-a plătit factura la timp. Plătești 3.000 lei pentru fiecare firmă a ta.', b: -3000 },
  { t: 'Omul tău cel mai bun pleacă la concurență. Plătești 4.000 lei pentru fiecare firmă a ta.', b: -4000 },
  { t: 'Ai plătit reclame care nu au adus niciun client.', m: -3000 },
  { t: 'Cadouri de sărbători pentru clienți și echipă.', m: -5000 },
  { t: 'Ai plătit o factură falsă, primită pe e-mail. Pierzi 20% din banii din cont. Depozitul e în siguranță.', q: 20 },
  { t: 'Un „consultant” ți-a promis clienți garantați. Pierzi 15% din banii din cont.', q: 15 },
  { t: 'Ai organizat o conferință. Fiecare jucător îți plătește biletul, 2.000 lei.', a: 2000 },
  { t: 'Le-ai livrat tuturor la timp. Fiecare jucător îți plătește 1.000 lei.', a: 1000 },
  { t: 'Ai pierdut un pariu cu ceilalți antreprenori. Dai fiecărui jucător 1.000 lei.', e: 1000 },
  { t: 'Faci cinste după un an bun. Dai fiecărui jucător 1.500 lei.', e: 1500 },
  { t: 'Ai câștigat o bursă la un curs de vânzări.', o: 'van' },
  { t: 'Un avocat prieten îți pune contractele la punct.', o: 'jur' },
  { t: 'Un antreprenor cu experiență te învață să negociezi.', o: 'neg' },
  { t: 'Contabila ta îți face ordine în cifre și te învață să le citești.', o: 'fin' },
  { t: 'Te-au invitat să vorbești. Mergi la „Conferință de antreprenoriat”.', g: 33 },
  { t: 'Ai primit un loc la curs. Mergi la „Școală de business”.', g: 11 },
  { t: 'Un investitor vrea să te cunoască. Mergi la „Investitor providențial”.', g: 29 },
  { t: 'Ai stand rezervat. Mergi la „Târg la Sibiu”.', g: 36 },
  { t: 'Banca are o ofertă bună. Mergi la „Dobânda”.', g: 2 },
  { t: 'Anul s-a încheiat mai devreme. Mergi la „Start”.', g: 0 },
  { t: 'Ai prins undă verde. Mergi 3 căsuțe înainte.', f: 3 },
  { t: 'Autostrada e, în sfârșit, gata. Mergi 5 căsuțe înainte.', f: 5 },
  { t: 'Ai muncit prea mult și te-a ajuns oboseala. Stai o tură.', s: 1 },
  { t: 'Aștepți un aviz „în 30 de zile”. Stai o tură.', s: 1 },
  { t: 'Sezon bun. Primești 3.000 lei pentru fiecare firmă a ta.', b: 3000 },
  { t: 'Crește salariul minim. Plătești 2.000 lei pentru fiecare firmă a ta.', b: -2000 }
];

const lei = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.') + ' lei';
const r100 = n => Math.round(n / 100) * 100;
const STK = [ // bursa: un pachet de acțiuni pornește de la 10.000 lei; la fiecare rundă se dă cu zarul pentru fiecare firmă
  { id: 'cip', n: 'Cipuri Carpați', s: 'cipuri', m: [-1500, -500, 0, 500, 1000, 1500] },
  { id: 'ai', n: 'Neuron AI', s: 'inteligență artificială', m: [-2500, -1000, -500, 500, 2000, 3000] },
  { id: 'en', n: 'Soare Verde', s: 'energie', m: [-500, -500, 0, 500, 500, 1000] }
];
const PX0 = 10000, PXMIN = 1000;
const px = (G, id) => (G.px || (G.px = {}))[id] || (G.px[id] = PX0);
const sh = (p, id) => (p.sh || (p.sh = {}))[id] || 0;
const stockVal = (G, p) => STK.reduce((a, s) => a + sh(p, s.id) * px(G, s.id), 0);
function market(G) { // o dată pe rundă
  G.pd = {};
  const s = STK.map(x => { const d = x.m[Math.floor(Math.random() * 6)], v = Math.max(PXMIN, px(G, x.id) + d); G.pd[x.id] = v - G.px[x.id]; G.px[x.id] = v; return `${x.n} ${G.pd[x.id] > 0 ? '+' : G.pd[x.id] < 0 ? '−' : ''}${lei(Math.abs(G.pd[x.id]))}`; });
  G.log.unshift('Bursa: ' + s.join(', ') + '.');
}
function buyStock(G, id, n) {
  const p = cur(G), s = STK.find(x => x.id === id); n = Math.floor(n || 1);
  if (!s || !free(G) || n < 1 || n > 500 || p.c < px(G, id) * n) return false;
  p.c -= px(G, id) * n; p.sh[id] = sh(p, id) + n;
  say(G, `${p.n} cumpără ${n === 1 ? 'un pachet' : n + ' pachete'} de acțiuni ${s.n} cu ${lei(px(G, id) * n)}.`); return true;
}
function sellStock(G, id, n) {
  const p = cur(G), s = STK.find(x => x.id === id); n = Math.min(Math.floor(n || 1), sh(p, id));
  if (!s || !free(G) || n < 1) return false;
  p.c += px(G, id) * n; p.sh[id] -= n;
  say(G, `${p.n} vinde ${n === 1 ? 'un pachet' : n + ' pachete'} de acțiuni ${s.n} cu ${lei(px(G, id) * n)}.`); return true;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function newGame(seats, short) {
  return {
    v: 5, max: short ? 12 : 0, turn: 0, phase: 'roll', dice: [3, 4], left: 0, again: 0, ask: null, note: '', win: null, rounds: 0,
    own: {}, lv: {}, up: 0, px: Object.fromEntries(STK.map(s => [s.id, PX0])), pd: {}, deck: shuffle(L.map((_, i) => i)), log: [],
    p: seats.map(s => ({ n: s.n, bot: !!s.bot, tk: s.tk, c: R.start, d: 0, sh: {}, pos: 0, it: [], skip: 0, out: false, st: { rp: 0, rg: 0, lz: 0 } }))
  };
}
const cur = G => G.p[G.turn];
const say = (G, s, d) => { G.log.unshift(d && d.length ? s + '\t' + d.join(',') : s); G.log.length = Math.min(G.log.length, 40); G.note = s; };
const alive = G => G.p.filter(p => !p.out);
const spend = p => p.c + Math.floor(p.d * (100 - R.fee) / 100);
const owned = (G, i) => Object.keys(G.own).filter(t => G.own[t] === i).map(Number);
const pairOf = t => T.findIndex((x, i) => x.k === 'biz' && x.g === T[t].g && i !== t);
const hasPair = (G, t) => G.own[t] !== undefined && G.own[pairOf(t)] === G.own[t];
const lvl = (G, t) => G.lv[t] || 0;
const upCost = (G, t) => lvl(G, t) < TOP ? Math.round(T[t].c * UPC[lvl(G, t)] / 500) * 500 : 0;
const worth = (G, t) => { let s = T[t].c; for (let l = 0; l < lvl(G, t); l++) s += Math.round(T[t].c * UPC[l] / 500) * 500; return s; }; // cât s-a investit
const rent = (G, t) => r100(T[t].r * MULT[lvl(G, t)] * (hasPair(G, t) ? 2 : 1));
const value = (G, t) => rent(G, t) * R.vm; // evaluarea firmei: de douăzeci de ori tariful
const profit = (G, i) => r100(owned(G, i).reduce((s, t) => s + rent(G, t), 0) * R.prof / 100); // profitul pe un an, plătit de bancă la Start
const valuation = (G, i) => owned(G, i).reduce((s, t) => s + value(G, t), 0);
const itemPrice = (it, online) => online ? r100(it.c * (100 + R.online) / 100) : it.c;
const canExit = (G, i) => { const p = G.p[i]; return p.it.length === ITEMS.length && owned(G, i).some(t => lvl(G, t) === TOP) && valuation(G, i) >= R.exit; };

function withdraw(p, net) { // scoate din depozit suma netă cerută; taxa este de 5%
  const gross = Math.min(p.d, Math.ceil(net * 100 / (100 - R.fee) / 100) * 100);
  const got = Math.floor(gross * (100 - R.fee) / 100);
  p.d -= gross; p.c += got; return got;
}
function pay(G, i, amt, to) {
  const p = G.p[i];
  if (p.c < amt && p.d > 0) { withdraw(p, amt - p.c); G.log.unshift(`${p.n} scoate bani din depozit ca să plătească.`); }
  for (const s of STK) {
    const n = Math.min(sh(p, s.id), Math.ceil((amt - p.c) / px(G, s.id)));
    if (n > 0) { p.c += n * px(G, s.id); p.sh[s.id] -= n; G.log.unshift(`${p.n} vinde acțiuni ${s.n} ca să plătească.`); }
  }
  while (p.c < amt) {
    const b = owned(G, i).sort((a, z) => worth(G, a) - worth(G, z))[0];
    if (b === undefined) break;
    p.c += worth(G, b) / 2; delete G.own[b]; delete G.lv[b];
    G.log.unshift(`${p.n} vinde băncii „${T[b].n}” la jumătate din cât a investit.`);
  }
  const paid = Math.min(p.c, amt);
  p.c -= paid;
  if (to !== undefined) G.p[to].c += paid;
  if (paid < amt) {
    p.out = true; p.it = []; p.d = 0; p.sh = {};
    say(G, `${p.n} a rămas fără bani și iese din joc.`);
    const a = alive(G);
    if (a.length === 1) { G.win = G.p.indexOf(a[0]); G.phase = 'over'; G.ask = null; }
    return false;
  }
  return true;
}
function interest(G, p) {
  const x = Math.floor(p.d * R.int / 100);
  if (x) { p.d += x; }
  return x;
}
function payday(G, exact) {
  const p = cur(G), sum = exact ? R.payOn : R.pay, d = [sum];
  p.c += sum;
  let s = `${p.n} încheie anul: ${lei(sum)} din contracte.`;
  const pf = profit(G, G.turn); if (pf) { p.c += pf; p.st.pf = (p.st.pf || 0) + pf; s += ` Profitul firmelor: ${lei(pf)}.`; d.push(pf); }
  const x = interest(G, p); if (x) s += ` Dobândă: ${lei(x)}.`;
  say(G, s, d);
}
function roll(G) {
  if (G.phase !== 'roll') return;
  G.dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
  G.left = G.dice[0] + G.dice[1];
  G.again = G.dice[0] === G.dice[1] && !G.again ? 1 : 0;
  G.phase = 'move'; G.note = '';
}
function step(G) { // mută o singură căsuță; la capăt execută căsuța
  if (G.phase !== 'move') return;
  const p = cur(G);
  if (G.left > 0) { p.pos = (p.pos + 1) % 40; G.left--; if (p.pos === 0) payday(G, G.left === 0); }
  if (G.left === 0) land(G);
}
function land(G) {
  const p = cur(G), t = T[p.pos], i = G.turn;
  G.phase = 'end'; G.ask = null;
  if (t.k === 'biz') {
    const o = G.own[p.pos];
    if (o === undefined) { G.ask = { k: 'biz' }; G.phase = 'ask'; }
    else if (o === i) say(G, `${p.n} trece pe la propria firmă: „${t.n}”.`);
    else { const x = rent(G, p.pos); p.st.rp += x; G.p[o].st.rg += x; if (pay(G, i, x, o)) say(G, `${p.n} îi plătește lui ${G.p[o].n} ${lei(x)} la „${t.n}”.`); }
  } else if (t.k === 'cost') { if (pay(G, i, t.c)) say(G, `${p.n} plătește ${lei(t.c)}: ${t.n}.`); }
  else if (t.k === 'gain') { p.c += t.c; say(G, `${p.n} primește ${lei(t.c)}: ${t.n}.`); }
  else if (t.k === 'tax') { const x = r100(p.c / 10); pay(G, i, x); say(G, `${p.n} plătește ${lei(x)} la declarația unică.`); }
  else if (t.k === 'bank') { const x = interest(G, p); say(G, x ? `${p.n} primește dobândă ${lei(x)}.` : `${p.n} nu are bani în depozit, deci nu primește dobândă.`); }
  else if (t.k === 'train') { p.skip = 1; G.again = 0; say(G, `${p.n} a rămas fără curent și stă o tură.`); }
  else if (t.k === 'desk') { G.ask = { k: 'desk' }; G.phase = 'ask'; }
  else if (t.k === 'loz') {
    if (!G.deck.length) G.deck = shuffle(L.map((_, j) => j));
    G.ask = { k: 'loz', i: G.deck.pop() }; G.phase = 'ask';
  } else if (t.k === 'shop') {
    if (p.it.length === ITEMS.length) say(G, `${p.n} are deja toate competențele și stă de vorbă cu lumea.`);
    else { G.ask = { k: 'shop' }; G.phase = 'ask'; }
  }
}
function buyItem(G, id, online) {
  const p = cur(G), it = ITEMS.find(x => x.id === id); if (!it) return false; const c = itemPrice(it, online);
  if (p.it.includes(id) || spend(p) < c) return false;
  if (online ? !free(G) : !(G.ask && G.ask.k === 'shop')) return false;
  pay(G, G.turn, c); p.it.push(id);
  say(G, `${p.n} învață ${online ? 'online' : 'la curs'}: ${it.n.toLowerCase()}, ${lei(c)}.`);
  return true;
}
const free = G => (G.phase === 'roll' || G.phase === 'end') && !cur(G).out;

function upgrade(G, t) { // o treaptă de creștere pe turul tău
  if (!free(G) || G.up || !T[t] || G.own[t] !== G.turn) return false;
  const p = cur(G), c = upCost(G, t);
  if (!c || spend(p) < c) return false;
  pay(G, G.turn, c); G.lv[t] = lvl(G, t) + 1; G.up = 1;
  say(G, `${p.n} investește ${lei(c)} la „${T[t].n}”: ${T[t].u[G.lv[t] - 1].toLowerCase()}.`);
  return true;
}
function exit(G) { // vinzi toate firmele la evaluare și câștigi
  const i = G.turn, p = cur(G);
  if (!free(G) || !canExit(G, i)) return false;
  const v = valuation(G, i);
  p.c += v; p.st.ex = v; G.win = i; G.phase = 'over'; G.ask = null;
  say(G, `${p.n} face exit: își vinde toate firmele cu ${lei(v)} și câștigă!`);
  return true;
}

function choose(G, v) {
  const a = G.ask, p = cur(G), i = G.turn;
  if (!a) return;
  if (a.k === 'offer') {
    const { t, amt, back } = a, o = G.own[t];
    G.ask = null; G.phase = back;
    if (v === 'yes') sell(G, t, amt); else say(G, `${G.p[o].n} refuză oferta pentru „${T[t].n}”.`);
    return;
  }
  G.ask = null; G.phase = 'end';
  if (a.k === 'biz') {
    const t = T[p.pos];
    if (v === 'buy' && spend(p) >= t.c) { pay(G, i, t.c); G.own[p.pos] = i; say(G, `${p.n} cumpără „${t.n}” cu ${lei(t.c)}.` + (hasPair(G, p.pos) ? ' Are acum o multinațională: tarif dublu la amândouă.' : '')); }
    else say(G, `${p.n} nu cumpără „${t.n}”.`);
  } else if (a.k === 'desk') {
    if (v === 'pay' && spend(p) >= T[30].c) { pay(G, i, T[30].c); say(G, `${p.n} plătește amenda de ${lei(T[30].c)} și scapă de control.`); }
    else { p.skip = 1; G.again = 0; say(G, `${p.n} stă o tură cu inspectorii de la ANAF.`); }
  } else if (a.k === 'loz') card(G, L[a.i]);
}
function card(G, c) {
  const p = cur(G), i = G.turn, d = [], line = `${p.n}: ${c.t}`;
  let extra = '';
  p.st.lz++;
  say(G, line);
  if (c.m > 0) { p.c += c.m; d.push(c.m); }
  if (c.m < 0) { pay(G, i, -c.m); d.push(c.m); }
  if (c.q) { const x = r100(p.c * c.q / 100); pay(G, i, x); if (x) d.push(-x); }
  if (c.b) { const n = owned(G, i).length; if (n) d.push(c.b * n); if (c.b > 0) p.c += c.b * n; else pay(G, i, -c.b * n); }
  if (c.a) { let n = 0; G.p.forEach((o, j) => { if (j !== i && !o.out && G.phase !== 'over') { pay(G, j, c.a, i); n++; } }); if (n) d.push(c.a * n); }
  if (c.e) { let n = 0; G.p.forEach((o, j) => { if (j !== i && !o.out && !p.out) { pay(G, i, c.e, j); n++; } }); if (n) d.push(-c.e * n); }
  if (c.s) { p.skip = 1; G.again = 0; }
  if (c.o) {
    const it = ITEMS.find(x => x.id === c.o);
    if (p.it.includes(c.o)) { p.c += it.c; d.push(it.c); extra = ` Are deja, așa că primește ${lei(it.c)}.`; }
    else p.it.push(c.o);
  }
  const k = G.log.indexOf(line);
  if (k >= 0) G.log[k] = line + extra + (d.length ? '\t' + d.join(',') : '');
  if (extra && G.note === line) G.note += extra;
  if (c.f) { G.left = c.f; G.phase = 'move'; }
  if (c.g !== undefined) { G.left = (c.g - p.pos + 40) % 40; G.phase = 'move'; }
}
// Punctele din partida scurtă: fiecare competență 1, plus un punct la fiecare 50.000 lei din evaluarea firmelor
const score = (G, i) => G.p[i].it.length + Math.floor(valuation(G, i) / 50000);
function finish(G) {
  const r = G.p.map((p, i) => ({ p, i, s: score(G, i) })).filter(x => !x.p.out).sort((a, b) => b.s - a.s || b.p.c + b.p.d + stockVal(G, b.p) - a.p.c - a.p.d - stockVal(G, a.p))[0];
  G.win = r.i; G.phase = 'over'; G.ask = null;
  say(G, `S-au terminat cele ${G.max} runde. ${r.p.n} câștigă cu ${r.s} puncte!`);
}
function deposit(G, amt) { const p = cur(G); amt = Math.min(amt, p.c); if (!free(G) || amt <= 0) return; p.c -= amt; p.d += amt; say(G, `${p.n} pune ${lei(amt)} în depozit.`); }
function takeOut(G, amt) { const p = cur(G); amt = Math.min(amt, p.d); if (!free(G) || amt <= 0) return; const got = Math.floor(amt * (100 - R.fee) / 100); p.d -= amt; p.c += got; say(G, `${p.n} scoate ${lei(amt)} din depozit și primește ${lei(got)}.`); }
function sell(G, t, amt) {
  const o = G.own[t], p = cur(G);
  if (o === undefined || spend(p) < amt) return;
  pay(G, G.turn, amt, o); G.own[t] = G.turn;
  say(G, `${G.p[o].n} îi vinde lui ${p.n} „${T[t].n}” cu ${lei(amt)}.` + (hasPair(G, t) ? ` ${p.n} are acum o multinațională.` : ''));
}
function offer(G, t, amt) {
  const p = cur(G), o = G.own[t];
  if (!free(G) || o === undefined || o === G.turn || !(amt > 0) || spend(p) < amt) return false;
  if (G.p[o].bot) {
    if (amt >= Math.max(worth(G, t), value(G, t)) * (hasPair(G, t) ? 2.5 : 1.6)) sell(G, t, amt);
    else say(G, `${G.p[o].n} refuză ${lei(amt)} pentru „${T[t].n}”. Vrea mai mult.`);
  } else { G.ask = { k: 'offer', t, amt, back: G.phase }; G.phase = 'ask'; }
  return true;
}
function endTurn(G) {
  if (G.phase !== 'end') return;
  const p = cur(G);
  G.phase = 'roll'; G.note = ''; G.up = 0;
  if (G.again && !p.out) return;
  G.again = 0;
  for (;;) {
    G.turn = (G.turn + 1) % G.p.length;
    if (G.turn === 0) { G.rounds++; market(G); if (G.max && G.rounds >= G.max) return finish(G); }
    const q = cur(G);
    if (q.out) continue;
    if (q.skip) { q.skip = 0; G.log.unshift(`${q.n} stă o tură.`); continue; }
    break;
  }
}
// O singură decizie a calculatorului
function bot(G) {
  const p = cur(G), a = G.ask, done = p.it.length === ITEMS.length, n = owned(G, G.turn).length;
  if (G.phase === 'ask') {
    if (a.k === 'biz') return choose(G, spend(p) - T[p.pos].c >= (n ? 30000 : 10000) ? 'buy' : 'no');
    if (a.k === 'desk') return choose(G, p.c > 25000 ? 'pay' : 'wait');
    if (a.k === 'shop') { const it = ITEMS.find(x => !p.it.includes(x.id) && spend(p) - x.c >= 12000); if (!it || !buyItem(G, it.id)) choose(G, 'done'); return; }
    return choose(G, 'ok');
  }
  if (G.phase === 'end' && canExit(G, G.turn)) return exit(G);
  if (G.phase === 'end' && p.c < 15000) { const s = STK.find(x => sh(p, x.id)); if (s && sellStock(G, s.id, sh(p, s.id))) return; }
  if (G.phase === 'end' && n && !done) {
    const it = ITEMS.find(x => !p.it.includes(x.id) && spend(p) - itemPrice(x, 1) >= 30000);
    if (it && buyItem(G, it.id, true)) return;
  }
  if (G.phase === 'end' && !G.up) {
    const t = owned(G, G.turn).filter(x => upCost(G, x) && spend(p) - upCost(G, x) >= (done ? 25000 : 50000)).sort((a, z) => lvl(G, z) - lvl(G, a) || T[z].r - T[a].r)[0];
    if (t !== undefined && upgrade(G, t)) return;
  }
  if (G.phase === 'end' && p.c >= 90000) {
    const s = STK[(G.rounds + G.turn) % STK.length], k = Math.floor((p.c - 50000) / 2 / px(G, s.id));
    if ((G.rounds + G.turn) % 2 && k > 0 && buyStock(G, s.id, k)) return;
    return deposit(G, r100(p.c - 50000));
  }
  if (G.phase === 'end') return endTurn(G);
  if (G.phase === 'roll') return roll(G);
}
if (typeof module !== 'undefined') module.exports = { R, ITEMS, T, L, STK, px, sh, stockVal, buyStock, sellStock, newGame, bot, step, cur, alive, spend, score, roll, endTurn, deposit, takeOut, offer, choose, buyItem, upgrade, exit, canExit, valuation, value, worth, rent, lvl, upCost, lvName, TOP, owned, profit, hasPair };
