// mrkts start screen: the wordmark rises letter by letter, glints breathe on the water,
// and a live tape of Hyperliquid's biggest markets runs along the bottom.
(() => {
  const { $, esc, RM, px, pct, cls } = M;
  const wm = $('.wm'); wm.innerHTML = [...wm.textContent].map((c, i) => `<span style="animation-delay:${(1.55 + i * .07).toFixed(2)}s">${esc(c)}</span>`).join('');

  // glints on the water: short horizontal sparks that breathe
  const cv = $('#glint'), g = cv.getContext('2d'); let GL = [], gw = 0, gh = 0;
  function size() { const d = Math.min(devicePixelRatio || 1, 1.5); gw = cv.clientWidth; gh = cv.clientHeight; cv.width = gw * d; cv.height = gh * d; g.setTransform(d, 0, 0, d, 0, 0);
    GL = Array.from({ length: Math.round(gw / 13) }, () => ({ x: Math.random() * gw, y: Math.pow(Math.random(), 1.6) * gh, w: 2 + Math.random() * 16, s: .4 + Math.random() * 1.6, p: Math.random() * 6.28 })); }
  function draw(t) { g.clearRect(0, 0, gw, gh); for (const q of GL) { const a = Math.max(0, Math.sin(t / 1000 * q.s + q.p)) ** 4 * (.14 + .34 * (q.y / gh));
    if (a < .02) continue; g.fillStyle = `rgba(255,226,206,${a.toFixed(3)})`; g.fillRect(q.x - q.w / 2, q.y, q.w, 1); } }
  if (!RM) { size(); addEventListener('resize', size); let last = 0; (function loop(t) { if (!document.hidden && t - last > 33) { draw(t); last = t; } requestAnimationFrame(loop); })(0); }

  // the live tape, and the number of markets in the line under the button
  (async function tape() {
    let A; try { A = await M.markets(); } catch (e) { setTimeout(tape, 8000); return; }
    const one = A.slice(0, 36).map(r => `<a href="/app?m=${encodeURIComponent(r.coin)}"><b>${esc(r.sym)}</b><span class="tp" data-c="${esc(r.coin)}">${px(r.px)}</span><span class="${cls(r.ch)}">${pct(r.ch)}</span></a>`).join('');
    $('#tape .run').innerHTML = one + one;
    $('#stLine').textContent = `${A.length} markets on Hyperliquid, live around the clock · launched on Elysium`;
    setInterval(async () => { if (document.hidden) return; try { const m = await M.mids(); for (const r of A.slice(0, 36)) { const v = +m[r.coin]; if (v > 0) document.querySelectorAll(`[data-c="${CSS.escape(r.coin)}"]`).forEach(el => { el.textContent = px(v); }); } } catch (e) { } }, 5000);
  })();
})();
