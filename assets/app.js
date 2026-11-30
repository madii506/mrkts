// mrkts terminal: every perp Hyperliquid lists (all perp dexes), a zoomable chart with moving averages, an order book with
// grouping, trades, depth, an order ticket priced off the live book, funding history, market info, movers, and any trader's positions.
(() => {
  const { $, $$, esc, px, pct, usd, short, cls, roll, flash } = M;
  const P = new URLSearchParams(location.search);
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  let ALL = [], BY = new Map(), SEL = null, R = null;
  let FAV = store.get('mrkts:fav', ['BTC', 'ETH', 'HYPE', 'SOL', 'xyz:NVDA', 'xyz:GOLD', 'xyz:SP500', 'xyz:TSLA']);
  const ic = r => esc(r.sym.replace(/[^A-Za-z0-9]/g, '').slice(0, 3));
  const dexTag = r => r.dex ? `<span class="dx">${esc(r.dex)}</span>` : '';
  const usd2 = v => '$' + (+v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtSz = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'K' : v.toLocaleString('en-US', { maximumFractionDigits: v < 10 ? 4 : v < 1000 ? 2 : 0 });
  const live = () => !document.hidden;

  async function init() {
    try { ALL = await M.markets(); } catch (e) { $('#hName').textContent = 'Hyperliquid unreachable · retrying'; setTimeout(init, 8000); return; }
    ALL.forEach(r => { r.mark = r.px; }); BY = new Map(ALL.map(r => [r.coin, r]));
    FAV = FAV.filter(c => BY.has(c)); strip();
    $('#pq').placeholder = `Search ${ALL.length} markets: BTC, Nvidia, gold, OpenAI…`;
    const want = P.get('m'); select(want && BY.has(want) ? want : 'BTC');
    whose(); leaders();
    movers(); mapDraw(); whales(); trdSync();
  }

  // ---------- favourites ----------
  function strip() {
    $('#strip').innerHTML = FAV.map(c => BY.get(c)).filter(Boolean).map((r, i) => `<a href="?m=${encodeURIComponent(r.coin)}" data-c="${esc(r.coin)}" class="${r.coin === SEL ? 'on' : ''}" style="animation-delay:${i * 35}ms">${M.logo(r.coin, r.sym, 'sm')}<b>${esc(r.sym)}</b><span data-p="${esc(r.coin)}">${px(r.px)}</span><span class="${cls(r.ch)}" data-ch="${esc(r.coin)}">${pct(r.ch)}</span></a>`).join('')
      + '<a href="#" class="add" data-add="1">+ Add markets</a>';
  }
  $('#strip').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); if (a.dataset.add) openPk('All'); else select(a.dataset.c); });
  function favBtn() { const on = FAV.includes(SEL), b = $('#fav'); b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Remove from favourites' : 'Add to favourites'); }
  function toggleFav(c) { if (!c) return; const i = FAV.indexOf(c); if (i >= 0) FAV.splice(i, 1); else FAV.push(c); store.set('mrkts:fav', FAV); strip(); favBtn(); if (!$('#pk').hidden) { cats(); pkRender(); } }
  $('#fav').addEventListener('click', () => { toggleFav(SEL); const b = $('#fav'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });

  // ---------- pick a market ----------
  function select(coin) {
    const r = BY.get(coin); if (!r) return; SEL = coin; R = r;
    const hi = $('#hIc'); hi.classList.add('lg'); hi.innerHTML = M.logoIn(r.coin, r.sym); $('#hName').textContent = r.name; const mb = $('#mkb'); mb.classList.remove('sw'); void mb.offsetWidth; mb.classList.add('sw');
    $('#hSym').textContent = `${r.sym} · ${r.cat.toUpperCase()} · ${r.dex ? r.dexName.toUpperCase() + ' HIP-3' : 'PERP'}`;
    const p = $('#hPx'); p.textContent = px(r.px); p.dataset.rt = px(r.px);
    $('#hHi').textContent = '—'; $('#hLo').textContent = '—'; head(); favBtn(); $$('#strip a').forEach(a => a.classList.toggle('on', a.dataset.c === coin));
    document.title = 'mrkts · ' + r.sym;
    history.replaceState(null, '', '?m=' + encodeURIComponent(coin) + (P.get('a') ? '&a=' + P.get('a') : ''));
    const L = $('#tLv'); L.max = r.lev; if (+L.value > r.lev || !L.dataset.touched) L.value = Math.min(10, r.lev);
    $('#tPx').value = +r.px.toPrecision(6); BOOK = null; K = []; view.n = 0; view.end = 0; HOV.j = -1; TR = []; $('#trades').textContent = ''; $('#asks').textContent = ''; $('#bids').textContent = ''; FB.clear(); BUB = []; FM = 1; FC = 1; $('#flT').textContent = r.sym + ' · last 90 seconds';
    draw(); loadCandles(); day(); bookNow(); tradesNow(true); ticket(); info(); if (BPV === 'fund') fundTab(); subBook(); subTrades(); subCandle(); subCtx(); subBbo(); acctLoad();
  }
  // for stocks and indices: is the exchange behind it open? This market is, either way.
  function hours(r) { const el = $('#hHrs'), k = M.venue(r); el.hidden = !k; if (!k) return; const S = M.session(k);
    el.classList.toggle('open', S.open); const nm = { NYSE: 'US market', KRX: 'Korea market', TSE: 'Tokyo market', XETRA: 'Xetra' }[k] || k; $('span', el).textContent = (S.open ? nm + ' open' : nm + ' closed') + ' · trades here 24/7'; el.title = S.name + (S.open ? ' is in regular hours right now.' : ' is closed right now. This market still trades.'); }
  function head() { const r = R; if (!r) return; hours(r);
    const c = $('#hCh'); c.textContent = pct(r.ch); c.className = 'mono ' + cls(r.ch);
    roll($('#hMark'), px(r.mark)); roll($('#hOra'), r.oracle ? px(r.oracle) : '—');
    roll($('#hVol'), usd(r.vol)); roll($('#hOi'), usd(r.oi));
    const f = $('#hFund'), ft = (r.fund * 100).toFixed(4) + '%'; if (f.dataset.rt && f.dataset.rt !== ft) flash(f, parseFloat(ft) - parseFloat(f.dataset.rt)); roll(f, ft); f.className = 'mono ' + cls(r.fund); $('#hLev').textContent = r.lev + '×'; }
  function countdown() { const n = new Date(), s = 3600 - (n.getUTCMinutes() * 60 + n.getUTCSeconds()); $('#hCd').textContent = 'next in ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  countdown(); setInterval(countdown, 1000); setInterval(() => { if (R) hours(R); }, 30000);
  async function day() { const c = SEL; try { const k = await M.candles(c, '1h', 24); if (c !== SEL || !k.length) return; R.hi = Math.max(...k.map(x => x.h)); R.lo = Math.min(...k.map(x => x.l)); $('#hHi').textContent = px(R.hi); $('#hLo').textContent = px(R.lo); } catch (e) { } }

  // ---------- the chart ----------
  let K = [], IV = '1h', TYPE = 'candles', MA20 = [], MA50 = [], geo = null, drag = null;
  const IND = { ma20: true, ma50: false, vol: true }, view = { n: 0, end: 0 }, HOV = { j: -1, y: -1 };
  const CN = { '1m': 720, '5m': 600, '15m': 600, '1h': 600, '4h': 500, '1d': 500, '1w': 300 };
  const cv = $('#cv'), g = cv.getContext('2d');
  function sma(n) { const o = new Array(K.length).fill(null); let s = 0; for (let i = 0; i < K.length; i++) { s += K[i].c; if (i >= n) s -= K[i - n].c; if (i >= n - 1) o[i] = s / n; } return o; }
  async function loadCandles() {
    const coin = SEL, iv = IV; $('#cload').style.opacity = 1; $('#cload').textContent = 'Loading chart…';
    try { const k = await M.candles(coin, iv, CN[iv]); if (coin !== SEL || iv !== IV) return; K = k; view.n = Math.min(K.length, 140); view.end = 0; MA20 = sma(20); MA50 = sma(50); AN = M.RM ? 0 : performance.now();
      $('#cload').style.opacity = K.length ? 0 : 1; if (!K.length) $('#cload').textContent = 'No candles for this market yet.'; draw(); }
    catch (e) { $('#cload').textContent = 'Couldn\'t load the chart. Retrying…'; setTimeout(() => { if (coin === SEL && iv === IV) loadCandles(); }, 5000); }
  }
  async function tailCandles() { const coin = SEL, iv = IV; if (!K.length) return;
    try { const k = await M.candles(coin, iv, 3); if (coin !== SEL || iv !== IV) return;
      for (const c of k) { const i = K.findIndex(x => x.t === c.t); if (i >= 0) K[i] = c; else if (c.t > K[K.length - 1].t) K.push(c); }
      MA20 = sma(20); MA50 = sma(50); draw(); } catch (e) { } }
  function nice(lo, hi, n) { const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p, st = (m < 1.5 ? 1 : m < 2.25 ? 2 : m < 3.5 ? 2.5 : m < 7.5 ? 5 : 10) * p, out = [];
    for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) out.push(v); return out; }
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const tlab = t => IV === '1d' || IV === '1w' ? MON[t.getUTCMonth()] + ' ' + t.getUTCDate() : IV === '4h' ? (t.getUTCMonth() + 1) + '/' + t.getUTCDate() + ' ' + String(t.getUTCHours()).padStart(2, '0') + 'h' : t.toISOString().slice(11, 16);
  const tlong = t => MON[t.getUTCMonth()] + ' ' + t.getUTCDate() + (IV === '1d' || IV === '1w' ? ' ' + t.getUTCFullYear() : ' ' + t.toISOString().slice(11, 16) + ' UTC');
  let AN = 0, AQ = false; const LPD = document.createElement('i'); LPD.className = 'lpd'; $('.cwrap').append(LPD);
  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const ap = AN ? Math.min(1, (performance.now() - AN) / 950) : 1; if (ap < 1 && !AQ) { AQ = true; requestAnimationFrame(() => { AQ = false; draw(); }); } if (ap >= 1) AN = 0;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); if (!K.length) { geo = null; ohlc(null); LPD.hidden = true; return; }
    const RW = 74, B = 24, T = 10, VH = IND.vol ? (H - B - T) * .16 : 0, PH = H - B - T - VH - (IND.vol ? 6 : 0);
    const n = Math.max(12, Math.min(K.length, Math.round(view.n || 140))); view.n = n; view.end = Math.max(0, Math.min(K.length - n, view.end));
    const i1 = K.length - Math.round(view.end), i0 = Math.max(0, i1 - n), S = K.slice(i0, i1), cw = (W - RW - 8) / n;
    let hi = -Infinity, lo = Infinity, vm = 0;
    S.forEach((k, j) => { hi = Math.max(hi, k.h); lo = Math.min(lo, k.l); vm = Math.max(vm, k.v); if (IND.ma20 && MA20[i0 + j] != null) { hi = Math.max(hi, MA20[i0 + j]); lo = Math.min(lo, MA20[i0 + j]); } if (IND.ma50 && MA50[i0 + j] != null) { hi = Math.max(hi, MA50[i0 + j]); lo = Math.min(lo, MA50[i0 + j]); } });
    const pad = (hi - lo) * .07 || hi * .01; hi += pad; lo -= pad;
    const y = v => T + (hi - v) / (hi - lo) * PH, X = j => 4 + j * cw + cw / 2;
    const gw = j => { if (ap >= 1) return 1; const l = Math.max(0, Math.min(1, (ap * (n + 14) - j) / 14)); return 1 - Math.pow(1 - l, 3); };
    geo = { i0, S, cw, T, PH, RW, hi, lo };
    g.font = '11px JBM, ui-monospace, monospace'; g.lineWidth = 1; g.textBaseline = 'middle';
    for (const v of nice(lo, hi, Math.max(3, Math.floor(PH / 64)))) { const yy = Math.round(y(v)) + .5; g.strokeStyle = '#121a2b'; g.beginPath(); g.moveTo(0, yy); g.lineTo(W - RW, yy); g.stroke(); g.fillStyle = '#5c6782'; g.fillText(px(v), W - RW + 8, yy); }
    g.textBaseline = 'alphabetic'; const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - RW) / 96))));
    S.forEach((k, j) => { if ((i0 + j) % every) return; g.fillStyle = '#5c6782'; const lab = tlab(new Date(k.t)); g.fillText(lab, X(j) - g.measureText(lab).width / 2, H - 7); });
    if (IND.vol) { const vt = T + PH + 6; S.forEach((k, j) => { const vh = vm ? k.v / vm * VH * gw(j) : 0; g.fillStyle = k.c >= k.o ? 'rgba(69,230,160,.22)' : 'rgba(255,107,120,.22)'; g.fillRect(X(j) - cw * .34, vt + VH - vh, Math.max(1, cw * .68), vh); }); }
    if (TYPE === 'line') { g.save(); if (ap < 1) { g.beginPath(); g.rect(0, 0, 4 + ap * (W - RW), H); g.clip(); } g.beginPath(); S.forEach((k, j) => j ? g.lineTo(X(j), y(k.c)) : g.moveTo(X(j), y(k.c))); g.strokeStyle = '#45e6a0'; g.lineWidth = 1.7; g.stroke();
      g.lineTo(X(S.length - 1), T + PH); g.lineTo(X(0), T + PH); g.closePath(); g.fillStyle = 'rgba(69,230,160,.07)'; g.fill(); g.lineWidth = 1; g.restore(); }
    else S.forEach((k, j) => { const e = gw(j); if (e <= 0) return; const x = X(j), up = k.c >= k.o, col = up ? '#45e6a0' : '#ff6b78', bw = Math.max(1, cw * .64), m = y((k.o + k.c) / 2), sc = v => m + (y(v) - m) * e, b0 = sc(Math.max(k.o, k.c)), b1 = sc(Math.min(k.o, k.c));
      g.globalAlpha = e; g.strokeStyle = col; g.beginPath(); g.moveTo(Math.round(x) + .5, sc(k.h)); g.lineTo(Math.round(x) + .5, sc(k.l)); g.stroke(); g.fillStyle = col; g.fillRect(x - bw / 2, b0, bw, Math.max(1, b1 - b0)); g.globalAlpha = 1; });
    const ma = (A, col) => { g.beginPath(); let on = false; S.forEach((_, j) => { const v = A[i0 + j]; if (v == null || gw(j) < .6) return; on ? g.lineTo(X(j), y(v)) : g.moveTo(X(j), y(v)); on = true; }); g.strokeStyle = col; g.lineWidth = 1.4; g.stroke(); g.lineWidth = 1; };
    if (IND.ma50) ma(MA50, '#7fa3ff'); if (IND.ma20) ma(MA20, '#f2c94c');
    const last = K[K.length - 1], up = R ? R.ch >= 0 : last.c >= last.o, ly = Math.round(y(last.c)) + .5;
    if (ly > T && ly < T + PH) { g.setLineDash([3, 4]); g.strokeStyle = up ? 'rgba(69,230,160,.65)' : 'rgba(255,107,120,.65)'; g.beginPath(); g.moveTo(0, ly); g.lineTo(W - RW, ly); g.stroke(); g.setLineDash([]); }
    const lj = K.length - 1 - i0; LPD.hidden = !(ap >= 1 && lj >= 0 && lj < S.length && ly > T && ly < T + PH); if (!LPD.hidden) { LPD.style.transform = `translate(${X(lj).toFixed(1)}px,${ly.toFixed(1)}px)`; LPD.classList.toggle('dn', !up); }
    const lc = Math.max(T + 10, Math.min(T + PH - 10, ly)); g.textBaseline = 'middle'; g.fillStyle = up ? '#45e6a0' : '#ff6b78'; g.fillRect(W - RW + 2, lc - 10, RW - 4, 20); g.fillStyle = up ? '#04140c' : '#1d0508'; g.fillText(px(last.c), W - RW + 7, lc);
    if (HOV.j >= 0 && HOV.j < S.length) { const x = Math.round(X(HOV.j)) + .5; g.strokeStyle = 'rgba(233,238,246,.25)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, T); g.lineTo(x, H - B); g.stroke();
      if (HOV.y > T && HOV.y < T + PH) { const hy = Math.round(HOV.y) + .5, v = hi - (HOV.y - T) / PH * (hi - lo); g.beginPath(); g.moveTo(0, hy); g.lineTo(W - RW, hy); g.stroke(); g.setLineDash([]); g.fillStyle = '#26314a'; g.fillRect(W - RW + 2, hy - 10, RW - 4, 20); g.fillStyle = '#e9eef6'; g.fillText(px(v), W - RW + 7, hy); }
      g.setLineDash([]); const lab = tlong(new Date(S[HOV.j].t)), tw = g.measureText(lab).width + 14, tx = Math.min(W - RW - tw, Math.max(0, x - tw / 2)); g.fillStyle = '#26314a'; g.fillRect(tx, H - B + 2, tw, 19); g.fillStyle = '#e9eef6'; g.fillText(lab, tx + 7, H - B + 12); }
    ohlc(HOV.j >= 0 && HOV.j < S.length ? [S[HOV.j], i0 + HOV.j] : [last, K.length - 1]);
  }
  function ohlc(a) { const el = $('#ohlc'); if (!a) { el.innerHTML = ''; return; } const [k, i] = a, ch = k.o ? (k.c - k.o) / k.o : 0;
    el.innerHTML = `O<b>${px(k.o)}</b>H<b>${px(k.h)}</b>L<b>${px(k.l)}</b>C<b class="${cls(k.c - k.o)}">${px(k.c)}</b><span class="${cls(ch)}">${pct(ch)}</span>` + (IND.ma20 && MA20[i] != null ? `  <span style="color:#f2c94c">MA20</span><b>${px(MA20[i])}</b>` : '') + (IND.ma50 && MA50[i] != null ? `<span style="color:#7fa3ff">MA50</span><b>${px(MA50[i])}</b>` : ''); }
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left;
    if (drag && geo) { view.end = drag.end + (x - drag.x) / geo.cw; draw(); return; } if (!geo) return; HOV.j = Math.floor((x - 4) / geo.cw); HOV.y = e.clientY - r.top; draw(); });
  cv.addEventListener('pointerleave', () => { if (!drag) { HOV.j = -1; draw(); } });
  cv.addEventListener('pointerdown', e => { if (!geo) return; drag = { x: e.clientX - cv.getBoundingClientRect().left, end: view.end }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } cv.classList.add('drag'); });
  const endDrag = () => { if (drag) { drag = null; cv.classList.remove('drag'); } }; addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  cv.addEventListener('wheel', e => { if (!K.length) return; e.preventDefault(); view.n = Math.max(12, Math.min(K.length, view.n * (e.deltaY > 0 ? 1.12 : 1 / 1.12))); draw(); }, { passive: false });
  cv.addEventListener('dblclick', () => { view.n = Math.min(K.length, 140); view.end = 0; draw(); });
  $('#iv').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#iv button').forEach(x => x.classList.toggle('on', x === b)); IV = b.dataset.i; K = []; draw(); loadCandles(); subCandle(); });
  $('#ct').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#ct button').forEach(x => x.classList.toggle('on', x === b)); TYPE = b.dataset.t; AN = M.RM ? 0 : performance.now(); draw(); });
  $('#ind').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; IND[b.dataset.k] = !IND[b.dataset.k]; b.classList.toggle('on', IND[b.dataset.k]); draw(); });

  // ---------- order book, trades, depth ----------
  let BOOK = null, GRP = 0, BV = 'book';
  async function bookNow() { const coin = SEL, gp = GRP; try { const b = await M.book(coin, gp || undefined); if (coin !== SEL || gp !== GRP || !b || !b.levels) return; BOOK = b; renderBook(); depth(); ticket(); } catch (e) { $('#spread').textContent = 'Book unavailable, retrying…'; } }
  function fill(el, lv, rev, tot, mx, avg) { const N = lv.length;
    while (el.children.length < N) { const d = document.createElement('div'); d.className = 'lr'; d.innerHTML = '<i></i><span></span><span class="r"></span><span class="r mu"></span>'; el.append(d); }
    while (el.children.length > N) el.lastChild.remove();
    [...el.children].forEach((d, j) => { const i = rev ? N - 1 - j : j, l = lv[i], same = d.dataset.px === l.px, was = +d.dataset.sz;
      if (same && was !== +l.sz && !M.RM) d.animate([{ background: +l.sz > was ? (rev ? 'rgba(255,107,120,.2)' : 'rgba(69,230,160,.2)') : 'rgba(233,238,246,.1)' }, { background: 'rgba(0,0,0,0)' }], { duration: 700, easing: 'ease-out' });
      d.dataset.px = l.px; d.dataset.sz = l.sz; d.children[0].style.width = (tot[i] / mx * 100).toFixed(1) + '%'; d.children[1].textContent = px(+l.px); d.children[2].textContent = fmtSz(+l.sz); d.children[3].textContent = fmtSz(tot[i]); d.classList.toggle('big', +l.sz > avg * 3); }); }
  function renderBook() { if (!BOOK || BV !== 'book') return; const [bids, asks] = BOOK.levels, room = Math.floor(($('#asks').clientHeight || 220) / 22), N = Math.max(4, Math.min(20, room));
    const A = asks.slice(0, N), Bd = bids.slice(0, N); let ca = 0, cb = 0; const ta = A.map(l => ca += +l.sz), tb = Bd.map(l => cb += +l.sz), mx = Math.max(ca, cb) || 1, avg = (ca + cb) / Math.max(1, A.length + Bd.length);
    fill($('#asks'), A, true, ta, mx, avg); fill($('#bids'), Bd, false, tb, mx, avg);
    if (A[0] && Bd[0]) { const a = +A[0].px, b = +Bd[0].px, mid = (a + b) / 2, sp = $('#spread'); if (!sp.firstElementChild || sp.firstElementChild.tagName !== 'B') sp.innerHTML = '<b></b><span></span>';
      const mb = sp.firstElementChild, last = +mb.dataset.v || 0; roll(mb, px(mid)); if (last && mid !== last) flash(mb, mid - last); mb.dataset.v = mid; sp.lastElementChild.textContent = `spread ${px(a - b)} · ${((a - b) / mid * 1e4).toFixed(2)} bps`; }
    const bn = Bd.reduce((s, l) => s + +l.sz * +l.px, 0), an = A.reduce((s, l) => s + +l.sz * +l.px, 0), sh = bn + an ? bn / (bn + an) : .5;
    $('#imbI').style.width = (sh * 100).toFixed(1) + '%'; $('#imbB').textContent = 'Bids ' + Math.round(sh * 100) + '%'; $('#imbA').textContent = Math.round((1 - sh) * 100) + '% asks'; }
  $('#grp').addEventListener('change', e => { GRP = +e.target.value; $('#asks').textContent = ''; $('#bids').textContent = ''; bookNow(); subBook(); });
  ['#asks', '#bids'].forEach(s => $(s).addEventListener('click', e => { const d = e.target.closest('.lr'); if (d && d.dataset.px) setLimit(+d.dataset.px); }));
  $('#bt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; BV = b.dataset.v; $$('#bt button').forEach(x => x.classList.toggle('on', x === b)); $$('.bkv').forEach(v => v.hidden = v.dataset.v !== BV); renderBook(); depth(); if (BV === 'trades') { renderTrades(); tradesNow(); } });
  let TR = [];
  const tk2 = x => x.tid != null ? 't' + x.tid : x.time + '|' + x.px + '|' + x.sz;
  function addTrades(list, live) { const seen = new Set(TR.map(tk2)), add = (list || []).filter(x => !seen.has(tk2(x))); if (!add.length) return;
    flowAdd(add, live); TR = add.concat(TR).sort((a, b) => b.time - a.time).slice(0, 60); renderTrades(); }
  async function tradesNow(reset) { const coin = SEL; try { const t = await M.trades(coin); if (coin !== SEL) return; if (reset) TR = []; addTrades(t); } catch (e) { } }
  function renderTrades() { if (BV !== 'trades') return; const el = $('#trades'), T = TR.slice(0, 40); if (!T.length) return;
    const have = new Map([...el.children].map(d => [d.dataset.k, d])), top = T.findIndex(x => have.has(tk2(x))), anim = top > 0 && el.children.length > 0;
    const mk = x => { const d = document.createElement('div'); d.dataset.k = tk2(x); d.dataset.v = +x.px * +x.sz; d.dataset.s = x.side; d.className = 'lr' + (+x.px * +x.sz >= 1e5 ? ' wh' : '') + (anim ? ' nw' : '');
      d.innerHTML = `<i></i><span class="${x.side === 'B' ? 'up' : 'dn'}">${px(+x.px)}</span><span class="r">${fmtSz(+x.sz)}</span><span class="r mu">${new Date(x.time).toISOString().slice(11, 19)}</span>`; return d; };
    if (top < 0) el.replaceChildren(...T.map(mk)); else { for (let i = top - 1; i >= 0; i--) el.prepend(mk(T[i])); }
    while (el.children.length > 40) el.lastChild.remove();
    const rows = [...el.children], vs = rows.map(d => +d.dataset.v), mx = Math.max(...vs, 1);
    rows.forEach((d, i) => { d.children[0].style.cssText = `width:${(vs[i] / mx * 100).toFixed(1)}%;background:${d.dataset.s === 'B' ? 'var(--up)' : 'var(--dn)'}`; });
    const all = vs.reduce((a, v) => a + v, 0), buy = rows.reduce((a, d, i) => a + (d.dataset.s === 'B' ? vs[i] : 0), 0);
    $('#tSum').innerHTML = `<span>Last ${rows.length} trades · ${usd(all)}</span><span class="up">${all ? Math.round(buy / all * 100) : 50}% buys</span>`; }
  const dcv = $('#dcv'), dg = dcv.getContext('2d');
  function depth() { if (!BOOK || BV !== 'depth') return; const d = Math.min(devicePixelRatio || 1, 2), W = dcv.clientWidth, H = dcv.clientHeight; if (!W || !H) return;
    dcv.width = W * d; dcv.height = H * d; dg.setTransform(d, 0, 0, d, 0, 0); dg.clearRect(0, 0, W, H);
    const [bids, asks] = BOOK.levels; if (!bids.length || !asks.length) return; let cb = 0, ca = 0; const B2 = bids.map(l => [+l.px, cb += +l.sz]), A2 = asks.map(l => [+l.px, ca += +l.sz]);
    const lo = B2[B2.length - 1][0], hi = A2[A2.length - 1][0], mx = Math.max(cb, ca) || 1, X = p => 8 + (p - lo) / (hi - lo || 1) * (W - 16), Y = v => H - 18 - v / mx * (H - 34);
    const area = (P, col, fillc) => { dg.beginPath(); dg.moveTo(X(P[0][0]), H - 18); P.forEach(([p, v], i) => { if (i) dg.lineTo(X(p), Y(P[i - 1][1])); dg.lineTo(X(p), Y(v)); }); dg.lineTo(X(P[P.length - 1][0]), H - 18); dg.closePath(); dg.fillStyle = fillc; dg.fill(); dg.strokeStyle = col; dg.lineWidth = 1.5; dg.stroke(); };
    area(B2, '#45e6a0', 'rgba(69,230,160,.14)'); area(A2, '#ff6b78', 'rgba(255,107,120,.14)');
    dg.font = '10.5px JBM, monospace'; dg.fillStyle = '#5c6782'; dg.fillText(px(lo), 8, H - 4); const ht = px(hi); dg.fillText(ht, W - 8 - dg.measureText(ht).width, H - 4);
    $('#dMid').textContent = 'mid ' + px((+bids[0].px + +asks[0].px) / 2); }

  // ---------- order ticket ----------
  let SIDE = 'long', OT = 'market';
  function setSide(s) { SIDE = s; $$('#sd button').forEach(b => b.classList.toggle('on', b.dataset.s === s)); const k = $('#tk'); k.classList.toggle('long', s === 'long'); k.classList.toggle('short', s === 'short'); ticket(); }
  function setLimit(v) { OT = 'limit'; $$('#ot button').forEach(b => b.classList.toggle('on', b.dataset.o === 'limit')); $$('.tk .lim').forEach(x => x.hidden = false); if (v) $('#tPx').value = v; ticket(); }
  $('#sd').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSide(b.dataset.s); });
  $('#ot').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; OT = b.dataset.o; $$('#ot button').forEach(x => x.classList.toggle('on', x === b)); $$('.tk .lim').forEach(x => x.hidden = OT !== 'limit'); ticket(); });
  $('#qs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#tSz').value = b.dataset.v; ticket(); });
  ['#tSz', '#tPx'].forEach(s => $(s).addEventListener('input', ticket));
  $('#tLv').addEventListener('input', e => { e.target.dataset.touched = 1; ticket(); });
  function ticket() { const r = R; if (!r) return; const S = Math.max(0, +$('#tSz').value || 0), L = Math.max(1, Math.min(r.lev, +$('#tLv').value || 1)); $('#tLvV').textContent = L + '×';
    const lv = BOOK && BOOK.levels, mid = lv && lv[0][0] && lv[1][0] ? (+lv[0][0].px + +lv[1][0].px) / 2 : r.px; let fp = mid, imp = 0, deep = false;
    if (OT === 'market' && lv && S) { const side = SIDE === 'long' ? lv[1] : lv[0], need = S / mid; let got = 0, cost = 0;
      for (const l of side) { const q = Math.min(need - got, +l.sz); got += q; cost += q * +l.px; if (got >= need * .999999) break; }
      deep = got < need * .999999; fp = got ? cost / got : mid; imp = (fp - mid) / mid * (SIDE === 'long' ? 1 : -1); }
    if (OT === 'limit') fp = +$('#tPx').value || mid;
    const mmr = .5 / r.lev, liq = SIDE === 'long' ? fp * (1 - (1 / L - mmr)) : fp * (1 + (1 / L - mmr)), rate = OT === 'market' ? .00045 : .00015, fundH = S * r.fund * (SIDE === 'long' ? -1 : 1);
    const q = S && fp ? szWire(S / fp, r.szDec != null ? r.szDec : 4) : null; roll($('#oQty'), q ? (+q).toLocaleString('en-US', { maximumFractionDigits: 8 }) + ' ' + r.sym : S && fp ? 'below one step' : '—');
    $('#oFillL').textContent = OT === 'market' ? 'Est. fill price' : 'Limit price'; roll($('#oFill'), px(fp));
    $('#oSlip').textContent = OT !== 'market' ? 'none, it rests on the book' : deep ? 'beyond the top 20 levels' : (imp * 100).toFixed(3) + '%';
    roll($('#oMg'), usd2(S / L)); roll($('#oLiq'), L <= 1 && SIDE === 'long' ? 'none at 1×' : px(liq));
    $('#oFee').textContent = usd2(S * rate) + ' · ' + (rate * 100).toFixed(3) + '%';
    const of = $('#oFund'); of.textContent = (fundH >= 0 ? '+' : '−') + usd2(Math.abs(fundH)) + (fundH >= 0 ? ' to you' : ' you pay'); of.className = 'mono ' + cls(fundH);
    $('#tHl').href = 'https://app.hyperliquid.xyz/trade/' + encodeURIComponent(r.coin); cta();
    $('.tkn').textContent = (TRD.ok ? 'Orders are signed in this browser by your mrkts trading key and go straight to Hyperliquid. ' : 'Trade from your own Hyperliquid account: your wallet approves a trading key once, which can place and cancel orders but never withdraw. ')
      + 'Estimates use the live order book and the base fee tier' + (r.dex ? '; HIP-3 markets can charge more.' : '.'); }

  // ---------- bottom panel: positions, funding, market info, movers ----------
  let BPV = 'pos';
  $('#bpt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; BPV = b.dataset.v; $$('#bpt button').forEach(x => x.classList.toggle('on', x === b)); $$('.bpv').forEach(v => v.hidden = v.dataset.v !== BPV); if (BPV === 'fund') fundTab(); if (BPV === 'mov') movers(); if (BPV === 'info') info(); });
  let FH = [];
  async function fundTab() { const coin = SEL; $('#fst').innerHTML = '<div><small>Loading funding history…</small><b>—</b></div>';
    try { const h = await M.funding(coin, 7); if (coin !== SEL) return; FH = (Array.isArray(h) ? h : []).map(x => ({ t: x.time, r: +x.fundingRate })); } catch (e) { FH = []; }
    if (!FH.length) { $('#fst').innerHTML = '<div><small>No funding history for this market yet.</small><b>—</b></div>'; fdraw(); return; }
    const last = FH[FH.length - 1].r, d1 = FH.filter(x => x.t > Date.now() - 864e5), av = a => a.reduce((s, x) => s + x.r, 0) / (a.length || 1), sum = FH.reduce((s, x) => s + x.r, 0), f = v => (v * 100).toFixed(4) + '%';
    $('#fst').innerHTML = [['Now, per hour', f(last), last], ['24h average', f(av(d1)), av(d1)], ['7-day average', f(av(FH)), av(FH)], ['7 days, added up', (sum * 100).toFixed(3) + '%', sum], ['Yearly at the 7-day pace', (av(FH) * 24 * 365 * 100).toFixed(1) + '%', av(FH)]]
      .map(([a, b, v]) => `<div><small>${a}</small><b class="${cls(v)}">${b}</b></div>`).join(''); fdraw(); }
  const fcv = $('#fcv'), fg = fcv.getContext('2d');
  function fdraw() { const d = Math.min(devicePixelRatio || 1, 2), W = fcv.clientWidth, H = fcv.clientHeight; if (!W || !H) return; fcv.width = W * d; fcv.height = H * d; fg.setTransform(d, 0, 0, d, 0, 0); fg.clearRect(0, 0, W, H); if (!FH.length) return;
    const mx = Math.max(...FH.map(x => Math.abs(x.r)), 1e-9), z = H / 2, bw = W / FH.length; fg.strokeStyle = '#26314a'; fg.beginPath(); fg.moveTo(0, z + .5); fg.lineTo(W, z + .5); fg.stroke();
    FH.forEach((x, i) => { const h = x.r / mx * (H / 2 - 8); fg.fillStyle = x.r >= 0 ? 'rgba(69,230,160,.75)' : 'rgba(255,107,120,.75)'; fg.fillRect(i * bw + .5, h >= 0 ? z - h : z, Math.max(1, bw - 1), Math.abs(h)); });
    fg.font = '10.5px JBM, monospace'; fg.fillStyle = '#5c6782'; fg.fillText('+' + (mx * 100).toFixed(4) + '%', 4, 12); fg.fillText('−' + (mx * 100).toFixed(4) + '%', 4, H - 4); }
  function info() { const r = R; if (!r) return; const prem = r.oracle ? (r.mark - r.oracle) / r.oracle : 0;
    const F = [['Market', r.coin], ['Name', r.name], ['Venue', r.dex ? r.dexName + ' (HIP-3 dex “' + r.dex + '”)' : 'Hyperliquid main perps'], ['Category', r.cat], ['Mark price', px(r.mark)], ['Oracle price', r.oracle ? px(r.oracle) : '—'], ['Mark vs oracle', r.oracle ? pct(prem) : '—'], ['Funding, per hour', (r.fund * 100).toFixed(4) + '%'],
      ['Funding, per year', (r.fund * 24 * 365 * 100).toFixed(2) + '%'], ['Open interest', usd(r.oi)], ['24h volume', usd(r.vol)], ['24h change', pct(r.ch)], ['Max leverage', r.lev + '×'], ['Margin', r.iso ? 'Isolated only' : 'Cross or isolated'], ['Size step', r.szDec != null ? (10 ** -r.szDec).toFixed(r.szDec) + ' ' + r.sym : '—'],
      ['Trade it', `<a href="https://app.hyperliquid.xyz/trade/${encodeURIComponent(r.coin)}" target="_blank" rel="noopener">app.hyperliquid.xyz ↗</a>`]];
    $('#mi').innerHTML = F.map(([a, b]) => `<div><small>${a}</small><b>${/^<a /.test(b) ? b : esc(b)}</b></div>`).join(''); }
  function movers() { if (!ALL.length) return; const L = ALL.filter(r => r.vol >= 1e6), U = L.filter(r => r.ch > 0).sort((a, b) => b.ch - a.ch).slice(0, 8), D = L.filter(r => r.ch < 0).sort((a, b) => a.ch - b.ch).slice(0, 8);
    const row = r => `<div class="mvr2" data-c="${esc(r.coin)}"><span class="mvn">${M.logo(r.coin, r.sym, 'md')}<span><b>${esc(r.sym)}</b><small>${esc(r.name === r.sym ? r.cat : r.name)}</small></span></span><span class="mu">${usd(r.vol)}</span><span class="r ${cls(r.ch)}">${pct(r.ch)}</span></div>`;
    $('#mvU').innerHTML = U.map(row).join('') || '<div class="empty">Nothing with $1M+ volume is up today.</div>'; $('#mvD').innerHTML = D.map(row).join('') || '<div class="empty">Nothing with $1M+ volume is down today.</div>'; }
  $('.mvw').addEventListener('click', e => { const r = e.target.closest('[data-c]'); if (r) { select(r.dataset.c); scrollTo({ top: 0, behavior: 'smooth' }); } });
  async function lookup(a, note, pre) {
    a = (a || '').trim().toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(a)) { $('#lout').innerHTML = '<div class="empty">That isn\'t a Hyperliquid address. It starts with 0x and has 40 characters after it.</div>'; return; }
    store.set('mrkts:addr', a); $('#lout').innerHTML = '<div class="empty">Reading positions from Hyperliquid…</div>';
    try { const { value, pos } = pre || await M.account(a); const mk = c => (BY.get(c) || {}).px, up = pos.reduce((s, p) => s + +p.unrealizedPnl, 0), mine = TRD.ok && a === TRD.addr;
      $('#lout').innerHTML = (note ? `<p class="pnote">${note}</p>` : '') + `<div class="acct"><span>Account <b>${short(a)}</b></span><span>Perp account <b>${usd(value)}</b></span><span>Open positions <b>${pos.length}</b></span><span>Unrealized <b class="${cls(up)}">${usd(up, true)}</b></span><a class="vfy" href="https://app.hyperliquid.xyz/explorer/address/${a}" target="_blank" rel="noopener">Verify on Hyperliquid ↗</a></div>` +
        (pos.length ? `<table class="tbl"><thead><tr><th>Market</th><th>Side</th><th class="r">Size</th><th class="r">Entry</th><th class="r">Mark</th><th class="r">Value</th><th class="r">Unrealized</th><th class="r">Leverage</th><th class="r">Liq.</th>${mine ? '<th></th>' : ''}</tr></thead><tbody>${pos.map(p => { const s = +p.szi;
          return `<tr><td><a class="pmk" href="?m=${encodeURIComponent(p.coin)}" data-go="${esc(p.coin)}">${M.logo(p.coin, p.coin, 'sm')}${esc(p.coin.includes(':') ? p.coin.split(':')[1] + ' · ' + p.coin.split(':')[0] : p.coin)}</a></td><td class="${s > 0 ? 'up' : 'dn'}">${s > 0 ? 'Long' : 'Short'}</td><td class="r mono">${Math.abs(s).toLocaleString('en-US', { maximumFractionDigits: 4 })}</td><td class="r mono">${px(+p.entryPx)}</td><td class="r mono">${px(mk(p.coin))}</td><td class="r mono">${usd(+p.positionValue)}</td><td class="r mono ${cls(+p.unrealizedPnl)}">${usd(+p.unrealizedPnl, true)}</td><td class="r mono">${p.leverage ? p.leverage.value + '× ' + p.leverage.type : '—'}</td><td class="r mono">${p.liquidationPx ? px(+p.liquidationPx) : '—'}</td>${mine ? `<td class="r"><button class="btn ghost xs cls" type="button" data-c="${esc(p.coin)}" data-z="${esc(p.szi)}">Close</button></td>` : ''}</tr>`; }).join('')}</tbody></table>`
          : '<div class="empty">No open positions right now.</div>') + (a === TRD.addr ? '<div class="oo" id="oo"></div>' : '');
      if (a === TRD.addr) openOrders();
    } catch (e) { $('#lout').innerHTML = '<div class="empty">Couldn\'t read that account just now. Try again in a moment.</div>'; }
  }
  $('#lf').addEventListener('submit', e => { e.preventDefault(); lookup($('#addr').value); });
  $('#lout').addEventListener('click', e => { const c = e.target.closest('.cls'); if (c) return closeAsk(c); const x = e.target.closest('.ccl'); if (x) return cancelOrd(x);
    const a = e.target.closest('[data-go]'); if (a && BY.has(a.dataset.go)) { e.preventDefault(); select(a.dataset.go); scrollTo({ top: 0, behavior: 'smooth' }); } });
  // whose positions to show: a link's ?a=, then a connected wallet, then this month's #1 trader, so the panel is never empty
  function whose() { const q = P.get('a'), c = M.conn.get(); $('#bpt [data-v="pos"]').textContent = c && !q ? 'Your positions' : 'Positions';
    if (q) { $('#addr').value = q; lookup(q); } else if (c) { $('#addr').value = c; lookup(c, 'Your connected wallet.'); } else topOne(true); }
  addEventListener('mrkts:conn', () => { whose(); trdSync(); });
  async function topOne(auto) { $('#lout').innerHTML = '<div class="empty">Finding this month\'s top traders…</div>';
    try { const d = await M.top(), T = (d.top && d.top.month || []).slice(0, 8); if (!T.length) throw 0;
      // the highest-ranked trader this month who has positions open right now, so the panel always shows a live book
      for (let i = 0; i < T.length; i++) { const t = T[i]; let acct; try { acct = await M.account(t.a); } catch (e) { continue; } if (!acct.pos.length && i < T.length - 1) continue;
        $('#addr').value = t.a; return lookup(t.a, auto ? `${i === 0 ? 'This month\'s #1 trader' : 'This month\'s #' + (i + 1) + ' trader'} on Hyperliquid, ${usd(t.pnl, true)} in 30 days${i ? ' (the first in the top ' + (i + 1) + ' with positions open right now)' : ''}. <button class="lnk" type="button" data-conn>Connect</button> to see yours.` : '', acct); }
    } catch (e) { $('#lout').innerHTML = '<div class="empty">The leaderboard isn\'t reachable right now. Paste any address above.</div>'; } }
  // the leaderboard tab: this month's top traders; click one to open their positions
  async function leaders() { try { const d = await M.top(), T = (d.top && d.top.month || []).slice(0, 12); if (!T.length) throw 0;
      $('#ldr').innerHTML = `<table class="tbl"><thead><tr><th>#</th><th>Trader</th><th class="r">Profit, 30 days</th><th class="r">Return</th><th class="r hm">Account value</th><th class="r hm">Profit, all time</th><th></th><th></th></tr></thead><tbody>${T.map((t, i) =>
        `<tr class="r1" data-a="${t.a}"><td class="mono">${i + 1}</td><td><b>${esc(t.n || short(t.a))}</b><br><small class="mono di">${short(t.a)}</small></td><td class="r mono ${cls(t.pnl)}">${usd(t.pnl, true)}</td><td class="r mono ${cls(t.roi)}">${pct(t.roi)}</td><td class="r mono hm">${usd(t.av)}</td><td class="r mono hm ${cls(t.all)}">${usd(t.all, true)}</td><td class="r"><span class="lnk">Positions →</span></td><td class="r"><a class="vfy" href="https://app.hyperliquid.xyz/explorer/address/${t.a}" target="_blank" rel="noopener" title="Open this account on Hyperliquid's explorer">Verify ↗</a></td></tr>`).join('')}</tbody></table>
        <p class="fine2">Every trader here is a real Hyperliquid account from Hyperliquid's public leaderboard. Verify opens the same address on Hyperliquid's own explorer.</p>`;
    } catch (e) { $('#ldr').innerHTML = '<div class="empty">The leaderboard isn\'t reachable right now.</div>'; } }
  $('#ldr').addEventListener('click', e => { if (e.target.closest('a.vfy')) return; const r = e.target.closest('[data-a]'); if (!r) return; $('#addr').value = r.dataset.a; lookup(r.dataset.a); $('#bpt [data-v="pos"]').click(); });
  $('#topT').addEventListener('click', async () => { $('#lout').innerHTML = '<div class="empty">Finding this month\'s top trader…</div>'; try { const d = await M.top(), t = d.top && d.top.month && d.top.month[0]; if (!t) throw 0; $('#addr').value = t.a; lookup(t.a); } catch (e) { $('#lout').innerHTML = '<div class="empty">The leaderboard isn\'t reachable right now. Try again in a moment.</div>'; } });

  // ---------- every market: the picker ----------
  let PC = 'All', PS = 'vol', PD = -1, PQ = '', PH = 0, PR = [];
  const CATS = [['All', 'All'], ['Fav', '★ Favourites'], ['Crypto', 'Crypto'], ['Stocks', 'Stocks'], ['Indices', 'Indices & ETFs'], ['Commodities', 'Commodities'], ['FX', 'FX']];
  function cats() { const n = c => c === 'All' ? ALL.length : c === 'Fav' ? FAV.length : ALL.filter(r => r.cat === c).length;
    $('#pc').innerHTML = CATS.filter(([c]) => c === 'Fav' || n(c)).map(([c, t]) => `<button data-c="${c}" class="${c === PC ? 'on' : ''}">${t}<em>${n(c)}</em></button>`).join(''); }
  function pkRows() { const q = PQ.trim().toLowerCase(), key = PS;
    const L = ALL.filter(r => (PC === 'All' || (PC === 'Fav' ? FAV.includes(r.coin) : r.cat === PC)) && (!q || r.sym.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.coin.toLowerCase().includes(q) || (r.dexName || '').toLowerCase().includes(q)));
    return L.sort((a, b) => { const x = key === 'sym' ? a.sym.localeCompare(b.sym) : (a[key] || 0) - (b[key] || 0); return key === 'sym' ? -x * PD : x * PD; }); }
  function pkRender() { PR = pkRows(); PH = Math.max(0, Math.min(PH, PR.length - 1)); $('#pn').textContent = PR.length + ' of ' + ALL.length;
    $('#pr').innerHTML = PR.length ? PR.map((r, i) => `<tr class="r1 ${i === PH ? 'hi' : ''}" data-c="${esc(r.coin)}" style="animation-delay:${Math.min(i, 16) * 16}ms"><td class="st"><button class="star ${FAV.includes(r.coin) ? 'on' : ''}" data-f="${esc(r.coin)}" aria-label="Favourite ${esc(r.sym)}">${FAV.includes(r.coin) ? '★' : '☆'}</button></td><td><span class="mk2">${M.logo(r.coin, r.sym, 'md')}<span><b>${esc(r.sym)}</b> ${dexTag(r)}<br><small>${esc(r.name === r.sym ? r.cat : r.name)}</small></span></span></td><td class="r mono" data-p="${esc(r.coin)}">${px(r.px)}</td><td class="r mono ${cls(r.ch)}">${pct(r.ch)}</td><td class="r mono">${usd(r.vol)}</td><td class="r mono hm">${usd(r.oi)}</td><td class="r mono hm ${cls(r.fund)}">${(r.fund * 24 * 365 * 100).toFixed(1)}%</td><td class="r mono hm">${r.lev}×</td></tr>`).join('')
      : `<tr><td colspan="8" class="empty">${PC === 'Fav' ? 'No favourites yet. Tap ☆ on any market.' : 'No market matches that.'}</td></tr>`; }
  function openPk(c) { if (!ALL.length) return; if (c) PC = c; cats(); PQ = ''; $('#pq').value = ''; PH = 0; pkRender(); $('#pk').hidden = false; document.body.style.overflow = 'hidden'; setTimeout(() => $('#pq').focus(), 30); }
  function closePk() { $('#pk').hidden = true; document.body.style.overflow = ''; }
  $('#mkb').addEventListener('click', () => openPk());
  $('#pkx').addEventListener('click', closePk);
  $('#pk').addEventListener('click', e => { if (e.target === $('#pk')) return closePk();
    const f = e.target.closest('[data-f]'); if (f) { toggleFav(f.dataset.f); return; }
    const c = e.target.closest('#pc button'); if (c) { PC = c.dataset.c; PH = 0; cats(); pkRender(); return; }
    const s = e.target.closest('thead button'); if (s) { if (PS === s.dataset.s) PD *= -1; else { PS = s.dataset.s; PD = -1; } $$('#pk thead button').forEach(x => x.classList.toggle('on', x === s)); pkRender(); return; }
    const tr = e.target.closest('tr.r1'); if (tr) { select(tr.dataset.c); closePk(); } });
  $('#pq').addEventListener('input', e => { PQ = e.target.value; PH = 0; pkRender(); });
  $('#pq').addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); PH = Math.max(0, Math.min(PR.length - 1, PH + (e.key === 'ArrowDown' ? 1 : -1)));
      $$('#pr tr.r1').forEach((t, i) => t.classList.toggle('hi', i === PH)); const h = $$('#pr tr.r1')[PH]; if (h) h.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && PR[PH]) { select(PR[PH].coin); closePk(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#pk').hidden) { closePk(); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || e.metaKey || e.ctrlKey || e.altKey || !$('#pk').hidden) return;
    if (e.key === '/') { e.preventDefault(); openPk(); } else if (e.key === 'f') $('#fav').click(); else if (e.key === 'b') setSide('long'); else if (e.key === 's') setSide('short');
    else if (/^[1-7]$/.test(e.key)) { const b = $$('#iv button')[+e.key - 1]; if (b) b.click(); } });

  // ---------- order flow: what was bought and what was sold, second by second ----------
  const FB = new Map(), flv = $('#flv'), fx2 = flv.getContext('2d'); let FO = 0, FM = 1, FC = 1, fsT = 0, BUB = [];
  function flowAdd(list, live) { const now = Date.now();
    for (const x of list) { const v = +x.px * +x.sz, sec = Math.floor(x.time / 1000); let b = FB.get(sec); if (!b) FB.set(sec, b = { b: 0, s: 0, n: 0 }); if (x.side === 'B') b.b += v; else b.s += v; b.n++;
      if (live && Math.abs(x.time - now) < 5000) { FO += ((x.time - now) - FO) * .2; if (v >= 250) BUB.push({ px: +x.px, v, up: x.side === 'B', t: performance.now() }); } }
    if (BUB.length > 60) BUB.splice(0, BUB.length - 60);
    const cut = Math.floor((now + FO) / 1000) - 130; FB.forEach((_, k) => { if (k < cut) FB.delete(k); }); }
  function flowDraw(t) { const d = Math.min(devicePixelRatio || 1, 2), W = flv.clientWidth, H = flv.clientHeight; if (!W || !H) return;
    if (flv.width !== Math.round(W * d) || flv.height !== Math.round(H * d)) { flv.width = Math.round(W * d); flv.height = Math.round(H * d); }
    fx2.setTransform(d, 0, 0, d, 0, 0); fx2.clearRect(0, 0, W, H);
    const now = (Date.now() + FO) / 1000, c0 = Math.floor(now), fr = now - c0, N = 90, bw = (W - 20) / N, mid = Math.round(H / 2) + .5, room = mid - 8;
    let mx = 1, cv = 0, cmx = 1; const pts = [];
    for (let i = N; i >= 0; i--) { const b = FB.get(c0 - i); if (b) mx = Math.max(mx, b.b, b.s); }
    FM += (mx - FM) * (mx > FM ? .25 : .04);
    fx2.strokeStyle = '#1d2840'; fx2.lineWidth = 1; fx2.beginPath(); fx2.moveTo(10, mid); fx2.lineTo(W - 10, mid); fx2.stroke();
    for (const q of [30, 60]) { const x = Math.round(W - 10 - (q + fr) * bw) + .5; fx2.strokeStyle = '#141d30'; fx2.beginPath(); fx2.moveTo(x, 6); fx2.lineTo(x, H - 4); fx2.stroke(); }
    for (let i = N; i >= 0; i--) { const b = FB.get(c0 - i), x = W - 10 - (i + fr + 1) * bw; if (x < 10 - bw) continue;
      if (b) { const hb = Math.min(room, b.b / FM * room), hs = Math.min(room, b.s / FM * room), w = Math.max(1, bw - 1.5);
        fx2.fillStyle = 'rgba(69,230,160,.85)'; fx2.fillRect(x, mid - hb, w, hb); fx2.fillStyle = 'rgba(255,107,120,.85)'; fx2.fillRect(x, mid + 1, w, hs); cv += b.b - b.s; }
      pts.push([x + bw / 2, cv]); cmx = Math.max(cmx, Math.abs(cv)); }
    // the running difference between what was bought and what was sold, across the window
    FC += (cmx - FC) * (cmx > FC ? .25 : .04); fx2.strokeStyle = 'rgba(242,201,76,.9)'; fx2.lineWidth = 1.5; fx2.lineJoin = 'round'; fx2.beginPath();
    pts.forEach(([x, v], j) => { const y = mid - v / FC * (room - 6); j ? fx2.lineTo(x, y) : fx2.moveTo(x, y); }); fx2.stroke();
    const lp = pts[pts.length - 1]; if (lp) { fx2.fillStyle = '#f2c94c'; fx2.beginPath(); fx2.arc(lp[0], mid - lp[1] / FC * (room - 6), 2.6, 0, 6.283); fx2.fill(); }
    if (t - fsT > 500) { fsT = t; let b = 0, s = 0, n = 0; for (let i = 0; i < 60; i++) { const q = FB.get(c0 - i); if (q) { b += q.b; s += q.s; n += q.n; } }
      $('#flS').innerHTML = `<span>Bought <b class="up">${usd(b)}</b></span><span>Sold <b class="dn">${usd(s)}</b></span><span>Net <b class="${cls(b - s)}">${usd(b - s, true)}</b></span><span><b>${n}</b> trades/min</span><span style="color:#f2c94c">— buy minus sell</span>`; } }
  // trades on the chart: every print lands as a bubble at its price and drifts back into the candles
  const cvo = $('#cvo'), og = cvo.getContext('2d'); let ovOn = false;
  function bubbles(t) { const W = cvo.clientWidth, H = cvo.clientHeight; if (!W || !H) return; const d = Math.min(devicePixelRatio || 1, 2);
    if (cvo.width !== Math.round(W * d) || cvo.height !== Math.round(H * d)) { cvo.width = Math.round(W * d); cvo.height = Math.round(H * d); ovOn = true; }
    BUB = BUB.filter(b => t - b.t < 7000);
    if (!BUB.length || !geo || view.end > .5 || AN) { if (ovOn) { og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, cvo.width, cvo.height); ovOn = false; } return; }
    og.setTransform(d, 0, 0, d, 0, 0); og.clearRect(0, 0, W, H); ovOn = true; const { T, PH, RW, hi, lo } = geo, xr = W - RW - 12;
    og.save(); og.beginPath(); og.rect(0, T, W - RW, PH); og.clip();
    for (const b of BUB) { const age = (t - b.t) / 7000, y = T + (hi - b.px) / (hi - lo) * PH, r = Math.min(W / 48, 15, 2 + Math.sqrt(b.v) / 22), x = xr - age * 140 - r, a = Math.pow(1 - age, 1.3), g0 = age < .05 ? age / .05 : 1;
      const c = b.up ? '69,230,160' : '255,107,120'; og.fillStyle = `rgba(${c},${(.2 * a).toFixed(3)})`; og.strokeStyle = `rgba(${c},${(.9 * a).toFixed(3)})`; og.lineWidth = 1.2;
      og.beginPath(); og.arc(x, y, r * (.4 + .6 * g0), 0, 6.283); og.fill(); og.stroke(); }
    og.restore(); }
  // ---------- big trades on the busiest books, grouped by order, as they print ----------
  const WG = new Map(), WSN = new Set(), WN = []; let WMIN = 5e4, WLIVE = 0;
  function whales() { const top = ALL.slice(0, 24); $('#whT').textContent = `the ${top.length} busiest markets`; $('#whM').textContent = 'over ' + usd(WMIN);
    top.forEach(r => M.ws.sub({ type: 'trades', coin: r.coin }, d => whaleIn(r, d)));
    setInterval(whaleFlush, 300); setInterval(whaleTune, 10000);
    setTimeout(() => { if (!WLIVE && !M.ws.up()) $('#whl').innerHTML = '<div class="empty">Big trades stream over Hyperliquid\'s websocket, which this browser can\'t reach right now.</div>'; }, 15000); }
  function whaleIn(r, list) { const now = Date.now();
    for (const x of list) { const id = x.coin + '#' + (x.tid != null ? x.tid : x.time + x.px + x.sz); if (WSN.has(id)) continue; WSN.add(id); if (now - x.time > 120000) continue;
      const tk = (x.users || [])[x.side === 'B' ? 0 : 1] || '', k = r.coin + '|' + x.side + '|' + tk; let g = WG.get(k);
      if (!g) WG.set(k, g = { r, side: x.side, tk, n: 0, sz: 0, t: x.time, last: now }); g.n += +x.px * +x.sz; g.sz += +x.sz; g.last = now; }
    if (WSN.size > 40000) WSN.clear(); }
  function whaleFlush() { const now = Date.now(), out = [];
    WG.forEach((g, k) => { if (now - g.last < 320) return; WG.delete(k); WN.push([now, g.n]); if (g.n >= WMIN) out.push(g); });
    out.sort((a, b) => b.n - a.n).slice(0, 6).sort((a, b) => a.t - b.t).forEach(whaleRow); }
  function whaleRow(g) { const el = $('#whl'); if (!WLIVE) el.textContent = ''; WLIVE++;
    const d = document.createElement('div'); d.className = 'wr nw ' + g.side + (g.n >= WMIN * 8 ? ' huge' : ''); d.dataset.c = g.r.coin;
    d.innerHTML = `<i style="width:${Math.min(100, 14 + Math.log10(g.n / WMIN + 1) * 70).toFixed(0)}%"></i>${M.logo(g.r.coin, g.r.sym, 'sm')}<b>${esc(g.r.sym)}</b><span class="sd">${g.side === 'B' ? 'Buy' : 'Sell'}</span><span class="wn">${usd(g.n)}</span><span class="r wp">${px(g.n / g.sz)}</span>`
      + (g.tk ? `<a class="wa" data-a="${esc(g.tk)}" href="?m=${encodeURIComponent(g.r.coin)}&a=${esc(g.tk)}" title="Open this trader's positions">${short(g.tk)}</a>` : '<span></span>') + `<span class="r mu">${new Date(g.t).toISOString().slice(11, 19)}</span>`;
    el.prepend(d); while (el.children.length > 28) el.lastChild.remove(); }
  // aim for about one big trade every two seconds: the bar is whatever the 25th biggest order of the last minute was
  function whaleTune() { const now = Date.now(); while (WN.length && WN[0][0] < now - 60000) WN.shift(); if (WN.length < 12) return;
    const v = WN.map(x => x[1]).sort((a, b) => b - a), k = v[Math.min(v.length - 1, 24)], p = 10 ** Math.floor(Math.log10(Math.max(1, k))), m = k / p;
    WMIN = Math.max(1e4, Math.min(5e6, (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p)); $('#whM').textContent = 'over ' + usd(WMIN); }
  $('#whl').addEventListener('click', e => { const a = e.target.closest('.wa');
    if (a) { e.preventDefault(); $('#addr').value = a.dataset.a; $('#bpt [data-v="pos"]').click(); lookup(a.dataset.a, 'A trader from the big trades feed, live from Hyperliquid.'); $('.bp').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const r = e.target.closest('.wr'); if (r && BY.has(r.dataset.c)) { select(r.dataset.c); scrollTo({ top: 0, behavior: 'smooth' }); } });
  // ---------- the market map ----------
  let MC = 'All'; const MT = new Map();
  function squarify(items, x, y, w, h) { const out = []; let rest = items;
    while (rest.length && w > 0 && h > 0) { const short2 = Math.min(w, h), total = rest.reduce((a, b) => a + b.v, 0), sc = w * h / total; let row = [], best = Infinity, sum = 0, i = 0;
      while (i < rest.length) { const a = rest[i].v * sc, s2 = sum + a, mxv = Math.max(a, ...row.map(q => q.v * sc)), mnv = Math.min(a, ...row.map(q => q.v * sc)), ratio = Math.max(short2 * short2 * mxv / (s2 * s2), s2 * s2 / (short2 * short2 * mnv));
        if (ratio > best) break; best = ratio; row.push(rest[i]); sum = s2; i++; }
      const side = sum / short2; let off = 0;
      for (const it of row) { const len = it.v * sc / side; out.push(w >= h ? { it, x, y: y + off, w: side, h: len } : { it, x: x + off, y, w: len, h: side }); off += len; }
      if (w >= h) { x += side; w -= side; } else { y += side; h -= side; } rest = rest.slice(row.length); }
    return out; }
  function tint(t, r) { const k = Math.min(1, Math.abs(r.ch) / .06), a = (.14 + .64 * Math.sqrt(k)).toFixed(3); t.style.backgroundColor = r.ch >= 0 ? `rgba(28,170,112,${a})` : `rgba(218,70,88,${a})`; }
  function mapDraw() { const box = $('#map'), W = box.clientWidth, H = box.clientHeight; if (!W || !H || !ALL.length) return;
    const L = ALL.filter(r => (MC === 'All' || r.cat === MC) && r.vol > 0).slice(0, (MC === 'All' ? 64 : 40) * (W < 600 ? .55 : 1) | 0), keep = new Set();
    squarify(L.map(r => ({ r, v: Math.pow(r.vol, .55) })), 0, 0, W, H).forEach(({ it, x, y, w, h }, i) => { const r = it.r; keep.add(r.coin); let t = MT.get(r.coin);
      if (!t) { t = document.createElement('div'); t.className = 'mt'; t.dataset.c = r.coin; t.style.animationDelay = Math.min(i, 40) * 14 + 'ms'; box.append(t); MT.set(r.coin, t); }
      const fs = Math.max(10, Math.min(22, w / (r.sym.length * .62 + 1.6), h / 3.4)), base = fs * 1.83 + 6, lg = w > 96 && base + fs * 1.9 + 3 <= h - 12, pe = w > 104 && base + 14 + (lg ? fs * 1.9 + 3 : 0) <= h - 10;
      Object.assign(t.style, { left: x + 1 + 'px', top: y + 1 + 'px', width: Math.max(0, w - 2) + 'px', height: Math.max(0, h - 2) + 'px' }); t.style.setProperty('--fs', fs.toFixed(1) + 'px');
      t.classList.toggle('sm', w < 72 || h < 48); t.classList.toggle('xs', w < 46 || h < 30); t.classList.toggle('nt', w < 30 || h < 20); t.title = `${r.name} · ${usd(r.vol)} traded in 24h · ${pct(r.ch)}`;
      t.innerHTML = `${lg ? M.logo(r.coin, r.sym) : ''}<b>${esc(r.sym)}</b><span>${pct(r.ch)}</span>${pe ? `<em>${px(r.px)}</em>` : ''}`; tint(t, r); });
    MT.forEach((t, c) => { if (!keep.has(c)) { t.remove(); MT.delete(c); } }); $('#mapN').textContent = `${L.length} markets · size is 24h volume, colour is 24h change`; }
  function mapTick(r) { const t = MT.get(r.coin); if (!t) return; const sp = t.querySelector(':scope > span:not(.ic)'), em = t.querySelector('em'); if (sp) sp.textContent = pct(r.ch); if (em) em.textContent = px(r.px); tint(t, r);
    if (!M.RM) t.animate([{ filter: 'brightness(1.55)' }, { filter: 'brightness(1)' }], { duration: 700, easing: 'ease-out' }); }
  $('#map').addEventListener('click', e => { const t = e.target.closest('.mt'); if (t && BY.has(t.dataset.c)) { select(t.dataset.c); scrollTo({ top: 0, behavior: 'smooth' }); } });
  $('#mapC').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; MC = b.dataset.c; $$('#mapC button').forEach(x => x.classList.toggle('on', x === b)); MT.forEach(t => t.remove()); MT.clear(); mapDraw(); });
  // one clock for everything that moves continuously
  let LT = 0; (function loop(t) { requestAnimationFrame(loop); if (document.hidden || t - LT < 33) return; LT = t; flowDraw(t); if (!M.RM) bubbles(t); })(performance.now());

  // ---------- trading on Hyperliquid, from this terminal ----------
  // Your wallet approves a trading key once (one of Hyperliquid's API wallets, named "mrkts"). The key is made in this
  // browser and stays in it: it can place and cancel orders on your account, and Hyperliquid never lets it move or withdraw
  // funds. Orders are signed here and go straight to Hyperliquid's exchange API; nothing passes through mrkts' servers.
  const EXCH = 'https://api.hyperliquid.xyz/exchange', AGENT = 'mrkts';
  const TRD = { addr: null, key: null, ok: false, busy: false, aad: null, pos: null, wd: null, lastN: 0, prov: null };
  const wireS = x => { const t = (+x).toFixed(8).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); return t === '-0' ? '0' : t; };
  function pxWire(p, szDec, dir) { if (!(p > 0)) return null; const mag = Math.floor(Math.log10(p)); let dec = Math.min(Math.max(0, 6 - szDec), 4 - mag); if (dec < 0) dec = 0;
    const f = 10 ** dec, n = p * f; return wireS((dir > 0 ? Math.ceil(n - 1e-7) : dir < 0 ? Math.floor(n + 1e-7) : Math.round(n)) / f); }
  function szWire(sz, szDec) { const f = 10 ** szDec, v = Math.floor(sz * f + 1e-7) / f; return v > 0 ? wireS(v) : null; }
  const kget = a => { try { const v = JSON.parse(localStorage.getItem('mrkts:agent:' + a)); return v && v.pk && v.a ? v : null; } catch (e) { return null; } };
  const kset = (a, v) => { try { v ? localStorage.setItem('mrkts:agent:' + a, JSON.stringify(v)) : localStorage.removeItem('mrkts:agent:' + a); } catch (e) { } };
  const nonce = () => (TRD.lastN = Math.max(Date.now(), TRD.lastN + 1));
  async function post(action, signature, n) { const r = await fetch(EXCH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, nonce: n, signature, vaultAddress: null }) });
    let j = null; try { j = await r.json(); } catch (e) { } if (!j) throw new Error('Hyperliquid answered ' + r.status + '.'); return j; }
  const errOf = j => typeof (j && j.response) === 'string' ? j.response : 'Hyperliquid rejected the request.';
  async function l1(action) { if (!TRD.key || typeof HLX === 'undefined') throw new Error('Trading isn\'t on in this browser yet.'); const n = nonce(), j = await post(action, HLX.signL1(TRD.key.pk, action, n, true), n);
    if (j.status !== 'ok') throw new Error(errOf(j)); return j.response; }
  // is this browser's key still approved for the connected account?
  async function trdSync() { const a = M.conn.get(), p = M.provider(); TRD.addr = a; TRD.prov = p; TRD.key = a ? kget(a) : null; TRD.ok = false;
    if (p && !p.__mrkts) { p.__mrkts = 1; try { p.on && p.on('accountsChanged', acc => { const x = (acc && acc[0] || '').toLowerCase(); if (x && x !== M.conn.get()) M.setConn(x, M.conn.wallet(), localStorage.getItem('mrkts:wrdns')); }); } catch (e) { } }
    if (a && TRD.key) { try { const L = await M.info({ type: 'extraAgents', user: a }); TRD.ok = Array.isArray(L) ? L.some(x => (x.address || '').toLowerCase() === TRD.key.a.toLowerCase()) : true; } catch (e) { TRD.ok = true; } }
    $('#tOff').hidden = !TRD.key; ticket(); acctLoad(); }
  // what you hold and can trade in the market you're on
  async function acctLoad() { const a = TRD.addr, r = R; if (!a || !r) { TRD.aad = TRD.pos = TRD.wd = null; return paintAcct(); } const coin = r.coin;
    try { const [d, st] = await Promise.all([M.info({ type: 'activeAssetData', user: a, coin }).catch(() => null), M.info(r.dex ? { type: 'clearinghouseState', user: a, dex: r.dex } : { type: 'clearinghouseState', user: a }).catch(() => null)]);
      if (a !== TRD.addr || !R || R.coin !== coin) return; TRD.aad = d; TRD.wd = st ? +st.withdrawable : null;
      const p = st && (st.assetPositions || []).map(x => x.position).find(x => x.coin === coin && +x.szi); TRD.pos = p || null; } catch (e) { }
    paintAcct(); }
  function paintAcct() { const el = $('#tAcct'); if (!TRD.addr) { el.hidden = true; return; } el.hidden = false; const d = TRD.aad, p = TRD.pos, s = p ? +p.szi : 0;
    const was = el.dataset.k, k = TRD.addr + (R ? R.coin : ''); el.dataset.k = k;
    el.innerHTML = `<div><span>Available${R && R.dex ? ' on ' + esc(R.dexName) : ''}</span><b class="mono" data-v="${TRD.wd != null ? TRD.wd : ''}">${TRD.wd != null ? usd2(TRD.wd) : '—'}</b></div>`
      + `<div><span>Position</span><b class="mono ${p ? (s > 0 ? 'up' : 'dn') : ''}">${p ? (s > 0 ? 'Long ' : 'Short ') + Math.abs(s).toLocaleString('en-US', { maximumFractionDigits: 6 }) : 'None'}</b></div>`
      + `<div><span>Your leverage</span><b class="mono">${d && d.leverage ? d.leverage.value + '× ' + d.leverage.type : '—'}</b></div>`
      + `<div><span>Trading</span><b class="${TRD.ok ? 'up' : 'mu'}">${TRD.ok ? '<i class="tdot"></i>On' : M.provider() ? 'Off' : 'Needs a wallet'}</b></div>`;
    if (was !== k && TRD.wd != null && !M.RM) M.countTo($('#tAcct b[data-v]'), TRD.wd, usd2, 900); }
  function cta() { const b = $('#tGo'), r = R; if (!b || !r) return; let k, t;
    if (!M.conn.get()) { k = 'conn'; t = 'Connect wallet to trade'; } else if (!M.provider()) { k = 'conn'; t = 'Connect a wallet to trade'; } else if (!TRD.ok) { k = 'enable'; t = 'Enable trading'; }
    else { k = 'order'; t = `${SIDE === 'long' ? 'Long' : 'Short'} ${esc(r.sym)}${OT === 'limit' ? ' · limit' : ''}`; }
    if (b.dataset.k !== k || b.dataset.t !== t) { b.dataset.k = k; b.dataset.t = t; b.innerHTML = `<span>${t}</span>`; }
    b.classList.toggle('short', k === 'order' && SIDE === 'short'); b.classList.toggle('busy', TRD.busy); b.disabled = TRD.busy; }
  $('#tGo').addEventListener('click', e => { const b = e.currentTarget, k = b.dataset.k; ripple(b, e); if (k === 'conn') return M.cxOpen(); if (k === 'enable') return enable(); if (k === 'order') return ask(); });
  $('#tOff').addEventListener('click', () => { if (!TRD.addr) return; kset(TRD.addr, null); toast('Trading is off in this browser. The key is deleted here; approve again any time.', 'info'); trdSync(); });
  // one signature from your wallet approves the key; mrkts checks it's really your address before sending it
  async function enable() { const prov = M.provider(); if (!prov || TRD.busy) return; TRD.busy = true; cta(); const t0 = toast('Check your wallet: approve mrkts\' trading key on Hyperliquid.', 'info', 0);
    try { const acc = await prov.request({ method: 'eth_requestAccounts' }), a = (acc && acc[0] || '').toLowerCase(); if (!/^0x[0-9a-f]{40}$/.test(a)) throw new Error('Your wallet didn\'t share an account.');
      if (a !== TRD.addr) { M.setConn(a, M.conn.wallet(), localStorage.getItem('mrkts:wrdns')); TRD.addr = a; }
      const chainId = parseInt(await prov.request({ method: 'eth_chainId' }), 16), pk = HLX.newKey(), agent = HLX.addressOf(pk), n = Date.now();
      const msg = { hyperliquidChain: 'Mainnet', agentAddress: agent, agentName: AGENT, nonce: n }, raw = await prov.request({ method: 'eth_signTypedData_v4', params: [a, JSON.stringify(HLX.userTyped('HyperliquidTransaction:ApproveAgent', chainId, msg))] });
      const sig = HLX.splitSig(raw); if (HLX.recover(HLX.userDigest('HyperliquidTransaction:ApproveAgent', chainId, msg), sig) !== a) throw new Error('That signature isn\'t from ' + short(a) + '. Switch your wallet to that account and try again.');
      const j = await post({ type: 'approveAgent', signatureChainId: '0x' + chainId.toString(16), hyperliquidChain: 'Mainnet', agentAddress: agent, agentName: AGENT, nonce: n }, sig, n);
      if (j.status !== 'ok') throw new Error(errOf(j));
      kset(a, { pk, a: agent, t: n }); TRD.key = { pk, a: agent, t: n }; TRD.ok = true; $('#tOff').hidden = false; toast('Trading is on. Orders are signed in this browser and go straight to Hyperliquid.', 'ok');
    } catch (x) { toast(x && x.code === 4001 ? 'Cancelled in your wallet.' : String((x && x.message) || 'Couldn\'t turn trading on.').slice(0, 240), 'err'); }
    dismiss(t0); TRD.busy = false; ticket(); acctLoad(); }
  // the order, worked out from the ticket and the live book
  function plan() { const r = R; if (!r || r.ai == null) return { err: 'This market can\'t be traded from here yet.' };
    const S = Math.max(0, +$('#tSz').value || 0), L = Math.max(1, Math.min(r.lev, Math.round(+$('#tLv').value || 1))), isBuy = SIDE === 'long', ro = $('#tRo').checked;
    const lv = BOOK && BOOK.levels, bb = lv && lv[0][0] ? +lv[0][0].px : 0, ba = lv && lv[1][0] ? +lv[1][0].px : 0, mid = bb && ba ? (bb + ba) / 2 : r.px; let p, tif, slip = 0;
    if (OT === 'market') { tif = 'Ioc'; const side = lv ? (isBuy ? lv[1] : lv[0]) : [], need = S / mid; let got = 0, worst = mid; for (const l of side) { got += +l.sz; worst = +l.px; if (got >= need) break; }
      const lim = isBuy ? Math.max(worst, mid) * 1.008 : Math.min(worst, mid) * .992, ref = isBuy ? Math.min(lim, mid * 1.05) : Math.max(lim, mid * .95); slip = Math.abs(ref - mid) / mid; p = pxWire(ref, r.szDec, isBuy ? 1 : -1); }
    else { tif = $('#tPo').checked ? 'Alo' : 'Gtc'; const lp = +$('#tPx').value; if (!(lp > 0)) return { err: 'Set a limit price.' }; p = pxWire(lp, r.szDec, 0); }
    const at = OT === 'market' ? mid : +p, sz = szWire(S / at, r.szDec); if (!S) return { err: 'Set a size.' }; if (!sz) return { err: 'That size is below the smallest step for ' + r.sym + '.' };
    const usdN = +sz * at; if (usdN < 10 && !ro) return { err: 'Hyperliquid\'s smallest order is $10.' };
    return { r, isBuy, sz, p, tif, ro, lev: L, cross: !r.iso, slip, usd: usdN, a: r.ai }; }
  let PEND = null;
  function ask() { const o = plan(); if (o.err) { toast(o.err, 'err'); return; } PEND = o;
    $('#tCfT').innerHTML = `${o.isBuy ? '<b class="up">Buy</b>' : '<b class="dn">Sell</b>'} <b>${o.sz} ${esc(o.r.sym)}</b> ${o.tif === 'Ioc' ? 'at market' : 'at ' + px(+o.p)}<small>${o.tif === 'Ioc' ? 'Fills now, at worst ' + px(+o.p) + ' (' + (o.slip * 100).toFixed(2) + '% from mid)' : o.tif === 'Alo' ? 'Post only: rests on the book or is cancelled' : 'Rests on the book until it fills or you cancel'} · about ${usd2(o.usd)} · ${o.lev}× ${o.cross ? 'cross' : 'isolated'}${o.ro ? ' · reduce only' : ''}</small>`;
    $('#tAct').hidden = true; $('#tCf').hidden = false; $('#tCfY').focus(); }
  $('#tCfN').addEventListener('click', () => { PEND = null; $('#tCf').hidden = true; $('#tAct').hidden = false; });
  $('#tCfY').addEventListener('click', e => { const o = PEND; PEND = null; ripple(e.currentTarget, e); $('#tCf').hidden = true; $('#tAct').hidden = false; if (o) place(o); });
  async function place(o) { if (TRD.busy) return; TRD.busy = true; cta(); const t0 = toast(`Sending: ${o.isBuy ? 'buy' : 'sell'} ${o.sz} ${o.r.sym}…`, 'info', 0);
    try { const cur = TRD.aad && TRD.aad.leverage, hold = TRD.pos && +TRD.pos.szi, cross = hold && cur ? cur.type === 'cross' : o.cross;
      if (!o.ro && (!cur || +cur.value !== o.lev || (cur.type === 'cross') !== cross)) await l1({ type: 'updateLeverage', asset: o.a, isCross: cross, leverage: o.lev });
      const res = await l1({ type: 'order', orders: [{ a: o.a, b: o.isBuy, p: o.p, s: o.sz, r: o.ro, t: { limit: { tif: o.tif } } }], grouping: 'na' }), st = res && res.data && res.data.statuses && res.data.statuses[0];
      if (st && st.filled) { toast(`Filled: ${o.isBuy ? 'bought' : 'sold'} ${st.filled.totalSz} ${o.r.sym} at ${px(+st.filled.avgPx)}`, 'ok'); burst(o.isBuy); }
      else if (st && st.resting) toast(`On the book: ${o.isBuy ? 'buy' : 'sell'} ${o.sz} ${o.r.sym} at ${px(+o.p)}`, 'ok');
      else if (st && st.error) toast(st.error, 'err'); else toast('Hyperliquid took the order.', 'ok');
    } catch (x) { toast(String((x && x.message) || 'The order didn\'t go through.').slice(0, 240), 'err'); }
    dismiss(t0); TRD.busy = false; cta(); setTimeout(() => { acctLoad(); if (BPV === 'pos' && TRD.addr && $('#addr').value.toLowerCase() === TRD.addr) lookup(TRD.addr); }, 700); }
  // close a whole position at market (reduce only), after a second tap to confirm
  async function closeAsk(b) { if (!TRD.ok || TRD.busy) return; if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Tap to close'; setTimeout(() => { if (b.isConnected) { b.classList.remove('sure'); b.textContent = 'Close'; } }, 3500); return; }
    const r = BY.get(b.dataset.c), szi = +b.dataset.z; if (!r || r.ai == null || !szi) return toast('This position can\'t be closed from here; use Hyperliquid.', 'err');
    const isBuy = szi < 0, mid = r.px, o = { r, isBuy, sz: wireS(Math.abs(szi)), p: pxWire(isBuy ? mid * 1.04 : mid * .96, r.szDec, isBuy ? 1 : -1), tif: 'Ioc', ro: true, lev: 1, cross: !r.iso, a: r.ai };
    b.disabled = true; b.textContent = 'Closing…'; await place(o); }
  async function openOrders() { const el = $('#oo'), a = TRD.addr; if (!el || !a) return;
    try { const all = (await Promise.all(M.live().map(dex => M.info(dex ? { type: 'frontendOpenOrders', user: a, dex } : { type: 'frontendOpenOrders', user: a }).catch(() => [])))).flat();
      if (!$('#oo')) return; if (!all.length) { el.innerHTML = '<h4>Open orders</h4><div class="empty">No open orders.</div>'; return; }
      el.innerHTML = `<h4>Open orders</h4><table class="tbl"><thead><tr><th>Market</th><th>Side</th><th class="r">Price</th><th class="r">Size</th><th class="r">Type</th><th class="r">Placed</th>${TRD.ok ? '<th></th>' : ''}</tr></thead><tbody>${all.map(o => `<tr><td>${M.logo(o.coin, o.coin, 'sm')} <b>${esc(o.coin.replace(/^.*:/, ''))}</b></td><td class="${o.side === 'B' ? 'up' : 'dn'}">${o.side === 'B' ? 'Buy' : 'Sell'}${o.reduceOnly ? ' · reduce' : ''}</td><td class="r mono">${px(+o.limitPx)}</td><td class="r mono">${esc(o.sz)}</td><td class="r mono">${esc(o.orderType || 'Limit')}</td><td class="r mono mu">${new Date(o.timestamp).toISOString().slice(5, 16).replace('T', ' ')}</td>${TRD.ok ? `<td class="r"><button class="btn ghost xs ccl" type="button" data-c="${esc(o.coin)}" data-o="${o.oid}">Cancel</button></td>` : ''}</tr>`).join('')}</tbody></table>`;
    } catch (e) { el.innerHTML = ''; } }
  async function cancelOrd(b) { if (!TRD.ok || TRD.busy) return; const r = BY.get(b.dataset.c); if (!r || r.ai == null) return; b.disabled = true; b.textContent = 'Cancelling…';
    try { const res = await l1({ type: 'cancel', cancels: [{ a: r.ai, o: +b.dataset.o }] }), st = res && res.data && res.data.statuses && res.data.statuses[0]; if (st && st.error) throw new Error(st.error); toast('Order cancelled.', 'ok'); b.closest('tr').classList.add('gone'); setTimeout(openOrders, 500); }
    catch (x) { toast(String(x.message || x).slice(0, 200), 'err'); b.disabled = false; b.textContent = 'Cancel'; } }
  // ---------- small motion: toasts, ripples, a burst on a fill ----------
  function toast(msg, kind = 'info', ms = 6500) { const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = `<i></i><span>${esc(msg)}</span>${ms ? `<b style="animation-duration:${ms}ms"></b>` : ''}`;
    box.append(t); requestAnimationFrame(() => t.classList.add('in')); if (ms) setTimeout(() => dismiss(t), ms); t.addEventListener('click', () => dismiss(t)); while (box.children.length > 4) box.firstChild.remove(); return t; }
  function dismiss(t) { if (!t || !t.isConnected) return; t.classList.remove('in'); t.classList.add('out'); setTimeout(() => t.remove(), 320); }
  function ripple(b, e) { if (M.RM || !b) return; const r = b.getBoundingClientRect(), d = document.createElement('i'); d.className = 'rip'; d.style.left = ((e && e.clientX ? e.clientX : r.left + r.width / 2) - r.left) + 'px'; d.style.top = ((e && e.clientY ? e.clientY : r.top + r.height / 2) - r.top) + 'px'; b.append(d); setTimeout(() => d.remove(), 700); }
  function burst(up) { if (M.RM) return; const k = $('#tk'); k.classList.remove('fill-up', 'fill-dn'); void k.offsetWidth; k.classList.add(up ? 'fill-up' : 'fill-dn'); }
  // tabs and segmented controls: a pill slides to the one you pick
  function slider(box) { if (!box || box.__sl) return; box.__sl = 1; const pill = document.createElement('i'); pill.className = 'slp'; box.prepend(pill); box.classList.add('sl');
    const put = (instant) => { const b = box.querySelector('button.on'); if (!b || !b.offsetWidth) { pill.style.opacity = 0; return; } pill.style.opacity = 1; if (instant) pill.style.transition = 'none';
      pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px'; pill.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; if (instant) { void pill.offsetWidth; pill.style.transition = ''; } };
    new MutationObserver(() => put(false)).observe(box, { subtree: true, attributes: true, attributeFilter: ['class'] }); addEventListener('resize', () => put(true)); requestAnimationFrame(() => put(true)); setTimeout(() => put(true), 400); }
  ['#iv', '#ct', '#bt', '#ot', '#bpt', '#mapC'].forEach(q => slider($(q)));

  // ---------- live ----------
  // The market you're on streams over Hyperliquid's websocket: its book, its trades, its candles and its stats, as they
  // happen, and every market's price streams too. Each stream falls back to polling while the socket is down or quiet.
  let SB = null, ST = null, SK = null, SC = null, SQ = null, bq = 0; let MQ = {}, mqT = 0;
  const off = h => { if (h) h.off(); };
  let bt = 0; function beat() { const n = performance.now(), i = $('.bkh .live i'); if (!i || M.RM || n - bt < 260) return; bt = n; i.animate([{ transform: 'scale(1.8)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); }
  function subBook() { off(SB); const coin = SEL; if (!coin) return; SB = M.ws.sub(GRP ? { type: 'l2Book', coin, nSigFigs: GRP, fast: true } : { type: 'l2Book', coin, fast: true }, d => { if (coin !== SEL || !d.levels) return; BOOK = d; beat(); renderBook(); depth(); ticket(); }); }
  function subTrades() { off(ST); const coin = SEL; if (!coin) return; ST = M.ws.sub({ type: 'trades', coin }, d => { if (coin === SEL) addTrades(d, true); }); }
  function subCandle() { off(SK); const coin = SEL, iv = IV; if (!coin) return; SK = M.ws.sub({ type: 'candle', coin, interval: iv }, d => { if (coin !== SEL || iv !== IV || !K.length) return;
    const c = { t: d.t, o: +d.o, h: +d.h, l: +d.l, c: +d.c, v: +d.v }, L = K[K.length - 1]; if (c.t === L.t) K[K.length - 1] = c; else if (c.t > L.t) { K.push(c); if (view.end > 0) view.end++; } else return;
    MA20 = sma(20); MA50 = sma(50); if (!AN) draw(); }); }
  function subCtx() { off(SC); const coin = SEL; if (!coin) return; SC = M.ws.sub({ type: 'activeAssetCtx', coin }, d => { const x = d.ctx, r = BY.get(coin); if (!x || !r) return;
    const mk = +x.markPx || r.mark; r.mark = mk; r.oracle = +x.oraclePx || r.oracle; if (x.funding != null) r.fund = +x.funding; if (x.openInterest != null) r.oi = +x.openInterest * mk; r.vol = +x.dayNtlVlm || r.vol; r.prev = +x.prevDayPx || r.prev;
    if (coin === SEL) { head(); if (BPV === 'info') info(); } }); }
  // the best bid and ask of the market you're on, several times a second: its price moves with them
  function subBbo() { off(SQ); const coin = SEL; if (!coin) return; SQ = M.ws.sub({ type: 'bbo', coin }, d => { const [b, a] = d.bbo || [], n = performance.now(); if (coin !== SEL || !b || !a || n - bq < 250) return; bq = n; price(R, (+b.px + +a.px) / 2); }); }
  // prices: the market you're on moves on every update; everything else on screen catches up about once a second
  function onMids(mids) { const r0 = R; if (r0 && mids[r0.coin] != null) price(r0, +mids[r0.coin]); Object.assign(MQ, mids); if (!mqT) mqT = setTimeout(flushMids, 1000); }
  function flushMids() { mqT = 0; const q = MQ; MQ = {}; for (const r of ALL) { if (r === R || q[r.coin] == null) continue; price(r, +q[r.coin]); } }
  function price(r, v) { if (!(v > 0) || v === r.px) return; const dir = v - r.px; r.px = v; r.ch = r.prev ? (v - r.prev) / r.prev : r.ch;
    $$(`[data-p="${CSS.escape(r.coin)}"]`).forEach(el => { roll(el, px(v)); if (el.closest('.strip')) flash(el, dir); }); mapTick(r); $$(`[data-ch="${CSS.escape(r.coin)}"]`).forEach(el => { el.textContent = pct(r.ch); el.className = cls(r.ch); });
    if (r.coin === SEL) { roll($('#hPx'), px(v)); flash($('#hPx'), dir); tick(dir); const c = $('#hCh'); c.textContent = pct(r.ch); c.className = 'mono ' + cls(r.ch); const k = K[K.length - 1]; if (k && quiet(SK, 5000)) { k.c = v; k.h = Math.max(k.h, v); k.l = Math.min(k.l, v); if (!AN) draw(); } } }
  function tick(dir) { const a = $('#hDir'); if (!a || !dir) return; a.className = 'hdir ' + (dir > 0 ? 'up' : 'dn'); a.textContent = dir > 0 ? '▲' : '▼'; if (!M.RM) a.animate([{ transform: `translateY(${dir > 0 ? 6 : -6}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); }
  async function poll() { let mid; try { mid = await M.mids(); } catch (e) { return; } onMids(mid); }
  async function ctx() { if (!R) return; const dex = R.dex; try { const [meta, c] = await M.info(dex ? { type: 'metaAndAssetCtxs', dex } : { type: 'metaAndAssetCtxs' });
    meta.universe.forEach((u, i) => { const r = BY.get(u.name), x = c[i]; if (!r || !x) return; const mk = +x.markPx || r.mark; r.mark = mk; r.oracle = +x.oraclePx || r.oracle; r.fund = +x.funding || 0; r.oi = (+x.openInterest || 0) * mk; r.vol = +x.dayNtlVlm || r.vol; r.prev = +x.prevDayPx || r.prev; });
    head(); if (BPV === 'info') info(); ticket(); } catch (e) { } }
  const quiet = (h, ms) => !(h && h.fresh(ms));
  let tpoll = 0;
  setInterval(() => { if (live() && SEL) poll(); }, 3000);
  setInterval(() => { if (live() && SEL && quiet(SB, 6000)) bookNow(); }, 2000);
  setInterval(() => { if (!live() || !SEL || BV !== 'trades') return; const up = M.ws.up(); if (!quiet(ST, up ? 30000 : 6000) || (up && Date.now() - tpoll < 10000)) return; tpoll = Date.now(); tradesNow(); }, 2500);
  setInterval(() => { if (live() && SEL && quiet(SK, 30000)) tailCandles(); }, 15000);
  setInterval(() => { if (live() && SEL) ctx(); }, 60000);
  setInterval(() => { if (live() && SEL) day(); }, 300000);
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { draw(); renderBook(); depth(); fdraw(); mapDraw(); }); });
  init();
})();
