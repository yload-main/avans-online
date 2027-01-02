/* Volumul pe iPhone și iPad: acolo browserul nu lasă pagina să schimbe volumul unui fișier audio (audio.volume revine mereu la 1),
   așa că trecem sunetul printr-un mixer Web Audio și schimbăm volumul în mixer. Restul paginii folosește mai departe a.volume, ca peste tot.
   Unde volumul merge direct, fișierul nu face nimic. */
(() => {
  /* iPhone, iPad (care se dă drept Mac cu ecran tactil) sau oricine refuză pe loc volumul. Pe iPhone valoarea pare acceptată, dar revine la 1 imediat după, deci nu ne luăm după citire. */
  const proba = document.createElement('audio'), nav = navigator; proba.volume = .5;
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  if (!ios && Math.abs(proba.volume - .5) < .01 && !/[?&]mixer/.test(location.search)) return;
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  const P = HTMLMediaElement.prototype, play0 = P.play, active = new Set(); let C = null;
  /* cu telefonul pe silențios, sunetul din mixer ar tăcea; „playback” îl ține ca pe orice melodie. Microfonul are nevoie de „play-and-record” (redare și înregistrare). */
  const sesiune = t => { try { if (navigator.audioSession) navigator.audioSession.type = t } catch { } };
  sesiune('playback');
  try { const M = navigator.mediaDevices, g0 = M.getUserMedia.bind(M); M.getUserMedia = async c => { sesiune('play-and-record'); try { return await g0(c) } catch (e) { if (!e || e.name !== 'InvalidStateError') throw e; sesiune('auto'); await new Promise(r => setTimeout(r, 350)); sesiune('play-and-record'); await new Promise(r => setTimeout(r, 150)); return g0(c) } } } catch { }
  const leaga = a => {
    if (a.srcObject || !C || C.state !== 'running') return;
    if (!a._g) { try { a._s = C.createMediaElementSource(a) } catch { return } a._g = C.createGain(); a._g.gain.value = a._v ?? 1; a._g.connect(C.destination) }
    a._s.connect(a._g);
  };
  const trezeste = () => { try { if (!C) { C = new Ctx(); C.onstatechange = () => { if (C.state === 'running') active.forEach(leaga) } } if (C.state !== 'running') { const r = C.resume(); r && r.then(() => active.forEach(leaga), () => { }) } } catch { } };
  Object.defineProperty(P, 'volume', {
    configurable: true, enumerable: true, get() { return this._v ?? 1 },
    set(v) { v = +v; if (!(v >= 0 && v <= 1)) throw new DOMException('volum în afara 0–1', 'IndexSizeError'); this._v = v; if (this._g) this._g.gain.value = v; }
  });
  P.play = function () {
    if (!this.srcObject) {
      if (!active.has(this)) { active.add(this); if (!this._e) { this._e = 1; const gata = () => { active.delete(this); try { this._s && this._s.disconnect() } catch { } }; this.addEventListener('ended', gata); this.addEventListener('pause', gata); this.addEventListener('playing', () => { active.add(this); leaga(this) }) } }
      trezeste(); leaga(this)
    }
    return play0.call(this)
  };
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(t => addEventListener(t, trezeste, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && C) trezeste() });
})();
