// mrkts start screen. The sea at dusk keeps moving: glints breathe on the water, stars come out, every real trade that
// lands on Hyperliquid's biggest books sends a ripple across the sea, and live markets drift up out of the water with
// their day's move. The scene leans a little toward the cursor. Every number shown is read live from Hyperliquid.
(() => {
  const { $, esc, RM, pct, cls } = M;
  const wm = $('.wm'); wm.innerHTML = [...wm.textContent].map((c, i) => `<span style="animation-delay:${(1.55 + i * .07).toFixed(2)}s">${esc(c)}</span>`).join('');
  const tg = $('.slog'); tg.innerHTML = tg.textContent.split(' ').map((w, i) => `<span class="tw" style="animation-delay:${(2.2 + i * .09).toFixed(2)}s">${esc(w)}</span>`).join(' ');
  if (RM) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches, small = innerWidth < 760;

  // glints on the water: short horizontal sparks that breathe
  const gc = $('#glint'), g = gc.getContext('2d'); let GL = [], gw = 0, gh = 0;
  // stars over the top of the sky, and ripples on the water
  const fc = $('#fx'), f = fc.getContext('2d'); let W = 0, H = 0, ST = [], RP = [];
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    gw = gc.clientWidth; gh = gc.clientHeight; gc.width = gw * d; gc.height = gh * d; g.setTransform(d, 0, 0, d, 0, 0);
    GL = Array.from({ length: Math.round(gw / 12) }, () => ({ x: Math.random() * gw, y: Math.pow(Math.random(), 1.6) * gh, w: 2 + Math.random() * 16, s: .4 + Math.random() * 1.6, p: Math.random() * 6.28 }));
    W = fc.clientWidth; H = fc.clientHeight; fc.width = W * d; fc.height = H * d; f.setTransform(d, 0, 0, d, 0, 0);
    ST = Array.from({ length: Math.round(W / (small ? 9 : 14)) }, () => ({ x: Math.random() * W, y: Math.pow(Math.random(), 1.5) * H * .34, r: Math.random() < .15 ? 1.3 : .8, s: .3 + Math.random() * 1.2, p: Math.random() * 6.28, a: .25 + Math.random() * .45 }));
  }
  function ripple(big) { if (RP.length > 18) return; RP.push({ x: W * (.06 + Math.random() * .88), y: H * (.64 + Math.random() * .3), t: performance.now(), k: big ? 1.6 : 1, life: big ? 4200 : 3200 }); }
  function frame(t) {
    g.clearRect(0, 0, gw, gh);
    for (const q of GL) { const a = Math.max(0, Math.sin(t / 1000 * q.s + q.p)) ** 4 * (.14 + .34 * (q.y / gh)); if (a < .02) continue; g.fillStyle = `rgba(255,226,206,${a.toFixed(3)})`; g.fillRect(q.x - q.w / 2, q.y, q.w, 1); }
    f.clearRect(0, 0, W, H); const dusk = Math.min(1, t / 6000);
    for (const s of ST) { const a = s.a * dusk * (.55 + .45 * Math.sin(t / 1000 * s.s + s.p)); if (a < .03) continue; f.fillStyle = `rgba(233,238,246,${a.toFixed(3)})`; f.beginPath(); f.arc(s.x, s.y, s.r, 0, 6.283); f.fill(); }
    RP = RP.filter(r => t - r.t < r.life);
    for (const r of RP) { const u = (t - r.t) / r.life, persp = .26 + .5 * ((r.y / H - .6) / .4);
      for (let k = 0; k < 3; k++) { const v = u - k * .14; if (v <= 0) continue; const rx = (12 + v * 120 * r.k) * (.6 + persp), a = (1 - v) * .38;
        f.strokeStyle = `rgba(255,232,214,${a.toFixed(3)})`; f.lineWidth = 1; f.beginPath(); f.ellipse(r.x, r.y, rx, rx * .16, 0, 0, 6.283); f.stroke(); } }
    requestAnimationFrame(frame);
  }
  size(); addEventListener('resize', size); requestAnimationFrame(frame);

  // the scene leans toward the cursor: the sky one way, the words the other
  if (fine) { const sky = $('.sky'), sc = $('.sc'), lan = $('#lan'); let tx = 0, ty = 0, x = 0, y = 0;
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    (function lean() { x += (tx - x) * .05; y += (ty - y) * .05; sky.style.transform = `translate3d(${(-x * 18).toFixed(2)}px,${(-y * 12).toFixed(2)}px,0)`;
      sc.style.transform = `translate3d(${(x * 7).toFixed(2)}px,${(y * 5).toFixed(2)}px,0)`; lan.style.transform = `translate3d(${(x * 12).toFixed(2)}px,${(y * 8).toFixed(2)}px,0)`; requestAnimationFrame(lean); })(); }

  // live markets drift up out of the water, beside the words rather than over them
  let A = [], lanes = [];
  function spawn() {
    if (document.hidden || !A.length) return; const lan = $('#lan'); if (lan.childElementCount >= (small ? 4 : 14)) return;
    const on = new Set([...lan.children].map(c => c.dataset.c)), pool = A.slice(0, 160).filter(x => !on.has(x.coin)); if (!pool.length) return;
    const r = pool[Math.floor(Math.random() * pool.length)], big = r.vol > 2e8 && Math.random() < .5;
    // lanes keep chips from piling up: each chip goes up the lane that has been free the longest
    const LX = small ? [2, 50] : [1.5, 13, 24.5, 63.5, 75, 86.5], now = performance.now(); if (!lanes.length) lanes = LX.map(() => 0);
    const order = lanes.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]), li = order[small || Math.random() < .7 ? 0 : 1][1]; if (now - lanes[li] < (small ? 2800 : 2600)) return; lanes[li] = now; const xp = LX[li] + Math.random() * (small ? 6 : 1.5);
    // one speed for every chip, so a chip never catches up with the one ahead of it in its lane
    const startB = small ? 4 : 7, rise = -(innerHeight * (small ? .15 : .56));
    const el = document.createElement('div'); el.className = 'lc2' + (big ? ' big' : ''); el.dataset.c = r.coin;
    el.style.cssText = `left:${xp}%;bottom:${startB}%;--ry:${rise.toFixed(0)}px;--sx:${((Math.random() - .5) * 24).toFixed(0)}px;--d:${small ? 9 : 14}s;--o:${(.7 + Math.random() * .3).toFixed(2)}`;
    el.innerHTML = `${M.logo(r.coin, r.sym)}<b>${esc(r.sym)}</b><span class="${cls(r.ch)}">${pct(r.ch)}</span>`;
    el.addEventListener('animationend', () => el.remove()); lan.append(el);
  }
  (async function load() { try { A = (await M.markets()).filter(r => r.vol > 2e5); } catch (e) { setTimeout(load, 8000); return; }
    for (let i = 0; i < (small ? 2 : 6); i++) setTimeout(spawn, 2600 + i * 320); setInterval(spawn, small ? 1500 : 650);
    setInterval(async () => { if (document.hidden) return; try { const m = await M.mids(); for (const r of A) { const v = +m[r.coin]; if (v > 0) { r.px = v; r.ch = r.prev ? (v - r.prev) / r.prev : r.ch; } } } catch (e) { } }, 6000); })();

  // every real trade on the biggest books lands as a ripple; the biggest ones ring wider
  const seen = new Set(), BOOKS = ['BTC', 'ETH', 'HYPE', 'SOL', 'xyz:XYZ100', 'xyz:GOLD'];
  async function trades() { if (document.hidden) return;
    for (const c of BOOKS) { let t; try { t = await M.trades(c); } catch (e) { continue; }
      const fresh = t.filter(x => { const id = x.tid || (c + x.time + x.px + x.sz); if (seen.has(id)) return false; seen.add(id); return true; });
      if (seen.size > 4000) seen.clear();
      fresh.slice(0, 4).forEach((x, i) => setTimeout(() => ripple(+x.px * +x.sz > 5e4), i * 260 + Math.random() * 900)); } }
  setTimeout(() => { trades(); setInterval(trades, 5000); }, 2400);
})();
