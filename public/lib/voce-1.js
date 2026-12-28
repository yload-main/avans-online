// Voce în direct între jucătorii din aceeași cameră. Sunetul merge direct de la browser la browser (WebRTC);
// serverul doar duce semnalele de legătură. Când vorbește cineva, muzica de fundal se dă singură mai încet.
(() => {
  const KEY = 'exit-voce', PRAG = .028, TINE = 800;
  let net = null, on = false, porneste = false, mic = null, mut = false, AC = null, ceas = 0, refuzat = false;
  let ice = [{ urls: 'stun:stun.l.google.com:19302' }];
  const P = new Map(), eu = { an: null, t: 0 }; // P: culoarea pionului -> legătura cu acel jucător
  try { fetch('api/ping').then(r => r.json()).then(j => { if (j && j.ice) ice = ice.concat(j.ice) }).catch(() => { }) } catch { }

  const send = (to, d) => net && fetch('api/rtc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: net.room, token: net.token, to, d }) }).catch(() => { });
  const tap = s => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const an = AC.createAnalyser(); an.fftSize = 512; AC.createMediaStreamSource(s).connect(an); an.buf = new Uint8Array(an.fftSize); return an } catch { return null } };
  const nivel = an => { if (!an) return 0; an.getByteTimeDomainData(an.buf); let s = 0; for (let i = 0; i < an.buf.length; i++) { const v = (an.buf[i] - 128) / 128; s += v * v } return Math.sqrt(s / an.buf.length) };

  function lasa(tk) { const o = P.get(tk); if (!o) return; P.delete(tk); try { o.pc.onconnectionstatechange = null; o.pc.close() } catch { } if (o.au) { o.au.srcObject = null } }
  function leaga(tk, id) {
    lasa(tk);
    const pc = new RTCPeerConnection({ iceServers: ice }), o = { pc, id, t: 0, q: [], gata: false, an: null, au: null }; P.set(tk, o);
    mic.getTracks().forEach(t => pc.addTrack(t, mic));
    pc.onicecandidate = e => e.candidate && send(tk, { c: e.candidate, id });
    pc.ontrack = e => { const s = e.streams[0] || new MediaStream([e.track]); o.au = o.au || new Audio(); o.au.autoplay = true; o.au.srcObject = s; const p = o.au.play(); p && p.catch(() => { }); o.an = tap(s); ui() };
    pc.onconnectionstatechange = () => {
      if (P.get(tk) !== o) return;
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { lasa(tk); if (on) setTimeout(() => on && !P.has(tk) && send(tk, { hi: 1 }), 2500) }
      ui();
    };
    return o;
  }
  const dupa = async o => { o.gata = true; for (const c of o.q.splice(0)) try { await o.pc.addIceCandidate(c) } catch { } };
  async function ofera(tk) { const id = Math.random().toString(36).slice(2), o = leaga(tk, id); try { await o.pc.setLocalDescription(await o.pc.createOffer()); send(tk, { o: o.pc.localDescription, id }) } catch { lasa(tk) } }

  async function sig(m) {
    const tk = m.from, d = m.d || {};
    if (!net || tk === net.tk) return;
    if (d.bye) { lasa(tk); ui(); return }
    if (!on) { if (d.hi || d.o) ui(); return }
    try {
      if (d.hi) { if (net.tk < tk) ofera(tk); else send(tk, { hi: 1 }); return } // oferta o face mereu cel cu numărul mai mic: fără oferte încrucișate
      if (d.o) { const o = leaga(tk, d.id); await o.pc.setRemoteDescription(d.o); await dupa(o); await o.pc.setLocalDescription(await o.pc.createAnswer()); send(tk, { a: o.pc.localDescription, id: d.id }); return }
      const o = P.get(tk); if (!o || o.id !== d.id) return;
      if (d.a) { await o.pc.setRemoteDescription(d.a); await dupa(o) }
      else if (d.c) { if (o.gata) await o.pc.addIceCandidate(d.c); else o.q.push(d.c) }
    } catch { }
  }

  async function porn() {
    if (on || porneste || !net) return; porneste = true; refuzat = false; ui();
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) }
    catch { porneste = false; refuzat = true; try { localStorage.setItem(KEY, '0') } catch { } ui(); return }
    porneste = false; if (!net) { mic.getTracks().forEach(t => t.stop()); mic = null; return }
    on = true; mut = false; eu.an = tap(mic); try { localStorage.setItem(KEY, '1') } catch { }
    send(-1, { hi: 1 }); clearInterval(ceas); ceas = setInterval(tic, 60); ui();
  }
  function opr(tine) {
    if (on) send(-1, { bye: 1 });
    [...P.keys()].forEach(lasa); if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; eu.an = null; on = false;
    if (!tine) try { localStorage.setItem(KEY, '0') } catch { }
    clearInterval(ceas); muzica(false, true); ui();
  }

  // Muzica: scade la o cincime cât se aude o voce și revine lin după ce se face liniște
  function muzica(vorbeste, pe_loc) {
    const L = window.EXIT_MUZ ? window.EXIT_MUZ() : [];
    L.forEach(a => { if (a._b == null) a._b = a.volume; const t = vorbeste ? a._b * .2 : a._b; a.volume = pe_loc ? t : Math.max(0, Math.min(1, a.volume + (t - a.volume) * (vorbeste ? .3 : .06))) });
  }
  let semn = '';
  function tic() {
    const now = performance.now(); let cineva = false, s = '';
    if (!mut && nivel(eu.an) > PRAG) eu.t = now;
    if (!mut && now - eu.t < TINE) { cineva = true; s += 'eu,' }
    P.forEach((o, tk) => { if (nivel(o.an) > PRAG) o.t = now; if (now - o.t < TINE) { cineva = true; s += tk + ',' } });
    muzica(cineva);
    if (s !== semn) { semn = s; ui() }
  }

  // Interfața: un buton în bara de sus și câte o pastilă pentru fiecare jucător aflat în convorbire
  const css = document.createElement('style');
  css.textContent = `#vox{position:fixed;left:12px;top:76px;z-index:40;display:grid;gap:6px;justify-items:start;pointer-events:none}
#vox b{pointer-events:auto;display:flex;align-items:center;gap:8px;font:700 13px/1 Archivo,system-ui,sans-serif;padding:8px 12px 8px 10px;border-radius:99px;background:#fff;color:#111;border:2px solid #111;transition:box-shadow .15s,transform .15s}
#vox b i{width:9px;height:9px;border-radius:50%;background:#9a9a9a;flex:none;transition:background .15s,box-shadow .15s}
#vox b.v{transform:translateX(3px)}#vox b.v i{background:#19a557;box-shadow:0 0 0 4px #19a55733}
#vox b.m{opacity:.6}#vox b.m i{background:#d33}#vox b.eu{cursor:pointer}#vox b.c i{background:#d9a400}
html.noapte #vox b{background:rgba(255,255,255,.09);color:#f4efe7;border:0;backdrop-filter:blur(30px) saturate(1.8);-webkit-backdrop-filter:blur(30px) saturate(1.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 24px rgba(0,0,0,.35)}
html.noapte #vox b.v{box-shadow:inset 0 0 0 1.5px #d9b76a,0 0 22px #d9b76a55,0 8px 24px rgba(0,0,0,.35)}html.noapte #vox b.v i{background:#d9b76a;box-shadow:0 0 0 4px #d9b76a33}
@media(max-width:700px){#vox{top:auto;bottom:120px}}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'vox'; box.setAttribute('aria-live', 'off'); document.body.appendChild(box);
  const btn = document.createElement('button'); btn.id = 'vcb'; btn.type = 'button'; btn.hidden = true;
  const hd = document.querySelector('header'), inainte = document.querySelector('#howb'); if (hd) hd.insertBefore(btn, inainte && inainte.parentNode === hd ? inainte : null);
  btn.onclick = () => on ? opr() : porn();
  box.onclick = e => { const b = e.target.closest('b.eu'); if (!b || !on) return; mut = !mut; mic.getAudioTracks().forEach(t => t.enabled = !mut); ui() };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function ui() {
    btn.hidden = !net || !navigator.mediaDevices || !window.RTCPeerConnection;
    btn.textContent = porneste ? 'Se pornește…' : on ? 'Microfon pornit' : refuzat ? 'Microfon refuzat' : 'Microfon oprit';
    btn.setAttribute('aria-pressed', on); btn.title = refuzat ? 'Browserul nu a dat voie la microfon. Dă-i voie din bara de adresă și apasă din nou.' : 'Vorbește cu ceilalți jucători din cameră';
    if (!net || !on) { box.innerHTML = ''; return }
    const now = performance.now(), nume = tk => { const p = net.players.find(q => q.tk === tk); return p ? p.n : 'Jucător' };
    let h = `<b class="eu${mut ? ' m' : now - eu.t < TINE ? ' v' : ''}" title="Apasă ca să îți ${mut ? 'pornești' : 'oprești'} microfonul"><i></i>${esc(nume(net.tk))}${mut ? ' · microfon oprit' : ' (tu)'}</b>`;
    P.forEach((o, tk) => { const st = o.pc.connectionState, leg = st === 'connected'; h += `<b class="${leg ? (now - o.t < TINE ? 'v' : '') : 'c'}"><i></i>${esc(nume(tk))}${leg ? '' : ' · se leagă'}</b>` });
    box.innerHTML = h; if (hd && innerWidth > 700) box.style.top = Math.round(hd.getBoundingClientRect().bottom + 10) + 'px'; else box.style.top = '';
  }

  window.VOCE = {
    sig,
    net(n) {
      if (!n) { if (on || mic) opr(true); net = null; ui(); return }
      const alta = !net || net.room !== n.room; if (alta && on) opr(true);
      net = n; if (on) [...P.keys()].forEach(tk => { if (!n.players.some(p => p.tk === tk && !p.bot)) lasa(tk) });
      if (alta) { let v = '0'; try { v = localStorage.getItem(KEY) } catch { } if (v === '1') porn() } // ține minte că aveai vocea pornită
      ui();
    },
    stare: () => ({ on, mut, legaturi: [...P].map(([tk, o]) => ({ tk, stare: o.pc.connectionState, nivel: +nivel(o.an).toFixed(3) })), muzica: (window.EXIT_MUZ ? window.EXIT_MUZ() : []).map(a => +a.volume.toFixed(3)) })
  };
  addEventListener('pagehide', () => { if (on) try { navigator.sendBeacon('api/rtc', new Blob([JSON.stringify({ room: net.room, token: net.token, to: -1, d: { bye: 1 } })], { type: 'application/json' })) } catch { } });
})();
