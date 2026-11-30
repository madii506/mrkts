// mrkts start screen. The sea at dusk keeps moving: glints breathe on the water, stars come out, every real trade that
// lands on Hyperliquid's biggest books sends a ripple across the sea, and live markets drift up out of the water with
// their day's move. The scene leans a little toward the cursor. Every number shown is read live from Hyperliquid.
(() => {
  const { $, esc, RM, pct, cls, usd } = M;
  const wm = $('.wm'); wm.innerHTML = [...wm.textContent].map((c, i) => `<span style="animation-delay:${(1.55 + i * .07).toFixed(2)}s">${esc(c)}</span>`).join('');
  const tg = $('.slog'); tg.innerHTML = tg.textContent.split(' ').map((w, i) => `<span class="tw" style="animation-delay:${(2.2 + i * .09).toFixed(2)}s">${esc(w)}</span>`).join(' ');
  if (RM) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches, small = innerWidth < 760;

  // glints on the water: short horizontal sparks that breathe
  const gc = $('#glint'), g = gc.getContext('2d'); let GL = [], gw = 0, gh = 0;
  // stars over the top of the sky, and ripples on the water
  const fc = $('#fx'), f = fc.getContext('2d'); let W = 0, H = 0, ST = [], RP = [], MS = [], HZ = 0; // HZ: where the sea starts, measured from the photo
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    gw = gc.clientWidth; gh = gc.clientHeight; gc.width = gw * d; gc.height = gh * d; g.setTransform(d, 0, 0, d, 0, 0);
    GL = Array.from({ length: Math.round(gw / 12) }, () => ({ x: Math.random() * gw, y: Math.pow(Math.random(), 1.6) * gh, w: 2 + Math.random() * 16, s: .4 + Math.random() * 1.6, p: Math.random() * 6.28 }));
    W = fc.clientWidth; H = fc.clientHeight; fc.width = W * d; fc.height = H * d; f.setTransform(d, 0, 0, d, 0, 0);
    ST = Array.from({ length: Math.round(W / (small ? 9 : 14)) }, () => ({ x: Math.random() * W, y: Math.pow(Math.random(), 1.5) * H * .34, r: Math.random() < .15 ? 1.3 : .8, s: .3 + Math.random() * 1.2, p: Math.random() * 6.28, a: .25 + Math.random() * .45 }));
  }
  function ripple(big) { if (RP.length > 12) return; const y0 = HZ ? HZ + 14 : H * .64; RP.push({ x: W * (.06 + Math.random() * .88), y: y0 + Math.random() * Math.max(10, H * .96 - y0), t: performance.now(), k: big ? 1.6 : 1, life: big ? 4200 : 3200 }); }
  // a whale: one wide, slow wave rolls out from under the world
  function wave() { RP.push({ x: W * (.5 + (Math.random() - .5) * .2), y: HZ ? HZ + 18 : H * .68, t: performance.now(), k: small ? 2.2 : 3.4, life: 6500, w: 1 }); }
  // crypto trades fall as shooting stars: longer and brighter the bigger the trade, the biggest ones named
  function meteor(up, n, sym) { if (MS.length > 7) return; const k = Math.max(.15, Math.min(1, (Math.log10(Math.max(10, n)) - 2) / 4)), dir = Math.random() < .5 ? 1 : -1, th = (14 + Math.random() * 22) * Math.PI / 180;
    MS.push({ x: W * (.08 + Math.random() * .84), y: H * (.03 + Math.random() * .26), dx: Math.cos(th) * dir, dy: Math.sin(th), L: 60 + 140 * k, sp: (small ? .26 : .36) + .2 * k, k, up, t: performance.now(), life: 900 + 700 * k, lab: n >= 1.5e5 ? sym + ' ' + usd(n) : '' }); }
  function frame(t) {
    g.clearRect(0, 0, gw, gh);
    for (const q of GL) { const a = Math.max(0, Math.sin(t / 1000 * q.s + q.p)) ** 4 * (.14 + .34 * (q.y / gh)); if (a < .02) continue; g.fillStyle = `rgba(255,226,206,${a.toFixed(3)})`; g.fillRect(q.x - q.w / 2, q.y, q.w, 1); }
    f.clearRect(0, 0, W, H); const dusk = Math.min(1, t / 6000);
    for (const s of ST) { const a = s.a * dusk * (.55 + .45 * Math.sin(t / 1000 * s.s + s.p)); if (a < .03) continue; f.fillStyle = `rgba(233,238,246,${a.toFixed(3)})`; f.beginPath(); f.arc(s.x, s.y, s.r, 0, 6.283); f.fill(); }
    RP = RP.filter(r => t - r.t < r.life);
    for (const r of RP) { const u = (t - r.t) / r.life, persp = .26 + .5 * Math.max(0, (r.y / H - .6) / .4);
      for (let k = 0; k < 3; k++) { const v = u - k * .14; if (v <= 0) continue; const rx = (12 + v * 120 * r.k) * (.6 + persp), a = (1 - v) * .38;
        f.strokeStyle = `rgba(255,232,214,${(r.w ? a * .8 : a).toFixed(3)})`; f.lineWidth = r.w ? 1.3 : 1; f.beginPath(); f.ellipse(r.x, r.y, rx, rx * .16, 0, 0, 6.283); f.stroke(); } }
    MS = MS.filter(m => t - m.t < m.life); f.lineCap = 'round';
    for (const m of MS) { const u = (t - m.t) / m.life, d = (t - m.t) * m.sp, hx = m.x + m.dx * d, hy = m.y + m.dy * d, tl = Math.min(m.L, d), A = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (.55 + .4 * m.k), col = m.up ? '200,255,228' : '255,206,210';
      for (let j = 0; j < 6; j++) { const a0 = j / 6, a1 = (j + 1) / 6; f.strokeStyle = `rgba(${col},${(A * a1 * a1).toFixed(3)})`; f.lineWidth = .6 + 1.2 * m.k * a1;
        f.beginPath(); f.moveTo(hx - m.dx * tl * (1 - a0), hy - m.dy * tl * (1 - a0)); f.lineTo(hx - m.dx * tl * (1 - a1), hy - m.dy * tl * (1 - a1)); f.stroke(); }
      f.fillStyle = `rgba(255,255,255,${A.toFixed(3)})`; f.beginPath(); f.arc(hx, hy, 1 + 1.2 * m.k, 0, 6.283); f.fill();
      if (m.lab && u > .12 && u < .85) { f.font = '600 11px JBM, ui-monospace, monospace'; f.fillStyle = `rgba(${m.up ? '69,230,160' : '255,107,120'},${(A * .95).toFixed(3)})`; f.fillText(m.lab, hx + 8, hy + (m.dy > 0 ? -8 : 14)); } }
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
    const LX = small ? ['l2', 'l50'] : ['l1.5', 'l12.5', 'r1.5', 'r12.5'], now = performance.now(); if (!lanes.length) lanes = LX.map(() => 0);
    const order = lanes.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]), li = order[small || Math.random() < .7 ? 0 : 1][1]; if (now - lanes[li] < (small ? 2800 : 2300)) return; lanes[li] = now; const sd = LX[li][0] === 'r' ? 'right' : 'left', xp = +LX[li].slice(1) + Math.random() * (small ? 6 : 1.5);
    // one speed for every chip, so a chip never catches up with the one ahead of it in its lane
    const startB = small ? 4 : 7, rise = -(innerHeight * (small ? .15 : .56));
    const el = document.createElement('div'); el.className = 'lc2' + (big ? ' big' : ''); el.dataset.c = r.coin;
    el.style.cssText = `${sd}:${xp}%;bottom:${startB}%;--ry:${rise.toFixed(0)}px;--sx:${((Math.random() - .5) * 24).toFixed(0)}px;--d:${small ? 9 : 14}s;--o:${(.7 + Math.random() * .3).toFixed(2)}`;
    el.innerHTML = `${M.logo(r.coin, r.sym)}<b>${esc(r.sym)}</b><span class="${cls(r.ch)}">${pct(r.ch)}</span>`;
    el.addEventListener('animationend', () => el.remove()); lan.append(el);
  }
  (async function load() { try { A = (await M.markets()).filter(r => r.vol > 2e5); } catch (e) { setTimeout(load, 8000); return; } feeds(A);
    for (let i = 0; i < (small ? 2 : 6); i++) setTimeout(spawn, 2600 + i * 320); setInterval(spawn, small ? 1500 : 650);
    setInterval(async () => { if (document.hidden) return; try { const m = await M.mids(); for (const r of A) { const v = +m[r.coin]; if (v > 0) { r.px = v; r.ch = r.prev ? (v - r.prev) / r.prev : r.ch; } } } catch (e) { } }, 10000); })();

  // ---------- live trades ----------
  // Every trade on the biggest books streams in over Hyperliquid's websocket as it happens. Crypto, commodities and FX land on
  // the sea as ripples; stocks and indices rise off the globe from their home city, green for a buy and red for a sell, whether
  // or not that city's exchange is open. While the socket is down, the same books are polled, one at a time.
  const CITY = { SMSN: 'SEOUL', SKHX: 'SEOUL', KR200: 'SEOUL', HYUNDAI: 'SEOUL', KORU: 'SEOUL', JP225: 'TOKYO', NIKKEI: 'TOKYO', SOFTBANK: 'TOKYO', KIOXIA: 'TOKYO', DAX: 'FRANKFURT',
    TCNT: 'HONG KONG', XIAOMI: 'HONG KONG', CAMBRICON: 'SHANGHAI', NIFTY: 'MUMBAI', RELIANCE: 'MUMBAI' };
  const NOCITY = new Set(['TOTAL2', 'OTHERS', 'BTCD', 'BVIV', 'SPCX', 'OAI', 'ANTH', 'SHEIN', 'OURA', 'JIO', 'CXMT', 'MINIMAX', 'ZHIPU', 'UNITREE']);
  const home = r => (r.cat === 'Stocks' || r.cat === 'Indices') && !NOCITY.has(r.sym) ? CITY[r.sym] || 'NEW YORK' : null;
  let FEED = [], sparkAt = null, lastRip = 0, lastMet = 0, lastWave = 0;
  const seen = new Set();
  function land(b, list) {
    const fresh = (list || []).filter(x => { const id = x.coin + (x.tid != null ? '#' + x.tid : x.time + x.px + x.sz); if (seen.has(id)) return false; seen.add(id); return true; });
    if (seen.size > 9000) seen.clear();
    if (!b.primed) { b.primed = true; return; } // the first batch is history; only what happens from now on moves the scene
    if (!fresh.length) return; const big = fresh.reduce((m, x) => +x.px * +x.sz > +m.px * +m.sz ? x : m), n = +big.px * +big.sz;
    const now = performance.now(); if (n >= 2.5e5 && now - lastWave > 2500) { lastWave = now; wave(); }
    if (b.city) { if (sparkAt) sparkAt(b.city, big.side === 'B', n, b.sym); return; }
    if (b.cat === 'Crypto') { if (now - lastMet > 320 && now - b.rip > 700) { lastMet = b.rip = now; meteor(big.side === 'B', n, b.sym); } if (n < 1e5) return; }
    if (now - lastRip < 380 || now - b.rip < 1100) return; lastRip = b.rip = now; ripple(n > 5e4);
  }
  function feeds(rows) {
    const c = rows.filter(r => home(r)).slice(0, 12), o = [...rows.filter(r => r.cat === 'Crypto').slice(0, 8), ...rows.filter(r => !home(r) && r.cat !== 'Crypto').slice(0, 3)];
    FEED = [...o, ...c].map(r => ({ coin: r.coin, sym: r.sym, cat: r.cat, city: home(r), primed: false, polled: 0, rip: 0 }));
    FEED.forEach(b => { b.h = M.ws.sub({ type: 'trades', coin: b.coin }, d => land(b, d)); });
  }
  let rr = 0;
  setInterval(async () => { if (document.hidden || !FEED.length) return; const now = Date.now(), up = M.ws.up();
    for (let k = 0; k < FEED.length; k++) { const b = FEED[rr++ % FEED.length];
      if (b.h.fresh(up ? 90000 : 4000) || (up && now - b.polled < 90000)) continue;
      b.polled = now; try { land(b, await M.trades(b.coin)); } catch (e) { } return; } }, 2000);

  // ---------- the world, rising out of the sea ----------
  // A dotted Earth drawn from a real land mask rises over the horizon and turns. Day and night fall where they really are
  // right now (the sun's position comes from the clock). Each city with a big stock exchange shows its local time and glows
  // green while the exchange is open, red while it's shut; trades rise off it either way. A light circles the world: mrkts.
  const LD = window.LAND, gb = $('#globe');
  if (LD && LD.n && gb) {
    const gx = gb.getContext('2d'), rad = Math.PI / 180, T0 = performance.now();
    const P = []; LD.rows.forEach((hx, r) => { const n = LD.n[r], la = (LD.lat0 - r * LD.step) * rad;
      for (let c = 0; c < n; c++) if (parseInt(hx[c >> 2], 16) & (8 >> (c & 3))) { const lo = (-180 + (c + .5) * 360 / n) * rad; P.push(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)); } });
    const PV = new Float32Array(P), NP = PV.length / 3, STEP = small ? 2 : 1;
    const EXM = [['NEW YORK', 40.71, -74.01, 'America/New_York', [[570, 960]]], ['TORONTO', 43.65, -79.38, 'America/Toronto', [[570, 960]]], ['SÃO PAULO', -23.55, -46.63, 'America/Sao_Paulo', [[600, 1015]]],
      ['LONDON', 51.51, -.09, 'Europe/London', [[480, 990]]], ['FRANKFURT', 50.11, 8.68, 'Europe/Berlin', [[540, 1050]]], ['JOHANNESBURG', -26.2, 28.05, 'Africa/Johannesburg', [[540, 1020]]],
      ['MUMBAI', 19.08, 72.88, 'Asia/Kolkata', [[555, 930]]], ['SHANGHAI', 31.23, 121.47, 'Asia/Shanghai', [[570, 690], [780, 900]]], ['HONG KONG', 22.28, 114.16, 'Asia/Hong_Kong', [[570, 720], [780, 960]]],
      ['SEOUL', 37.57, 126.98, 'Asia/Seoul', [[540, 930]]], ['TOKYO', 35.68, 139.69, 'Asia/Tokyo', [[540, 690], [750, 930]]], ['SYDNEY', -33.87, 151.21, 'Australia/Sydney', [[600, 960]]]]
      .map(([c, la, lo, tz, S]) => ({ c, tz, S, v: [Math.cos(la * rad) * Math.cos(lo * rad), Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad)], open: false, hm: '', hot: -1e9, last: 0, scr: null }));
    const refresh = () => EXM.forEach(e => { const z = M.zone(e.tz); e.open = z.d >= 1 && z.d <= 5 && e.S.some(([a, b]) => z.m >= a && z.m < b); e.hm = String(Math.floor(z.m / 60)).padStart(2, '0') + ':' + String(z.m % 60).padStart(2, '0'); });
    refresh(); setInterval(refresh, 15000);
    function sunV() { const d = new Date(), N = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, B = (360 / 365) * (N - 81) * rad, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.44 * Math.sin(B) * rad;
      const h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; let lo = (12 - h - eot / 60) * 15; lo = ((lo + 540) % 360 - 180) * rad; return [Math.cos(dec) * Math.cos(lo), Math.cos(dec) * Math.sin(lo), Math.sin(dec)]; }
    let SV = sunV(); setInterval(() => { SV = sunV(); }, 60000);
    // trades rising off a city: a short curved trail with a bright head, longer and brighter for bigger trades
    const SP = [];
    let lastLab = 0;
    sparkAt = (city, up, n, sym) => { const e = EXM.find(x => x.c === city); if (!e) return; const now = performance.now(); e.hot = now; if (SP.length > 40 || now - e.last < 220) return; e.last = now;
      const k = Math.max(.15, Math.min(1, (Math.log10(Math.max(10, n)) - 2) / 4)), lab = n >= 2e4 && now - lastLab > 1200 && e.scr ? (lastLab = now, sym + ' ' + usd(n)) : '';
      SP.push({ e, up, k, t0: now, life: 1600 + 1000 * k + (lab ? 900 : 0), sw: (Math.random() - .5) * .8, lab }); };
    // open on the Atlantic: the Americas, Europe and Africa face you first, then it turns
    const PHI0 = -Math.PI / 2 + 50 * rad;
    let GW = 0, GH = 0, yH = 0, R = 0, CX = 0, box = null, scale = 1, DS = 1;
    function gsize() { const d = Math.min(devicePixelRatio || 1, 1.5); GW = gb.clientWidth; GH = gb.clientHeight; gb.width = Math.round(GW * d); gb.height = Math.round(GH * d); gx.setTransform(d, 0, 0, d, 0, 0);
      // the photo is drawn with background-size: cover at 50% 42%, and its horizon sits 61.5% of the way down
      const s2 = Math.max(GW / 2400, GH / 1350), ih = 1350 * s2; yH = (GH - ih) * .42 + .615 * ih; CX = GW / 2;
      R = innerWidth < 760 ? GW * .44 : Math.min(GW * .21, GH * .45); DS = Math.max(1, R / 210); }
    function words() { const r = gb.getBoundingClientRect(); scale = r.width / (GW || 1); const U = ['.mk', '.wm', '.slog', '.bts'].map(q => $(q).getBoundingClientRect());
      const L = Math.min(...U.map(u => u.left)), T = Math.min(...U.map(u => u.top)), Rr = Math.max(...U.map(u => u.right)), B2 = Math.max(...U.map(u => u.bottom));
      box = [(L - r.left) / scale - 16, (T - r.top) / scale - 12, (Rr - r.left) / scale + 16, (B2 - r.top) / scale + 12];
      VX = [(0 - r.left) / scale + 6, (innerWidth - r.left) / scale - 6]; HZ = r.top + yH * scale;
      WB = U.map(u => [(u.left - r.left) / scale - 10, (u.top - r.top) / scale - 6, (u.right - r.left) / scale + 10, (u.bottom - r.top) / scale + 6]); }
    let WB = [], VX = [0, 1e9];
    const hit2 = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], clash = q => WB.some(w => hit2(w, q));
    gsize(); addEventListener('resize', () => { gsize(); words(); }); setTimeout(words, 3200); setInterval(words, 2000);
    const TILT = -6 * rad, ct = Math.cos(TILT), st = Math.sin(TILT); let last = 0;
    function proj(x, y, z, phi, o) { const c = Math.cos(phi), s = Math.sin(phi), x1 = x * c - y * s, y1 = x * s + y * c, y2 = y1 * ct - z * st, z2 = y1 * st + z * ct; o[0] = x1; o[1] = y2; o[2] = z2; }
    const o = [0, 0, 0], F = [], RF = [];
    const qb = (p, a, b, c) => (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;
    let spin = 0, vel = 0, drag = null;
    addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('a, button, input, .cx')) return; drag = { x: e.clientX, s: spin, lx: e.clientX, lt: performance.now() }; vel = 0; document.body.classList.add('spin'); });
    addEventListener('pointermove', e => { if (!drag) return; const n = performance.now(), k = 1 / (R * scale || 300); spin = drag.s + (e.clientX - drag.x) * k; if (n > drag.lt) vel = vel * .5 + .5 * (e.clientX - drag.lx) * k / (n - drag.lt); drag.lx = e.clientX; drag.lt = n; }, { passive: true });
    const letGo = () => { if (!drag) return; if (performance.now() - drag.lt > 120) vel = 0; drag = null; document.body.classList.remove('spin'); }; addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
    function globe(t) {
      requestAnimationFrame(globe); if (document.hidden || t - last < 33) return; const dt = Math.min(100, t - last); last = t; if (!GW) return;
      if (!drag && Math.abs(vel) > 1e-6) { spin += vel * dt; vel *= Math.pow(.94, dt / 16); }
      const u = Math.min(1, Math.max(0, (t - T0 - 250) / 3800)), e = 1 - Math.pow(1 - u, 3), CY = yH + R * (1.14 - 1.04 * e), phi = PHI0 + (t - T0) / 1000 * (2 * Math.PI / 150) + spin;
      gx.clearRect(0, 0, GW, GH); if (CY - R > yH) return;
      const fi = Math.min(1, u * 1.6), sv = SV, inBox = (x, y, m) => box && x > box[0] - m && x < box[2] + m && y > box[1] && y < box[3];
      gx.save(); gx.beginPath(); gx.rect(0, 0, GW, yH); gx.clip();
      const orx = R * 1.36, ory = R * .34, oa = -8 * rad, ca = Math.cos(oa), sa = Math.sin(oa), oc = CY - R * .24;
      const op = a => { const x = orx * Math.cos(a), y = -ory * Math.sin(a); return [CX + x * ca - y * sa, oc + x * sa + y * ca]; };
      const orb = (a0, a1, al) => { gx.strokeStyle = `rgba(233,238,246,${(al * fi).toFixed(3)})`; gx.lineWidth = 1; gx.beginPath(); for (let k = 0; k <= 60; k++) { const p = op(a0 + (a1 - a0) * k / 60); k ? gx.lineTo(p[0], p[1]) : gx.moveTo(p[0], p[1]); } gx.stroke(); };
      orb(Math.PI, 2 * Math.PI, .1);
      // the body: dark and see-through, a crisp rim, a faint graticule
      const gr = gx.createRadialGradient(CX - R * .3, CY - R * .45, R * .05, CX, CY, R); gr.addColorStop(0, `rgba(12,17,32,${(.05 * fi).toFixed(3)})`); gr.addColorStop(1, `rgba(5,8,18,${(.3 * fi).toFixed(3)})`);
      gx.fillStyle = gr; gx.beginPath(); gx.arc(CX, CY, R, 0, 6.283); gx.fill();
      gx.strokeStyle = `rgba(205,218,246,${(.3 * fi).toFixed(3)})`; gx.lineWidth = 1; gx.stroke();
      proj(sv[0], sv[1], sv[2], phi, o); const sa2 = Math.atan2(-o[2], o[0]), sl = Math.min(1, Math.hypot(o[0], o[2]) * 1.4);
      gx.strokeStyle = `rgba(255,214,182,${(.42 * sl * fi).toFixed(3)})`; gx.lineWidth = 1.6; gx.beginPath(); gx.arc(CX, CY, R - .5, sa2 - 1.05, sa2 + 1.05); gx.stroke();
      gx.strokeStyle = `rgba(160,185,240,${(.07 * fi).toFixed(3)})`;
      for (let m = 0; m < 12; m++) { const lo = m * 30 * rad; gx.beginPath(); let on = false; for (let k = 0; k <= 36; k++) { const la = (-90 + k * 5) * rad; proj(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la), phi, o); if (o[1] >= 0) { on = false; continue; } const X2 = CX + R * o[0], Y2 = CY - R * o[2]; on ? gx.lineTo(X2, Y2) : gx.moveTo(X2, Y2); on = true; } gx.stroke(); }
      for (let pl = -60; pl <= 60; pl += 30) { const la = pl * rad; gx.beginPath(); let on = false; for (let k = 0; k <= 72; k++) { const lo = k * 5 * rad; proj(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la), phi, o); if (o[1] >= 0) { on = false; continue; } const X2 = CX + R * o[0], Y2 = CY - R * o[2]; on ? gx.lineTo(X2, Y2) : gx.moveTo(X2, Y2); on = true; } gx.stroke(); }
      // the land: night in cool blue, day in warm light, the face toward you larger and brighter
      F.length = 0; RF.length = 0;
      for (let i = 0; i < NP; i += STEP) { const x = PV[i * 3], y = PV[i * 3 + 1], z = PV[i * 3 + 2]; proj(x, y, z, phi, o); if (o[1] >= 0) continue; const sy = CY - R * o[2]; if (sy > yH - 1) continue;
        F.push(CX + R * o[0], sy, -o[1], Math.max(0, Math.min(1, ((x * sv[0] + y * sv[1] + z * sv[2]) + .06) / .18)), Math.min(1, (yH - sy) / 26)); }
      for (const pass of [0, 1]) { gx.fillStyle = pass ? 'rgb(255,232,212)' : 'rgb(150,178,238)';
        for (let i = 0; i < F.length; i += 5) { const day = F[i + 3]; if (pass ? day < .5 : day >= .5) continue; const f = F[i + 2], sx = F[i], sy = F[i + 1];
          gx.globalAlpha = (pass ? .4 + .56 * f : .26 + .42 * f) * F[i + 4] * fi * (inBox(sx, sy, 0) ? .55 : 1);
          const sz = DS * (1 + .85 * f); gx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz); if ((i / 5) % 3 === 0) RF.push(sx, sy, f, pass); } }
      gx.globalAlpha = 1;
      // the cities: local time, open or shut, and a flare each time a trade lands there
      gx.font = '500 10.5px JBM, ui-monospace, monospace'; const LB = [];
      for (const ex of EXM) { ex.scr = null; proj(ex.v[0], ex.v[1], ex.v[2], phi, o); if (o[1] >= -.03) continue; const f = -o[1], sx = CX + R * o[0], sy = CY - R * o[2]; if (sy > yH - 4) continue; ex.scr = [sx, sy];
        const a = (.4 + .6 * f) * fi, col = ex.open ? '69,230,160' : '255,107,120', hot = Math.max(0, 1 - (t - ex.hot) / 600);
        if (ex.open) { const k = ((t - T0) / 1700 + ex.v[0]) % 1; gx.strokeStyle = `rgba(${col},${((1 - k) * .55 * a).toFixed(3)})`; gx.lineWidth = 1; gx.beginPath(); gx.arc(sx, sy, 3 + k * 12, 0, 6.283); gx.stroke(); }
        if (hot > 0) { gx.fillStyle = `rgba(${col},${(.28 * hot * a).toFixed(3)})`; gx.beginPath(); gx.arc(sx, sy, 3 + 7 * hot, 0, 6.283); gx.fill(); }
        gx.fillStyle = `rgba(${col},${a.toFixed(3)})`; gx.beginPath(); gx.arc(sx, sy, ex.open ? 3.2 : 2.6, 0, 6.283); gx.fill();
        const lw = gx.measureText(ex.c + ' 00:00 closed').width, flip = sx + 12 + lw > VX[1], lr = flip ? [sx - 12 - lw, sy - 9, sx - 6, sy + 7] : [sx + 6, sy - 9, sx + 12 + lw, sy + 7];
        if (f > .2 && lr[0] > VX[0] && !clash(lr) && !LB.some(q => hit2(q, lr))) { LB.push(lr); let x2 = flip ? sx - 8 - gx.measureText(ex.c + ' ' + ex.hm + ' ' + (ex.open ? 'open' : 'closed')).width : sx + 8; const y2 = sy + 3.5;
          gx.fillStyle = `rgba(233,238,246,${(.86 * a).toFixed(3)})`; gx.fillText(ex.c, x2, y2); x2 += gx.measureText(ex.c + ' ').width;
          gx.fillStyle = `rgba(233,238,246,${(.5 * a).toFixed(3)})`; gx.fillText(ex.hm, x2, y2); x2 += gx.measureText(ex.hm + ' ').width;
          gx.fillStyle = `rgba(${col},${(.92 * a).toFixed(3)})`; gx.fillText(ex.open ? 'open' : 'closed', x2, y2); } }
      // the trades, rising
      gx.lineCap = 'round';
      for (let i = SP.length - 1; i >= 0; i--) { const s = SP[i], v = (t - s.t0) / s.life; if (v >= 1) { SP.splice(i, 1); continue; } const sc = s.e.scr; if (!sc) continue;
        const [sx, sy] = sc; let dx = sx - CX, dy = sy - CY - R * .25; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const L = R * (.2 + .32 * s.k), ex2 = sx + (dx - dy * s.sw) * L, ey2 = sy + (dy + dx * s.sw) * L, cx2 = sx + dx * L * .5, cy2 = sy + dy * L * .5;
        const h = 1 - Math.pow(1 - v, 2.4), tl = Math.max(0, h - .34), col = s.up ? '69,230,160' : '255,107,120', A = (1 - Math.pow(v, 2.5)) * fi * (inBox(sx, sy, 0) ? .7 : 1);
        for (let j = 0; j < 6; j++) { const p0 = tl + (h - tl) * j / 6, p1 = tl + (h - tl) * (j + 1) / 6; gx.strokeStyle = `rgba(${col},${(A * (j + 1) / 6 * .85).toFixed(3)})`; gx.lineWidth = .8 + 1.3 * s.k * (j + 1) / 6;
          gx.beginPath(); gx.moveTo(qb(p0, sx, cx2, ex2), qb(p0, sy, cy2, ey2)); gx.lineTo(qb(p1, sx, cx2, ex2), qb(p1, sy, cy2, ey2)); gx.stroke(); }
        const hx = qb(h, sx, cx2, ex2), hy = qb(h, sy, cy2, ey2); gx.fillStyle = `rgba(${col},${A.toFixed(3)})`; gx.beginPath(); gx.arc(hx, hy, 1.2 + 1.6 * s.k, 0, 6.283); gx.fill();
        if (s.lab && v > .1) { gx.font = '600 11px JBM, ui-monospace, monospace'; const lw = gx.measureText(s.lab).width, lx = dx < 0 ? hx - lw - 8 : hx + 8, q = [lx - 2, hy - 12, lx + lw + 2, hy + 4]; if (!clash(q)) { gx.fillStyle = `rgba(${col},${(A * .95).toFixed(3)})`; gx.fillText(s.lab, lx, hy); } } }
      // a light on an orbit around the world: mrkts, open every hour
      orb(0, Math.PI, .16);
      const tm = ((t - T0) / 1000 * (2 * Math.PI / 30) + 2.4) % (2 * Math.PI);
      if (tm < Math.PI) { const p = op(tm); for (let j = 1; j <= 16; j++) { const a2 = tm - j * .03; if (a2 < 0) break; const q = op(a2); gx.fillStyle = `rgba(69,230,160,${((1 - j / 16) * .45 * fi).toFixed(3)})`; gx.beginPath(); gx.arc(q[0], q[1], 2.3 * (1 - j / 20), 0, 6.283); gx.fill(); }
        gx.fillStyle = `rgba(69,230,160,${fi.toFixed(3)})`; gx.beginPath(); gx.arc(p[0], p[1], 3.4, 0, 6.283); gx.fill();
        if (!clash([p[0] + 6, p[1] - 9, p[0] + 100, p[1] + 7])) { gx.font = '600 10.5px JBM, ui-monospace, monospace'; gx.fillStyle = `rgba(69,230,160,${(.9 * fi).toFixed(3)})`; gx.fillText('mrkts · 24/7', p[0] + 9, p[1] + 4); } }
      gx.restore();
      // the reflection: squashed, rippling, fading with depth
      const wob = (t - T0) / 1000;
      for (let i = 0; i < RF.length; i += 4) { const sx = RF[i], sy = RF[i + 1], f = RF[i + 2], dy = yH - sy, ry = yH + 3 + dy * .5; if (ry > GH) continue;
        const a = (RF[i + 3] ? .16 + .3 * f : .08 + .16 * f) * fi * Math.max(0, 1 - dy / (R * 1.6)); if (a < .01) continue;
        gx.globalAlpha = a; gx.fillStyle = RF[i + 3] ? 'rgb(255,232,212)' : 'rgb(150,178,238)'; const rx = sx + Math.sin(dy * .11 + wob * 2.2) * (1.2 + dy * .025); gx.fillRect(rx - DS, ry, DS * 2, 1); }
      gx.globalAlpha = 1;
    }
    requestAnimationFrame(globe);
  }
})();
