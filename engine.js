// Regulile jocului, fără interfață. Starea G este JSON simplu, deci se poate salva oricând.
const R = { start: 60000, pay: 60000, payOn: 90000, home: 480000, down: 75000, rate: 25000, rates: 20, int: 5, fee: 5, online: 15, agent: 10000, reserve: 50000 };

const ITEMS = [
  { id: 'kit', n: 'Bucătărie', c: 30000 },
  { id: 'liv', n: 'Mobilă de living', c: 25000 },
  { id: 'lap', n: 'Laptop', c: 6000 },
  { id: 'was', n: 'Mașină de spălat', c: 4000 },
  { id: 'rob', n: 'Robot de aspirat', c: 3000 },
  { id: 'esp', n: 'Espressor', c: 3000 }
];

// k: tipul căsuței; g: perechea; c: preț sau cost; r: tarif
const T = [
  { k: 'start', n: 'Start: ziua de salariu', i: 'flag', d: 'Treci pe aici și iei 60.000 lei. Te oprești fix aici și iei 90.000 lei, cu tot cu primă.' },
  { k: 'biz', g: 0, n: 'Plimbări cu barca la Tulcea', i: 'boat', c: 16000, r: 4000 },
  { k: 'bank', n: 'Dobânda', i: 'pct', d: 'Primești pe loc 5% din banii aflați în depozit.' },
  { k: 'biz', g: 0, n: 'Pensiune la Sfântu Gheorghe', i: 'bed', c: 18000, r: 4500 },
  { k: 'cost', n: 'Factura la curent', i: 'bolt', c: 6000, d: 'Aerul condiționat a mers toată vara. Contorul la fel.' },
  { k: 'loz', n: 'Loz în plic', i: 'ticket', d: 'Tragi un loz și faci ce scrie pe el.' },
  { k: 'biz', g: 1, n: 'Librărie la Iași', i: 'book', c: 20000, r: 5000 },
  { k: 'cost', n: 'Abonament la sală', i: 'gym', c: 3000, d: 'Plătit pe tot anul. Folosit în ianuarie.' },
  { k: 'biz', g: 1, n: 'Ceainărie în Copou', i: 'tea', c: 22000, r: 5500 },
  { k: 'home', n: 'Vizionare de apartament', i: 'key', d: 'De aici îți poți cumpăra locuința, cu banii jos sau în rate.' },
  { k: 'train', n: 'Tren oprit în câmp', i: 'train', d: 'Întârziere estimată: da. Stai o tură.' },
  { k: 'shop', n: 'Magazin de mobilă și electrocasnice', i: 'shopfurn', d: 'Cumperi la preț întreg, fără transport. Trebuie să ai deja locuință.' },
  { k: 'biz', g: 2, n: 'Căsuță la târgul din Craiova', i: 'hut', c: 24000, r: 6000 },
  { k: 'cost', n: 'Seară la teatru', i: 'mask', c: 2000, d: 'Două bilete, program de sală și un covrig în pauză.' },
  { k: 'biz', g: 2, n: 'Atelier de ceramică la Horezu', i: 'pot', c: 26000, r: 6500 },
  { k: 'loz', n: 'Loz în plic', i: 'ticket', d: 'Tragi un loz și faci ce scrie pe el.' },
  { k: 'biz', g: 3, n: 'Biciclete de închiriat pe Bega', i: 'bike', c: 28000, r: 7000 },
  { k: 'tax', n: 'Declarația unică', i: 'doc', d: 'Plătești 10% din banii din cont. Depozitul nu se atinge.' },
  { k: 'biz', g: 3, n: 'Terasă la Timișoara', i: 'terrace', c: 30000, r: 7500 },
  { k: 'home', n: 'Târg imobiliar', i: 'key', d: 'De aici îți poți cumpăra locuința, cu banii jos sau în rate.' },
  { k: 'gain', n: 'Vouchere de vacanță', i: 'sun', c: 8000, d: 'Au venit la timp. Le primești pe toate.' },
  { k: 'biz', g: 4, n: 'Atelier de lemn la Bârsana', i: 'wood', c: 32000, r: 8000 },
  { k: 'cost', n: 'Vizită la dentist', i: 'tooth', c: 7000, d: 'Era doar un control.' },
  { k: 'biz', g: 4, n: 'Pensiune la Breb', i: 'bed', c: 34000, r: 8500 },
  { k: 'loz', n: 'Loz în plic', i: 'ticket', d: 'Tragi un loz și faci ce scrie pe el.' },
  { k: 'gain', n: 'Proiect cu fonduri europene', i: 'star', c: 10000, d: 'Aprobat din a treia depunere.' },
  { k: 'biz', g: 5, n: 'Cafenea la Brașov', i: 'coffee', c: 36000, r: 9000 },
  { k: 'cost', n: 'Revizia mașinii', i: 'car', c: 8000, d: 'Și dacă tot ați venit, ar mai fi ceva la frâne.' },
  { k: 'biz', g: 5, n: 'Căsuțe în copac la Zărnești', i: 'treehouse', c: 38000, r: 9500 },
  { k: 'home', n: 'Bloc nou, ultimele apartamente', i: 'key', d: 'De aici îți poți cumpăra locuința, cu banii jos sau în rate.' },
  { k: 'desk', n: 'Dosar incomplet', i: 'folder', c: 5000, d: 'Mai lipsește o copie. Plătești 5.000 lei cuiva care se pricepe sau stai o tură la coadă.' },
  { k: 'biz', g: 6, n: 'Studio de jocuri la Cluj', i: 'pad', c: 42000, r: 10500 },
  { k: 'loz', n: 'Loz în plic', i: 'ticket', d: 'Tragi un loz și faci ce scrie pe el.' },
  { k: 'shop', n: 'Reduceri de sezon', i: 'sale', d: 'Cumperi la preț întreg, fără transport. Trebuie să ai deja locuință.' },
  { k: 'biz', g: 6, n: 'Rulotă cu mâncare la Cluj', i: 'truck', c: 45000, r: 11000 },
  { k: 'cost', n: 'Invitație la nuntă', i: 'ring', c: 10000, d: 'Vă așteptăm cu drag, împreună cu familia.' },
  { k: 'cost', n: 'Weekend la Sibiu', i: 'tower', c: 4000, d: 'Muzeul din Dumbravă, turnul și o plăcintă.' },
  { k: 'biz', g: 7, n: 'Bistro în centrul Bucureștiului', i: 'bistro', c: 50000, r: 12500 },
  { k: 'biz', g: 7, n: 'Birouri de închiriat la București', i: 'desk', c: 56000, r: 14000 },
  { k: 'home', n: 'Anunț direct de la proprietar', i: 'key', d: 'De aici îți poți cumpăra locuința, cu banii jos sau în rate.' }
];

// m: bani; g: mergi la; f: înainte; a: primești de la fiecare; e: plătești fiecăruia;
// q: pierzi % din cont; o: obiect; s: stai o tură; b: bani pe afacere
const L = [
  { t: 'Ai vândut pe internet tot ce era pe balcon.', m: 4000 },
  { t: 'Prima de Paște a venit la timp.', m: 6000 },
  { t: 'Filmulețul cu pisica ta a prins la public.', m: 7000 },
  { t: 'Bunica ți-a strecurat ceva în buzunar.', m: 2000 },
  { t: 'Ai câștigat concursul de zacuscă al blocului.', m: 3000 },
  { t: 'Primești banii înapoi la impozit.', m: 5000 },
  { t: 'Ai ținut un curs plătit despre cum se scrie un CV.', m: 5000 },
  { t: 'Mărire de salariu, cu efect retroactiv.', m: 10000 },
  { t: 'Ai reciclat atâtea sticle încât s-a strâns o sumă.', m: 1500 },
  { t: 'Panourile solare de pe bloc au produs mai mult decât ați consumat.', m: 4000 },
  { t: 'Ai găsit bani în geaca de iarnă.', m: 500 },
  { t: 'Un client vechi și-a plătit factura.', m: 8000 },
  { t: 'S-a spart o țeavă. La tine, spre vecinul de jos.', m: -6000 },
  { t: 'Amendă de parcare. Pe trotuar, normal.', m: -1000 },
  { t: 'Ți-ai scăpat telefonul în ciorbă.', m: -4000 },
  { t: 'Fond de reparații: se schimbă liftul.', m: -5000 },
  { t: 'Pisica are nevoie de dietă specială.', m: -2000 },
  { t: 'Abonamente pe care uitaseși să le anulezi.', m: -2500 },
  { t: 'Ai comandat mâncare în fiecare seară, o lună întreagă.', m: -3000 },
  { t: 'Botezul nepotului.', m: -5000 },
  { t: 'Ai dat un mesaj fals drept colet. Pierzi 20% din banii din cont. Depozitul e în siguranță.', q: 20 },
  { t: 'Un „consultant” de pe internet ți-a promis câștig garantat. Pierzi 15% din banii din cont.', q: 15 },
  { t: 'E ziua ta. Fiecare jucător îți dă 2.000 lei.', a: 2000 },
  { t: 'Ai organizat grătarul. Fiecare jucător contribuie cu 1.000 lei.', a: 1000 },
  { t: 'Ai pierdut pariul cu vecinii. Dai fiecărui jucător 1.000 lei.', e: 1000 },
  { t: 'Faci cinste. Dai fiecărui jucător 1.500 lei.', e: 1500 },
  { t: 'Ai câștigat la tombolă un laptop.', o: 'lap' },
  { t: 'Părinții îți trimit un espressor. Și un borcan de murături.', o: 'esp' },
  { t: 'Ai câștigat un robot de aspirat.', o: 'rob' },
  { t: 'Nașii îți fac cadou o mașină de spălat.', o: 'was' },
  { t: 'A apărut un anunț bun. Mergi la „Anunț direct de la proprietar”.', g: 39 },
  { t: 'Te sună agentul imobiliar. Mergi la „Târg imobiliar”.', g: 19 },
  { t: 'Au început reducerile. Mergi la „Reduceri de sezon”.', g: 33 },
  { t: 'Ți-ai luat liber. Mergi la „Weekend la Sibiu”.', g: 36 },
  { t: 'Banca are o ofertă bună. Mergi la „Dobânda”.', g: 2 },
  { t: 'A venit salariul mai devreme. Mergi la „Start”.', g: 0 },
  { t: 'Ai prins undă verde. Mergi 3 căsuțe înainte.', f: 3 },
  { t: 'Autostrada e, în sfârșit, gata. Mergi 5 căsuțe înainte.', f: 5 },
  { t: 'Răceală de sezon. Stai o tură.', s: 1 },
  { t: 'Aștepți curierul „între 9 și 18”. Stai o tură.', s: 1 },
  { t: 'Sezon turistic bun. Primești 3.000 lei pentru fiecare afacere a ta.', b: 3000 },
  { t: 'Se schimbă casele de marcat. Plătești 2.000 lei pentru fiecare afacere a ta.', b: -2000 }
];

const lei = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.') + ' lei';
const r100 = n => Math.round(n / 100) * 100;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function newGame(seats, short) {
  return {
    v: 2, max: short ? 12 : 0, turn: 0, phase: 'roll', dice: [3, 4], left: 0, again: 0, ask: null, note: '', win: null, rounds: 0,
    own: {}, deck: shuffle(L.map((_, i) => i)), log: [],
    p: seats.map(s => ({ n: s.n, bot: !!s.bot, tk: s.tk, c: R.start, d: 0, pos: 0, home: false, loan: 0, it: [], skip: 0, out: false, st: { rp: 0, rg: 0, lz: 0 } }))
  };
}
const cur = G => G.p[G.turn];
const say = (G, s, d) => { G.log.unshift(d && d.length ? s + '\t' + d.join(',') : s); G.log.length = Math.min(G.log.length, 40); G.note = s; };
const alive = G => G.p.filter(p => !p.out);
const spend = p => p.c + Math.floor(p.d * (100 - R.fee) / 100);
const owned = (G, i) => Object.keys(G.own).filter(t => G.own[t] === i).map(Number);
const pairOf = t => T.findIndex((x, i) => x.k === 'biz' && x.g === T[t].g && i !== t);
const hasPair = (G, t) => G.own[t] !== undefined && G.own[pairOf(t)] === G.own[t];
const rent = (G, t) => T[t].r * (hasPair(G, t) ? 2 : 1);
const itemPrice = (it, online) => online ? r100(it.c * (100 + R.online) / 100) : it.c;
const ready = p => p.home && p.it.length === ITEMS.length && p.c + p.d >= R.reserve;

function withdraw(p, net) { // scoate din depozit suma netă cerută; taxa este de 5%
  const gross = Math.min(p.d, Math.ceil(net * 100 / (100 - R.fee) / 100) * 100);
  const got = Math.floor(gross * (100 - R.fee) / 100);
  p.d -= gross; p.c += got; return got;
}
function pay(G, i, amt, to) {
  const p = G.p[i];
  if (p.c < amt && p.d > 0) { withdraw(p, amt - p.c); G.log.unshift(`${p.n} scoate bani din depozit ca să plătească.`); }
  while (p.c < amt) {
    const b = owned(G, i).sort((a, z) => T[a].c - T[z].c)[0];
    if (b === undefined) break;
    delete G.own[b]; p.c += T[b].c / 2;
    G.log.unshift(`${p.n} vinde băncii „${T[b].n}” la jumătate de preț.`);
  }
  const paid = Math.min(p.c, amt);
  p.c -= paid;
  if (to !== undefined) G.p[to].c += paid;
  if (paid < amt) {
    p.out = true; p.home = false; p.loan = 0; p.it = []; p.d = 0;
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
  let s = `${p.n} ia salariul: ${lei(sum)}.`;
  const x = interest(G, p); if (x) s += ` Dobândă: ${lei(x)}.`;
  if (p.loan > 0) { const q = Math.min(R.rate, p.loan); p.loan -= q; pay(G, G.turn, q); s += ` Rata: ${lei(q)}.`; d.push(-q); }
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
    else if (o === i) say(G, `${p.n} trece pe la propria afacere: „${t.n}”.`);
    else { const x = rent(G, p.pos); p.st.rp += x; G.p[o].st.rg += x; if (pay(G, i, x, o)) say(G, `${p.n} îi plătește lui ${G.p[o].n} ${lei(x)} la „${t.n}”.`); }
  } else if (t.k === 'cost') { if (pay(G, i, t.c)) say(G, `${p.n} plătește ${lei(t.c)}: ${t.n}.`); }
  else if (t.k === 'gain') { p.c += t.c; say(G, `${p.n} primește ${lei(t.c)}: ${t.n}.`); }
  else if (t.k === 'tax') { const x = r100(p.c / 10); pay(G, i, x); say(G, `${p.n} plătește ${lei(x)} la declarația unică.`); }
  else if (t.k === 'bank') { const x = interest(G, p); say(G, x ? `${p.n} primește dobândă ${lei(x)}.` : `${p.n} nu are bani în depozit, deci nu primește dobândă.`); }
  else if (t.k === 'train') { p.skip = 1; G.again = 0; say(G, `${p.n} e în trenul oprit în câmp și stă o tură.`); }
  else if (t.k === 'desk') { G.ask = { k: 'desk' }; G.phase = 'ask'; }
  else if (t.k === 'loz') {
    if (!G.deck.length) G.deck = shuffle(L.map((_, j) => j));
    G.ask = { k: 'loz', i: G.deck.pop() }; G.phase = 'ask';
  } else if (t.k === 'home') {
    if (p.home) say(G, `${p.n} se uită la prețuri și se bucură că are deja casă.`);
    else if (spend(p) < R.down) say(G, `${p.n} nu are încă avansul de ${lei(R.down)}.`);
    else { G.ask = { k: 'home' }; G.phase = 'ask'; }
  } else if (t.k === 'shop') {
    if (!p.home) say(G, `${p.n} se uită la vitrine. Întâi îi trebuie o locuință.`);
    else if (p.it.length === ITEMS.length) say(G, `${p.n} are deja tot ce îi trebuie în casă.`);
    else { G.ask = { k: 'shop' }; G.phase = 'ask'; }
  }
}
function buyItem(G, id, online) {
  const p = cur(G), it = ITEMS.find(x => x.id === id); if (!it) return false; const c = itemPrice(it, online);
  if (!p.home || p.it.includes(id) || spend(p) < c) return false;
  if (online ? !free(G) : !(G.ask && G.ask.k === 'shop')) return false;
  pay(G, G.turn, c); p.it.push(id);
  say(G, `${p.n} cumpără ${online ? 'online' : 'din magazin'}: ${it.n}, ${lei(c)}.`);
  return true;
}
const free = G => (G.phase === 'roll' || G.phase === 'end') && !cur(G).out;

function agent(G) { // cumpără în rate de oriunde, contra comision
  const p = cur(G);
  if (!free(G) || p.home || spend(p) < R.down + R.agent) return false;
  pay(G, G.turn, R.down + R.agent); p.home = true; p.loan = R.rate * R.rates;
  say(G, `${p.n} plătește agentul și avansul și primește cheile!`);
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
    if (v === 'buy' && spend(p) >= t.c) { pay(G, i, t.c); G.own[p.pos] = i; say(G, `${p.n} cumpără „${t.n}” cu ${lei(t.c)}.`); }
    else say(G, `${p.n} nu cumpără „${t.n}”.`);
  } else if (a.k === 'desk') {
    if (v === 'pay' && spend(p) >= T[30].c) { pay(G, i, T[30].c); say(G, `${p.n} plătește ${lei(T[30].c)} și scapă de coadă.`); }
    else { p.skip = 1; G.again = 0; say(G, `${p.n} stă o tură la coadă.`); }
  } else if (a.k === 'home') {
    if (v === 'cash' && spend(p) >= R.home) { pay(G, i, R.home); p.home = true; say(G, `${p.n} își cumpără locuința cu banii jos!`); }
    else if (v === 'credit') { pay(G, i, R.down); p.home = true; p.loan = R.rate * R.rates; say(G, `${p.n} plătește avansul și primește cheile!`); }
    else say(G, `${p.n} mai așteaptă cu locuința.`);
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
// Punctele din partida scurtă: locuința 5, fiecare obiect 1, fiecare pereche de afaceri 2
const score = (G, i) => (G.p[i].home ? 5 : 0) + G.p[i].it.length + owned(G, i).filter(t => hasPair(G, t)).length;
function finish(G) {
  const r = G.p.map((p, i) => ({ p, i, s: score(G, i) })).filter(x => !x.p.out).sort((a, b) => b.s - a.s || b.p.c + b.p.d - a.p.c - a.p.d)[0];
  G.win = r.i; G.phase = 'over'; G.ask = null;
  say(G, `S-au terminat cele ${G.max} runde. ${r.p.n} câștigă cu ${r.s} puncte!`);
}
function deposit(G, amt) { const p = cur(G); amt = Math.min(amt, p.c); if (!free(G) || amt <= 0) return; p.c -= amt; p.d += amt; say(G, `${p.n} pune ${lei(amt)} în depozit.`); }
function takeOut(G, amt) { const p = cur(G); amt = Math.min(amt, p.d); if (!free(G) || amt <= 0) return; const got = Math.floor(amt * (100 - R.fee) / 100); p.d -= amt; p.c += got; say(G, `${p.n} scoate ${lei(amt)} din depozit și primește ${lei(got)}.`); }
function sell(G, t, amt) {
  const o = G.own[t], p = cur(G);
  if (o === undefined || spend(p) < amt) return;
  pay(G, G.turn, amt, o); G.own[t] = G.turn;
  say(G, `${G.p[o].n} îi vinde lui ${p.n} „${T[t].n}” cu ${lei(amt)}.`);
}
function offer(G, t, amt) {
  const p = cur(G), o = G.own[t];
  if (!free(G) || o === undefined || o === G.turn || !(amt > 0) || spend(p) < amt) return false;
  if (G.p[o].bot) {
    if (amt >= T[t].c * (hasPair(G, t) ? 3 : 1.6)) sell(G, t, amt);
    else say(G, `${G.p[o].n} refuză ${lei(amt)} pentru „${T[t].n}”. Vrea mai mult.`);
  } else { G.ask = { k: 'offer', t, amt, back: G.phase }; G.phase = 'ask'; }
  return true;
}
function endTurn(G) {
  if (G.phase !== 'end') return;
  const p = cur(G);
  if (!p.out && ready(p)) { G.win = G.turn; G.phase = 'over'; say(G, `${p.n} câștigă!`); return; }
  G.phase = 'roll'; G.note = '';
  if (G.again && !p.out) return;
  G.again = 0;
  for (;;) {
    G.turn = (G.turn + 1) % G.p.length;
    if (G.turn === 0) { G.rounds++; if (G.max && G.rounds >= G.max) return finish(G); }
    const q = cur(G);
    if (q.out) continue;
    if (q.skip) { q.skip = 0; G.log.unshift(`${q.n} stă o tură.`); continue; }
    break;
  }
}
// O singură decizie a calculatorului
function bot(G) {
  const p = cur(G), a = G.ask, done = p.it.length === ITEMS.length;
  if (G.phase === 'ask') {
    if (a.k === 'biz') return choose(G, p.c - T[p.pos].c >= (p.home ? 30000 : 20000) && !(p.home && done) ? 'buy' : 'no');
    if (a.k === 'desk') return choose(G, p.c > 25000 ? 'pay' : 'wait');
    if (a.k === 'home') return choose(G, spend(p) >= R.home + 40000 ? 'cash' : 'credit');
    if (a.k === 'shop') { const it = ITEMS.find(x => !p.it.includes(x.id) && spend(p) - x.c >= 12000); if (!it || !buyItem(G, it.id)) choose(G, 'done'); return; }
    return choose(G, 'ok');
  }
  if (G.phase === 'end' && !p.home && spend(p) >= R.down + R.agent + 10000 && agent(G)) return;
  if (G.phase === 'end' && p.home && !done) {
    const it = ITEMS.find(x => !p.it.includes(x.id) && spend(p) - itemPrice(x, 1) >= 30000);
    if (it && buyItem(G, it.id, true)) return;
  }
  if (G.phase === 'end' && done && p.c >= 40000) return deposit(G, r100(p.c - 20000));
  if (G.phase === 'end') return endTurn(G);
  if (G.phase === 'roll') return roll(G);
}
if (typeof module !== 'undefined') module.exports = { R, ITEMS, T, L, newGame, bot, step, cur, alive, spend, score, roll, endTurn, agent, deposit, takeOut, offer, choose, buyItem };
