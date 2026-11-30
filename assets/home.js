// mrkts home: hero, live tape, the world's exchange clock, the live board, the heat strip,
// this month's top traders, the Elysium flow. Every number is read live from Hyperliquid.
// key figures: each row counts up the first time it comes into view
(() => {
  const { $$, countTo } = M, seen = new WeakSet();
  M.kset = (id, v, fmt, em, cl) => { const el = document.getElementById(id); if (!el) return;
    if (em != null) { const e = document.getElementById(id + 'e'); if (e) e.textContent = em; } if (cl != null) el.className = 'mono ' + cl;
    if (typeof v !== 'number' || !isFinite(v)) { el.textContent = String(v); return; }
    el._v = v; el._f = fmt; const row = el.closest('.kf');
    if (!row || seen.has(row)) { if (el._done) el.textContent = fmt(v); else { el._done = 1; countTo(el, v, fmt, 1100); } } };
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; seen.add(e.target);
    $$('b', e.target).forEach(b => { if (b._f && !b._done) { b._done = 1; countTo(b, b._v, b._f, 1400); } }); io.unobserve(e.target); }), { threshold: .3 });
  $$('.kf').forEach(k => io.observe(k));
})();

(() => {
  const { $, $$, esc, RM, px, pct, usd, short, cls, roll, countTo, flash, spark, mark } = M;

  // hero title words rise in one by one
  $$('.ht .w').forEach((w, i) => setTimeout(() => w.classList.add('in'), 200 + i * 150));

  // glints on the water: short horizontal sparks that breathe
  const cv = $('#glint'), g = cv.getContext('2d'); let GL = [], gw = 0, gh = 0, heroOn = true;
  function sizeGlint() { const d = Math.min(devicePixelRatio || 1, 1.5); gw = cv.clientWidth; gh = cv.clientHeight; cv.width = gw * d; cv.height = gh * d; g.setTransform(d, 0, 0, d, 0, 0);
    GL = Array.from({ length: Math.round(gw / 15) }, () => ({ x: Math.random() * gw, y: Math.pow(Math.random(), 1.6) * gh, w: 2 + Math.random() * 14, s: .4 + Math.random() * 1.6, p: Math.random() * 6.28 })); }
  function drawGlint(t) { g.clearRect(0, 0, gw, gh); for (const q of GL) { const a = Math.max(0, Math.sin(t / 1000 * q.s + q.p)) ** 4 * (.12 + .32 * (q.y / gh));
    if (a < .02) continue; g.fillStyle = `rgba(255,226,206,${a.toFixed(3)})`; g.fillRect(q.x - q.w / 2, q.y, q.w, 1); } }
  if (!RM) { sizeGlint(); addEventListener('resize', sizeGlint); let last = 0;
    new IntersectionObserver(e => heroOn = e[0].isIntersecting).observe($('.hero'));
    (function loop(t) { if (heroOn && !document.hidden && t - last > 33) { drawGlint(t); last = t; } requestAnimationFrame(loop); })(0); }

  // 01: the world's exchanges, in their own time zones (regular weekday hours; holidays not included)
  const EX = [['New York', 'NYSE', 'America/New_York', [[570, 960]]], ['Toronto', 'TSX', 'America/Toronto', [[570, 960]]], ['London', 'LSE', 'Europe/London', [[480, 990]]],
    ['Frankfurt', 'XETRA', 'Europe/Berlin', [[540, 1050]]], ['Mumbai', 'NSE', 'Asia/Kolkata', [[555, 930]]], ['Shanghai', 'SSE', 'Asia/Shanghai', [[570, 690], [780, 900]]],
    ['Hong Kong', 'HKEX', 'Asia/Hong_Kong', [[570, 720], [780, 960]]], ['Seoul', 'KRX', 'Asia/Seoul', [[540, 930]]], ['Tokyo', 'TSE', 'Asia/Tokyo', [[540, 690], [750, 930]]],
    ['Sydney', 'ASX', 'Australia/Sydney', [[600, 960]]]];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  function local(tz) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { d: DAYS.indexOf(p.weekday), m: +p.hour * 60 + +p.minute }; }
  function state([, , tz, S]) {
    const { d, m } = local(tz), wk = d >= 1 && d <= 5, s0 = S[0][0], s1 = S[S.length - 1][1];
    const inS = wk && S.find(([a, b]) => m >= a && m < b);
    if (inS) return { open: true, label: 'OPEN', sub: 'closes ' + hm(inS[1]), frac: (m - s0) / (s1 - s0), d, m };
    if (wk && m >= s0 && m < s1) { const nx = S.find(([a]) => a > m); return { open: false, label: 'LUNCH', sub: 'back ' + hm(nx[0]), frac: (m - s0) / (s1 - s0), d, m }; }
    const nd = wk && m < s0 ? d : d === 5 || d === 6 ? 1 : d === 0 ? 1 : d + 1;
    return { open: false, label: 'CLOSED', sub: 'opens ' + (nd === d ? '' : DAYS[nd] + ' ') + hm(s0), frac: 0, d, m };
  }
  const clock = $('#clock');
  clock.innerHTML = EX.map(([c, x], i) => `<div class="ex" data-i="${i}"><div class="ci"><b>${c}</b><small>${x}</small></div><div class="t"><span class="hh">—</span><span class="d"></span></div><div class="st"><span><i></i><em class="lb">—</em></span><em class="sb"></em></div><div class="bar"><i></i></div></div>`).join('') +
    `<div class="ex me"><div class="ci"><b>${mark(26)}mrkts</b><small>ELYSIUM · HYPERLIQUID</small></div><div class="t"><span class="hh" id="utc">—</span><span class="d">UTC</span></div><div class="st"><span><i></i>OPEN 24/7</span></div></div>`;
  function tick() {
    $$('.ex[data-i]', clock).forEach(el => { const s = state(EX[+el.dataset.i]); el.classList.toggle('open', s.open);
      const t = $('.hh', el), nt = hm(s.m); if (t.textContent !== nt) { t.textContent = nt; if (!RM && t.dataset.done) { t.classList.remove('flip'); void t.offsetWidth; t.classList.add('flip'); } t.dataset.done = 1; }
      $('.d', el).textContent = DAYS[s.d].toUpperCase(); const lb = $('.lb', el); if (lb.textContent !== s.label) lb.textContent = s.label; $('.sb', el).textContent = s.sub;
      $('.bar i', el).style.width = (s.frac * 100).toFixed(1) + '%'; });
    const u = new Date(); $('#utc').textContent = u.toISOString().slice(11, 19); $('#hClk').textContent = ' · ' + u.toISOString().slice(11, 19) + ' UTC';
    const ny = state(EX[0]); $('#stNy').textContent = hm(ny.m) + ' ' + DAYS[ny.d]; const st = $('#stSt'); st.textContent = ny.label; st.className = ny.open ? 'up' : 'dn';
  }
  tick(); setInterval(tick, 1000);

  // live markets
  let ALL = [], CAT = 'All'; const SP = {};
  const ic = r => esc(r.sym.replace(/[^A-Za-z0-9]/g, '').slice(0, 3));
  async function load() {
    try { ALL = await M.markets(); } catch (e) { offline(); setTimeout(load, 15000); return; }
    $('#hLive').classList.remove('off'); stats(); tape(); board(); heat(); facts(); sparks(); ribbon(); movers(); story(); cats();
  }
  function offline() {
    $('#hLive').classList.add('off'); $('#hLive span').textContent = 'Hyperliquid unreachable · retrying';
    $('#mRows').innerHTML = '<div class="empty">Couldn\'t reach Hyperliquid just now. Retrying in a few seconds.</div>';
  }
  function stats() {
    countTo($('#sMk'), ALL.length, v => Math.round(v).toLocaleString('en-US'));
    countTo($('#sVol'), ALL.reduce((a, r) => a + r.vol, 0), v => usd(v));
    countTo($('#sOi'), ALL.reduce((a, r) => a + r.oi, 0), v => usd(v));
    const b = ALL.find(r => r.coin === 'BTC'); if (b) countTo($('#sBtc'), b.px, v => '$' + px(v));
  }
  function tape() {
    const top = ALL.slice(0, 32), one = top.map(r => `<a href="/app?m=${encodeURIComponent(r.coin)}"><b>${esc(r.sym)}</b><span class="tp" data-c="${esc(r.coin)}">${px(r.px)}</span><span class="${cls(r.ch)} tch">${pct(r.ch)}</span></a>`).join('');
    $('#tape .run').innerHTML = one + one;
  }
  function rows() { return (CAT === 'All' ? ALL : ALL.filter(r => r.cat === CAT)).slice(0, 10); }
  function board() {
    const R = rows(); if (!R.length) { $('#mRows').innerHTML = '<div class="empty">No markets in this group right now.</div>'; return; }
    $('#mRows').innerHTML = R.map((r, i) => `<a class="mrow enter" href="/app?m=${encodeURIComponent(r.coin)}" style="animation-delay:${i * 45}ms">
      ${M.logo(r.coin, r.sym)}<span class="nm"><b>${esc(r.name)}</b><small>${esc(r.sym)} · ${r.cat.toUpperCase()}</small></span>
      <span class="p" data-c="${esc(r.coin)}">${px(r.px)}</span><span class="c ${cls(r.ch)}" data-ch="${esc(r.coin)}">${pct(r.ch)}</span>
      <span class="sp" data-sp="${esc(r.coin)}">${SP[r.coin] ? spark(SP[r.coin], 120, 34, SP[r.coin].at(-1) >= SP[r.coin][0]) : ''}</span><span class="v">${usd(r.vol)} vol</span></a>`).join('');
  }
  $('#mCat').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#mCat button').forEach(x => x.classList.toggle('on', x === b)); CAT = b.dataset.c; board(); sparks(); });
  async function sparks() {
    for (const r of rows()) { if (SP[r.coin]) continue;
      try { const c = await M.candles(r.coin, '1h', 24); SP[r.coin] = c.map(k => k.c); const el = $(`[data-sp="${CSS.escape(r.coin)}"]`); if (el) el.innerHTML = spark(SP[r.coin], 120, 34, SP[r.coin].at(-1) >= SP[r.coin][0]); } catch (e) { }
      await new Promise(r => setTimeout(r, 120)); }
  }
  function heat() {
    const H = ALL.slice(0, 40), mx = Math.sqrt(H[0].vol);
    $('#heat').innerHTML = H.map((r, i) => { const w = 92 + Math.sqrt(r.vol) / mx * 260, a = Math.min(1, Math.abs(r.ch) / .06);
      const bg = r.ch >= 0 ? `rgba(${Math.round(20 + 30 * a)},${Math.round(80 + 110 * a)},${Math.round(60 + 60 * a)},${.35 + .5 * a})` : `rgba(${Math.round(110 + 120 * a)},${Math.round(40 + 20 * a)},${Math.round(55 + 15 * a)},${.35 + .5 * a})`;
      return `<a class="ht2" href="/app?m=${encodeURIComponent(r.coin)}" style="flex:1 1 ${w.toFixed(0)}px;background:${bg};animation-delay:${i * 18}ms"><b>${esc(r.sym)}</b><span><small>${pct(r.ch)}</small><br><span class="pp">${usd(r.vol)}</span></span></a>`; }).join('');
  }
  // the board's key figures: how many markets of each kind, and their share of the day's volume
  function cats() { const tv = ALL.reduce((a, r) => a + r.vol, 0) || 1;
    [['kmC', 'Crypto'], ['kmS', 'Stocks'], ['kmI', 'Indices'], ['kmM', 'Commodities']].forEach(([id, c]) => { const L = ALL.filter(r => r.cat === c);
      M.kset(id, L.length, v => Math.round(v).toString(), `markets · ${Math.round(L.reduce((a, r) => a + r.vol, 0) / tv * 100)}% of volume`); }); }
  // the ribbon under the hero: real market names with their day's move
  function ribbon() {
    const L = ALL.filter(r => r.name !== r.sym || r.cat === 'Crypto').slice(0, 24), it = r => `<span class="it">${esc(r.name)}<small class="${cls(r.ch)}">${pct(r.ch)}</small></span>`;
    const A = L.filter((_, i) => i % 2 === 0).map(it).join(''), B = L.filter((_, i) => i % 2 === 1).map(it).join('');
    $('#rb1').innerHTML = A + A + A; $('#rb2').innerHTML = B + B + B; dispatchEvent(new Event('ribbon'));
  }
  // the day's biggest moves among markets with real volume
  function movers() {
    const L = ALL.filter(r => r.vol >= 1e6), U = L.filter(r => r.ch > 0).sort((a, b) => b.ch - a.ch).slice(0, 6), D = L.filter(r => r.ch < 0).sort((a, b) => a.ch - b.ch).slice(0, 6);
    const mx = Math.max(...[...U, ...D].map(r => Math.abs(r.ch)), .0001);
    const row = (r, i) => `<a class="mvr" href="/app?m=${encodeURIComponent(r.coin)}">${M.logo(r.coin, r.sym)}<span class="nm"><b>${esc(r.name)}</b><small>${esc(r.sym)} · ${r.cat.toUpperCase()}</small></span><span class="bb"><i style="width:${(Math.abs(r.ch) / mx * 100).toFixed(1)}%;background:${r.ch >= 0 ? 'var(--up)' : 'var(--dn)'};transition-delay:${150 + i * 80}ms"></i></span><span class="v ${cls(r.ch)}">${pct(r.ch)}</span></a>`;
    const nU = ALL.filter(r => r.ch > 0).length, nD = ALL.filter(r => r.ch < 0).length;
    M.kset('kvUp', nU, v => Math.round(v).toString(), 'markets of ' + ALL.length, 'up'); M.kset('kvDn', nD, v => Math.round(v).toString(), 'markets of ' + ALL.length, 'dn');
    if (U[0]) M.kset('kvBg', U[0].ch * 100, v => '+' + v.toFixed(2) + '%', U[0].name, 'up'); if (D[0]) M.kset('kvBf', D[0].ch * 100, v => '−' + Math.abs(v).toFixed(2) + '%', D[0].name, 'dn');
    $('#gain').innerHTML = U.length ? U.map(row).join('') : '<div class="empty">Nothing with real volume is up today.</div>';
    $('#lose').innerHTML = D.length ? D.map(row).join('') : '<div class="empty">Nothing with real volume is down today.</div>';
  }
  setInterval(() => { if (!document.hidden && ALL.length) movers(); }, 30000);
  function story() { const n = ALL.find(r => r.coin === 'xyz:NVDA'); if (n) roll($('#stPx'), px(n.px)); }
  function facts() { const h = ALL.find(r => r.coin === 'HYPE'); if (h) roll($('#hypePx'), '$' + px(h.px)); }
  // refresh prices every few seconds; every number that moved rolls and flashes
  async function poll() {
    try { const mid = await M.mids(); for (const r of ALL) { const v = +mid[r.coin]; if (!(v > 0) || v === r.px) continue; const dir = v - r.px; r.px = v; r.ch = r.prev ? (v - r.prev) / r.prev : r.ch;
      $$(`[data-c="${CSS.escape(r.coin)}"]`).forEach(el => { roll(el, px(v)); if (el.classList.contains('p')) flash(el, dir); });
      $$(`[data-ch="${CSS.escape(r.coin)}"]`).forEach(el => { el.textContent = pct(r.ch); el.className = 'c ' + cls(r.ch); });
      if (r.coin === 'BTC') $('#sBtc').textContent = '$' + px(v); if (r.coin === 'HYPE') roll($('#hypePx'), '$' + px(v)); } } catch (e) { }
  }
  load(); setInterval(() => { if (!document.hidden && ALL.length) poll(); }, 4000);

  // 04: this month's top traders, from Hyperliquid's own leaderboard
  async function traders() {
    try {
      const d = await M.top(); const T = (d.top && d.top.month || []).slice(0, 6);
      const T100 = (d.top && d.top.month) || [];
      if (d.traders) M.kset('ktN', d.traders, v => Math.round(v).toLocaleString('en-US'));
      if (T100[0]) M.kset('ktBest', T100[0].pnl, v => usd(v, true), T100[0].n || short(T100[0].a), T100[0].pnl >= 0 ? 'up' : 'dn');
      if (T100.length) { const sum = T100.reduce((a, t) => a + t.pnl, 0); M.kset('ktSum', sum, v => usd(v, true), 'the top ' + T100.length + ' accounts, together', sum >= 0 ? 'up' : 'dn');
        M.kset('ktWk', T100.filter(t => t.week > 0).length, v => Math.round(v).toString(), 'of the top ' + T100.length + ' this month'); }
      if (!T.length) throw 0;
      $('#tGrid').innerHTML = T.map((t, i) => { const W = [t.day, t.week, t.pnl, t.all], mx = Math.max(...W.map(Math.abs)) || 1;
        return `<a class="tc rv in" href="/traders?a=${t.a}" style="animation-delay:${i * 60}ms"><div class="th"><span class="rk ${i < 3 ? 'g' : ''}">${i + 1}</span><span class="who"><b>${esc(t.n || short(t.a))}</b><small>${short(t.a)}</small></span></div>
          <div><div class="pn ${cls(t.pnl)}" data-to="${t.pnl}">—</div><small class="mu">profit, last 30 days</small></div>
          <div class="bars">${W.map((v, j) => `<i style="height:${Math.max(6, Math.abs(v) / mx * 100)}%;background:${v >= 0 ? 'var(--up)' : 'var(--dn)'};animation-delay:${300 + j * 80}ms" title="${['day', 'week', 'month', 'all time'][j]}"></i>`).join('')}</div>
          <div class="row"><span>Return</span><b class="${cls(t.roi)}">${pct(t.roi)}</b></div><div class="row"><span>Account</span><b>${usd(t.av)}</b></div></a>`; }).join('');
      const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; $$('.pn', e.target).forEach(el => countTo(el, +el.dataset.to, v => usd(v, true), 1400)); io.unobserve(e.target); }), { threshold: .3 });
      $$('#tGrid .tc').forEach(c => io.observe(c));
    } catch (e) { $('#tGrid').innerHTML = '<div class="empty card" style="grid-column:1/-1">The leaderboard is loading from Hyperliquid. <a href="/traders" style="text-decoration:underline">Open it</a>.</div>'; }
  }
  traders();

  // 05: the flow from HyperCore through Elysium to mrkts, with dots running along it; and a 100 ms metronome
  const fl = $('#flow');
  fl.innerHTML = `<defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#7fa3ff" stop-opacity=".5"/><stop offset="1" stop-color="#45e6a0" stop-opacity=".7"/></linearGradient></defs>
    <path id="p1" d="M150,95 C230,95 260,200 340,200" fill="none" stroke="url(#lg)" stroke-width="1.5" stroke-dasharray="4 6"/>
    <path id="p2" d="M560,200 C640,200 660,95 740,95" fill="none" stroke="url(#lg)" stroke-width="1.5" stroke-dasharray="4 6"/>
    ${RM ? '' : [0, .7, 1.4].map(d => `<circle r="3.5" fill="#7fa3ff"><animateMotion dur="2.1s" begin="${d}s" repeatCount="indefinite"><mpath href="#p1"/></animateMotion></circle><circle r="3.5" fill="#45e6a0"><animateMotion dur="2.1s" begin="${d + .35}s" repeatCount="indefinite"><mpath href="#p2"/></animateMotion></circle>`).join('')}`;
  const metro = $('#metro'); metro.innerHTML = '<i></i>'.repeat(10); let mi = 0;
  if (!RM) setInterval(() => { const d = $$('i', metro); d.forEach((x, j) => x.classList.toggle('on', j <= mi)); mi = (mi + 1) % 11; }, 100);
})();

// ===== more live sections =====
(() => {
  const { $, $$, esc, RM, px, pct, usd, cls } = M;
  // the 24-hour line: each exchange's sessions today, in UTC; weekends hatched; a white line for now
  const EX = [['New York', 'NYSE', 'America/New_York', [[570, 960]]], ['London', 'LSE', 'Europe/London', [[480, 990]]], ['Frankfurt', 'XETRA', 'Europe/Berlin', [[540, 1050]]],
    ['Mumbai', 'NSE', 'Asia/Kolkata', [[555, 930]]], ['Hong Kong', 'HKEX', 'Asia/Hong_Kong', [[570, 720], [780, 960]]], ['Tokyo', 'TSE', 'Asia/Tokyo', [[540, 690], [750, 930]]], ['Sydney', 'ASX', 'Australia/Sydney', [[600, 960]]]];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function loc(tz) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: DAYS.indexOf(p.weekday), m: +p.hour * 60 + +p.minute }; }
  function tl() {
    const u = new Date(), um = u.getUTCHours() * 60 + u.getUTCMinutes();
    const ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => `<span style="left:${h / 24 * 100}%">${String(h % 24).padStart(2, '0')}:00</span>`).join('');
    const rows = EX.map(([c, x, tz, S]) => { const L = loc(tz), off = ((L.m - um + 2160) % 1440) - 720, wk = L.d === 0 || L.d === 6;
      const bars = S.map(([a, b]) => { let s0 = ((a - off) % 1440 + 1440) % 1440, len = b - a; const parts = s0 + len > 1440 ? [[s0, 1440 - s0], [0, s0 + len - 1440]] : [[s0, len]];
        const open = !wk && L.m >= a && L.m < b; return parts.map(([st, w]) => `<i class="${open ? 'now' : ''}" style="left:${st / 14.4}%;width:${w / 14.4}%"></i>`).join(''); }).join('');
      return `<div class="tlr"><span class="lb2"><span>${c}</span><small>${x}${wk ? ' · WKND' : ''}</small></span><div class="trk ${wk ? 'wk' : ''}">${bars}</div></div>`; }).join('');
    $('#tl24').innerHTML = `<div class="ticks"><span></span><div>${ticks}</div></div>${rows}<div class="tlr me"><span class="lb2"><b>mrkts</b><small>24/7</small></span><div class="trk"><i style="left:0;width:100%"></i></div></div><div class="nowl" id="nowl"></div>`;
    place();
  }
  function place() { const t = $('#tl24 .trk'), box = $('#tl24'); if (!t) return; const u = new Date(), f = (u.getUTCHours() * 60 + u.getUTCMinutes() + u.getUTCSeconds() / 60) / 1440;
    const r = t.getBoundingClientRect(), b = box.getBoundingClientRect(); $('#nowl').style.left = (r.left - b.left + f * r.width).toFixed(1) + 'px'; }
  tl(); addEventListener('resize', place); setInterval(place, 1000); setInterval(tl, 60000);
  function tzOff(tz) { const d = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
    return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - d.getTime()) / 9e5) * 15; }
  (function week() { const O = EX.map(([, , tz, S]) => [tzOff(tz), S]), WK = 10080, open = new Uint8Array(WK);
    for (let w = 0; w < WK; w++) for (const [o, S] of O) { const L = ((w + o) % WK + WK) % WK, d = Math.floor(L / 1440), m = L % 1440; if (d >= 1 && d <= 5 && S.some(([a, b]) => m >= a && m < b)) { open[w] = 1; break; } }
    let shut = 0, run = 0, best = 0; for (let w = 0; w < WK * 2; w++) { if (!open[w % WK]) { run++; if (w < WK) shut++; best = Math.max(best, Math.min(run, WK)); } else run = 0; }
    let wed = 0; for (let w = 3 * 1440; w < 4 * 1440; w++) if (!open[w]) wed++;
    const hm2 = v => Math.floor(v / 60) + 'h ' + String(Math.round(v % 60)).padStart(2, '0') + 'm';
    M.kset('kdGap', wed, hm2); M.kset('kdLong', best, hm2); M.kset('kdShare', (WK - shut) / WK * 100, v => Math.round(v) + '%'); M.kset('kdMe', 100, v => Math.round(v) + '%', null, 'up');
  })();

  // the tape: real trades from a few big books, merged and streamed in
  const COINS = ['BTC', 'ETH', 'HYPE', 'xyz:SP500', 'xyz:GOLD'], SEEN = new Set(); let N = 0, VOL = 0, BUY = 0, BIG = null, FEED = [];
  async function pull() {
    const got = [];
    for (const c of COINS) { try { const t = await M.trades(c); t.forEach(x => { const id = x.tid || (c + x.time + x.px + x.sz); if (SEEN.has(id)) return; SEEN.add(id); got.push({ ...x, coin: c }); }); } catch (e) { } }
    if (!got.length) return; got.sort((a, b) => a.time - b.time);
    for (const x of got) { const v = +x.px * +x.sz; N++; VOL += v; if (x.side === 'B') BUY += v; if (!BIG || v > BIG.v) BIG = { v, c: x.coin, s: x.side }; FEED.unshift({ ...x, v }); }
    FEED = FEED.slice(0, 14);
    $('#tfeed').innerHTML = FEED.map((x, i) => `<div class="tfr ${x.v >= 250000 ? 'whale' : ''}" style="animation-delay:${i < got.length ? i * 40 : 0}ms;${i >= got.length ? 'animation:none' : ''}"><span class="mu">${new Date(x.time).toISOString().slice(11, 19)}</span><span><b>${esc(x.coin.replace('xyz:', ''))}</b>${x.v >= 250000 ? '<span class="wh">WHALE</span>' : ''}</span><span class="${x.side === 'B' ? 'up' : 'dn'}">${x.side === 'B' ? 'BUY' : 'SELL'}</span><span class="hm">${px(+x.px)}</span><span class="r">${usd(x.v)}</span></div>`).join('');
    $('#tfN').textContent = N.toLocaleString('en-US') + ' trades seen'; $('#tfV').textContent = usd(VOL);
    if (BIG) { $('#tfB').textContent = usd(BIG.v); $('#tfBm').textContent = (BIG.s === 'B' ? 'a buy of ' : 'a sell of ') + BIG.c.replace('xyz:', ''); }
    $('#tfBs').style.width = (VOL ? BUY / VOL * 100 : 50).toFixed(1) + '%'; $('#tfBe').textContent = VOL ? `${(BUY / VOL * 100).toFixed(0)}% bought · ${(100 - BUY / VOL * 100).toFixed(0)}% sold` : '—';
  }
  let tapeOn = false; new IntersectionObserver(e => { tapeOn = e[0].isIntersecting; if (tapeOn && !N) pull(); }).observe($('#tape2'));
  pull(); setInterval(() => { if (!document.hidden && tapeOn) pull(); }, 10000);

  // funding right now: the extremes on both sides, as a yearly rate
  (async function fund() {
    let A; try { A = (await M.markets()).filter(r => r.oi > 1e6); } catch (e) { setTimeout(fund, 10000); return; }
    const yr = f => f * 24 * 365, S = A.slice().sort((a, b) => b.fund - a.fund), P = S.filter(r => r.fund > 0).slice(0, 5), Ng = S.filter(r => r.fund < 0).reverse().slice(0, 5), mx = Math.max(...[...P, ...Ng].map(r => Math.abs(yr(r.fund))), 1e-9);
    const row = (r, i) => `<a class="fr2" href="/app?m=${encodeURIComponent(r.coin)}"><b class="fsym">${M.logo(r.coin, r.sym, 'sm')}${esc(r.sym)}</b><div class="bb"><i style="width:${(Math.abs(yr(r.fund)) / mx * 100).toFixed(1)}%;background:${r.fund >= 0 ? 'var(--up)' : 'var(--dn)'};animation-delay:${i * 90}ms"></i></div><span class="v ${cls(r.fund)}">${(yr(r.fund) * 100).toFixed(1)}%</span></a>`;
    $('#fP').innerHTML = P.length ? P.map(row).join('') : '<div class="empty">No market has longs paying right now.</div>'; $('#fN').innerHTML = Ng.length ? Ng.map(row).join('') : '<div class="empty">No market has shorts paying right now.</div>';
    const ys = A.map(r => yr(r.fund)).sort((a, b) => a - b), med = ys.length ? ys[Math.floor(ys.length / 2)] : 0, Hx = A.slice().sort((a, b) => Math.abs(b.fund) - Math.abs(a.fund))[0];
    M.kset('kfL', A.filter(r => r.fund > 0).length, v => Math.round(v).toString()); M.kset('kfS', A.filter(r => r.fund < 0).length, v => Math.round(v).toString());
    if (Hx) M.kset('kfHi', Math.abs(yr(Hx.fund)) * 100, v => v.toFixed(1) + '%', Hx.sym + (Hx.fund >= 0 ? ' · longs pay' : ' · shorts pay'), Hx.fund >= 0 ? 'up' : 'dn');
    M.kset('kfMed', med * 100, v => (med < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%');
  })();
})();

// ===== the living world map =====
(() => {
  const { $, RM } = M, LD = window.LAND; if (!LD) return;
  const box = $('#wmapBox'), cv = $('#wmap'), g = cv.getContext('2d');
  const EXM = [['NYSE', 'New York', 40.71, -74.01, 'America/New_York', [[570, 960]]], ['TSX', 'Toronto', 43.65, -79.38, 'America/Toronto', [[570, 960]], 'l'], ['LSE', 'London', 51.51, -.09, 'Europe/London', [[480, 990]], 'l'],
    ['XETRA', 'Frankfurt', 50.11, 8.68, 'Europe/Berlin', [[540, 1050]]], ['NSE', 'Mumbai', 19.08, 72.88, 'Asia/Kolkata', [[555, 930]], 'l'], ['SSE', 'Shanghai', 31.23, 121.47, 'Asia/Shanghai', [[570, 690], [780, 900]], 'l'],
    ['HKEX', 'Hong Kong', 22.28, 114.16, 'Asia/Hong_Kong', [[570, 720], [780, 960]], 'l'], ['KRX', 'Seoul', 37.57, 126.98, 'Asia/Seoul', [[540, 930]], 't'], ['TSE', 'Tokyo', 35.68, 139.69, 'Asia/Tokyo', [[540, 690], [750, 930]]],
    ['ASX', 'Sydney', -33.87, 151.21, 'Australia/Sydney', [[600, 960]], 'l'], ['B3', 'São Paulo', -23.55, -46.63, 'America/Sao_Paulo', [[600, 1015]]], ['JSE', 'Johannesburg', -26.2, 28.05, 'Africa/Johannesburg', [[540, 1020]]]];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dots = []; LD.rows.forEach((hx, r) => { for (let c = 0; c < LD.cols; c++) if (parseInt(hx[c >> 2], 16) & (8 >> (c & 3))) dots.push([LD.lat0 - r * LD.step, -180 + LD.step / 2 + c * LD.step]); });
  const LAT0 = LD.lat0, LAT1 = LD.lat0 - (LD.rows.length - 1) * LD.step;
  const X = lo => (lo + 180) / 360, Y = la => (LAT0 - la) / (LAT0 - LAT1);
  function sun(d) { // subsolar point, good to a fraction of a degree
    const N = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, B = (360 / 365) * (N - 81) * Math.PI / 180;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.44 * Math.sin(B);
    const h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; let lon = (12 - h - eot / 60) * 15; lon = ((lon + 540) % 360) - 180; return { lat: dec, lon };
  }
  const rad = Math.PI / 180; let W = 0, H = 0, reveal = RM ? 1 : 0, shown = false;
  function size() { const d = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function draw() {
    if (!W) return; g.clearRect(0, 0, W, H); const S = sun(new Date()), sd = Math.sin(S.lat * rad), cd = Math.cos(S.lat * rad), r = Math.max(1.1, W / LD.cols * .3);
    for (const [la, lo] of dots) { const x = X(lo) * W; if (x / W > reveal) continue; const el = sd * Math.sin(la * rad) + cd * Math.cos(la * rad) * Math.cos((lo - S.lon) * rad);
      const day = Math.max(0, Math.min(1, (el + .1) / .2)); g.fillStyle = `rgba(${Math.round(110 + 123 * day)},${Math.round(140 + 98 * day)},${Math.round(220 + 26 * day)},${(.2 + .5 * day).toFixed(3)})`;
      g.beginPath(); g.arc(x, Y(la) * H, r, 0, 6.283); g.fill(); }
    const sx = X(S.lon) * W, sy = Y(S.lat) * H; g.fillStyle = 'rgba(255,207,138,.95)'; g.beginPath(); g.arc(sx, sy, 5, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255,207,138,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(sx, sy, 11, 0, 6.283); g.stroke();
  }
  function loc(tz) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: DAYS.indexOf(p.weekday), m: +p.hour * 60 + +p.minute }; }
  function marks() {
    $('#wmk').innerHTML = EXM.map(([c, city, la, lo, tz, S, side]) => { const L = loc(tz), open = L.d >= 1 && L.d <= 5 && S.some(([a, b]) => L.m >= a && L.m < b);
      const t = String(Math.floor(L.m / 60)).padStart(2, '0') + ':' + String(L.m % 60).padStart(2, '0');
      return `<div class="mk ${open ? 'open' : ''} ${side || ''}" style="left:${(X(lo) * 100).toFixed(2)}%;top:${(Y(la) * 100).toFixed(2)}%"><i></i><span>${c} ${t} <em>${open ? 'OPEN' : 'CLOSED'}</em></span></div>`; }).join('');
    $('#wnow').textContent = new Date().toISOString().slice(11, 16) + ' UTC';
  }
  // the map's key figures: open now, the next to open, and a week of New York against a week of mrkts
  function kfw() { const isOpen = (tz, S) => { const L = loc(tz); return L.d >= 1 && L.d <= 5 && S.some(([a, b]) => L.m >= a && L.m < b); };
    const op = EXM.filter(([, , , , tz, S]) => isOpen(tz, S)).length; M.kset('kwOpen', op, v => Math.round(v).toString(), 'of ' + EXM.length + ' on the map', op ? 'up' : 'dn');
    let nx = null; for (const [c, city, , , tz, S] of EXM) { if (isOpen(tz, S)) continue; const L = loc(tz);
      for (let k = 0; k <= 7; k++) { const d = (L.d + k) % 7; if (d < 1 || d > 5) continue; for (const [a2] of S) { const t = k * 1440 + a2 - L.m; if (t > 0 && (!nx || t < nx.t)) nx = { t, c, city }; } } }
    if (nx) { const h = Math.floor(nx.t / 60), m = nx.t % 60; $('#kwNext').textContent = h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h + 'h ' + String(m).padStart(2, '0') + 'm'; $('#kwNexte').textContent = nx.city + ' · ' + nx.c; }
    const ny = EXM.find(x => x[0] === 'NYSE'); M.kset('kwNy', ny[5].reduce((a, [s1, e1]) => a + e1 - s1, 0) * 5 / 60, v => (Math.round(v * 2) / 2).toString(), 'hours of 168'); M.kset('kwMe', 168, v => Math.round(v).toString(), 'hours of 168', 'up'); }
  kfw(); setInterval(kfw, 30000);
  // the closing line: how many of these exchanges are open right now, and how many markets mrkts has open (all of them)
  let NM = 0; M.markets().then(A => { NM = A.length; endst(); }).catch(() => { });
  function endst() { const el = $('#endSt'); if (!el) return; const op = EXM.filter(([, , , , tz, S]) => { const L = loc(tz); return L.d >= 1 && L.d <= 5 && S.some(([a, b]) => L.m >= a && L.m < b); }).length;
    el.innerHTML = `<b>${new Date().toISOString().slice(11, 16)} UTC</b> · ${op} of ${EXM.length} stock exchanges open · <span class="up">${NM ? 'all ' + NM + ' markets on mrkts open' : 'every market on mrkts open'}</span>`; }
  endst(); setInterval(endst, 30000);
  size(); marks(); draw(); addEventListener('resize', () => { size(); draw(); });
  new IntersectionObserver(e => { if (!e[0].isIntersecting || shown) return; shown = true; if (RM) return draw(); const t0 = performance.now();
    (function sweep(t) { reveal = Math.min(1, (t - t0) / 1600); draw(); if (reveal < 1) requestAnimationFrame(sweep); })(t0); }, { threshold: .2 }).observe(box);
  setInterval(() => { marks(); draw(); }, 30000);
})();

// ===== scroll =====
(() => {
  const { $, $$, RM } = M;
  let H = innerHeight; addEventListener('resize', () => { H = innerHeight; });
  const jobs = []; let queued = false;
  const run = () => { queued = false; const y = scrollY; for (const f of jobs) f(y); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(run));
  const top = el => { let t = 0; for (let e = el; e; e = e.offsetParent) t += e.offsetTop; return t; };

  // the hero sinks and fades
  const hero = $('.hero'), sky = $('.sky'), hin = $('.hin');
  if (!RM) jobs.push(y => { const h = hero.offsetHeight; if (y > h) return; sky.style.transform = `translate3d(0,${(y * .38).toFixed(1)}px,0)`;
    hin.style.transform = `translate3d(0,${(y * .2).toFixed(1)}px,0) scale(${(1 - y / h * .05).toFixed(4)})`; hin.style.opacity = Math.max(0, 1 - y / (h * .7)).toFixed(3); });

  // the ribbons: one row left, one row right, at the speed of the scroll
  const RBS = $$('.ribbon').map(rb => ({ rb, r1: $('.r1', rb), r2: $('.r2', rb), set2: 0, live: rb.id === 'ribbon' }));
  RBS.forEach(o => { if (!o.live) [o.r1, o.r2].forEach(r => { r.innerHTML = r.innerHTML.repeat(3); }); });
  const measure = () => { RBS.forEach(o => { if (o.r2.children.length) o.set2 = o.r2.scrollWidth / 3; }); run(); };
  addEventListener('ribbon', measure); measure(); if (document.fonts) document.fonts.ready.then(measure);
  jobs.push(y => RBS.forEach(o => { const t = top(o.rb), x = (y - t + H) * (RM ? 0 : .42); if (y + H < t - 200 || y > t + o.rb.offsetHeight + 200) return;
    o.r1.style.transform = `translate3d(${(-x - 40).toFixed(1)}px,0,0)`; o.r2.style.transform = `translate3d(${(x - o.set2).toFixed(1)}px,0,0)`; }));

  // the thesis lights up word by word
  // three phrases carry the point and light up green
  const mf = $('#mf'), WD = mf.textContent.trim().split(/\s+/), G = new Set();
  [['never', 'closes.'], ['every', 'hour', 'of', 'every', 'day,'], ['Elysium.']].forEach(ph => { for (let i = 0; i + ph.length <= WD.length; i++) if (ph.every((w, k) => WD[i + k] === w)) ph.forEach((_, k) => G.add(i + k)); });
  mf.innerHTML = WD.map((w, i) => `<span class="mw${G.has(i) ? ' g' : ''}">${w}</span>`).join(' ');
  const MW = $$('.mw', mf);
  jobs.push(y => { const r = mf.getBoundingClientRect(), p = RM ? 1 : Math.max(0, Math.min(1, (H * .85 - r.top) / (H * .5 + r.height * .5)));
    const n = Math.round(p * MW.length); MW.forEach((w, i) => w.classList.toggle('lit', i < n)); });

  // from click to fill: whichever step crosses the middle of the screen lights the card
  const stv = $('#stv'), ST = $$('.stp');
  const setS = s => { $$('.sn2', stv).forEach((n, i) => { n.classList.toggle('on', i <= s); n.classList.toggle('cur', i === s); }); $$('.sl', stv).forEach((l, i) => l.classList.toggle('on', i < s)); ST.forEach((p, i) => p.classList.toggle('on', i === s)); };
  setS(0); const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setS(+e.target.dataset.s); }), { rootMargin: '-48% 0px -48% 0px' }); ST.forEach(p => so.observe(p));

  // the kit: pinned on wide screens, the row slides sideways while you scroll down
  const hz = $('#tools'), pin = $('#hzpin'), kit = $('#kit'), bar = $('#hzbar'), wide = matchMedia('(min-width: 901px)'); let travel = 0;
  function layout() { const on = wide.matches && !RM; hz.classList.toggle('pin', on);
    if (!on) { pin.style.height = ''; kit.style.transform = ''; return; }
    const pad = Math.max(24, (innerWidth - 1220) / 2); hz.style.setProperty('--hzp', pad + 'px'); travel = Math.max(0, kit.scrollWidth - innerWidth); pin.style.height = (H + travel) + 'px'; }
  layout(); wide.addEventListener('change', () => { layout(); run(); }); addEventListener('resize', () => { layout(); });
  jobs.push(y => { if (!hz.classList.contains('pin')) return; const p = travel ? Math.max(0, Math.min(1, (y - top(pin)) / travel)) : 0;
    kit.style.transform = `translate3d(${(-p * travel).toFixed(1)}px,0,0)`; bar.style.transform = `scaleX(${p.toFixed(4)})`; });

  // the roadmap's line runs to the last thing that's live
  const rd = $('#road2'), RS = $$('.rs', rd);
  function fill() { const L = RS.filter(r => r.classList.contains('on')).pop(), N = RS[RS.indexOf(L) + 1]; if (!L || !N) return;
    const vert = getComputedStyle(rd).gridTemplateColumns.split(' ').length === 1;
    rd.style.setProperty('--rf', (vert ? (L.offsetTop + L.offsetHeight + N.offsetTop) / 2 : (L.offsetLeft + L.offsetWidth + N.offsetLeft) / 2) + 'px'); }
  fill(); addEventListener('resize', fill);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fill(); rd.classList.add('go'); o.disconnect(); } }, { threshold: .35 }).observe(rd);

  // the terminal comes up tilted back and lands flat
  const stg = $('#stage'), dv = $('#dev');
  if (stg && !RM) jobs.push(() => { const r = stg.getBoundingClientRect(); if (r.top > H + 50 || r.bottom < -50) return; const p = Math.max(0, Math.min(1, (H - r.top) / (H * .72))), e = 1 - Math.pow(1 - p, 3);
    dv.style.transform = `perspective(1600px) rotateX(${(24 * (1 - e)).toFixed(2)}deg) scale(${(.88 + .12 * e).toFixed(4)})`; dv.style.opacity = (.25 + .75 * e).toFixed(3); });
  // the closing band's sky moves slower than the page
  const end = $('#end'), ei = $('#endImg');
  if (end && !RM) jobs.push(() => { const r = end.getBoundingClientRect(); if (r.top > H || r.bottom < 0) return; ei.style.transform = `translate3d(0,${((r.top + r.height / 2 - H / 2) * -.08).toFixed(1)}px,0)`; });
  run();
})();

// ===== the live stage: a working slice of the terminal, right under the hero =====
(() => {
  const { $, $$, esc, RM, px, pct, cls, roll } = M; const dev = $('#dev'); if (!dev) return;
  const PICK = ['BTC', 'xyz:NVDA', 'ETH', 'xyz:GOLD', 'HYPE', 'xyz:SP500'], LBL = { 'xyz:SP500': 'S&P 500' };
  let L = [], cur = -1, auto = true, K = [], rev = 1, hov = -1, vis = false, over = false, ST = 1, X0 = 6;
  const cv = $('#dvCv'), g = cv.getContext('2d'); let W = 0, H = 0;
  function size() { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); }
  function draw() {
    if (!W) return; g.clearRect(0, 0, W, H); if (!K.length) return;
    const R = 70, T = 44, B = 26, PH = (H - T - B) * .78, VT = T + PH + 10, VH = H - B - VT, n = K.length;
    ST = (W - R - 12) / n; const cw = Math.max(2, ST * .62);
    let lo = Infinity, hi = -Infinity, vm = 0; for (const k of K) { lo = Math.min(lo, k.l); hi = Math.max(hi, k.h); vm = Math.max(vm, k.v); }
    const pad = (hi - lo) * .08 || hi * .01; lo -= pad; hi += pad; const Y = v => T + (hi - v) / (hi - lo) * PH;
    g.font = '11px JBM, ui-monospace, monospace'; g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, y = Math.round(Y(v)) + .5; g.strokeStyle = '#141c2e'; g.beginPath(); g.moveTo(0, y); g.lineTo(W - R + 2, y); g.stroke(); g.fillStyle = '#5c6782'; g.fillText(px(v), W - R + 10, y); }
    const shown = Math.min(n, Math.ceil(rev * n));
    for (let i = 0; i < shown; i++) { const k = K[i], x = X0 + i * ST + ST / 2, up = k.c >= k.o, col = up ? '#45e6a0' : '#ff6b78';
      const vh = vm ? k.v / vm * VH : 0; g.fillStyle = up ? 'rgba(69,230,160,.22)' : 'rgba(255,107,120,.22)'; g.fillRect(x - cw / 2, VT + VH - vh, cw, vh);
      g.strokeStyle = col; g.beginPath(); g.moveTo(Math.round(x) + .5, Y(k.h)); g.lineTo(Math.round(x) + .5, Y(k.l)); g.stroke();
      const y1 = Y(Math.max(k.o, k.c)), y2 = Y(Math.min(k.o, k.c)); g.fillStyle = col; g.fillRect(x - cw / 2, y1, cw, Math.max(1, y2 - y1)); }
    g.fillStyle = '#5c6782'; g.textBaseline = 'alphabetic'; const every = Math.max(1, Math.ceil(n / (W < 500 ? 4 : 7)));
    for (let i = every; i < n - 2; i += every) { const x = X0 + i * ST + ST / 2; g.fillText(new Date(K[i].t).toISOString().slice(11, 16), x - 17, H - 9); }
    if (shown === n) { const lp = K[n - 1].c, y = Math.round(Y(lp)) + .5, r = L[cur], up = !r || r.ch >= 0;
      g.setLineDash([3, 4]); g.strokeStyle = 'rgba(233,238,246,.32)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W - R + 2, y); g.stroke(); g.setLineDash([]);
      g.fillStyle = up ? '#45e6a0' : '#ff6b78'; g.fillRect(W - R + 4, y - 10, R - 8, 20); g.fillStyle = up ? '#04140c' : '#1d0508'; g.textBaseline = 'middle'; g.fillText(px(lp), W - R + 9, y); }
    if (hov >= 0 && hov < shown) { const x = Math.round(X0 + hov * ST + ST / 2) + .5; g.strokeStyle = 'rgba(233,238,246,.28)'; g.beginPath(); g.moveTo(x, T - 6); g.lineTo(x, H - B); g.stroke(); }
  }
  function ohlc() { const k = K[hov];
    $('#dvO').innerHTML = k ? `${new Date(k.t).toISOString().slice(5, 16).replace('T', ' ')} UTC  O<b>${px(k.o)}</b>H<b>${px(k.h)}</b>L<b>${px(k.l)}</b>C<b>${px(k.c)}</b>` : '1-HOUR CANDLES · LAST 3 DAYS'; }
  function animate() { if (RM) { rev = 1; draw(); return; } const t0 = performance.now(); rev = 0;
    (function f(t) { const u = Math.min(1, (t - t0) / 900); rev = 1 - Math.pow(1 - u, 3); draw(); if (u < 1) requestAnimationFrame(f); })(t0); }
  // the order book, updated in place so the depth bars glide
  function side(el, lv, rev2) { const N = 7; while (el.children.length < N) { const d = document.createElement('div'); d.innerHTML = '<i></i><span></span><span></span>'; el.append(d); }
    let c = 0; const tot = lv.slice(0, N).map(l => (c += +l.sz)); return { tot, put: mx => [...el.children].forEach((d, j) => { const i = rev2 ? N - 1 - j : j, l = lv[i];
      d.style.visibility = l ? '' : 'hidden'; if (!l) return; d.children[0].style.width = (tot[i] / mx * 100).toFixed(1) + '%'; d.children[1].textContent = px(+l.px); d.children[2].textContent = (+l.sz).toLocaleString('en-US', { maximumFractionDigits: 3 }); }) }; }
  async function book() {
    const r = L[cur]; if (!r) return; let b; try { b = await M.book(r.coin); } catch (e) { return; } if (L[cur] !== r || !b || !b.levels) return;
    const [bids, asks] = b.levels, A = side($('#dvAsk'), asks, true), Bd = side($('#dvBid'), bids, false), mx = Math.max(A.tot.at(-1) || 0, Bd.tot.at(-1) || 0) || 1; A.put(mx); Bd.put(mx);
    if (asks[0] && bids[0]) { const a = +asks[0].px, bb = +bids[0].px, mid = (a + bb) / 2; $('#dvSp').innerHTML = `<b>${px(mid)}</b><span>spread ${((a - bb) / mid * 1e4).toFixed(2)} bps</span>`;
      roll($('#dvPx'), px(mid)); if (K.length && rev >= 1) { const k = K[K.length - 1]; k.c = mid; k.h = Math.max(k.h, mid); k.l = Math.min(k.l, mid); draw(); } }
  }
  // the hours line: UTC now, and for a stock or index, whether its exchange is open (this market is, either way)
  function clock() { const r = L[cur]; if (!r) return; const k = M.venue(r), S = k && M.session(k), t = new Date().toISOString().slice(11, 19);
    $('#dvClock').innerHTML = `<b>${t} UTC</b> · ` + (S ? `${esc(S.name)} <span class="${S.open ? 'up' : 'dn'}">${S.open ? 'open' : 'closed'}</span> · this market <span class="up">open 24/7</span>` : `this market <span class="up">open 24/7</span>`); }
  async function pick(i, user) {
    if (user) auto = false; cur = i; const r = L[i]; $$('#dvTabs button').forEach((b, j) => b.classList.toggle('on', j === i));
    const di = $('#dvIc'); di.classList.add('lg'); di.innerHTML = M.logoIn(r.coin, r.sym); $('#dvName').textContent = r.name; $('#dvSym').textContent = r.sym + ' · ' + r.cat.toUpperCase() + ' · ' + (r.dex ? 'HIP-3' : 'PERP');
    const p = $('#dvPx'); p.textContent = px(r.px); p.dataset.rt = px(r.px); const c = $('#dvCh'); c.textContent = pct(r.ch); c.className = 'mono ' + cls(r.ch);
    $('#dvGo').href = '/app?m=' + encodeURIComponent(r.coin); clock(); hov = -1; ohlc();
    try { const k = await M.candles(r.coin, '1h', 72); if (cur !== i) return; K = k; } catch (e) { if (cur === i) K = []; }
    animate(); book();
  }
  (async function init() {
    let A; try { A = await M.markets(); } catch (e) { $('#dvName').textContent = 'Hyperliquid unreachable · retrying'; setTimeout(init, 8000); return; }
    L = PICK.map(c => A.find(r => r.coin === c)).filter(Boolean); for (const r of A) { if (L.length >= 6) break; if (!L.includes(r)) L.push(r); }
    $('#dvTabs').innerHTML = L.map((r, i) => `<button data-i="${i}">${esc(LBL[r.coin] || r.sym)}</button>`).join('');
    $('#dvTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i, true); });
    size(); pick(0);
  })();
  addEventListener('resize', size);
  cv.addEventListener('pointermove', e => { const x = e.clientX - cv.getBoundingClientRect().left; const i = Math.floor((x - X0) / ST); const h = i >= 0 && i < K.length ? i : -1; if (h !== hov) { hov = h; ohlc(); draw(); } });
  cv.addEventListener('pointerleave', () => { hov = -1; ohlc(); draw(); });
  dev.addEventListener('pointerenter', () => over = true); dev.addEventListener('pointerleave', () => over = false);
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) book(); }).observe(dev);
  setInterval(() => { if (vis && !document.hidden) book(); }, 3000);
  setInterval(() => { if (L.length) clock(); }, 1000);
  setInterval(() => { if (vis && auto && !over && !document.hidden && L.length) pick((cur + 1) % L.length); }, 8000);
})();

// ===== the section index: where you are on a long page =====
(() => {
  const { $, $$, esc } = M, nav = $('#sidx'); if (!nav) return; const S = $$('section.sec[id]');
  nav.innerHTML = S.map(s => { const e = $('.eyebrow', s), n = e && $('b', e) ? $('b', e).textContent : '', t = e ? e.textContent.replace(n, '').trim() : s.id;
    return `<a href="#${s.id}" data-s="${s.id}"><span>${esc(t)}</span><b>${esc(n)}</b><i></i></a>`; }).join('');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('a', nav).forEach(a => a.classList.toggle('on', a.dataset.s === e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  S.forEach(s => io.observe(s));
  const first = S[0], end = $('#end');
  const vis = () => { const a = first.getBoundingClientRect().top < innerHeight * .5, b = end ? end.getBoundingClientRect().top > innerHeight * .6 : true; nav.classList.toggle('on', a && b); };
  vis(); addEventListener('scroll', vis, { passive: true });
})();

// ===== smoothness: eased wheel scrolling and anchor jumps on desktop, sections that light up, cards that lean =====
(() => {
  const { $, $$, RM } = M; if (RM) return;
  // each section's top edge gets a sweep of light the first time it scrolls in
  const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lit'); so.unobserve(e.target); } }), { threshold: .12 });
  $$('section.sec').forEach(s => so.observe(s));

  // cards lean a few degrees toward the cursor
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const SEL = '.tc, .kt, .tcard, .rs, .ex, .mvb, .fbox, .tst, .fact';
    document.addEventListener('pointermove', e => { const c = e.target.closest && e.target.closest(SEL); if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transition = 'transform .18s ease-out'; c.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-2px)`; c._lean = 1; }, { passive: true });
    document.addEventListener('pointerout', e => { const c = e.target.closest && e.target.closest(SEL); if (!c || !c._lean || (e.relatedTarget && c.contains(e.relatedTarget))) return;
      c.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)'; c.style.transform = ''; c._lean = 0; setTimeout(() => { if (!c._lean) c.style.transition = ''; }, 520); }, { passive: true });
  }

  // eased scrolling: the wheel sets a target and the page glides to it; keys, touch and the scrollbar stay native
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let target = scrollY, cur = scrollY, raf = 0, last = 0, jump = null;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  const go = y => window.scrollTo({ top: y, behavior: 'instant' });
  const inner = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { if (n.scrollHeight > n.clientHeight + 2) { const o = getComputedStyle(n).overflowY; if (o === 'auto' || o === 'scroll') return true; } } return false; };
  function frame(t) {
    const dt = Math.min(64, t - (last || t - 16.7)); last = t;
    if (jump) { const u = Math.min(1, (t - jump.t0) / jump.ms), e = u < .5 ? 8 * u ** 4 : 1 - Math.pow(-2 * u + 2, 4) / 2; cur = jump.from + (jump.to - jump.from) * e; target = cur; if (u >= 1) jump = null; }
    else cur += (target - cur) * (1 - Math.pow(1 - .095, dt / 16.7));
    if (Math.abs(target - cur) < .4 && !jump) cur = target;
    go(cur);
    if (jump || cur !== target) raf = requestAnimationFrame(frame); else { raf = 0; last = 0; }
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e.target)) return;
    e.preventDefault(); if (!raf) target = cur = scrollY; jump = null;
    const d = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    target = Math.max(0, Math.min(max(), target + d)); start();
  }, { passive: false });
  // links to a section glide there instead of jumping
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; const id = a.getAttribute('href').slice(1), el = id && document.getElementById(id); if (!el) return;
    e.preventDefault(); const to = Math.max(0, Math.min(max(), el.getBoundingClientRect().top + scrollY - (id === 'top' ? 0 : 64))), from = scrollY;
    jump = { from, to, t0: performance.now(), ms: Math.min(1500, 600 + Math.abs(to - from) / 9) }; cur = from; start(); history.replaceState(null, '', '#' + id); });
  // anything else that moves the page (keys, scrollbar, find-in-page) takes over
  const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } jump = null; target = cur = scrollY; };
  addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) stop(); });
  addEventListener('pointerdown', e => { if (e.clientX >= document.documentElement.clientWidth) stop(); });
  addEventListener('scroll', () => { if (!raf) target = cur = scrollY; }, { passive: true });
  addEventListener('resize', () => { target = Math.min(target, max()); });

  // the hero tape speeds up with the scroll and settles back
  const tapeA = () => { const r = $('#tape .run'); return r && r.getAnimations ? r.getAnimations()[0] : null; };
  let py = scrollY, rate = 1;
  (function tick() { const v = Math.abs(scrollY - py); py = scrollY; const want = 1 + Math.min(5, v / 30); rate += (want - rate) * (want > rate ? .5 : .06);
    const a = tapeA(); if (a && Math.abs(a.playbackRate - rate) > .02) a.playbackRate = rate; requestAnimationFrame(tick); })();
})();
