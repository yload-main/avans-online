// Regulile jocului, fără interfață. Starea G este JSON simplu, deci se poate salva oricând.
const R = { start: 30000, lei0: 10000, pay: 30000, payOn: 40000, int: 5, fee: 5, online: 15, prof: 0, sal: 5000, vm: 20, pairV: 25, loanRate: 20, exit: 1000000, lvMax: 5, lvc: 2000, lvb: 15, lvs: 3, campWin: 5000000, campMin: 500000, campKeep: 20, pairBuy: 20, vat: 21, fx0: 5, spread: .1, auto: .5 };
// Banii jocului sunt euro. Cheltuielile mărunte și TVA-ul se plătesc în lei, din contul în lei.
// Fiecare firmă crește în două trepte, pe ideea ei de business (u: numele treptelor, s: domeniul).
// Cu ambele firme de aceeași culoare ai o multinațională: tarif dublu.
const TOP = 2, lvName = (t, l) => l ? T[t].u[l - 1] : 'La început';
const MULT = [1, 2.5, 6], UPC = [.75, 1.5], EMP = [1, 3, 6]; // angajați pe fiecare treaptă

const ITEMS = [ // competențele de antreprenor: se învață la curs sau online
  { id: 'ech', n: 'Echipă', c: 9000 },
  { id: 'mkt', n: 'Marketing', c: 7000 },
  { id: 'van', n: 'Vânzări', c: 1200 },
  { id: 'fin', n: 'Finanțe', c: 600 },
  { id: 'jur', n: 'Contracte', c: 600 },
  { id: 'neg', n: 'Negociere', c: 500 }
];

// k: tipul căsuței; g: perechea; c: preț sau cost; r: tarif; s: domeniul; u: treptele de creștere
const T = [
  { k: 'start', n: 'Start: bilanțul anual', i: 'flag', d: 'O tură de tablă e un an. Treci pe aici și încasezi 30.000 € din contracte și plătești TVA-ul strâns și salariile pe un an. Te oprești fix aici și încasezi 40.000 €.' },
  { k: 'biz', g: 0, n: 'Plimbări cu barca la Tulcea', i: 'boat', c: 6500, r: 1000, s: 'agrement', u: ['A doua barcă', 'Flotă de bărci'] },
  { k: 'bank', n: 'Dobânda', i: 'pct', d: 'Primești pe loc 5% din banii aflați în depozit.' },
  { k: 'biz', g: 0, n: 'Pensiune la Sfântu Gheorghe', i: 'bed', c: 7000, r: 1100, s: 'turism', u: ['Încă patru camere', 'Pensiune cu restaurant'] },
  { k: 'biz', g: 8, n: 'Panouri solare la Galați', i: 'bolt', c: 7500, r: 1100, s: 'energie', u: ['Echipă de montaj', 'Parc fotovoltaic'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'biz', g: 1, n: 'Librărie la Iași', i: 'book', c: 8000, r: 1200, s: 'comerț', u: ['Colț de cafea și evenimente', 'A doua librărie'] },
  { k: 'biz', g: 8, n: 'Agenție web la Bacău', i: 'lap', c: 8500, r: 1300, s: 'IT', u: ['Trei programatori', 'Clienți din afara țării'] },
  { k: 'biz', g: 1, n: 'Ceainărie în Copou', i: 'tea', c: 9000, r: 1400, s: 'horeca', u: ['Terasă în grădină', 'A doua ceainărie'] },
  { k: 'gain', n: 'Incubator de afaceri', i: 'coin', c: 2000, d: 'Ai fost acceptat în program și primești o bursă de pornire.' },
  { k: 'train', n: 'Pană de curent', i: 'bolt', d: 'Toată strada e în beznă și nu se poate lucra. Stai o tură.' },
  { k: 'shop', n: 'Școală de business', i: 'shopfurn', d: 'Înveți o competență de antreprenor la prețul de curs.' },
  { k: 'biz', g: 2, n: 'Căsuță la târgul din Craiova', i: 'hut', c: 9500, r: 1400, s: 'comerț', u: ['Trei căsuțe la târg', 'Magazin în centru'] },
  { k: 'cost', n: 'Site și găzduire', i: 'news', c: 1500, d: 'Domeniul expiră exact când ai mai mult de lucru.' },
  { k: 'biz', g: 2, n: 'Atelier de ceramică la Horezu', i: 'pot', c: 10500, r: 1600, s: 'meșteșug', u: ['Al doilea cuptor', 'Magazin online și export'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'biz', g: 3, n: 'Biciclete de închiriat pe Bega', i: 'bike', c: 11000, r: 1700, s: 'agrement', u: ['Încă douăzeci de biciclete', 'Stații în tot orașul'] },
  { k: 'tax', n: 'Impozit pe profit', i: 'doc', d: 'Plătești statului 10% din euro din cont. Depozitul, acțiunile și leii nu se ating.' },
  { k: 'biz', g: 3, n: 'Terasă la Timișoara', i: 'terrace', c: 12000, r: 1800, s: 'horeca', u: ['Mai multe mese', 'Terasă acoperită cu bucătărie'] },
  { k: 'cost', n: 'Chiria sediului', i: 'key', c: 8000, d: 'Proprietarul a mărit-o iar, „după inflație”.' },
  { k: 'gain', n: 'Client mulțumit', i: 'star', c: 1000, d: 'Te recomandă mai departe și revine cu o comandă.' },
  { k: 'biz', g: 4, n: 'Atelier de lemn la Bârsana', i: 'wood', c: 13000, r: 2000, s: 'meșteșug', u: ['Utilaje noi', 'Atelier cu zece angajați'] },
  { k: 'cost', n: 'Reparații urgente', i: 'wrench', c: 4500, d: 'Ce se poate strica se strică în plin sezon.' },
  { k: 'biz', g: 4, n: 'Pensiune la Breb', i: 'bed', c: 13500, r: 2000, s: 'turism', u: ['Încă o casă de oaspeți', 'Sat de vacanță'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'gain', n: 'Fonduri europene', i: 'flag', c: 5000, d: 'Aprobat din a treia depunere.' },
  { k: 'biz', g: 5, n: 'Cafenea la Brașov', i: 'coffee', c: 14500, r: 2200, s: 'horeca', u: ['Prăjitorie proprie', 'A doua cafenea'] },
  { k: 'cost', n: 'Mașina firmei', i: 'car', c: 4500, d: 'Revizie, asigurare și, dacă tot ați venit, ceva la frâne.' },
  { k: 'biz', g: 5, n: 'Căsuțe în copac la Zărnești', i: 'treehouse', c: 15000, r: 2300, s: 'turism', u: ['Încă trei căsuțe', 'Parc de aventură'] },
  { k: 'gain', n: 'Investitor providențial', i: 'coin', c: 4000, d: 'Cineva crede în ideea ta și pune bani.' },
  { k: 'desk', n: 'Control de la ANAF', i: 'folder', c: 5000, d: 'Inspectorii vor să vadă toate hârtiile. Plătești 5.000 lei amendă și scapi repede sau stai o tură cu ei prin dosare.' },
  { k: 'biz', g: 6, n: 'Studio de jocuri la Cluj', i: 'pad', c: 17000, r: 2600, s: 'IT', u: ['Echipă de zece oameni', 'Al doilea joc lansat'] },
  { k: 'loz', n: 'Știrea zilei', i: 'news', d: 'Tragi o știre din piață și faci ce scrie pe ea.' },
  { k: 'shop', n: 'Conferință de antreprenoriat', i: 'horn', d: 'Înveți o competență de antreprenor la prețul de curs.' },
  { k: 'biz', g: 6, n: 'Rulotă cu mâncare la Cluj', i: 'truck', c: 18000, r: 2700, s: 'horeca', u: ['A doua rulotă', 'Bucătărie centrală și trei rulote'] },
  { k: 'biz', g: 9, n: 'Agenție de evenimente la Sibiu', i: 'team', c: 19000, r: 2850, s: 'servicii', u: ['Echipă proprie', 'Festival anual'] },
  { k: 'cost', n: 'Târg la Sibiu', i: 'tower', c: 2500, d: 'Stand, drum și cazare. Pleci cu o listă de contacte.' },
  { k: 'biz', g: 7, n: 'Bistro în centrul Bucureștiului', i: 'bistro', c: 20000, r: 3000, s: 'horeca', u: ['Salon la etaj', 'Al doilea bistro'] },
  { k: 'biz', g: 7, n: 'Birouri de închiriat la București', i: 'desk', c: 22500, r: 3400, s: 'imobiliare', u: ['Încă un etaj', 'Clădire de birouri'] },
  { k: 'biz', g: 9, n: 'Agenție de publicitate la București', i: 'sale', c: 24000, r: 3600, s: 'servicii', u: ['Echipă de creație', 'Clienți mari'] }
];

// m: bani; g: mergi la; f: înainte; a: primești de la fiecare; e: plătești fiecăruia;
// q: pierzi % din cont; o: obiect; s: stai o tură; b: bani pe afacere
const L = [ // știrile zilei. m: euro, l: lei, b: euro pentru fiecare firmă, q: % din euro, a: de la fiecare, e: fiecăruia
  { t: 'Ai vândut tot stocul vechi printr-o campanie reușită. Primești 800 €.', m: 800 },
  { t: 'Un client a plătit în avans pe tot anul. Primești 1.200 €.', m: 1200 },
  { t: 'Un clip cu produsul tău a prins la public. Primești 1.400 €.', m: 1400 },
  { t: 'Un prieten te recomandă unui client nou. Primești 400 €.', m: 400 },
  { t: 'Un client mare semnează pe tot anul. Primești 1.000 € pentru fiecare firmă a ta.', b: 1000 },
  { t: 'Ți s-a întors TVA-ul de recuperat. Primești 5.000 lei.', l: 5000 },
  { t: 'Ai ținut un atelier plătit despre cum ai pornit. Primești 1.000 €.', m: 1000 },
  { t: 'Ai ridicat prețurile și clienții au rămas. Primești 2.000 €.', m: 2000 },
  { t: 'Ai negociat mai bine cu furnizorii. Primești 400 € pentru fiecare firmă a ta.', b: 400 },
  { t: 'Panourile solare de pe sediu au tăiat factura la curent. Primești 4.000 lei.', l: 4000 },
  { t: 'Ai găsit o factură veche, neîncasată. Clientul o plătește: 300 €.', m: 300 },
  { t: 'Un client vechi și-a plătit, în sfârșit, datoria. Primești 1.600 €.', m: 1600 },
  { t: 'Ai primit dividende de la o firmă la care ești asociat. Primești 1.000 €.', m: 1000 },
  { t: 'Contabila a găsit taxe plătite de două ori. Primești înapoi 3.000 lei.', l: 3000 },
  { t: 'S-a spart o țeavă la sediu. Plătești 6.000 lei.', l: -6000 },
  { t: 'Amendă: ai uitat să afișezi programul la intrare. Plătești 1.000 lei.', l: -1000 },
  { t: 'Laptopul a cedat fix înainte de termen. Plătești 800 €.', m: -800 },
  { t: 'Ai schimbat programul de facturare, iar datele vechi nu s-au mutat singure. Plătești 1.000 €.', m: -1000 },
  { t: 'Un client nu și-a plătit factura la timp. Plătești 600 € pentru fiecare firmă a ta.', b: -600 },
  { t: 'Omul tău cel mai bun pleacă la concurență. Plătești 800 € pentru fiecare firmă a ta.', b: -800 },
  { t: 'Ai plătit reclame care nu au adus niciun client. Pierzi 600 €.', m: -600 },
  { t: 'Prime de sărbători pentru echipă. Plătești 5.000 lei.', l: -5000 },
  { t: 'Ai plătit o factură falsă, primită pe e-mail. Pierzi 20% din euro din cont. Depozitul e în siguranță.', q: 20 },
  { t: 'Un „consultant” ți-a promis clienți garantați. Pierzi 15% din euro din cont.', q: 15 },
  { t: 'Ai organizat o conferință. Fiecare jucător îți plătește biletul, 400 €.', a: 400 },
  { t: 'Le-ai livrat tuturor la timp. Fiecare jucător îți plătește 200 €.', a: 200 },
  { t: 'Ai întârziat o livrare. Dai fiecărui jucător 200 € despăgubire.', e: 200 },
  { t: 'Plătești comisioane pentru clienții recomandați. Dai fiecărui jucător 300 €.', e: 300 },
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
  { t: 'Ai semnat contractul mai repede decât credeai. Mergi 3 căsuțe înainte.', f: 3 },
  { t: 'Un client te cheamă urgent la o prezentare. Mergi 5 căsuțe înainte.', f: 5 },
  { t: 'Ai muncit prea mult și te-a ajuns oboseala. Stai o tură.', s: 1 },
  { t: 'Aștepți un aviz „în 30 de zile”. Stai o tură.', s: 1 },
  { t: 'Sezon bun. Primești 600 € pentru fiecare firmă a ta.', b: 600 },
  { t: 'Crește salariul minim. Plătești 400 € pentru fiecare firmă a ta.', b: -400 },
  // știrile mari: rare (trei din tot pachetul), dar schimbă partida
  { t: 'Un fond de investiții intră în afacerea ta. Primești 50.000 € în cont.', m: 50000 },
  { t: 'Un investitor strategic cumpără o parte din afacere. Primești 75.000 € în cont.', m: 75000 },
  { t: 'Ai închis o rundă mare de finanțare. Primești 100.000 € în cont.', m: 100000 }
];

const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const lei = n => fmt(n) + ' €'; // suma în euro (numele funcției a rămas din versiunea în lei)
const ron = n => fmt(n) + ' lei';
const rate = x => x.toFixed(2).replace('.', ',') + ' lei';
const fx = G => G.fx || R.fx0; // câți lei face un euro
const r100 = n => Math.round(n / 100) * 100;
const STK = [ // bursa: un pachet de acțiuni pornește de la 2.000 €; la fiecare rundă prețul fiecărei firme se mișcă în procente, uneori cu o prăbușire sau un salt mare
  // m = cele șase mișcări obișnuite, în procente; jos/sus = șansa și mărimea unei prăbușiri sau a unui salt mare, ca pe o bursă adevărată
  { id: 'cip', n: 'Nvidia', s: 'cipuri pentru inteligență artificială', m: [-15, -8, -3, 7, 14, 22], jos: [.04, -50], sus: [.04, 50] },
  { id: 'ai', n: 'Tesla', s: 'mașini electrice', m: [-22, -12, -5, 10, 22, 35], jos: [.06, -50], sus: [.05, 60] },
  { id: 'en', n: 'Apple', s: 'telefoane și calculatoare', m: [-8, -4, -1, 3, 6, 10], jos: [.02, -35], sus: [.02, 25] }
];
const PX0 = 2000, PXMIN = 200, PXMAX = 30000, FXM = [-.2, -.1, 0, 0, .1, .2], FXMIN = 4.5, FXMAX = 5.6;
const px = (G, id) => (G.px || (G.px = {}))[id] || (G.px[id] = PX0);
const sh = (p, id) => (p.sh || (p.sh = {}))[id] || 0;
const stockVal = (G, p) => STK.reduce((a, s) => a + sh(p, s.id) * px(G, s.id), 0);
function market(G) { // o dată pe rundă
  G.pd = {};
  const s = STK.map(x => {
    const r = Math.random(), ev = r < x.jos[0] ? -1 : r > 1 - x.sus[0] ? 1 : 0, pc = ev < 0 ? x.jos[1] : ev > 0 ? x.sus[1] : x.m[Math.floor(Math.random() * 6)];
    const p0 = px(G, x.id), v = Math.min(PXMAX, Math.max(PXMIN, Math.round(p0 * (1 + pc / 100) / 50) * 50)), d = v - p0, pr = Math.round(d / p0 * 100);
    G.pd[x.id] = d; G.px[x.id] = v; { const h = (G.ph || (G.ph = {}))[x.id] || (G.ph[x.id] = [p0]); h.push(v); if (h.length > 240) h.splice(0, h.length - 240) } /* istoricul prețului, pentru grafic */
    return `${x.n} ${ev < 0 && d < 0 ? 'se prăbușește ' : ev > 0 && d > 0 ? 'explodează ' : ''}${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(pr)}% (${lei(v)})`; });
  const f = Math.min(FXMAX, Math.max(FXMIN, Math.round((fx(G) + FXM[Math.floor(Math.random() * 6)]) * 100) / 100));
  G.fd = Math.round((f - fx(G)) * 100) / 100; G.fx = f;
  G.log.unshift('Bursa: ' + s.join(', ') + `. Cursul: un euro face ${rate(f)}.`);
}
// orice sumă venită din afară devine număr întreg pozitiv sau zero
const whole = v => { v = Math.floor(+v); return Number.isFinite(v) && v > 0 ? v : 0; };
function buyLei(G, eur) { // schimbi euro în lei la casa de schimb
  const p = cur(G); eur = whole(eur);
  if (!free(G) || !(eur > 0) || eur > p.c) return false;
  const got = Math.floor(eur * (fx(G) - R.spread));
  p.c -= eur; p.l = (p.l || 0) + got;
  say(G, `${p.n} schimbă ${lei(eur)} și primește ${ron(got)}.`); return true;
}
function sellLei(G, l) {
  const p = cur(G); l = Math.min(whole(l), p.l || 0);
  const got = Math.floor(l / (fx(G) + R.spread));
  if (!free(G) || !(l > 0) || got < 1) return false;
  p.l -= l; p.c += got;
  say(G, `${p.n} schimbă ${ron(l)} și primește ${lei(got)}.`); return true;
}
const canLei = (G, p, amt) => (p.l || 0) + spend(p) * (fx(G) - R.auto) >= amt;
function payLei(G, i, amt) { // plată în lei; dacă nu ajung, banca schimbă singură euro la un curs mai prost
  const p = G.p[i]; p.l = p.l || 0;
  if (p.l >= amt) { p.l -= amt; return true; }
  const r = fx(G) - R.auto, e = Math.ceil((amt - p.l) / r);
  p.l = 0; G.log.unshift(`${p.n} nu are destui lei: banca îi schimbă ${lei(e)} la cursul de ${rate(r)}.`);
  return pay(G, i, e);
}
const wealth = (G, p) => p.c + p.d + stockVal(G, p) + Math.floor((p.l || 0) / fx(G)) - (p.loan || 0);
// Costul acțiunilor ținute, ca jucătorul să vadă cât câștigă sau pierde dacă vinde
const shGain = (G, p, id) => p.sb && p.sb[id] !== undefined && sh(p, id) ? sh(p, id) * px(G, id) - p.sb[id] : null;
function shOut(G, p, id, n) { // scoate n pachete la prețul zilei și ține minte câștigul față de cât au costat
  const h = sh(p, id), v = n * px(G, id), b = p.sb && p.sb[id] !== undefined && h ? Math.round(p.sb[id] * n / h) : null;
  if (b !== null) { p.sb[id] -= b; p.st.sg = (p.st.sg || 0) + v - b; }
  p.c += v; p.sh[id] -= n; return b === null ? null : v - b;
}
function buyStock(G, id, n) {
  const p = cur(G), s = STK.find(x => x.id === id); n = whole(n === undefined ? 1 : n);
  if (!s || !free(G) || n < 1 || n > 500 || p.c < px(G, id) * n) return false;
  p.sb = p.sb || {}; if (!sh(p, id) || p.sb[id] !== undefined) p.sb[id] = (sh(p, id) ? p.sb[id] : 0) + px(G, id) * n; p.c -= px(G, id) * n; p.sh[id] = sh(p, id) + n;
  say(G, `${p.n} cumpără ${n === 1 ? 'un pachet' : n + ' pachete'} de acțiuni ${s.n} cu ${lei(px(G, id) * n)}.`); return true;
}
function sellStock(G, id, n) {
  const p = cur(G), s = STK.find(x => x.id === id); n = Math.min(whole(n === undefined ? 1 : n), sh(p, id));
  if (!s || !free(G) || n < 1) return false;
  const v = px(G, id) * n, g = shOut(G, p, id, n);
  say(G, `${p.n} vinde ${n === 1 ? 'un pachet' : n + ' pachete'} de acțiuni ${s.n} cu ${lei(v)}${g ? (g > 0 ? ', cu un câștig de ' : ', cu o pierdere de ') + lei(Math.abs(g)) : ''}.`); return true;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Setările camerei: pragul de exit, banii de start și durata. Valorile din afara listei cad pe cele obișnuite.
const SET = { ex: [500000, 1000000, 1500000, 2000000], st: [20000, 30000, 50000], max: [0, 12, 20, 30], niv: [1, 2, 3] };
const VARI = { rapid: { ex: 500000, st: 30000, max: 0 }, normal: { ex: R.exit, st: R.start, max: 0 }, lung: { ex: 1500000, st: 30000, max: 0 } };
const setari = o => { o = o || {}; const v = (k, d) => SET[k].includes(+o[k]) ? +o[k] : d, camp = o.camp ? 1 : 0; return { ex: v('ex', R.exit), st: v('st', R.start), max: camp ? 0 : v('max', 0), camp, auc: o.auc === undefined || o.auc ? 1 : 0, scan: o.scan === undefined || o.scan ? 1 : 0, niv: v('niv', 2) }; };
const varianta = c => c.camp ? '' : Object.keys(VARI).find(k => ['ex', 'st', 'max'].every(x => VARI[k][x] === c[x])) || '';
const startC = G => G.st || R.start;
function newGame(seats, short, camp, auc, set) {
  return {
    v: 6, ex: (set && set.ex) || R.exit, st: (set && set.st) || R.start, max: camp ? 0 : set && set.max !== undefined ? set.max : short ? 12 : 0, camp: camp ? 1 : 0, auc: auc ? 1 : 0, scan: set && set.scan ? 1 : 0, turn: 0, phase: 'roll', dice: [3, 4], left: 0, again: 0, ask: null, note: '', win: null, rounds: 0,
    own: {}, lv: {}, up: 0, px: Object.fromEntries(STK.map(s => [s.id, PX0])), pd: {}, fx: R.fx0, fd: 0, deck: shuffle(L.map((_, i) => i)), log: [],
    p: seats.map(s => ({ n: s.n, bot: !!s.bot, nv: s.bot ? s.nv || (set && set.niv) || 2 : 0, tk: s.tk, c: (set && set.st) || R.start, l: R.lei0, vat: 0, d: 0, loan: 0, sh: {}, pos: 0, it: [], il: {}, skip: 0, out: false, ex: 0, av: 0, fl: 0, st: { rp: 0, rg: 0, lz: 0 } }))
  };
}
const cur = G => G.p[G.turn];
const say = (G, s, d) => { G.log.unshift(d && d.length ? s + '\t' + d.join(',') : s); G.log.length = Math.min(G.log.length, 40); G.note = s; };
const alive = G => G.p.filter(p => !p.out);
const spend = p => p.c + Math.floor(p.d * (100 - R.fee) / 100);
const owned = (G, i) => Object.keys(G.own).filter(t => G.own[t] === i).map(Number);
const pairOf = t => T.findIndex((x, i) => x.k === 'biz' && x.g === T[t].g && i !== t);
const hasPair = (G, t) => G.own[t] !== undefined && G.own[pairOf(t)] === G.own[t];
// Investitor: G.inv[t] = { i, q, o }: jucătorul i (sau -1, banca) are q% din firma t, cumpărată de jucătorul o cu banii lui.
// Primește q% din fiecare tarif încasat de firmă și din evaluarea ei. La o vânzare își ia partea din preț.
// Partea se pierde dacă firma pleacă altfel de la proprietar (o ia banca, proces, retragere) sau dacă investitorul iese din joc.
const invOf = (G, t) => { const v = G.inv && G.inv[t]; if (!v) return null; if (G.own[t] !== v.o || (v.i >= 0 && (!G.p[v.i] || G.p[v.i].out))) { delete G.inv[t]; return null; } return v; };
const parte = (G, t, x) => { const v = invOf(G, t); return v ? Math.round(x * v.q / 100) : 0; }; // cât din suma x e al investitorului
const lvl = (G, t) => G.lv[t] || 0;
const upCost = (G, t) => lvl(G, t) < TOP ? Math.round(T[t].c * UPC[lvl(G, t)] / 500) * 500 : 0;
const worth = (G, t) => { let s = T[t].c; for (let l = 0; l < lvl(G, t); l++) s += Math.round(T[t].c * UPC[l] / 500) * 500; return s; }; // cât s-a investit
// Competențele au niveluri de la 1 la 5. Fiecare nivel peste primul crește tarifele (deci și evaluarea) și salariile.
const ilv = (p, id) => p.it.includes(id) ? (p.il && p.il[id]) || 1 : 0;
const skill = p => p.it.reduce((s, id) => s + ilv(p, id) - 1, 0);
const lvPrice = (p, it, online) => { const l = ilv(p, it.id), c = l ? R.lvc * l : it.c; return online ? r100(c * (100 + R.online) / 100) : c; }; // prețul nivelului următor
const canLearn = (p, id) => ilv(p, id) < R.lvMax;
const maxed = p => ITEMS.every(x => ilv(p, x.id) === R.lvMax);
const boost = (G, t) => G.own[t] === undefined ? 1 : 1 + R.lvb * skill(G.p[G.own[t]]) / 100;
const rent = (G, t) => r100(T[t].r * MULT[lvl(G, t)] * (hasPair(G, t) ? 2 : 1) * boost(G, t));
const value = (G, t) => hasPair(G, t) ? r100(rent(G, t) / 2 * R.vm * (100 + R.pairV) / 100) : rent(G, t) * R.vm; // evaluarea: de douăzeci de ori tariful; perechea dublează tariful, dar la evaluare adaugă doar 25%
const profit = (G, i) => r100(owned(G, i).reduce((s, t) => s + rent(G, t), 0) * R.prof / 100); // profitul pe un an, plătit de bancă la Start
const staff = (G, i) => owned(G, i).reduce((s, t) => s + EMP[lvl(G, t)], 0);
const wages = (G, i) => r100(staff(G, i) * R.sal * (1 + R.lvs * skill(G.p[i]) / 100)); // salariile pe un an, în lei, plătite la Start
const bankPays = (G, t) => { const b = Math.max(Math.floor(worth(G, t) / 2), r100(value(G, t) / 4)); return b - parte(G, t, b); }; // cât dă banca la o vânzare silită
const creditCap = (G, i) => Math.floor(owned(G, i).reduce((s, t) => s + bankPays(G, t), 0) / 2 / 100) * 100; // limita de credit
const botPays = (G, t, to) => to !== undefined && nivel(G.p[to]) === 3 && G.own[pairOf(t)] !== to ? worth(G, t) : Math.max(worth(G, t), r100(value(G, t) * .6)); // cât dă cel mult calculatorul
const valuation = (G, i) => owned(G, i).reduce((s, t) => s + value(G, t) - parte(G, t, value(G, t)), 0) + Object.keys(G.inv || {}).reduce((s, t) => { const v = invOf(G, +t); return s + (v && v.i === i ? parte(G, +t, value(G, +t)) : 0); }, 0); // firmele tale, fără partea investitorilor, plus părțile tale din firmele altora
const itemPrice = (it, online) => online ? r100(it.c * (100 + R.online) / 100) : it.c;
// condițiile de exit fără credit; exitul se face doar fără datorii la bancă
const gataExit = (G, i) => { const p = G.p[i]; return p.it.length === ITEMS.length && owned(G, i).some(t => lvl(G, t) === TOP) && valuation(G, i) >= exitAt(G, i); };
const canExit = (G, i) => gataExit(G, i) && !(G.p[i].loan > 0) && !(G.camp && G.pr && G.pr.d === i); // în campanie nu poți vinde cât ai o firmă sub sechestru
// În campanie, fiecare exit făcut ridică pragul următorului cu jumătate din pragul de bază
function exitAt(G, i) { return G.camp ? R.campMin : G.ex || R.exit; } // în campanie poți ieși și cu o firmă mică: contează cât strângi
const campScore = (G, i) => (G.p[i].av || 0) + wealth(G, G.p[i]) + valuation(G, i);

function withdraw(p, net) { // scoate din depozit suma netă cerută; taxa este de 5%
  const gross = Math.min(p.d, Math.ceil(net * 100 / (100 - R.fee) / 100) * 100);
  const got = Math.floor(gross * (100 - R.fee) / 100);
  p.d -= gross; p.c += got; return got;
}
function pay(G, i, amt, to) {
  const p = G.p[i];
  if (p.c < amt && p.l > 0) { const r = fx(G) + R.auto, l = Math.min(p.l, Math.ceil((amt - p.c) * r)); p.l -= l; p.c += Math.floor(l / r); G.log.unshift(`${p.n} schimbă lei în euro ca să plătească.`); }
  if (p.c < amt && p.d > 0) { withdraw(p, amt - p.c); G.log.unshift(`${p.n} scoate bani din depozit ca să plătească.`); }
  for (const s of STK) {
    const n = Math.min(sh(p, s.id), Math.ceil((amt - p.c) / px(G, s.id)));
    if (n > 0) { shOut(G, p, s.id, n); G.log.unshift(`${p.n} vinde acțiuni ${s.n} ca să plătească.`); }
  }
  if (p.c < amt) { // credit: banca împrumută până la jumătate din cât ar da pe firmele tale
    const take = Math.min(amt - p.c, Math.max(0, creditCap(G, i) - (p.loan || 0)));
    if (take > 0) { p.loan = (p.loan || 0) + take; p.c += take; G.log.unshift(`${p.n} nu are destui bani: banca îi dă un credit de ${lei(take)}, cu dobândă de ${R.loanRate}% pe an.`); }
  }
  let forced = 0; const dus = []; let luat = 0; // firmele luate de bancă și cât a dat pe ele, pentru anunțul de pe ecran
  while (p.c < amt) {
    // insolvență: banca dă un sfert din evaluare; se vinde cea mai mică firmă care acoperă plata, ca să pierzi cât mai puține
    const os = owned(G, i).sort((a, z) => bankPays(G, a) - bankPays(G, z)), need = amt - p.c;
    let b = os.find(t => bankPays(G, t) >= need); if (b === undefined) b = os[os.length - 1];
    if (b === undefined) break;
    if (!forced++) G.log.unshift(`${p.n} a depășit limita de credit și intră în insolvență.`);
    const got = bankPays(G, b); p.c += got; delete G.own[b]; delete G.lv[b]; dus.push(b); luat += got;
    G.log.unshift(`${p.n} vinde băncii „${T[b].n}” cu ${lei(got)}, un sfert din evaluare.`);
  }
  const paid = Math.min(p.c, amt);
  p.c -= paid;
  if (to !== undefined) G.p[to].c += paid;
  if (forced && paid === amt) { // după insolvență, creditul trebuie să încapă iar în limită: întâi din banii rămași, apoi din alte firme
    let over = (p.loan || 0) - creditCap(G, i);
    if (over > 0 && p.c > 0) { const x = Math.min(p.c, over); p.c -= x; p.loan -= x; over -= x; }
    while (over > 0) {
      const os = owned(G, i).sort((a, z) => bankPays(G, a) - bankPays(G, z)); let b = os.find(t => bankPays(G, t) / 2 >= over); if (b === undefined) b = os[os.length - 1];
      if (b === undefined) break;
      const got = bankPays(G, b), x = Math.min(got, p.loan); delete G.own[b]; delete G.lv[b]; p.loan -= x; p.c += got - x; dus.push(b); luat += got;
      G.log.unshift(`${p.n} vinde băncii „${T[b].n}” cu ${lei(got)} ca să-și micșoreze creditul.`);
      over = p.loan - creditCap(G, i);
    }
    if (over > 0) { G.log.unshift(`${p.n} nu mai are nicio firmă: banca îi șterge restul creditului, ${lei(p.loan)}.`); p.loan = 0; } // la fel ca la controlul ANAF: rămâne în joc, de la zero
  }
  if (forced || paid < amt) G.ins = { k: (G.ins ? G.ins.k : 0) + 1, i, t: dus, s: luat, ...(paid < amt ? { f: 1 } : {}) }; // k crește la fiecare insolvență; f: a dat faliment
  if (paid < amt && G.camp) { // în campanie nu ieși din joc: o iei de la capăt, cu ce ai învățat
    p.c = startC(G) / 2; p.l = R.lei0 / 2; p.d = 0; p.sh = {}; p.vat = 0; p.loan = 0; p.skip = 1; p.fl = (p.fl || 0) + 1; if (i === G.turn) G.again = 0; // dubla o pierde doar cel la rând, nu altcineva care dă faliment în tura lui
    say(G, `${p.n} a dat faliment. O ia de la capăt cu ${lei(p.c)} și ${ron(p.l)}, cu tot ce a învățat.`);
    return false;
  }
  if (paid < amt) {
    p.out = true; p.it = []; p.il = {}; p.d = 0; p.sh = {}; p.l = 0; p.vat = 0; p.loan = 0;
    say(G, `${p.n} a rămas fără bani și iese din joc.`);
    const a = alive(G);
    if (a.length === 1) { G.win = G.p.indexOf(a[0]); G.phase = 'over'; G.ask = null; }
    return false;
  }
  return true;
}
function incadreaza(G, i) { // limita de credit a scăzut (o firmă vândută sau pierdută): creditul trebuie să încapă iar în ea, cu aceiași pași ca la controlul ANAF
  const p = G.p[i], dus = []; let luat = 0;
  const peste = () => (p.loan || 0) - creditCap(G, i), stinge = () => { const y = Math.min(p.c, peste()); if (y > 0) { p.c -= y; p.loan -= y; } return y; };
  if (p.out || !(peste() > 0)) return false;
  const y = stinge(); if (y) G.log.unshift(`${p.n} dă înapoi ${lei(y)} din credit: limita de credit i-a scăzut.`);
  if (peste() > 0 && p.d > 0) { withdraw(p, peste()); stinge(); G.log.unshift(`${p.n} scoate bani din depozit ca să-și micșoreze creditul.`); }
  if (peste() > 0) for (const s of STK) { const n = Math.min(sh(p, s.id), Math.ceil(peste() / px(G, s.id))); if (n > 0) { shOut(G, p, s.id, n); stinge(); G.log.unshift(`${p.n} vinde acțiuni ${s.n} ca să-și micșoreze creditul.`); } }
  while (peste() > 0) {
    const os = owned(G, i).sort((a, z) => bankPays(G, a) - bankPays(G, z)); let b = os.find(t => bankPays(G, t) / 2 >= peste()); if (b === undefined) b = os[os.length - 1];
    if (b === undefined) break;
    if (!dus.length) G.log.unshift(`${p.n} a depășit limita de credit și intră în insolvență.`);
    const got = bankPays(G, b), x = Math.min(got, p.loan); delete G.own[b]; delete G.lv[b]; p.loan -= x; p.c += got - x; dus.push(b); luat += got;
    G.log.unshift(`${p.n} vinde băncii „${T[b].n}” cu ${lei(got)} ca să-și micșoreze creditul.`);
  }
  if (peste() > 0) { G.log.unshift(`${p.n} nu mai are nicio firmă: banca îi șterge restul creditului, ${lei(p.loan)}.`); p.loan = 0; }
  if (dus.length) G.ins = { k: (G.ins ? G.ins.k : 0) + 1, i, t: dus, s: luat };
  return true;
}
function retire(G, i) { // retragere: jucătorul iese din joc, firmele lui redevin libere, banii se întorc la bancă
  const p = G.p[i]; if (!p || p.out || G.phase === 'over') return false;
  const ans = G.ask ? answerer(G) : undefined; // cine avea de răspuns: se află înainte să i se ia firmele, altfel oferta rămâne fără destinatar
  owned(G, i).forEach(t => { delete G.own[t]; delete G.lv[t]; });
  p.out = true; p.ret = 1; p.c = 0; p.it = []; p.il = {}; p.d = 0; p.sh = {}; p.l = 0; p.vat = 0; p.loan = 0; p.skip = 0;
  G.log.unshift(`${p.n} s-a retras din joc. Firmele lui sunt din nou libere, iar banii s-au întors la bancă.`);
  const a = alive(G);
  if (a.length === 1) { G.win = G.p.indexOf(a[0]); G.phase = 'over'; G.ask = null; return true; }
  if (G.turn === i) { G.ask = null; G.left = 0; G.again = 0; G.note = ''; G.phase = 'end'; endTurn(G); } // era rândul lui: rândul trece mai departe
  else if (G.ask && G.ask.k === 'fin' && (G.ask.who === i || G.ask.hi === i)) { const t = G.ask.t; G.ask = null; G.phase = 'end'; G.log.unshift(`Runda de finanțare pentru „${T[t].n}” s-a anulat. Firma rămâne liberă.`); } // un investitor s-a retras în timpul rundei
  else if (G.ask && G.ask.k !== 'auc' && G.ask.k !== 'offer' && (G.ask.who === i || G.ask.d === i)) { G.ask = null; G.phase = 'end'; } // scandalul cade odată cu cel plecat
  else if (G.ask && G.ask.k === 'auc') { const t = G.ask.t; G.ask = null; G.phase = 'end'; delete G.lv[t]; G.log.unshift(`Licitația pentru „${T[t].n}” s-a anulat. Firma rămâne liberă.`); } // cineva s-a retras în timpul licitației
  else if (G.ask && G.ask.k === 'offer' && ans === i) { const t = G.ask.t; G.phase = G.ask.back || 'end'; G.ask = null; G.log.unshift(`Oferta pentru „${T[t].n}” cade: ${p.n} nu mai e în joc.`); } // i se făcuse o ofertă: oferta cade
  return true;
}
function interest(G, p) {
  const x = Math.floor(p.d * R.int / 100);
  if (x) { p.d += x; }
  return x;
}
function payday(G, exact) {
  const p = cur(G), sum = exact ? R.payOn : R.pay, d = [sum], loan0 = p.loan || 0; // dobânda se ia doar la creditul de dinainte de Start
  p.c += sum; p.st.sal = (p.st.sal || 0) + sum;
  let s = `${p.n} încheie anul: ${lei(sum)} din contracte.`;
  const pf = profit(G, G.turn); if (pf) { p.c += pf; p.st.pf = (p.st.pf || 0) + pf; s += ` Profitul firmelor: ${lei(pf)}.`; d.push(pf); }
  const x = interest(G, p); if (x) s += ` Dobândă: ${lei(x)}.`;
  const v = Math.round((p.vat || 0) * fx(G) / 100) * 100; p.vat = 0;
  if (v) s += ` TVA de plată: ${ron(v)}.`;
  say(G, s, d);
  if (v) payLei(G, G.turn, v);
  const w = wages(G, G.turn), n = staff(G, G.turn);
  if (w && !p.out) { say(G, `${p.n} plătește salariile pe un an: ${ron(w)} pentru ${n === 1 ? 'un angajat' : n + ' angajați'}.`); payLei(G, G.turn, w); }
  const li = Math.ceil(Math.min(loan0, p.loan || 0) * R.loanRate / 100 / 100) * 100;
  if (li && !p.out) { say(G, `${p.n} plătește dobânda la credit: ${lei(li)}.`, [-li]); pay(G, G.turn, li); }
}
function repay(G, amt) { // dai înapoi din credit, la rândul tău
  const p = cur(G); amt = Math.min(whole(amt), p.c, p.loan || 0);
  if (!free(G) || !(amt > 0)) return false;
  p.c -= amt; p.loan -= amt; say(G, p.loan ? `${p.n} dă înapoi ${lei(amt)} din credit. Mai are de plătit ${lei(p.loan)}.` : `${p.n} își plătește tot creditul: ${lei(amt)}.`); return true;
}
function sellBank(G, t) { // cu un credit pe cap, poți vinde tu băncii firma pe care o alegi
  const p = cur(G); t = Math.floor(+t);
  if (!free(G) || !T[t] || G.own[t] !== G.turn || !(p.loan > 0) || sechestru(G, t)) return false;
  const got = bankPays(G, t), x = Math.min(got, p.loan); delete G.own[t]; delete G.lv[t]; p.loan -= x; p.c += got - x;
  say(G, `${p.n} vinde băncii „${T[t].n}” cu ${lei(got)}: ${lei(x)} merg la credit${got - x ? `, ${lei(got - x)} îi rămân` : ''}.`); incadreaza(G, G.turn); return true;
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
  if (G.left > 0) { p.pos = (p.pos + 1) % 40; G.left--; if (p.pos === 0) { payday(G, G.left === 0); if (p.out) { if (G.phase !== 'over') { G.left = 0; G.phase = 'end'; } return; } } }
  if (G.left === 0) land(G);
}
function land(G) {
  const p = cur(G), t = T[p.pos], i = G.turn;
  G.phase = 'end'; G.ask = null;
  if (t.k === 'biz') {
    const o = G.own[p.pos];
    if (o === undefined) { G.ask = { k: 'biz' }; G.phase = 'ask'; }
    else if (o === i) say(G, `${p.n} trece pe la propria firmă: „${t.n}”.`);
    else { const x0 = cere(G, p.pos), iv = invOf(G, p.pos), sp = parte(G, p.pos, x0), x = iv && iv.i === i ? x0 - sp : x0; /* investitorul care calcă pe firma lui plătește doar partea proprietarului */ if (!x0) { say(G, `${p.n} nu plătește nimic: „${t.n}” e sub sechestru până la verdict.`); return; } p.st.rp += x; G.p[o].st.rg += x; { const e = (G.inc = G.inc || {})[p.pos]; if (!e || e.o !== o) G.inc[p.pos] = { o, v: x }; else e.v += x; } if (pay(G, i, x, o)) { const v = Math.round(x * R.vat / 100); G.p[o].vat = (G.p[o].vat || 0) + v; say(G, `${p.n} îi plătește lui ${G.p[o].n} ${lei(x)} la „${t.n}”. Din ei, ${lei(v)} sunt TVA de dat statului la Start.`); if (iv && iv.i !== i && sp) { const y = Math.min(sp, G.p[o].c); G.p[o].c -= y; if (iv.i >= 0) G.p[iv.i].c += y; G.log.unshift(`${iv.i >= 0 ? G.p[iv.i].n : 'Banca'} ia ${iv.q}% din tarif, ${lei(y)}: e investitor în „${t.n}”.`); } } }
  } else if (t.k === 'cost') { if (!T.some((x, j) => x.k === 'biz' && G.own[j] === i)) say(G, `${p.n} nu are încă nicio firmă, deci nu plătește nimic: ${t.n}.`); /* costurile sunt ale firmei: fără firme nu ai ce plăti */ else if (payLei(G, i, t.c)) say(G, `${p.n} plătește ${ron(t.c)}: ${t.n}.`); }
  else if (t.k === 'gain') { p.c += t.c; say(G, `${p.n} primește ${lei(t.c)}: ${t.n}.`); }
  else if (t.k === 'tax') { if (!T.some((x, j) => x.k === 'biz' && G.own[j] === i)) say(G, `${p.n} nu are încă nicio firmă, deci nu plătește impozit pe profit.`); else { const x = r100(p.c / 10); pay(G, i, x); say(G, `${p.n} plătește ${lei(x)} impozit pe profit.`); } }
  else if (t.k === 'bank') { const x = interest(G, p); say(G, x ? `${p.n} primește dobândă ${lei(x)}.` : `${p.n} nu are bani în depozit, deci nu primește dobândă.`); }
  else if (t.k === 'train') { p.skip = 1; G.again = 0; say(G, `${p.n} a rămas fără curent și stă o tură.`); }
  else if (t.k === 'desk') { if (!T.some((x, j) => x.k === 'biz' && G.own[j] === i)) say(G, `${p.n} nu are încă nicio firmă: inspectorii de la ANAF n-au ce controla.`); else { G.ask = { k: 'desk' }; G.phase = 'ask'; } }
  else if (t.k === 'loz') {
    if (scandal(G)) return;
    if (!G.deck.length) G.deck = shuffle(L.map((_, j) => j));
    let c = G.deck.pop();
    if (L[c].m >= 50000) { // știrile mari ajung mai ușor la cei din urmă: ultimul loc o păstrează sigur, primul loc doar o dată din patru
      const a = G.p.map((q, j) => j).filter(j => !G.p[j].out).sort((x, y) => wealth(G, G.p[y]) + valuation(G, y) - wealth(G, G.p[x]) - valuation(G, x)), loc = a.indexOf(i);
      if (a.length > 1 && Math.random() > .25 + .75 * loc / (a.length - 1)) { const k = G.deck.findIndex(j => !(L[j].m >= 50000)); if (k >= 0) { const alt = G.deck.splice(k, 1)[0]; G.deck.splice(Math.floor(Math.random() * (G.deck.length + 1)), 0, c); c = alt; } }
    }
    G.ask = { k: 'loz', i: c }; G.phase = 'ask';
  } else if (t.k === 'shop') {
    if (maxed(p)) say(G, `${p.n} are deja toate competențele la nivelul ${R.lvMax} și stă de vorbă cu lumea.`);
    else { G.ask = { k: 'shop' }; G.phase = 'ask'; }
  }
}
function buyItem(G, id, online) {
  const p = cur(G), it = ITEMS.find(x => x.id === id); if (!it) return false; const c = lvPrice(p, it, online), l = ilv(p, id);
  if (!canLearn(p, id) || spend(p) < c) return false;
  if (online ? !free(G) : !(G.ask && G.ask.k === 'shop')) return false;
  pay(G, G.turn, c); if (l) (p.il = p.il || {})[id] = l + 1; else p.it.push(id);
  say(G, `${p.n} învață ${online ? 'online' : 'la curs'}: ${it.n.toLowerCase()}${l ? ', nivelul ' + (l + 1) : ''}, ${lei(c)}.`);
  return true;
}
const free = G => (G.phase === 'roll' || G.phase === 'end') && !cur(G).out;

const pairCost = t => r100(T[pairOf(t)].c * (100 + R.pairBuy) / 100);
function expand(G, t) { // extindere: cine are o firmă dintr-o pereche poate cumpăra perechea ei cât e liberă, în tura lui, fără să ajungă pe ea; plătește ceva peste preț
  if (!free(G) || !T[t] || T[t].k !== 'biz' || G.own[t] !== G.turn) return false;
  const q = pairOf(t), p = cur(G); if (q < 0 || G.own[q] !== undefined) return false;
  const c = pairCost(t); if (spend(p) < c) return false;
  pay(G, G.turn, c); if (G.inv) delete G.inv[q]; G.own[q] = G.turn;
  say(G, `${p.n} se extinde: cumpără „${T[q].n}” cu ${lei(c)} și are acum o multinațională: tarif dublu la amândouă.`); return true;
}
function upgrade(G, t) { // o treaptă de creștere pe turul tău
  if (!free(G) || G.up || !T[t] || G.own[t] !== G.turn) return false;
  const p = cur(G), c = upCost(G, t);
  if (!c || spend(p) < c) return false;
  pay(G, G.turn, c); G.lv[t] = lvl(G, t) + 1; G.up = 1;
  say(G, `${p.n} investește ${lei(c)} la „${T[t].n}”: ${T[t].u[G.lv[t] - 1].toLowerCase()}.`);
  return true;
}
/* Ultima rundă: în jocul obișnuit, cine are condițiile de exit la rândul lui îl anunță, iar ceilalți mai au câte o tură.
   Când îi vine iar rândul se încheie vânzarea: dintre cei care au condițiile câștigă evaluarea cea mai mare, la egalitate cel care a anunțat.
   G.xa = { i: cine a anunțat, o: cine l-a ajuns între timp, due: 1 dacă exitul așteaptă să-și plătească creditul } */
// Cine îl poate depăși pe i dacă anunță exitul acum: jucătorii cu firme mai valoroase. gata: are deja toate condițiile.
const rivali = (G, i) => G.p.map((q, j) => j).filter(j => j !== i && !G.p[j].out && valuation(G, j) > valuation(G, i)).map(j => ({ j, v: valuation(G, j), gata: canExit(G, j) })).sort((a, b) => b.v - a.v);
function autoExit(G) {
  if (!G || G.camp || G.phase === 'over' || G.ask || !free(G) || cur(G).skip || !canExit(G, G.turn)) return false; // cine stă o tură (pană de curent, ANAF) nu joacă, deci nici nu anunță exitul
  const p = cur(G);
  if (!G.xa && !p.bot) { if (p.exw) return false; G.ask = { k: 'exq', back: G.phase }; G.phase = 'ask'; return false; } // omul hotărăște când anunță: vede întâi cine îl poate depăși
  return exit(G);
}
function announce(G) {
  const i = G.turn, p = cur(G), v = lei(valuation(G, i)), a = G.xa;
  if (!a) { G.xa = { i, o: [] }; say(G, `${p.n} pregătește exitul: firmele lui valorează ${v}. Ultima rundă! Ceilalți mai au câte o tură.`); return true; }
  if (a.i === i) return a.due ? settle(G) : false;
  if (a.o.includes(i)) return false;
  a.o.push(i); say(G, `${p.n} are și el condițiile de exit, cu firme de ${v}. Câștigă evaluarea cea mai mare, când îi vine iar rândul lui ${G.p[a.i].n}.`); return true;
}
function settle(G) { // e iar rândul celui care a anunțat: întoarce true dacă partida s-a încheiat
  const a = G.xa, p = G.p[a.i];
  const w = G.p.map((q, i) => i).filter(i => !G.p[i].out && canExit(G, i)).sort((x, y) => valuation(G, y) - valuation(G, x) || (y === a.i) - (x === a.i))[0];
  if (w !== undefined) {
    const q = G.p[w], v = valuation(G, w); q.c += v; q.st.ex = v; G.win = w; G.phase = 'over'; G.ask = null; G.xa = null;
    say(G, w === a.i ? `${q.n} face exit: își vinde toate firmele cu ${lei(v)} și câștigă!` : `${q.n} îl întrece pe ${p.n} în ultima rundă: face exit cu ${lei(v)} și câștigă!`);
    return true;
  }
  if (!p.out && gataExit(G, a.i)) { if (!a.due) { a.due = 1; say(G, `Exitul lui ${p.n} se amână: întâi își plătește creditul de ${lei(p.loan)}.`); } }
  else { G.xa = null; say(G, `Exitul lui ${p.n} cade: nu mai are condițiile. Jocul merge mai departe.`); }
  return false;
}
function exit(G) { // în jocul obișnuit anunți exitul; în campanie vinzi pe loc
  const i = G.turn, p = cur(G);
  if (!free(G) || !canExit(G, i)) return false;
  if (!G.camp) return announce(G);
  const v = valuation(G, i);
  { // vinzi tot, pui banii deoparte și pornești următoarea afacere
    const keep = r100(v * R.campKeep / 100);
    owned(G, i).forEach(t => { delete G.own[t]; delete G.lv[t]; });
    const debt = Math.min(p.loan || 0, v - keep); p.loan = (p.loan || 0) - debt;
    p.c += keep; p.av = (p.av || 0) + v - keep - debt; p.ex = (p.ex || 0) + 1; p.st.ex = (p.st.ex || 0) + v;
    if (p.av >= R.campWin) { G.win = i; G.phase = 'over'; G.ask = null; say(G, `${p.n} face exit cu ${lei(v)}, ajunge la ${lei(p.av)} puși deoparte și câștigă campania!`); }
    else say(G, `${p.n} face exit: își vinde firmele cu ${lei(v)}. Pune deoparte ${lei(v - keep - debt)}${debt ? `, după ce plătește ${lei(debt)} din credit` : ''}, are acum ${lei(p.av)} din ${lei(R.campWin)}, și pornește următoarea afacere cu ${lei(keep)} în plus.`);
    return true;
  }
}

function choose(G, v) {
  const a = G.ask, p = cur(G), i = G.turn;
  if (!a) return;
  if (a.k === 'auc') return aucAct(G, v);
  if (a.k === 'fin') return finAct(G, v);
  if (a.k === 'exq') { G.ask = null; G.phase = a.back; if (v === 'yes') exit(G); else { p.exw = 1; say(G, `${p.n} are condițiile de exit, dar mai așteaptă.`); } return; }
  if (a.k === 'finb') { G.ask = null; G.phase = 'end'; if (v === 'yes') finGata(G, a.t, a.need, -1, FIN.banca); else { say(G, `${p.n} nu cumpără „${T[a.t].n}”.`); if (G.auc) auction(G, a.t); } return; }
  if (['sc', 'imp', 'impr'].includes(a.k)) return scAct(G, v);
  if (a.k === 'offer') {
    const { t, amt, back } = a, o = G.own[t];
    G.ask = null; G.phase = back;
    if (a.sale) {
      const q = G.p[a.to];
      if (v === 'yes' && G.own[t] === i && !q.out && spend(q) >= amt) { pay(G, a.to, amt, i); invVinde(G, t, i, amt); G.own[t] = a.to; say(G, `${p.n} îi vinde lui ${q.n} „${T[t].n}” cu ${lei(amt)}.`); incadreaza(G, i); }
      else say(G, `${q.n} nu cumpără „${T[t].n}”.`);
      return;
    }
    if (o === undefined) say(G, `Oferta pentru „${T[t].n}” cade: firma nu mai are proprietar.`);
    else if (v === 'yes') sell(G, t, amt); else say(G, `${G.p[o].n} refuză oferta pentru „${T[t].n}”.`);
    return;
  }
  G.ask = null; G.phase = 'end';
  if (a.k === 'biz') {
    const t = T[p.pos];
    if (v === 'fin' && finStart(G)) return;
    if (v === 'buy' && spend(p) >= t.c) { pay(G, i, t.c); if (G.inv) delete G.inv[p.pos]; G.own[p.pos] = i; say(G, `${p.n} cumpără „${t.n}” cu ${lei(t.c)}.` + (hasPair(G, p.pos) ? ' Are acum o multinațională: tarif dublu la amândouă.' : '')); }
    else { say(G, `${p.n} nu cumpără „${t.n}”.`); if (G.auc) auction(G, p.pos); /* licitația e o opțiune aleasă la pornirea jocului */ }
  } else if (a.k === 'desk') {
    if (v === 'pay' && canLei(G, p, T[30].c)) { if (payLei(G, i, T[30].c)) say(G, `${p.n} plătește amenda de ${ron(T[30].c)} și scapă de control.`); }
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
  if (c.l > 0) { p.l = (p.l || 0) + c.l; }
  if (c.l < 0) { payLei(G, i, -c.l); }
  if (c.q) { const x = r100(p.c * c.q / 100); pay(G, i, x); if (x) d.push(-x); }
  if (c.b) { const n = owned(G, i).length; if (n) d.push(c.b * n); if (c.b > 0) p.c += c.b * n; else pay(G, i, -c.b * n); }
  if (c.a) { let n = 0; G.p.forEach((o, j) => { if (j !== i && !o.out && G.phase !== 'over') { pay(G, j, c.a, i); n++; } }); if (n) d.push(c.a * n); }
  if (c.e) { let n = 0; G.p.forEach((o, j) => { if (j !== i && !o.out && !p.out) { pay(G, i, c.e, j); n++; } }); if (n) d.push(-c.e * n); }
  if (c.s) { p.skip = 1; G.again = 0; }
  if (c.o) {
    const it = ITEMS.find(x => x.id === c.o);
    if (p.it.includes(c.o) && canLearn(p, c.o)) { (p.il = p.il || {})[c.o] = ilv(p, c.o) + 1; extra = ` Are deja, așa că urcă la nivelul ${ilv(p, c.o)}.`; }
    else if (p.it.includes(c.o)) { p.c += it.c; d.push(it.c); extra = ` Are deja nivelul ${R.lvMax}, așa că primește ${lei(it.c)}.`; }
    else p.it.push(c.o);
  }
  const k = G.log.indexOf(line);
  if (k >= 0) G.log[k] = line + extra + (d.length ? '\t' + d.join(',') : '');
  if (extra && G.note === line) G.note += extra;
  if (c.f) { G.left = c.f; G.phase = 'move'; }
  if (c.g !== undefined) { G.left = (c.g - p.pos + 40) % 40; G.phase = 'move'; }
}
// Punctele din partida scurtă: fiecare competență 1, plus un punct la fiecare 10.000 € din evaluarea firmelor
const score = (G, i) => G.p[i].it.length + skill(G.p[i]) + Math.floor(valuation(G, i) / 10000);
function finish(G) {
  const r = G.p.map((p, i) => ({ p, i, s: score(G, i) })).filter(x => !x.p.out).sort((a, b) => b.s - a.s || wealth(G, b.p) - wealth(G, a.p))[0];
  G.win = r.i; G.phase = 'over'; G.ask = null;
  say(G, `S-au terminat cele ${G.max} runde. ${r.p.n} câștigă cu ${r.s} puncte!`);
}
function endCamp(G) { // campania se poate încheia oricând: câștigă cea mai mare avere
  if (!G.camp || G.phase === 'over') return false;
  const r = G.p.map((p, i) => ({ p, i, s: campScore(G, i) })).sort((a, b) => (b.p.av || 0) - (a.p.av || 0) || b.s - a.s)[0];
  G.win = r.i; G.phase = 'over'; G.ask = null; G.ended = 1;
  say(G, `Campania s-a încheiat după ${G.rounds ? G.rounds + 1 + ' runde' : 'o rundă'}. ${r.p.n} câștigă: ${r.p.av ? lei(r.p.av) + ' puși deoparte din exituri, ' : ''}avere de ${lei(r.s)} cu tot cu firme.`);
  return true;
}
function deposit(G, amt) { const p = cur(G); amt = Math.min(whole(amt), p.c); if (!free(G) || !(amt > 0)) return false; p.c -= amt; p.d += amt; say(G, `${p.n} pune ${lei(amt)} în depozit.`); return true; }
function takeOut(G, amt) { const p = cur(G); amt = Math.min(whole(amt), p.d); if (!free(G) || !(amt > 0)) return false; const got = Math.floor(amt * (100 - R.fee) / 100); p.d -= amt; p.c += got; say(G, `${p.n} scoate ${lei(amt)} din depozit și primește ${lei(got)}.`); return true; }
function sell(G, t, amt) {
  const o = G.own[t], p = cur(G);
  if (o === undefined || spend(p) < amt) return;
  pay(G, G.turn, amt, o); invVinde(G, t, o, amt); G.own[t] = G.turn;
  say(G, `${G.p[o].n} îi vinde lui ${p.n} „${T[t].n}” cu ${lei(amt)}.` + (hasPair(G, t) ? ` ${p.n} are acum o multinațională.` : ''));
  incadreaza(G, o); // vânzătorului i-a scăzut limita de credit
}
function putUp(G, t, to, amt) { // îți vinzi o firmă altui jucător, cu treptele ei cu tot
  const p = cur(G), q = G.p[to]; amt = whole(amt);
  if (!free(G) || !T[t] || G.own[t] !== G.turn || !q || to === G.turn || q.out || !(amt > 0) || sechestru(G, t)) return false;
  if (q.bot) {
    if (amt <= botPays(G, t, to) && spend(q) - amt >= 3000) { pay(G, to, amt, G.turn); invVinde(G, t, G.turn, amt); G.own[t] = to; say(G, `${p.n} îi vinde lui ${q.n} „${T[t].n}” cu ${lei(amt)}.`); incadreaza(G, G.turn); }
    else say(G, `${q.n} nu cumpără „${T[t].n}” cu ${lei(amt)}.`);
  } else { G.ask = { k: 'offer', sale: 1, to, t, amt, back: G.phase }; G.phase = 'ask'; }
  return true;
}
const answerer = G => { const a = G.ask, w = a && a.who !== undefined ? a.who : a && a.k === 'offer' ? (a.sale ? a.to : G.own[a.t]) : G.turn; return w === undefined ? G.turn : w; }; // nu întoarce niciodată nimic nedefinit: o ofertă rămasă fără destinatar se întoarce la cel la rând
// Licitație: firma liberă pe care jucătorul la rând n-o cumpără se strigă între toți jucătorii, pe rând; cine dă mai mult o ia
const aucStart = t => T[t].c /* se pornește de la prețul de listă */, aucStep = t => Math.max(500, Math.round(T[t].c * .05 / 500) * 500);
const aucNext = G => G.ask.hi === null ? G.ask.st || aucStart(G.ask.t) : G.ask.bid + aucStep(G.ask.t) * (G.ask.st ? 2 : 1); // cât trebuie să dea cel care licitează acum
function auction(G, t, st) { // st: prețul de pornire, dacă firma nu pornește de la prețul de listă
  const n = G.p.length, inq = [], de = st || aucStart(t);
  for (let k = 1; k <= n; k++) { const j = (G.turn + k) % n, q = G.p[j]; if (!q.out && spend(q) >= de) inq.push(j); }
  if (!inq.length) return false;
  G.ask = { k: 'auc', t, bid: 0, hi: null, inq, who: inq[0], ...(st ? { st } : {}) }; G.phase = 'ask';
  say(G, `„${T[t].n}” iese la licitație, de la ${lei(de)}.`);
  return true;
}
function aucAct(G, v) {
  const a = G.ask, i = a.who, q = G.p[i], x = aucNext(G), n = G.p.length;
  if (v === 'bid' && !q.out && spend(q) >= x) { a.bid = x; a.hi = i; }
  else a.inq = a.inq.filter(j => j !== i);
  const rest = a.inq.filter(j => j !== a.hi && !G.p[j].out && spend(G.p[j]) >= aucNext(G));
  if (!rest.length) {
    G.ask = null; G.phase = 'end';
    if (a.hi === null) { delete G.lv[a.t]; say(G, `Nimeni nu licitează pentru „${T[a.t].n}”. Rămâne liberă.`); return; }
    const w = G.p[a.hi]; pay(G, a.hi, a.bid); if (G.inv) delete G.inv[a.t]; G.own[a.t] = a.hi;
    say(G, `${w.n} câștigă licitația: „${T[a.t].n}” cu ${lei(a.bid)}.` + (hasPair(G, a.t) ? ' Are acum o multinațională: tarif dublu la amândouă.' : ''));
    return;
  }
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (rest.includes(j)) { a.who = j; break; } }
}
// Runda de finanțare: nu-ți ajung banii de firmă, ceri diferența de la ceilalți. Licitația merge invers: câștigă cine cere cel mai puțin din firmă pentru aceiași bani.
// Se pornește de la FIN.de la sută și se coboară din FIN.pas în FIN.pas, până la FIN.min. Dacă nu investește nimeni, banca dă banii pentru FIN.banca la sută.
const FIN = { de: 45, pas: 5, min: 10, banca: 50 };
const finNeed = G => T[cur(G).pos].c - spend(cur(G)); // cât îi lipsește celui la rând
const finPoate = G => { const p = cur(G), t = T[p.pos]; return !!t && t.k === 'biz' && G.own[p.pos] === undefined && spend(p) < t.c && spend(p) * 2 >= t.c; }; // trebuie să ai măcar jumătate din preț
const finNext = G => G.ask.hi === null ? FIN.de : G.ask.q - FIN.pas; // ce procent ar cere cel care licitează acum
function finStart(G) {
  if (!finPoate(G)) return false;
  const n = G.p.length, t = cur(G).pos, need = finNeed(G), inq = [];
  for (let k = 1; k < n; k++) { const j = (G.turn + k) % n, q = G.p[j]; if (!q.out && spend(q) >= need) inq.push(j); }
  say(G, `${cur(G).n} caută investitori pentru „${T[t].n}”: îi lipsesc ${lei(need)}.`);
  G.ask = inq.length ? { k: 'fin', t, need, q: 0, hi: null, inq, who: inq[0] } : { k: 'finb', t, need }; G.phase = 'ask';
  return true;
}
function finAct(G, v) {
  const a = G.ask, i = a.who, q = G.p[i], n = G.p.length;
  if (v === 'bid' && !q.out && spend(q) >= a.need) { a.q = finNext(G); a.hi = i; }
  else a.inq = a.inq.filter(j => j !== i);
  const rest = a.hi !== null && a.q <= FIN.min ? [] : a.inq.filter(j => j !== a.hi && !G.p[j].out && spend(G.p[j]) >= a.need);
  if (!rest.length) {
    if (a.hi === null) { G.ask = { k: 'finb', t: a.t, need: a.need }; say(G, `Niciun jucător nu investește în „${T[a.t].n}”. Rămâne banca.`); return; }
    G.ask = null; G.phase = 'end'; finGata(G, a.t, a.need, a.hi, a.q); return;
  }
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (rest.includes(j)) { a.who = j; break; } }
}
function finGata(G, t, need, inv, q) { // investitorul pune banii, iar cel la rând cumpără firma; inv = -1 înseamnă banca
  const i = G.turn, p = G.p[i];
  if (G.own[t] !== undefined || p.out) return;
  if (inv >= 0 && (G.p[inv].out || spend(G.p[inv]) < need)) { say(G, `Finanțarea pentru „${T[t].n}” cade. Firma rămâne liberă.`); return; }
  if (inv >= 0) pay(G, inv, need, i); else p.c += need;
  if (spend(p) < T[t].c) { say(G, `${p.n} tot nu are destui bani pentru „${T[t].n}”.`); return; }
  pay(G, i, T[t].c); G.own[t] = i; (G.inv = G.inv || {})[t] = { i: inv, q, o: i };
  say(G, `${inv >= 0 ? G.p[inv].n : 'Banca'} investește ${lei(need)} în „${T[t].n}” și ia ${q}% din firmă. ${p.n} o cumpără.` + (hasPair(G, t) ? ' Are acum o multinațională: tarif dublu la amândouă.' : ''));
}
function invVinde(G, t, seller, amt) { // firma se vinde: investitorul își ia partea din preț și iese din firmă
  const v = invOf(G, t); if (!v) return;
  const y = Math.min(Math.round(amt * v.q / 100), G.p[seller].c); delete G.inv[t];
  if (y > 0) { G.p[seller].c -= y; if (v.i >= 0) G.p[v.i].c += y; G.log.unshift(`${v.i >= 0 ? G.p[v.i].n : 'Banca'} își ia partea de ${v.q}% din vânzare: ${lei(y)}.`); }
}
const invPret = (G, t) => { const v = invOf(G, t); return v ? Math.max(100, r100(value(G, t) * v.q / 100)) : 0; }; // cât costă acum să răscumperi partea investitorului
function invBuy(G, t) { // proprietarul răscumpără partea investitorului, la valoarea ei de acum
  t = Math.floor(+t); const v = invOf(G, t), p = cur(G);
  if (!free(G) || !v || G.own[t] !== G.turn || sechestru(G, t)) return false;
  const x = invPret(G, t); if (spend(p) < x) return false;
  pay(G, G.turn, x, v.i >= 0 ? v.i : undefined); delete G.inv[t];
  say(G, `${p.n} răscumpără ${v.q}% din „${T[t].n}” de la ${v.i >= 0 ? G.p[v.i].n : 'bancă'} cu ${lei(x)}.`); return true;
}
// „Scandal!”: una din câteva știri lovește jucătorul de pe locul 1 (cea mai mare evaluare a firmelor).
// G.pz = { i, a }: presă negativă, firmele lui i cer jumătate de tarif până îi vine iar rândul lui a.
// G.pr = { a, d, t }: a îl dă în judecată pe d pentru firma t; cât e sub sechestru firma nu aduce bani și nu se vinde. Verdictul vine înainte de următoarea tură a lui a.
const SCN = { p: .25, runda: 3, presa: 4000, anaf: 7000, proc: 12000, inapoi: .25, cota: 15, avocat: 3000, risc: .5, daune: 12000, pace: [8000, 15000, 25000] };
const loc1 = G => G.p.map((p, i) => i).filter(i => !G.p[i].out && owned(G, i).length).sort((a, b) => valuation(G, b) - valuation(G, a) || wealth(G, G.p[b]) - wealth(G, G.p[a]))[0];
const sechestru = (G, t) => !!(G.pr && G.pr.t === t && G.own[t] === G.pr.d);
const cere = (G, t) => sechestru(G, t) ? 0 : G.pz && G.pz.i === G.own[t] ? r100(rent(G, t) / 2) : rent(G, t); // cât plătește acum cine calcă pe firmă; evaluarea nu se schimbă
const amenda = (G, i) => r100((G.p[i].c + valuation(G, i)) * SCN.cota / 100); // controlul ANAF: din tot, bani în cont plus firme
const putSc = (G, i) => spend(G.p[i]) + stockVal(G, G.p[i]); // la scandal plătești și din depozit sau din acțiuni
const costSc = v => ({ presa: SCN.presa, anaf: SCN.anaf, proc: SCN.proc, avocat: SCN.avocat })[v] || 0;
const puncte = (G, i) => Math.ceil(ilv(G.p[i], 'jur') / 2); // Contracte: până la 3 puncte în plus la proces
const propuneri = () => SCN.pace; // cât poate propune cel dat în judecată ca să se împace
function scandal(G) { // întoarce false dacă acum nu se poate: atunci se trage o știre obișnuită
  if (!G.scan || G.xa || G.rounds < SCN.runda || alive(G).length < 2 || Math.random() >= SCN.p) return false;
  const d = loc1(G); if (d === undefined || (G.sl && G.sl.i === d && G.rounds - G.sl.r < 2)) return false; // același jucător nu e atacat două runde la rând
  G.ask = d === G.turn ? { k: 'sc', d, eu: 1 } : { k: 'sc', d }; G.phase = 'ask'; cur(G).st.lz++;
  say(G, d === G.turn ? `Scandal! Presa scrie despre ${G.p[d].n}, care e pe locul 1.` : `Scandal! ${cur(G).n} poate lovi în ${G.p[d].n}, care e pe locul 1.`);
  return true;
}
function control(G, i) { // amenda se ia din cont, iar ce nu ajunge trece direct pe credit; peste limita de credit banca ia firme
  const p = G.p[i], amt = amenda(G, i), x = Math.min(p.c, amt), rest = amt - x, dus = []; let luat = 0;
  p.c -= x; if (rest) p.loan = (p.loan || 0) + rest;
  say(G, `${p.n} plătește la controlul ANAF ${lei(amt)}, ${SCN.cota}% din bani și firme.${rest ? ` Banca îi trece ${lei(rest)} pe credit.` : ''}`);
  const peste = () => (p.loan || 0) - creditCap(G, i), stinge = () => { const y = Math.min(p.c, peste()); if (y > 0) { p.c -= y; p.loan -= y; } };
  if (rest && peste() > 0 && p.d > 0) { withdraw(p, peste()); stinge(); }
  if (rest && peste() > 0) for (const s of STK) { const n = Math.min(sh(p, s.id), Math.ceil(peste() / px(G, s.id))); if (n > 0) { shOut(G, p, s.id, n); stinge(); G.log.unshift(`${p.n} vinde acțiuni ${s.n} ca să-și micșoreze creditul.`); } }
  while (rest && peste() > 0) {
    const os = owned(G, i).sort((a, z) => bankPays(G, a) - bankPays(G, z)); let b = os.find(t => bankPays(G, t) / 2 >= peste()); if (b === undefined) b = os[os.length - 1];
    if (b === undefined) break;
    if (!dus.length) G.log.unshift(`${p.n} a depășit limita de credit și intră în insolvență.`);
    const got = bankPays(G, b), y = Math.min(got, p.loan); delete G.own[b]; delete G.lv[b]; p.loan -= y; p.c += got - y; dus.push(b); luat += got;
    G.log.unshift(`${p.n} vinde băncii „${T[b].n}” cu ${lei(got)} ca să-și micșoreze creditul.`);
  }
  if (rest && peste() > 0) { G.log.unshift(`${p.n} nu mai are nicio firmă: banca îi șterge restul creditului, ${lei(p.loan)}.`); p.loan = 0; } // rămâne în joc, de la zero
  if (dus.length) G.ins = { k: (G.ins ? G.ins.k : 0) + 1, i, t: dus, s: luat };
}
function scAct(G, v) {
  const a = G.ask, i = G.turn, p = cur(G); G.ask = null; G.phase = 'end';
  if (a.k === 'imp') { // cel dat în judecată propune o împăcare, o singură dată
    const pr = G.pr, q = G.p[a.who], amt = propuneri(G, pr.t)[+v];
    if (amt && putSc(G, a.who) >= amt) { G.ask = { k: 'impr', who: pr.a, amt }; G.phase = 'ask'; say(G, `${q.n} propune o împăcare: ${lei(amt)}.`); }
    else say(G, `${q.n} nu se împacă. Verdictul vine când îi vine iar rândul lui ${G.p[pr.a].n}.`);
    return;
  }
  if (a.k === 'impr') {
    const pr = G.pr, q = G.p[pr.d];
    if (v === 'yes' && putSc(G, pr.d) >= a.amt) { G.pr = null; pay(G, pr.d, a.amt, pr.a); say(G, `${G.p[pr.a].n} și ${q.n} s-au împăcat cu ${lei(a.amt)}. Procesul se închide.`); }
    else say(G, `${G.p[pr.a].n} refuză împăcarea. Verdictul vine când îi vine iar rândul.`);
    return;
  }
  const d = a.d, q = G.p[d], c = costSc(v);
  if (a.eu) {
    G.sl = { i: d, r: G.rounds };
    if (v === 'avocat' && putSc(G, i) >= c) { pay(G, i, c); say(G, `${p.n} plătește un avocat, ${lei(c)}, și articolul dispare.`); }
    else if (Math.random() < SCN.risc) { G.pz = { i, a: i }; say(G, `Articolul prinde: firmele lui ${p.n} cer jumătate de tarif o rundă.`); }
    else say(G, `Nimeni nu citește articolul. ${p.n} scapă fără pagube.`);
    return;
  }
  if (!['presa', 'anaf', 'proc'].includes(v) || putSc(G, i) < c || (v === 'proc' && G.pr)) { say(G, `${p.n} nu se bagă în scandal.`); return; }
  G.sl = { i: d, r: G.rounds }; pay(G, i, c);
  if (v === 'proc') {
    const t = owned(G, d).sort((x, y) => value(G, y) - value(G, x))[0];
    G.pr = { a: i, d, t }; say(G, `${p.n} îl dă în judecată pe ${q.n}. „${T[t].n}” e sub sechestru până la verdict.`);
    G.ask = { k: 'imp', who: d }; G.phase = 'ask'; return;
  }
  const inapoi = Math.random() < SCN.inapoi, z = inapoi ? i : d, w = G.p[z];
  if (v === 'presa') { G.pz = { i: z, a: i }; say(G, inapoi ? `S-a aflat cine a plătit articolul: firmele lui ${w.n} cer jumătate de tarif o rundă.` : `${p.n} plătește presa: firmele lui ${w.n} cer jumătate de tarif o rundă.`); return; }
  say(G, inapoi ? `${p.n} trimite ANAF-ul la ${q.n}, dar inspectorii vin la ${p.n}.` : `${p.n} trimite ANAF-ul la ${q.n}.`); control(G, z);
}
function verdict(G) { // întoarce true dacă firma pierdută iese la licitație
  const { a, d, t } = G.pr, p = G.p[a], q = G.p[d]; G.pr = null;
  if (p.out || q.out || G.own[t] !== d) { G.log.unshift(`Procesul pentru „${T[t].n}” se închide fără verdict.`); return false; }
  const z = () => 1 + Math.floor(Math.random() * 6), za = [z(), z()], zd = [z(), z()], pa = puncte(G, a), pd = puncte(G, d), sa = za[0] + za[1] + pa, sd = zd[0] + zd[1] + pd, cad = sa > sd;
  G.vd = { k: (G.vd ? G.vd.k : 0) + 1, a, d, t, za, zd, pa, pd, cad: cad ? 1 : 0 };
  if (!cad) { say(G, `Verdict: ${q.n} câștigă procesul, ${sd} la ${sa}. ${p.n} îi plătește daune ${lei(SCN.daune)}.`); pay(G, a, SCN.daune, d); return false; }
  delete G.own[t]; say(G, `Verdict: ${p.n} câștigă procesul, ${sa} la ${sd}. ${q.n} pierde „${T[t].n}”.`); incadreaza(G, d);
  if (cur(G).out || !auction(G, t, T[t].c)) { delete G.lv[t]; return false; }
  return true;
}
function termene(G) { // la sfârșitul turei: se termină presa negativă și procesul celui căruia îi vine rândul
  const n = G.p.length, drum = []; for (let k = 1; k <= n; k++) { const j = (G.turn + k) % n; drum.push(j); if (!G.p[j].out && !G.p[j].skip) break; }
  if (G.pz && drum.includes(G.pz.a)) G.pz = null;
  return !!(G.pr && drum.includes(G.pr.a) && verdict(G));
}
function scBot(G) { // ce face calculatorul la un scandal; cine a plecat din cameră nu atacă pe nimeni
  const a = G.ask, w = answerer(G), q = G.p[w], n = nivel(q), viu = q.bot || q.pv;
  if (a.k === 'imp') { const x = propuneri(), b = viu ? putSc(G, w) - 1000 : 0, lim = value(G, G.pr.t) * [0, .05, .08, .12][n]; let j = -1; x.forEach((y, k) => { if (y <= b && y <= lim) j = k; }); return choose(G, j < 0 ? 'no' : String(j)); }
  if (a.k === 'impr') return choose(G, !viu || a.amt >= (n === 1 ? 8000 : 15000) ? 'yes' : 'no'); // calculatorul se împacă dacă își scoate cheltuiala și ceva în plus
  if (a.eu) return choose(G, putSc(G, w) >= SCN.avocat + 1000 ? 'avocat' : 'no');
  if (!viu) return choose(G, 'no');
  const bani = putSc(G, w), v = valuation(G, a.d), prag = exitAt(G, a.d), eu = valuation(G, w);
  if (n === 1) return choose(G, Math.random() < .3 && bani >= SCN.presa + 6000 ? 'presa' : 'no');
  const sus = v >= prag * SP.sv && v > eu * SP.se, an = bani >= SCN.anaf + 1500, pr = !G.pr && bani >= SCN.proc + 6000;
  if (n === 2) return choose(G, v >= prag * .3 && Math.random() < .6 ? an && Math.random() < .5 ? 'anaf' : pr ? 'proc' : bani >= SCN.presa + 6000 ? 'presa' : 'no' : 'no');
  if (SP.fin && v >= prag * SP.fin && bani >= SCN.anaf) return choose(G, 'anaf'); // aproape de exit, Senior trimite ANAF-ul: ce nu are celălalt trece pe credit, iar cu credit nu se poate face exit
  if (!sus) return choose(G, 'no'); // Senior plătește doar când celălalt e în față și se apropie de exit
  const pag = SCN.cota / 100 * (v + G.p[a.d].c - SCN.inapoi * (eu + q.c)), top = Math.max(...owned(G, a.d).map(t => value(G, t))) * .42;
  return choose(G, an && pag >= top ? 'anaf' : pr ? 'proc' : an ? 'anaf' : 'no');
}
function offer(G, t, amt) {
  const p = cur(G), o = G.own[t]; amt = whole(amt);
  if (!free(G) || o === undefined || o === G.turn || !(amt > 0) || spend(p) < amt || sechestru(G, t)) return false;
  if (G.p[o].bot) {
    if (amt >= Math.max(worth(G, t), value(G, t)) * (hasPair(G, t) ? 2.5 : 1.6) * [0, .8, 1, 1.8][nivel(G.p[o])]) sell(G, t, amt);
    else say(G, `${G.p[o].n} refuză ${lei(amt)} pentru „${T[t].n}”. Vrea mai mult.`);
  } else { G.ask = { k: 'offer', t, amt, back: G.phase }; G.phase = 'ask'; }
  return true;
}
function endTurn(G) {
  if (G.phase !== 'end') return;
  const p = cur(G); p.exw = 0; // la tura următoare e întrebat din nou dacă anunță exitul
  if (!(G.again && !p.out) && (G.pr || G.pz)) { if (termene(G) || G.phase === 'over') return; } // verdictul poate scoate o firmă la licitație: tura se încheie după ea
  G.phase = 'roll'; G.note = ''; G.up = 0; G.lu = 0; G.of = 0;
  if (G.again && !p.out) return;
  G.again = 0;
  for (;;) {
    G.turn = (G.turn + 1) % G.p.length;
    if (G.turn === 0) { G.rounds++; market(G); if (G.max && G.rounds >= G.max) return finish(G); }
    const q = cur(G);
    if (q.out) { if (G.xa && G.xa.i === G.turn && settle(G)) return; continue; }
    if (q.skip) { q.skip = 0; G.log.unshift(`${q.n} stă o tură.`); continue; } // stă o tură: nici exitul anunțat nu se încheie acum, ci când îi vine iar rândul
    if (G.xa && G.xa.i === G.turn && settle(G)) return;
    break;
  }
  autoExit(G);
}
// Ultima rundă a calculatorului: banii rămași nu mai ajută la nimic, așa că îi pune pe ce crește cel mai mult evaluarea
function sprintStep(G) {
  const p = cur(G), i = G.turn;
  if (gataExit(G, i) && p.loan > 0) {
    if (p.c >= p.loan) return repay(G, p.loan);
    if (p.d > 0) { takeOut(G, p.d); return true; }
  }
  const s = STK.find(x => sh(p, x.id)); if (s) return !!sellStock(G, s.id, sh(p, s.id));
  if (p.loan > 0 && spend(p) < p.loan) return false;
  const lim = spend(p) - (p.loan || 0) * 1.06, v0 = valuation(G, i), acts = [];
  const add = (c, f) => { if (!(c > 0) || c > lim) return; const K = JSON.parse(JSON.stringify(G)); if (f(K)) acts.push({ f, g: (valuation(K, i) - v0) / c }); };
  const miss = ITEMS.find(x => !p.it.includes(x.id));
  if (miss) return lvPrice(p, miss, 1) <= lim && buyItem(G, miss.id, true);
  ITEMS.forEach(x => canLearn(p, x.id) && add(lvPrice(p, x, 1), K => buyItem(K, x.id, true)));
  owned(G, i).forEach(t => { if (!G.up) add(upCost(G, t), K => upgrade(K, t)); if (G.own[pairOf(t)] === undefined) add(pairCost(t), K => expand(K, t)); });
  const b = acts.sort((x, y) => y.g - x.g)[0];
  return !!b && !!b.f(G);
}
function sprint(G) { // cine a anunțat își crește evaluarea; ceilalți riscă tot numai dacă așa pot câștiga
  const i = G.turn, a = G.xa; if (!a || a.due || G.phase !== 'end' || G.again) return false;
  if (a.i !== i) {
    const K = JSON.parse(JSON.stringify(G)); for (let n = 0; n < 40 && sprintStep(K); n++);
    if (!canExit(K, i) || valuation(K, i) <= Math.max(...K.p.map((q, j) => j !== i && !q.out && canExit(K, j) ? valuation(K, j) : 0))) return false;
  }
  if (!sprintStep(G)) endTurn(G); // nu mai are ce crește: încheie tura, fără să mai pună bani în depozit sau în acțiuni
  return true;
}
// Nivelurile calculatorului: 1 Junior, 2 Mid, 3 Senior. Nimeni nu vede zarurile sau cărțile dinainte.
const NIV = { 1: 'Junior', 2: 'Mid', 3: 'Senior' }, nivel = q => { const n = q && (q.bot ? q.nv : q.pv); return NIV[n] ? n : 2; }; // pv: nivelul ales la pornirea pilotului automat; cine a plecat joacă la nivelul Mid
// reglajele lui Senior, alese prin mii de partide simulate
const SP = { tu: 3, rez: 0, it: .55, stop: 6.5, nf: 4, cash: 300, rmax: 8000, st: 17500, ofv: 2.2, ofg: 1.5, auc: 1.4, aucp: 1.75, sv: .5, se: 1.1, fin: .6, im: .85, ic: .75, mc: 200, iv: 18500 };
function risc(G, i) { // cel mai mare tarif străin pe care poate cădea la următoarea aruncare, ca rezervă de bani
  const p = G.p[i]; let m = 0;
  for (let k = 2; k <= 12; k++) { const t = (p.pos + k) % 40, o = G.own[t]; if (o !== undefined && o !== i) m = Math.max(m, rent(G, t)); }
  return m;
}
function senior(G) { // pune fiecare euro unde îi crește cel mai mult evaluarea
  const p = cur(G), i = G.turn, a = G.ask, bani = () => spend(p) + stockVal(G, p);
  if (G.phase === 'ask') {
    if (a.k === 'auc') { const w = a.who, q = G.p[w], x = aucNext(G), z = G.own[pairOf(a.t)]; return choose(G, x <= Math.max(T[a.t].c * (z !== undefined ? SP.aucp : SP.auc), a.st ? value(G, a.t) * .6 : 0) && spend(q) - x >= 500 ? 'bid' : 'pass'); } // urcă și ca să-i strice altuia perechea
    if (a.k === 'fin') { const w = a.who, q = G.p[w]; return choose(G, T[a.t].r * R.vm * finNext(G) / 100 >= a.need * 1.2 && spend(q) - a.need >= 2000 ? 'bid' : 'pass'); } // investește cât timp partea lui valorează vizibil mai mult decât banii dați
    if (a.k === 'finb') return choose(G, 'no');
    if (a.k === 'biz') return choose(G, spend(p) >= T[p.pos].c ? 'buy' : finPoate(G) ? 'fin' : 'no');
    if (a.k === 'desk') return choose(G, (p.l || 0) >= T[30].c || spend(p) > 4000 ? 'pay' : 'wait');
    if (a.k === 'shop') { const it = ITEMS.filter(x => canLearn(p, x.id) && spend(p) - lvPrice(p, x) >= 1500).sort((x, y) => lvPrice(p, x) - lvPrice(p, y))[0]; if (!it || !(owned(G, i).length > 1) || !buyItem(G, it.id)) choose(G, 'done'); return; }
    return choose(G, 'ok');
  }
  if (G.phase === 'roll') return roll(G);
  if (G.phase !== 'end') return;
  if (canExit(G, i) && exit(G)) return;
  if (sprint(G)) return;
  if (p.loan > 0) {
    if (p.c > 1500 && (valuation(G, i) >= exitAt(G, i) * SP.im || p.loan > creditCap(G, i) * SP.ic) && repay(G, p.c - 1000)) return; // o investiție aduce mai mult decât dobânda: creditul îl plătește aproape de exit sau când se apropie de limită
    if (gataExit(G, i)) { if (p.d > 0 && takeOut(G, p.d)) return; const s = STK.find(x => sh(p, x.id)); if (s && sellStock(G, s.id, sh(p, s.id))) return; }
  }
  const v0 = valuation(G, i), prag = exitAt(G, i), mele = owned(G, i), libere = T.filter((t, k) => t.k === 'biz' && G.own[k] === undefined).length, tinta = libere > 3 && mele.length < SP.nf ? SP.cash : 0, lim = bani() - Math.max(SP.mc, tinta, Math.min(SP.rmax, risc(G, i) * SP.rez)), acts = []; let oblig = 0;
  // cât lasă firmele pe tablă într-o tură completă: tarifele așteptate de la ceilalți minus salariile
  const flux = K => owned(K, i).reduce((s, t) => s + rent(K, t), 0) * .143 * .79 * (alive(K).length - 1) - wages(K, i) / fx(K), fl0 = flux(G), ture = SP.tu * Math.max(0, 1 - v0 / prag);
  const add = (c, g, f) => { if (c > 0 && c <= lim && g > 0) acts.push({ c, g: g / c, f }); };
  // încearcă schimbarea direct pe tablă, măsoară și o ia înapoi
  const cand = (c, f, pune, scoate) => { if (!(c > 0) || c > lim) return; pune(); const g = valuation(G, i) - v0, fl = flux(G); scoate(); add(c, g * c / Math.max(c * .3, c + ture * (fl0 - fl)), f); };
  mele.forEach(t => {
    const l = G.lv[t], q = pairOf(t);
    if (!G.up) cand(upCost(G, t), K => upgrade(K, t), () => { G.lv[t] = (l || 0) + 1; }, () => { if (l === undefined) delete G.lv[t]; else G.lv[t] = l; });
    if (G.own[q] === undefined) cand(pairCost(t), K => expand(K, t), () => { G.own[q] = i; }, () => { delete G.own[q]; });
  });
  ITEMS.forEach(x => {
    if (!canLearn(p, x.id)) return; const c = lvPrice(p, x, 1), f = K => buyItem(K, x.id, true);
    if (p.it.includes(x.id)) { const l = p.il && p.il[x.id]; cand(c, f, () => { (p.il = p.il || {})[x.id] = (l || 1) + 1; }, () => { if (l === undefined) delete p.il[x.id]; else p.il[x.id] = l; }); } else if (x.c < 2000) add(c, Math.max(v0 * R.lvb / 100, SP.iv), f); else if (v0 >= prag * SP.it) { oblig = 1; add(c, 1e9, f); } // cele două competențe scumpe sunt condiție de exit: le ia când firmele au prins putere
  });
  const b = acts.sort((x, y) => y.g - x.g).find(x => !oblig || x.g * x.c >= 1e8 || x.g >= SP.stop); // când strânge pentru o competență obligatorie, nu mai cheltuie pe altceva
  if (b) {
    if (spend(p) < b.c) { const s = STK.find(x => sh(p, x.id)); if (s && sellStock(G, s.id, Math.ceil((b.c - spend(p)) / px(G, s.id)))) return; }
    if (b.f(G)) return;
  }
  if (!G.of && !G.xa && mele.length < 8) { // o ofertă pe tură pentru firma altuia care îi aduce cel mai mult
    const cost = t => Math.ceil(Math.max(worth(G, t), value(G, t)) * (hasPair(G, t) ? 2.5 : 1.6) * [0, .8, 1, 1.8][nivel(G.p[G.own[t]])] / 100) * 100;
    const c = Object.keys(G.own).map(Number).filter(t => G.own[t] !== i && !G.p[G.own[t]].out).map(t => { const x = cost(t); if (x > Math.min(lim, spend(p))) return null; const o = G.own[t]; G.own[t] = i; const v = valuation(G, i); G.own[t] = o; return { t, x, g: (v - v0 + (TOP - lvl(G, t)) * SP.ofv * T[t].c) / x }; }).filter(o => o && o.g >= SP.ofg).sort((x, y) => y.g - x.g)[0];
    if (c) { G.of = 1; if (offer(G, c.t, c.x)) return; }
  }
  const la = (40 - p.pos) % 40 || 40, want = (la <= 12 ? (p.vat || 0) * fx(G) + wages(G, i) : 0) + 3000, e = Math.ceil((want - (p.l || 0)) / (fx(G) - R.spread) / 100) * 100;
  if ((p.l || 0) < want - 1000 && e > 0 && e <= p.c - 1000 && buyLei(G, e)) return; // leii de Start îi schimbă din timp, la cursul bun
  const rest = p.c - Math.max(SP.st, risc(G, i)), k = Math.floor(rest / px(G, 'ai'));
  if (k > 0 && buyStock(G, 'ai', k)) return; // banii care așteaptă stau în acțiuni, nu pe loc
  return endTurn(G);
}
function junior(G) { // cumpără cu frică, uită să crească și ține banii degeaba
  const p = cur(G), a = G.ask;
  if (a && (a.k === 'auc' || a.k === 'fin')) return choose(G, 'pass');
  if (a && a.k === 'finb') return choose(G, 'no');
  if (a && a.k === 'biz' && Math.random() < .3) return choose(G, 'no');
  if (a && a.k === 'shop' && Math.random() < .5) return choose(G, 'done');
  if (G.phase === 'end' && !G.xa && !(p.loan > 0) && !canExit(G, G.turn) && Math.random() < .5) return p.c >= 14000 && deposit(G, r100(p.c - 10000)), endTurn(G);
  return mid(G);
}
function bot(G) { if (G.ask && G.ask.k === 'exq') return choose(G, 'yes'); if (G.ask && ['sc', 'imp', 'impr'].includes(G.ask.k)) return scBot(G); const n = nivel(G.ask && (G.ask.k === 'auc' || G.ask.k === 'fin') ? G.p[G.ask.who] : cur(G)); return n === 3 ? senior(G) : n === 1 ? junior(G) : mid(G); }
// O singură decizie a calculatorului de nivel Mid
function mid(G) {
  const p = cur(G), a = G.ask, done = p.it.length === ITEMS.length, n = owned(G, G.turn).length;
  if (G.phase === 'ask') {
    if (a.k === 'auc') { const w = a.who, q = G.p[w], x = aucNext(G), lim = Math.max(T[a.t].c * (G.own[pairOf(a.t)] === w ? 1.4 : 1), a.st ? value(G, a.t) * .4 : 0); return choose(G, x <= lim && spend(q) - x >= 2000 ? 'bid' : 'pass'); } // calculatorul licitează până la prețul de listă, mai sus doar pentru perechea lui
    if (a.k === 'fin') { const w = a.who, q = G.p[w]; return choose(G, T[a.t].r * R.vm * finNext(G) / 100 >= a.need * 1.5 && spend(q) - a.need >= 4000 ? 'bid' : 'pass'); } // investește cât timp partea lui valorează vizibil mai mult decât banii dați
    if (a.k === 'finb') return choose(G, 'no');
    if (a.k === 'biz') return choose(G, spend(p) - T[p.pos].c >= (n ? 6000 : 2000) ? 'buy' : spend(p) < T[p.pos].c && finPoate(G) ? 'fin' : 'no');
    if (a.k === 'desk') return choose(G, (p.l || 0) >= T[30].c || p.c > 5000 ? 'pay' : 'wait');
    if (a.k === 'shop') { const it = ITEMS.find(x => !p.it.includes(x.id) && spend(p) - x.c >= 2400); if (it && buyItem(G, it.id)) return; const u = done && ITEMS.filter(x => canLearn(p, x.id) && spend(p) - lvPrice(p, x) >= 6000).sort((a, z) => ilv(p, a.id) - ilv(p, z.id))[0]; if (!u || !buyItem(G, u.id)) choose(G, 'done'); return; }
    return choose(G, 'ok');
  }
  if (G.phase === 'end' && canExit(G, G.turn) && exit(G)) return;
  if (sprint(G)) return;
  if (G.phase === 'end' && p.loan > 0 && gataExit(G, G.turn)) { // doar creditul îl mai ține: îl plătește tot, la nevoie din depozit și din acțiuni
    if (p.c >= p.loan && repay(G, p.loan)) return;
    if (p.d > 0 && takeOut(G, p.d)) return;
    const s = STK.find(x => sh(p, x.id)); if (s && p.c + stockVal(G, p) >= p.loan && sellStock(G, s.id, sh(p, s.id))) return;
  }
  if (G.phase === 'end' && p.loan > 0 && p.c > 6000 && repay(G, p.c - 4000)) return;
  if (G.phase === 'end' && p.c < 3000) { const s = STK.find(x => sh(p, x.id)); if (s && sellStock(G, s.id, sh(p, s.id))) return; }
  if (G.phase === 'end' && n && !done) {
    const it = ITEMS.find(x => !p.it.includes(x.id) && spend(p) - itemPrice(x, 1) >= 6000);
    if (it && buyItem(G, it.id, true)) return;
  }
  if (G.phase === 'end' && n && done && !G.lu) { // crește o competență pe tură, cea mai ieftină întâi
    const u = ITEMS.filter(x => canLearn(p, x.id) && spend(p) - lvPrice(p, x, 1) >= 9000).sort((a, z) => ilv(p, a.id) - ilv(p, z.id))[0];
    if (u && buyItem(G, u.id, true)) { G.lu = 1; return; }
  }
  if (G.phase === 'end') { // perechea liberă a unei firme pe care o are: o cumpără dacă îi rămân bani de rezervă
    const t = owned(G, G.turn).filter(x => G.own[pairOf(x)] === undefined && spend(p) - pairCost(x) >= 6000).sort((a, z) => T[z].r - T[a].r)[0];
    if (t !== undefined && expand(G, t)) return;
  }
  if (G.phase === 'end' && !G.up) {
    const t = owned(G, G.turn).filter(x => upCost(G, x) && spend(p) - upCost(G, x) >= (done ? 5000 : 10000)).sort((a, z) => lvl(G, z) - lvl(G, a) || T[z].r - T[a].r)[0];
    if (t !== undefined && upgrade(G, t)) return;
  }
  if (G.phase === 'end') { // ține lei pentru cheltuieli și pentru TVA
    const want = 8000 + (p.vat || 0) * fx(G) + wages(G, G.turn), e = Math.ceil((want - (p.l || 0)) / (fx(G) - R.spread) / 100) * 100;
    if ((p.l || 0) < want - 4000 && e > 0 && e <= p.c - 3000 && buyLei(G, e)) return;
  }
  if (G.phase === 'end' && p.c >= 18000) {
    const s = STK[(G.rounds + G.turn) % STK.length], k = Math.floor((p.c - 10000) / 2 / px(G, s.id));
    if ((G.rounds + G.turn) % 2 && k > 0 && buyStock(G, s.id, k)) return;
    return deposit(G, r100(p.c - 10000));
  }
  if (G.phase === 'end') return endTurn(G);
  if (G.phase === 'roll') return roll(G);
}
if (typeof module !== 'undefined') module.exports = { rivali, FIN, invOf, parte, finPoate, finNeed, finNext, invPret, invBuy, SCN, putSc, loc1, scandal, sechestru, cere, amenda, costSc, puncte, propuneri, verdict, NIV, nivel, SP, SET, VARI, setari, varianta, sprint, autoExit, gataExit, shGain, shOut, aucNext, aucStart, aucStep, auction, bankPays, botPays, creditCap, repay, sellBank, R, ITEMS, T, L, STK, px, sh, stockVal, buyStock, sellStock, fx, rate, ron, buyLei, sellLei, payLei, canLei, wealth, staff, wages, putUp, answerer, EMP, exitAt, campScore, ilv, skill, lvPrice, canLearn, maxed, endCamp, newGame, bot, step, retire, expand, pairCost, pairOf, cur, alive, spend, score, roll, endTurn, deposit, takeOut, offer, choose, buyItem, upgrade, exit, canExit, valuation, value, worth, rent, lvl, upCost, lvName, TOP, owned, profit, hasPair };
