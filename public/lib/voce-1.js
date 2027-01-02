// Voce în direct între jucătorii din aceeași cameră. Sunetul merge direct de la browser la browser (WebRTC);
// serverul doar duce semnalele de legătură. Când vorbește cineva, muzica de fundal se dă singură mai încet.
(() => {
  const KEY = 'exit-voce', PRAG = .028, TINE = 800;
  let net = null, on = false, porneste = false, mic = null, mut = false, AC = null, ceas = 0, refuzat = false;
  let ice = [{ urls: 'stun:stun.l.google.com:19302' }];
  const P = new Map(), eu = { an: null, t: 0 }, B = new Set(); let blocat = false; // B: cui i-a oprit gazda microfonul (îl știe gazda); blocat: gazda mi l-a oprit mie
  const KB = 'exit-voce-bl', gazda = () => !!net && net.gz != null && net.gz === net.tk; // P: culoarea pionului -> legătura cu acel jucător
  try { fetch('api/ping').then(r => r.json()).then(j => { if (j && j.ice) ice = ice.concat(j.ice) }).catch(() => { }) } catch { }

  const send = (to, d) => net && fetch('api/rtc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: net.room, token: net.token, to, d }) }).catch(() => { });
  const tap = s => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const an = AC.createAnalyser(); an.fftSize = 512; AC.createMediaStreamSource(s).connect(an); an.buf = new Uint8Array(an.fftSize); return an } catch { return null } };
  const nivel = an => { if (!an) return 0; an.getByteTimeDomainData(an.buf); let s = 0; for (let i = 0; i < an.buf.length; i++) { const v = (an.buf[i] - 128) / 128; s += v * v } return Math.sqrt(s / an.buf.length) };

  function lasa(tk) { const o = P.get(tk); if (!o) return; P.delete(tk); try { o.pc.onconnectionstatechange = null; o.pc.close() } catch { } if (o.au) { o.au.srcObject = null } }
  const viu = () => on && !mut;
  const pista = () => (mic && mic.getAudioTracks()[0]) || null;
  const canal = o => { const t = o.pc.getTransceivers()[0]; if (!t) return; if (t.direction !== 'sendrecv') t.direction = 'sendrecv'; o.tr = t.sender; return t.sender.replaceTrack(pista()).catch(() => { }) };
  function leaga(tk, id, m) {
    lasa(tk);
    const pc = new RTCPeerConnection({ iceServers: ice }), o = { pc, id, t: 0, q: [], gata: false, an: null, au: null, tr: null, m: m !== 0 }; P.set(tk, o);
    pc.onicecandidate = e => e.candidate && send(tk, { c: e.candidate, id });
    pc.ontrack = e => { const s = e.streams[0] || new MediaStream([e.track]); o.au = o.au || new Audio(); o.au.autoplay = true; o.au.srcObject = s; o.au.onplaying = () => { if (P.get(tk) === o) o.an = tap(s) }; canta(o); o.an = tap(s); ui() };
    pc.onconnectionstatechange = () => {
      if (P.get(tk) !== o) return;
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { lasa(tk); setTimeout(() => net && !P.has(tk) && salut(tk), 2500) }
      ui();
    };
    merge(); return o;
  }
  // browserul lasă sunetul să pornească abia după prima atingere a paginii: până atunci se încearcă din nou la fiecare
  const canta = o => { if (o.au && o.au.paused) { const p = o.au.play(); p && p.catch(() => { }) } };
  ['pointerup', 'keydown'].forEach(ev => addEventListener(ev, () => { if (!P.size) return; if (AC && AC.state === 'suspended') AC.resume().then(() => P.forEach(o => { if (o.au) o.an = tap(o.au.srcObject) })).catch(() => { }); P.forEach(canta) }, true));
  const salut = to => send(to, { hi: 1, m: viu() ? 1 : 0 });
  const merge = () => { if (!ceas) ceas = setInterval(tic, 60) };
  const dupa = async o => { o.gata = true; for (const c of o.q.splice(0)) try { await o.pc.addIceCandidate(c) } catch { } };
  async function ofera(tk, m) { const id = Math.random().toString(36).slice(2), o = leaga(tk, id, m); try { o.pc.addTransceiver('audio', { direction: 'sendrecv' }); await canal(o); await o.pc.setLocalDescription(await o.pc.createOffer()); send(tk, { o: o.pc.localDescription, id, m: viu() ? 1 : 0 }) } catch { lasa(tk) } }

  // Legătura se face când măcar unul dintre cei doi are microfonul pornit; celălalt doar ascultă
  async function sig(m) {
    const tk = m.from, d = m.d || {};
    if (!net || tk === net.tk || !window.RTCPeerConnection) return;
    if (d.bye) { lasa(tk); ui(); return }
    // gazda oprește sau redă microfonul cuiva: ascultăm doar dacă semnalul vine chiar de la gazdă (serverul pune expeditorul)
    if (d.gm !== undefined) { if (tk === net.gz && !gazda()) bloc(!!d.gm); return }
    if (d.bl !== undefined) { if (gazda()) { if (d.bl) B.add(tk); else B.delete(tk); ui() } return }
    if (d.hi && blocat && tk === net.gz) send(tk, { bl: 1 });
    try {
      if (d.hi) { if (d.m === 0 && !viu()) return; if (net.tk < tk) ofera(tk, d.m); else salut(tk); return } // oferta o face mereu cel cu numărul mai mic: fără oferte încrucișate
      if (d.o) { const o = leaga(tk, d.id, d.m); await o.pc.setRemoteDescription(d.o); await dupa(o); await canal(o); await o.pc.setLocalDescription(await o.pc.createAnswer()); send(tk, { a: o.pc.localDescription, id: d.id, m: viu() ? 1 : 0 }); return }
      const o = P.get(tk); if (!o) return;
      if (d.st !== undefined) { o.m = !!d.st; ui(); return }
      if (o.id !== d.id) return;
      if (d.a) { o.m = d.m !== 0; await o.pc.setRemoteDescription(d.a); await dupa(o); ui() }
      else if (d.c) { if (o.gata) await o.pc.addIceCandidate(d.c); else o.q.push(d.c) }
    } catch { }
  }
  function bloc(b) {
    blocat = b; try { if (b) sessionStorage.setItem(KB, net.room); else sessionStorage.removeItem(KB) } catch { }
    if (b && on) { clearTimeout(tMut); if (!mut) { mut = true; mic.getAudioTracks().forEach(t => t.enabled = false); eu.t = 0; anunta() } tMut = setTimeout(() => { if (on && mut) opr() }, 20000) }
    send(net.gz, { bl: b ? 1 : 0 }); ui();
  }
  // microfonul se pune sau se scoate din legăturile făcute, fără să se întrerupă ce se aude de la ceilalți
  function anunta() { P.forEach((o, tk) => { if (o.tr) o.tr.replaceTrack(pista()).catch(() => { }); send(tk, { st: viu() ? 1 : 0 }) }) }

  function striga() { anunta(); net.players.forEach(p => { if (!p.bot && p.tk !== net.tk && !P.has(p.tk)) salut(p.tk) }); merge() }
  // o apăsare pe microfon: prima îl pornește, următoarele îl pun și îl scot de pe mut; după 20 de secunde pe mut, aparatul eliberează microfonul de tot
  let tMut = 0;
  function apasa() {
    if (!net || porneste) return; if (blocat) { ui(); return } clearTimeout(tMut); if (!on) return porn();
    mut = !mut; mic.getAudioTracks().forEach(t => t.enabled = !mut); eu.t = 0; try { localStorage.setItem(KEY, mut ? '0' : '1') } catch { }
    if (mut) { anunta(); tMut = setTimeout(() => { if (on && mut) opr() }, 20000) } else striga(); ui();
  }

  async function porn() {
    if (on || porneste || !net || blocat) return; porneste = true; refuzat = false; ui();
    /* pe iPhone sunetul jocului stă pe „doar redare”, iar așa telefonul refuză microfonul: îl trecem aici, pe față, pe „redare și înregistrare” */
    const ses = navigator.audioSession, ses0 = ses && ses.type; try { if (ses) { ses.type = 'play-and-record'; await new Promise(r => setTimeout(r, 120)) } } catch { }
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) }
    catch (e) { try { window.EXIT_JURNAL && EXIT_JURNAL('voce: pagina ' + (e && e.name) + ' · ' + (e && e.message) +  + ' · sesiune ' + (ses ? ses0 + '>' + ses.type : 'lipsă') + ' · v3') } catch { } porneste = false; refuzat = true; try { localStorage.setItem(KEY, '0') } catch { } ui(); return }
    porneste = false; if (!net) { s.getTracks().forEach(t => t.stop()); return }
    mic = s; on = true; mut = false; eu.an = tap(mic); try { localStorage.setItem(KEY, '1') } catch { }
    striga(); ui();
  }
  // tine = ieșirea din cameră: se închid și legăturile; altfel se oprește doar microfonul, iar pe ceilalți îi auzi mai departe
  function opr(tine) {
    clearTimeout(tMut); if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; eu.an = null; on = false; mut = false;
    if (tine) { if (P.size) send(-1, { bye: 1 }); [...P.keys()].forEach(lasa); clearInterval(ceas); ceas = 0; muzica(false, true) }
    else { anunta(); try { localStorage.setItem(KEY, '0') } catch { } }
    ui();
  }

  // Muzica: scade la o cincime cât se aude o voce și revine lin după ce se face liniște
  function muzica(vorbeste, pe_loc) {
    const L = window.EXIT_MUZ ? window.EXIT_MUZ() : [];
    L.forEach(a => { if (a._b == null || Math.abs(a.volume - a._s) > .001) a._b = a.volume; /* volumul schimbat din setări devine noua bază, altfel apelul l-ar aduce la loc */ const t = vorbeste ? a._b * .2 : a._b; a.volume = pe_loc ? t : Math.max(0, Math.min(1, a.volume + (t - a.volume) * (vorbeste ? .3 : .06))); a._s = a.volume });
  }
  let semn = '';
  function tic() {
    const now = performance.now(); let cineva = false, s = '';
    if (!mut && nivel(eu.an) > PRAG) eu.t = now;
    if (!mut && now - eu.t < TINE) { cineva = true; s += 'eu,' }
    P.forEach((o, tk) => { if (nivel(o.an) > PRAG) o.t = now; if (now - o.t < TINE) { cineva = true; s += tk + ',' } });
    muzica(cineva); if (!on && !P.size && !cineva) { muzica(false, true); clearInterval(ceas); ceas = 0 }
    if (s !== semn) { semn = s; ui() }
  }

  // Interfața: câte un microfon lângă fiecare jucător (elementele .mc din pagină) și un buton în bara de sus; pagina veche, fără .mc, are pastile
  const svg = (d, t = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><rect x='9' y='2.5' width='6' height='11.5' rx='3' fill='#000'/><path d='M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7'/>${d}</svg>`)}")`;
  const css = document.createElement('style');
  css.textContent = `:root{--mic:${svg('')};--micx:${svg("<path d='M3.5 3.5l17 17' stroke-width='2.6'/>")}}
.mc{position:relative;flex:none;display:inline-grid;place-items:center;width:24px;height:24px;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:50%!important;background:none!important;box-shadow:none!important;color:inherit;font-size:0!important;transition:background .15s,color .15s}
.mc:after{content:"";width:15px;height:15px;background:currentColor;-webkit-mask:var(--micx) center/contain no-repeat;mask:var(--micx) center/contain no-repeat;opacity:.38;transition:opacity .15s}
button.mc{cursor:pointer;background:rgba(128,128,128,.28)!important}button.mc:before{content:"";position:absolute;inset:-8px}button.mc:after{opacity:.85}button.mc:hover{background:rgba(128,128,128,.45)!important}button.mc:focus-visible{outline:2px solid #c9a961;outline-offset:2px}
@keyframes mcv{50%{box-shadow:0 0 0 5px rgba(47,208,122,.16)}}
#vcb{display:inline-flex;align-items:center;gap:7px}#vcb[hidden]{display:none!important}#vcb:before{content:"";width:16px;height:16px;flex:none;background:currentColor;-webkit-mask:var(--micx) center/contain no-repeat;mask:var(--micx) center/contain no-repeat}#vcb[aria-pressed=true]:before{-webkit-mask-image:var(--mic);mask-image:var(--mic)}
#vcb[aria-pressed=true]{background:#111!important;color:#fff!important}html.noapte #vcb[aria-pressed=true]{background:#c9a961!important;color:#15120f!important}
@media(max-width:700px){#bn li{position:relative}#bw #bn .mc{grid-column:auto;grid-row:auto}#vcb{gap:0;font-size:0!important;width:42px;padding:0!important;justify-content:center}#vcb:before{width:18px;height:18px}#bn .mc{position:absolute;left:15px;bottom:2px;width:15px;height:15px;background:var(--mb,#26222a)!important;color:#fff!important;pointer-events:none;visibility:hidden}#bn .mc:after{width:10px;height:10px;opacity:1}}
#vox{position:fixed;left:12px;top:76px;z-index:40;display:grid;gap:6px;justify-items:start;pointer-events:none}#vox b{font:700 13px/1 Archivo,system-ui,sans-serif;padding:8px 12px;border-radius:99px;background:#fff;color:#111;border:2px solid #111}#vox b.v{background:#1f9d5b;color:#fff}`;
  document.head.appendChild(css); const semne = document.createElement('style'); document.head.appendChild(semne);
  const box = document.createElement('div'); box.id = 'vox'; box.setAttribute('aria-live', 'off'); document.body.appendChild(box);
  const btn = document.createElement('button'); btn.id = 'vcb'; btn.type = 'button'; btn.hidden = true;
  const hd = document.querySelector('header'), inainte = document.querySelector('#howb'); if (hd) hd.insertBefore(btn, inainte && inainte.parentNode === hd ? inainte : null);
  btn.onclick = apasa;
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('button.mc'); if (b) { e.stopPropagation(); e.preventDefault(); apasa() } }, true);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function ui() {
    btn.hidden = !net || !navigator.mediaDevices || !window.RTCPeerConnection;
    const txt = blocat ? 'Microfon oprit de gazdă' : porneste ? 'Se pornește…' : viu() ? 'Microfon pornit' : refuzat ? 'Microfon refuzat' : 'Microfon oprit'; if (btn.textContent !== txt) btn.textContent = txt;
    btn.setAttribute('aria-pressed', viu()); btn.title = blocat ? 'Gazda ți-a oprit microfonul. Pe ceilalți îi auzi mai departe.' : refuzat ? 'Browserul nu a dat voie la microfon. Dă-i voie din bara de adresă și apasă din nou.' : viu() ? 'Ceilalți te aud. Apasă ca să te pui pe mut; pe ei îi auzi mai departe' : 'Pe ceilalți îi auzi și așa. Apasă ca să te audă și ei'; btn.setAttribute('aria-label', txt);
    if (!net) { box.innerHTML = ''; semne.textContent = ''; return }
    const now = performance.now(), noapte = document.documentElement.classList.contains('noapte'), L = net.players.filter(p => !p.bot).map(p => { const eul = p.tk === net.tk, o = P.get(p.tk), m = eul ? viu() : !!(o && o.m); return { p, m, v: m && now - (eul ? eu.t : o.t) < TINE } });
    const st = L.map(({ p, m, v }) => { const q = `.mc[data-mc="${p.tk}"]`; return !m ? '' : `${q}{visibility:visible!important}${q}:after{-webkit-mask-image:var(--mic);mask-image:var(--mic);opacity:1}` + (v ? `${q}${q}{--mb:#12a052;background:#2fd07a!important;color:#06240f!important;box-shadow:0 0 0 2px rgba(47,208,122,.35)!important;animation:mcv .9s infinite}` : `button${q}{background:${noapte ? '#c9a961' : '#111'}!important;color:${noapte ? '#15120f' : '#fff'}!important}`) }).join('') + '@media(prefers-reduced-motion:reduce){.mc{animation:none!important}}' + `/*bl:${[...B].join(',')};eu:${blocat ? 1 : 0};gz:${gazda() ? 1 : 0}*/`;
    if (semne.textContent !== st) semne.textContent = st;
    document.querySelectorAll('button.mc').forEach(b => { b.title = btn.title; b.setAttribute('aria-label', txt); b.setAttribute('aria-pressed', viu()) });
    box.innerHTML = document.querySelector('#bn') ? '' : L.filter(x => x.m).map(x => `<b class="${x.v ? 'v' : ''}">${esc(x.p.n)}</b>`).join('');
  }

  window.VOCE = {
    sig,
    net(n) {
      if (!n) { if (net) opr(true); net = null; ui(); return }
      const alta = !net || net.room !== n.room; if (alta && net) opr(true);
      net = n; if (alta) { B.clear(); blocat = false; try { blocat = sessionStorage.getItem(KB) === n.room } catch { } } if (gazda()) { if (blocat) bloc(false) } else B.clear();
      [...B].forEach(tk => { if (!n.players.some(p => p.tk === tk && !p.bot)) B.delete(tk) }); if (P.size) [...P.keys()].forEach(tk => { if (!n.players.some(p => p.tk === tk && !p.bot)) lasa(tk) });
      if (alta) { let v = '0'; try { v = localStorage.getItem(KEY) } catch { } salut(-1); if (v === '1') porn() } // ține minte că aveai vocea pornită
      ui(); setTimeout(ui, 80); // după ce pagina a desenat lista
    },
    /* gazda: oprește microfonul jucătorului cu piesa tk sau i-l dă înapoi */
    gazda(tk) { if (!gazda() || tk === net.tk) return; const b = !B.has(tk); if (b) B.add(tk); else B.delete(tk); send(tk, { gm: b ? 1 : 0 }); ui() },
    stare: () => ({ on, mut, viu: viu(), blocat, blocati: [...B], gazda: gazda(), legaturi: [...P].map(([tk, o]) => ({ tk, mic: o.m, reda: !!(o.au && !o.au.paused), stare: o.pc.connectionState, nivel: +nivel(o.an).toFixed(3), pc: o.pc })), muzica: (window.EXIT_MUZ ? window.EXIT_MUZ() : []).map(a => +a.volume.toFixed(3)) })
  };
  addEventListener('pagehide', () => { if (net && P.size) try { navigator.sendBeacon('api/rtc', new Blob([JSON.stringify({ room: net.room, token: net.token, to: -1, d: { bye: 1 } })], { type: 'application/json' })) } catch { } });
})();
