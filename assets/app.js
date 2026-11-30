// mrkts terminal: every Hyperliquid market, a live candle chart, the order book, trades, and any trader's positions.
(() => {
  const { $, $$, esc, px, pct, usd, short, cls, roll, flash } = M;
  const P = new URLSearchParams(location.search);
  let ALL = [], SEL = null, IV = '1h', CAT = 'All', Q = '', K = [], HOV = -1, lastTrade = 0;
  const ic = r => esc(r.sym.replace(/[^A-Za-z0-9]/g, '').slice(0, 3));

  async function init() {
    try { ALL = await M.markets(); }
    catch (e) { $('#list').innerHTML = '<div class="empty">Couldn\'t reach Hyperliquid. Retrying…</div>'; setTimeout(init, 8000); return; }
    list(); select(P.get('m') && ALL.find(r => r.coin === P.get('m')) ? P.get('m') : 'BTC');
    if (P.get('a')) { $('#addr').value = P.get('a'); lookup(P.get('a')); }
  }
  // the market list
  function shown() { const q = Q.trim().toLowerCase(); return ALL.filter(r => (CAT === 'All' || r.cat === CAT) && (!q || r.sym.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))).slice(0, 150); }
  function list() {
    const R = shown();
    $('#list').innerHTML = R.length ? R.map(r => `<div class="li ${r.coin === SEL ? 'on' : ''}" data-c="${esc(r.coin)}" role="button" tabindex="0"><b>${esc(r.sym)}</b><span class="lp" data-p="${esc(r.coin)}">${px(r.px)}</span><small>${esc(r.name === r.sym ? r.cat : r.name)}</small><span class="lc ${cls(r.ch)}" data-ch="${esc(r.coin)}">${pct(r.ch)}</span></div>`).join('')
      : '<div class="empty">No market matches that.</div>';
  }
  $('#list').addEventListener('click', e => { const li = e.target.closest('.li'); if (li) select(li.dataset.c); });
  $('#list').addEventListener('keydown', e => { if (e.key === 'Enter') { const li = e.target.closest('.li'); if (li) select(li.dataset.c); } });
  $('#q').addEventListener('input', e => { Q = e.target.value; list(); });
  $('#cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#cats button').forEach(x => x.classList.toggle('on', x === b)); CAT = b.dataset.c; list(); });
  addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== $('#q') && document.activeElement !== $('#addr')) { e.preventDefault(); $('#q').focus(); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && document.activeElement === $('#q')) { e.preventDefault(); const R = shown(), i = R.findIndex(r => r.coin === SEL); const n = R[Math.max(0, Math.min(R.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) select(n.coin); }
  });

  // pick a market: header, chart, book, trades
  function select(coin) {
    const r = ALL.find(x => x.coin === coin); if (!r) return; SEL = coin;
    $$('.li').forEach(li => li.classList.toggle('on', li.dataset.c === coin));
    const on = $(`.li[data-c="${CSS.escape(coin)}"]`); if (on) on.scrollIntoView({ block: 'nearest' });
    $('#hIc').textContent = r.sym.replace(/[^A-Za-z0-9]/g, '').slice(0, 3); $('#hName').textContent = r.name; $('#hSym').textContent = r.sym + ' · ' + r.cat.toUpperCase() + (r.dex ? ' · HIP-3' : ' · PERP');
    $('#hPx').textContent = px(r.px); $('#hPx').dataset.rt = px(r.px); head(r);
    $('#hTrade').href = 'https://app.hyperliquid.xyz/trade/' + encodeURIComponent(coin);
    document.title = 'mrkts · ' + r.sym;
    history.replaceState(null, '', '?m=' + encodeURIComponent(coin) + (P.get('a') ? '&a=' + P.get('a') : ''));
    K = []; draw(); loadCandles(); book(); trades(true);
  }
  // for stocks and indices: is the exchange behind it open? This market is, either way.
  function hours(r) { const el = $('#hHrs'), k = M.venue(r); el.hidden = !k; if (!k) return; const S = M.session(k);
    el.classList.toggle('open', S.open); $('span', el).textContent = (S.open ? k + ' open' : k + ' closed') + ' · trades here 24/7'; el.title = S.name + (S.open ? ' is in regular hours right now.' : ' is closed right now. This market still trades.'); }
  setInterval(() => { const r = ALL.find(x => x.coin === SEL); if (r) hours(r); }, 30000);
  function head(r) {
    hours(r);
    const c = $('#hCh'); c.textContent = pct(r.ch); c.className = 'mono ' + cls(r.ch);
    $('#hVol').textContent = usd(r.vol); $('#hOi').textContent = usd(r.oi); $('#hFund').textContent = (r.fund * 100).toFixed(4) + '%'; $('#hLev').textContent = r.lev + '×';
  }
  $('#iv').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#iv button').forEach(x => x.classList.toggle('on', x === b)); IV = b.dataset.i; K = []; draw(); loadCandles(); });
  async function loadCandles() {
    const coin = SEL; $('#cload').style.opacity = 1; $('#cload').textContent = 'Loading chart…';
    try { const k = await M.candles(coin, IV, 140); if (coin !== SEL) return; K = k; $('#cload').style.opacity = K.length ? 0 : 1; if (!K.length) $('#cload').textContent = 'No candles for this market yet.'; draw(); }
    catch (e) { $('#cload').textContent = 'Couldn\'t load the chart. Retrying…'; setTimeout(() => { if (coin === SEL) loadCandles(); }, 5000); }
  }

  // the chart: candles, volume, last price, crosshair
  const cv = $('#cv'), g = cv.getContext('2d');
  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const R = 70, T = 14, PH = H * .76, VH = H * .16, VT = H - VH - 22;
    g.strokeStyle = '#151d2f'; g.lineWidth = 1; g.font = '11px JBM, monospace'; g.fillStyle = '#5c6782';
    if (!K.length) return;
    const hi = Math.max(...K.map(k => k.h)), lo = Math.min(...K.map(k => k.l)), pad = (hi - lo) * .06 || hi * .01, top = hi + pad, bot = lo - pad;
    const y = v => T + (top - v) / (top - bot) * (PH - T), n = K.length, cw = (W - R - 8) / n, vmax = Math.max(...K.map(k => k.v)) || 1;
    for (let i = 0; i <= 5; i++) { const v = bot + (top - bot) * i / 5, yy = y(v); g.beginPath(); g.moveTo(0, yy + .5); g.lineTo(W - R, yy + .5); g.stroke(); g.fillText(px(v), W - R + 8, yy + 4); }
    const step = Math.max(1, Math.round(n / 6));
    for (let i = 0; i < n; i += step) { const t = new Date(K[i].t), lab = IV === '1d' ? t.toISOString().slice(5, 10) : t.toISOString().slice(11, 16); g.fillText(lab, 4 + i * cw, H - 6); }
    K.forEach((k, i) => { const x = 4 + i * cw + cw / 2, up = k.c >= k.o, col = up ? '#45e6a0' : '#ff6b78';
      g.fillStyle = up ? 'rgba(69,230,160,.25)' : 'rgba(255,107,120,.25)'; const vh = k.v / vmax * VH; g.fillRect(x - cw * .35, VT + VH - vh, cw * .7, vh);
      g.strokeStyle = col; g.beginPath(); g.moveTo(x + .5, y(k.h)); g.lineTo(x + .5, y(k.l)); g.stroke();
      g.fillStyle = col; const b0 = y(Math.max(k.o, k.c)), b1 = y(Math.min(k.o, k.c)); g.fillRect(x - Math.max(1, cw * .32), b0, Math.max(2, cw * .64), Math.max(1, b1 - b0)); });
    const last = K[n - 1], ly = y(last.c), up = last.c >= last.o;
    g.setLineDash([3, 4]); g.strokeStyle = up ? '#45e6a0' : '#ff6b78'; g.beginPath(); g.moveTo(0, ly); g.lineTo(W - R, ly); g.stroke(); g.setLineDash([]);
    g.fillStyle = up ? '#45e6a0' : '#ff6b78'; g.fillRect(W - R + 2, ly - 10, R - 4, 20); g.fillStyle = '#04140c'; g.fillText(px(last.c), W - R + 7, ly + 4);
    const h = HOV >= 0 && HOV < n ? K[HOV] : last;
    if (HOV >= 0 && HOV < n) { const x = 4 + HOV * cw + cw / 2; g.strokeStyle = 'rgba(233,238,246,.25)'; g.beginPath(); g.moveTo(x + .5, T); g.lineTo(x + .5, H - 20); g.stroke(); }
    $('#ohlc').innerHTML = `O <b>${px(h.o)}</b>H <b>${px(h.h)}</b>L <b>${px(h.l)}</b>C <b class="${h.c >= h.o ? 'up' : 'dn'}">${px(h.c)}</b>`;
  }
  cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(), n = K.length; if (!n) return; HOV = Math.floor((e.clientX - r.left - 4) / ((r.width - 78) / n)); draw(); });
  cv.addEventListener('mouseleave', () => { HOV = -1; draw(); });
  addEventListener('resize', () => draw());

  // order book and trades
  async function book() {
    const coin = SEL; try { const b = await M.book(coin); if (coin !== SEL) return; const [bids, asks] = b.levels; const N = 11;
      const A = asks.slice(0, N), Bd = bids.slice(0, N); let ca = 0, cb = 0; const ta = A.map(l => ca += +l.sz), tb = Bd.map(l => cb += +l.sz), mx = Math.max(ca, cb) || 1;
      const row = (l, t) => `<div class="lr"><i style="width:${(t / mx * 100).toFixed(1)}%"></i><span>${px(+l.px)}</span><span class="r">${(+l.sz).toLocaleString('en-US', { maximumFractionDigits: 3 })}</span><span class="r mu">${t.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span></div>`;
      $('#asks').innerHTML = A.map((l, i) => row(l, ta[i])).reverse().join(''); $('#bids').innerHTML = Bd.map((l, i) => row(l, tb[i])).join('');
      if (A[0] && Bd[0]) { const s = +A[0].px - +Bd[0].px, mid = (+A[0].px + +Bd[0].px) / 2; $('#spread').innerHTML = `<span>Spread ${px(s)}</span><span>${(s / mid * 1e4).toFixed(2)} bps</span>`; }
    } catch (e) { $('#spread').textContent = 'Book unavailable, retrying…'; }
  }
  async function trades(reset) {
    const coin = SEL; try { const t = await M.trades(coin); if (coin !== SEL) return; if (reset) lastTrade = 0;
      const T = t.slice(0, 26); $('#trades').innerHTML = T.map(x => `<div class="lr" style="${x.time > lastTrade && lastTrade ? '' : 'animation:none'}"><span class="${x.side === 'B' ? 'up' : 'dn'}">${px(+x.px)}</span><span class="r">${(+x.sz).toLocaleString('en-US', { maximumFractionDigits: 3 })}</span><span class="r mu">${new Date(x.time).toISOString().slice(11, 19)}</span></div>`).join('');
      lastTrade = Math.max(lastTrade, ...T.map(x => x.time)); $('#tCount').textContent = 'last ' + T.length;
    } catch (e) { }
  }
  // live: prices every 4 s, book every 2.5 s, trades every 3 s
  async function poll() {
    try { const mid = await M.mids(); for (const r of ALL) { const v = +mid[r.coin]; if (!(v > 0) || v === r.px) continue; const dir = v - r.px; r.px = v; r.ch = r.prev ? (v - r.prev) / r.prev : r.ch;
      const lp = $(`[data-p="${CSS.escape(r.coin)}"]`); if (lp) roll(lp, px(v)); const lc = $(`[data-ch="${CSS.escape(r.coin)}"]`); if (lc) { lc.textContent = pct(r.ch); lc.className = 'lc ' + cls(r.ch); }
      if (r.coin === SEL) { roll($('#hPx'), px(v)); flash($('#hPx'), dir); head(r); const k = K[K.length - 1]; if (k) { k.c = v; k.h = Math.max(k.h, v); k.l = Math.min(k.l, v); draw(); } } } } catch (e) { }
  }
  setInterval(() => { if (!document.hidden && SEL) poll(); }, 4000);
  setInterval(() => { if (!document.hidden && SEL) book(); }, 2500);
  setInterval(() => { if (!document.hidden && SEL) trades(); }, 3000);

  // any trader's positions
  async function lookup(a) {
    a = (a || '').trim().toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(a)) { $('#lout').innerHTML = '<div class="empty">That isn\'t a Hyperliquid address. It starts with 0x and has 40 characters after it.</div>'; return; }
    $('#lout').innerHTML = '<div class="empty">Reading positions from Hyperliquid…</div>';
    try { const { value, pos } = await M.account(a); const mk = c => (ALL.find(r => r.coin === c) || {}).px;
      const up = pos.reduce((s, p) => s + +p.unrealizedPnl, 0);
      $('#lout').innerHTML = `<div class="acct"><span>Account <b>${short(a)}</b></span><span>Value <b>${usd(value)}</b></span><span>Open positions <b>${pos.length}</b></span><span>Unrealized <b class="${cls(up)}">${usd(up, true)}</b></span></div>` +
        (pos.length ? `<table class="tbl"><thead><tr><th>Market</th><th>Side</th><th class="r">Size</th><th class="r">Entry</th><th class="r">Mark</th><th class="r">Value</th><th class="r">Unrealized</th><th class="r">Leverage</th><th class="r">Liq.</th></tr></thead><tbody>${pos.map(p => { const s = +p.szi;
          return `<tr><td><a href="?m=${encodeURIComponent(p.coin)}" style="text-decoration:underline">${esc(p.coin.replace('xyz:', ''))}</a></td><td class="${s > 0 ? 'up' : 'dn'}">${s > 0 ? 'Long' : 'Short'}</td><td class="r mono">${Math.abs(s).toLocaleString('en-US', { maximumFractionDigits: 4 })}</td><td class="r mono">${px(+p.entryPx)}</td><td class="r mono">${px(mk(p.coin))}</td><td class="r mono">${usd(+p.positionValue)}</td><td class="r mono ${cls(+p.unrealizedPnl)}">${usd(+p.unrealizedPnl, true)}</td><td class="r mono">${p.leverage ? p.leverage.value + '× ' + p.leverage.type : '—'}</td><td class="r mono">${p.liquidationPx ? px(+p.liquidationPx) : '—'}</td></tr>`; }).join('')}</tbody></table>`
          : '<div class="empty">No open positions right now.</div>');
    } catch (e) { $('#lout').innerHTML = '<div class="empty">Couldn\'t read that account just now. Try again in a moment.</div>'; }
  }
  $('#lf').addEventListener('submit', e => { e.preventDefault(); lookup($('#addr').value); });
  init();
})();
