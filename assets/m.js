// mrkts shared: nav, Hyperliquid data layer, formatting and small animation helpers.
// Every number on the site comes from Hyperliquid's public API (read in your browser) or /api/top.
const M = (() => {
  const HL = 'https://api.hyperliquid.xyz/info';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function info(body) {
    const r = await fetch(HL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('hl ' + r.status);
    return r.json();
  }
  // HIP-3 builder markets (stocks, indices, commodities) come from the xyz deployer on Hyperliquid
  const IDX = new Set(['SP500', 'XYZ100', 'NDX', 'US500', 'USTECH', 'DJI', 'KR200', 'NIKKEI', 'JP225', 'DAX', 'NIFTY', 'EWY', 'EWJ', 'EWZ', 'EWT', 'SMALL2000', 'SOXL', 'SOXS', 'TQQQ', 'KORU', 'MAGS', 'XBI', 'TLT', 'URNM', 'XLE', 'SMH', 'IGV', 'GDX', 'NVDL',
    'TOTAL2', 'OTHERS', 'BTCD', 'BVIV', '10Y', '30Y', '2Y']);
  const CMD = new Set(['GOLD', 'SILVER', 'CL', 'BRENTOIL', 'NATGAS', 'COPPER', 'PLATINUM', 'PALLADIUM', 'URANIUM', 'WHEAT', 'CORN', 'USOIL', 'HO']);
  const FX = new Set(['EUR', 'JPY', 'GBP', 'CHF', 'AUD', 'CAD', 'CNH', 'KRW', 'DXY']);
  const NAMES = { BTC: 'Bitcoin', ETH: 'Ethereum', HYPE: 'Hyperliquid', SOL: 'Solana', XRP: 'XRP', ZEC: 'Zcash', XMR: 'Monero', DOGE: 'Dogecoin', BNB: 'BNB', LINK: 'Chainlink', AAVE: 'Aave', SUI: 'Sui', NEAR: 'Near', UNI: 'Uniswap', ENA: 'Ethena',
    LTC: 'Litecoin', ADA: 'Cardano', AVAX: 'Avalanche', DOT: 'Polkadot', TRX: 'Tron', TON: 'Toncoin', PUMP: 'Pump.fun', FARTCOIN: 'Fartcoin', WLD: 'Worldcoin', TAO: 'Bittensor', ARB: 'Arbitrum', OP: 'Optimism', APT: 'Aptos', SEI: 'Sei', INJ: 'Injective', TIA: 'Celestia', PENGU: 'Pudgy Penguins', BCH: 'Bitcoin Cash', HBAR: 'Hedera', XLM: 'Stellar', ONDO: 'Ondo', LDO: 'Lido', CRV: 'Curve', PENDLE: 'Pendle', JUP: 'Jupiter', VIRTUAL: 'Virtuals', WIF: 'dogwifhat', TRUMP: 'Official Trump', BERA: 'Berachain', KAITO: 'Kaito', ETC: 'Ethereum Classic', FIL: 'Filecoin', ATOM: 'Cosmos', ALGO: 'Algorand',
    SP500: 'S&P 500', XYZ100: 'Nasdaq-style 100', GOLD: 'Gold', SILVER: 'Silver', CL: 'WTI crude oil', BRENTOIL: 'Brent crude oil', NATGAS: 'Natural gas', COPPER: 'Copper', PLATINUM: 'Platinum', PALLADIUM: 'Palladium', HO: 'Heating oil',
    NVDA: 'Nvidia', TSLA: 'Tesla', AAPL: 'Apple', GOOGL: 'Alphabet', MSFT: 'Microsoft', AMZN: 'Amazon', META: 'Meta', AMD: 'AMD', MU: 'Micron', MSTR: 'Strategy', COIN: 'Coinbase', NFLX: 'Netflix', PLTR: 'Palantir', HOOD: 'Robinhood', INTC: 'Intel', ORCL: 'Oracle', AVGO: 'Broadcom', TSM: 'TSMC', SNDK: 'SanDisk', SMSN: 'Samsung', SKHX: 'SK hynix', NBIS: 'Nebius',
    CRCL: 'Circle', COST: 'Costco', LLY: 'Eli Lilly', RIVN: 'Rivian', BABA: 'Alibaba', CRWV: 'CoreWeave', GME: 'GameStop', SOFTBANK: 'SoftBank', HYUNDAI: 'Hyundai', KIOXIA: 'Kioxia', HIMS: 'Hims & Hers', DKNG: 'DraftKings', LITE: 'Lumentum', BX: 'Blackstone', MRVL: 'Marvell', RKLB: 'Rocket Lab', ZM: 'Zoom', EBAY: 'eBay', ARM: 'Arm',
    ASML: 'ASML', BB: 'BlackBerry', DELL: 'Dell', IBM: 'IBM', NOW: 'ServiceNow', WDC: 'Western Digital', NOK: 'Nokia', BE: 'Bloom Energy', QCOM: 'Qualcomm', AMAT: 'Applied Materials', GEV: 'GE Vernova', NET: 'Cloudflare', CRWD: 'CrowdStrike', RDDT: 'Reddit', MRNA: 'Moderna', CVX: 'Chevron', LRCX: 'Lam Research',
    GLW: 'Corning', TTWO: 'Take-Two', ICE: 'Intercontinental Exchange', PANW: 'Palo Alto Networks', COHR: 'Coherent', STX: 'Seagate', VST: 'Vistra', TER: 'Teradyne', CIEN: 'Ciena', MELI: 'MercadoLibre', SMCI: 'Supermicro', SOFI: 'SoFi', CIFR: 'Cipher Mining', IONQ: 'IonQ', GPRO: 'GoPro', TCNT: 'Tencent', XIAOMI: 'Xiaomi', RELIANCE: 'Reliance Industries', CAMBRICON: 'Cambricon', UMC: 'UMC', IREN: 'IREN',
    SPCX: 'SpaceX (pre-IPO)', OAI: 'OpenAI (pre-IPO)', ANTH: 'Anthropic (pre-IPO)', SHEIN: 'Shein (pre-IPO)', OURA: 'Oura (pre-IPO)', JIO: 'Jio Platforms (pre-IPO)', CXMT: 'CXMT (pre-IPO)', MINIMAX: 'MiniMax', ZHIPU: 'Zhipu AI', UNITREE: 'Unitree',
    EWY: 'MSCI Korea ETF', EWJ: 'MSCI Japan ETF', EWZ: 'MSCI Brazil ETF', EWT: 'MSCI Taiwan ETF', SOXL: 'Semis 3x ETF', SOXS: 'Semis 3x bear ETF', TQQQ: 'Nasdaq 3x ETF', KORU: 'Korea 3x ETF', MAGS: 'Magnificent 7 ETF', XBI: 'Biotech ETF', TLT: '20+ year Treasury ETF', URNM: 'Uranium miners ETF', XLE: 'Energy ETF',
    SMH: 'Semiconductor ETF', IGV: 'Software ETF', GDX: 'Gold miners ETF', NVDL: 'Nvidia 2x ETF', KR200: 'KOSPI 200', JP225: 'Nikkei 225', NIFTY: 'Nifty 50', TOTAL2: 'Crypto market cap ex BTC', OTHERS: 'Crypto outside the top 10', BTCD: 'Bitcoin dominance', BVIV: 'Bitcoin volatility index',
    '10Y': 'US 10-year yield', '30Y': 'US 30-year yield', '2Y': 'US 2-year yield', JPY: 'Japanese yen', EUR: 'Euro', GBP: 'British pound' };
  const cat = (dex, sym) => dex === '' ? 'Crypto' : IDX.has(sym) ? 'Indices' : CMD.has(sym) ? 'Commodities' : FX.has(sym) ? 'FX' : 'Stocks';

  let MK = null, MKt = 0, DEXES = null, DEXI = null;
  function markets() { if (MK && Date.now() - MKt < 5000) return MK; MKt = Date.now(); MK = loadMarkets().catch(e => { MK = null; throw e; }); return MK; }
  async function dexes() {
    if (DEXES) return DEXES;
    try { const d = await info({ type: 'perpDexs' }); if (Array.isArray(d)) { DEXI = {}; d.forEach((x, i) => { const n = x && x.name ? x.name : ''; if (!(n in DEXI)) DEXI[n] = i; }); return (DEXES = Object.keys(DEXI)); } } catch (e) { }
    return (DEXES = ['', 'xyz']);
  }
  const DEXNAME = { '': 'Hyperliquid', xyz: 'XYZ', para: 'Paragon', io: 'EntropyIO', mkts: 'Markets by Kinetiq', km: 'Markets by Kinetiq', flx: 'Felix', vntl: 'Ventuals', hyna: 'HyENA', abcd: 'ABCDEx', cash: 'dreamcash' };
  let LIVE = ['', 'xyz'];
  async function loadMarkets() {
    const D = await dexes();
    const got = await Promise.all(D.map(dex => info(dex ? { type: 'metaAndAssetCtxs', dex } : { type: 'metaAndAssetCtxs' }).then(x => [dex, x]).catch(() => [dex, null])));
    if (!got.find(([d, x]) => d === '' && x)) throw new Error('hl main dex unavailable');
    const rows = [];
    for (const [dex, x] of got) { if (!x || !x[0] || !x[0].universe) continue;
      const [meta, ctx] = x; meta.universe.forEach((u, i) => {
        const c = ctx[i]; if (!c || u.isDelisted) return;
        const px = +c.markPx, prev = +c.prevDayPx; if (!(px > 0)) return;
        const sym = u.name.includes(':') ? u.name.split(':')[1] : u.name;
        const ai = dex === '' ? i : DEXI && DEXI[dex] > 0 ? 100000 + DEXI[dex] * 10000 + i : null;
        rows.push({ coin: u.name, sym, dex, ai, dexName: DEXNAME[dex] || dex.toUpperCase(), name: NAMES[sym] || sym, cat: cat(dex, sym), px, prev, ch: prev ? (px - prev) / prev : 0,
          vol: +c.dayNtlVlm || 0, oi: (+c.openInterest || 0) * px, fund: +c.funding || 0, lev: u.maxLeverage, oracle: +c.oraclePx || 0, premium: +c.premium || 0, szDec: u.szDecimals, iso: !!u.onlyIsolated });
      }); }
    LIVE = [...new Set(rows.map(r => r.dex))];
    rows.sort((x, y) => y.vol - x.vol);
    return rows;
  }
  async function mids() {
    const all = await Promise.all(LIVE.map(dex => info(dex ? { type: 'allMids', dex } : { type: 'allMids' }).catch(() => ({}))));
    return Object.assign({}, ...all);
  }
  const IV = { '1m': 6e4, '5m': 3e5, '15m': 9e5, '1h': 36e5, '4h': 144e5, '1d': 864e5, '1w': 6048e5 };
  async function candles(coin, iv = '1h', n = 120) {
    const end = Date.now(); const c = await info({ type: 'candleSnapshot', req: { coin, interval: iv, startTime: end - IV[iv] * n, endTime: end } });
    return c.map(k => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v }));
  }
  const book = (coin, nSigFigs) => info(nSigFigs ? { type: 'l2Book', coin, nSigFigs } : { type: 'l2Book', coin });
  const funding = (coin, days = 7) => info({ type: 'fundingHistory', coin, startTime: Date.now() - days * 864e5 });
  const trades = coin => info({ type: 'recentTrades', coin });
  async function account(user) {
    const st = await Promise.all(LIVE.map(dex => info(dex ? { type: 'clearinghouseState', user, dex } : { type: 'clearinghouseState', user }).catch(() => null)));
    if (!st[0]) throw new Error('account unavailable');
    const pos = st.flatMap(x => (x && x.assetPositions) || []).map(p => p.position).filter(p => +p.szi);
    const value = st.reduce((a, x) => a + (x ? +x.marginSummary.accountValue : 0), 0);
    return { value, pos };
  }
  // one shared websocket to Hyperliquid for live streams: trades, books, candles, mids and market stats as they happen.
  // Each stream remembers when it last delivered, so a page polls the REST API only while the socket is down or quiet.
  const ws = (() => {
    const S = new Map(); let so = null, up = false, n = 0, hb = 0, seen = 0;
    const key = q => [q.type, q.coin || '', q.dex || '', q.interval || '', q.nSigFigs || ''].join('|');
    const tx = o => { if (up) try { so.send(JSON.stringify(o)); } catch (e) { } };
    const hit = (f, d) => S.forEach(s => { if (f(s.q)) { s.at = Date.now(); s.cbs.forEach(cb => { try { cb(d); } catch (e) { } }); } });
    function open() {
      if (so || !S.size || typeof WebSocket === 'undefined') return;
      try { so = new WebSocket('wss://api.hyperliquid.xyz/ws'); } catch (e) { so = null; return; }
      so.onopen = () => { up = true; n = 0; seen = Date.now(); S.forEach(s => tx({ method: 'subscribe', subscription: s.q })); clearInterval(hb); hb = setInterval(() => tx({ method: 'ping' }), 25000); };
      so.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } seen = Date.now(); const c = m.channel, d = m.data; if (!d) return;
        if (c === 'trades' && d.length) hit(q => q.type === 'trades' && q.coin === d[0].coin, d);
        else if (c === 'l2Book') hit(q => q.type === 'l2Book' && q.coin === d.coin, d);
        else if (c === 'candle') hit(q => q.type === 'candle' && q.coin === d.s && q.interval === d.i, d);
        else if (c === 'allMids' && d.mids) hit(q => q.type === 'allMids', d.mids);
        else if (c === 'bbo') hit(q => q.type === 'bbo' && q.coin === d.coin, d);
        else if (c === 'activeAssetCtx') hit(q => q.type === 'activeAssetCtx' && q.coin === d.coin, d); };
      so.onclose = () => { up = false; so = null; clearInterval(hb); if (S.size) setTimeout(open, Math.min(30000, 1500 * 2 ** n++)); };
      so.onerror = () => { try { so.close(); } catch (x) { } };
    }
    // several parts of a page can listen to the same stream; it is unsubscribed when the last one lets go
    function sub(q, cb) { const k = key(q); let s = S.get(k); if (!s) { s = { q, cbs: new Set(), at: 0 }; S.set(k, s); tx({ method: 'subscribe', subscription: q }); } s.cbs.add(cb); open();
      return { off() { if (!s.cbs.delete(cb) || s.cbs.size) return; if (S.get(k) === s) { S.delete(k); tx({ method: 'unsubscribe', subscription: s.q }); } }, fresh: ms => Date.now() - s.at < ms }; }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) open(); });
    return { sub, up: () => up && Date.now() - seen < 60000 };
  })();
  // which stock exchange a HIP-3 stock or index follows, and whether that exchange is open right now
  // (regular weekday hours in local time; holidays are not included)
  const EXS = { NYSE: ['New York Stock Exchange', 'America/New_York', [[570, 960]]], KRX: ['Korea Exchange', 'Asia/Seoul', [[540, 930]]],
    TSE: ['Tokyo Stock Exchange', 'Asia/Tokyo', [[540, 690], [750, 930]]], XETRA: ['Xetra', 'Europe/Berlin', [[540, 1050]]] };
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function zone(tz) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { d: WD.indexOf(p.weekday), m: +p.hour * 60 + +p.minute }; }
  function venue(r) { if (!r || (r.cat !== 'Stocks' && r.cat !== 'Indices')) return null; const s = r.sym;
    return ['SMSN', 'SKHX', 'KR200', 'HYUNDAI'].includes(s) ? 'KRX' : ['JP225', 'NIKKEI'].includes(s) ? 'TSE' : s === 'DAX' ? 'XETRA' : 'NYSE'; }
  function session(k) { const [name, tz, S] = EXS[k], z = zone(tz); return { k, name, open: z.d >= 1 && z.d <= 5 && S.some(([a, b]) => z.m >= a && z.m < b), d: z.d, m: z.m }; }
  async function top() { const r = await fetch('/api/top'); if (!r.ok) throw new Error('top ' + r.status); return r.json(); }

  // formatting
  function px(v) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v), d = a >= 10000 ? 0 : a >= 1000 ? 1 : a >= 100 ? 2 : a >= 1 ? 3 : a >= 0.01 ? 4 : 6;
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  const pct = v => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(2) + '%';
  function usd(v, sign) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v), s = v < 0 ? '−' : sign ? '+' : '';
    const t = a >= 1e9 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(1) + 'K' : a.toFixed(0);
    return s + '$' + t;
  }
  const short = a => a ? a.slice(0, 6) + '…' + a.slice(-4) : '';
  // real logos: Hyperliquid serves an icon for every market it lists (HIP-3 ones too, e.g. xyz:NVDA); the ticker shows if one is missing
  const logoIn = (coin, sym) => { const t = String(sym || coin).replace(/^.*:/, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 3), ok = /^[A-Za-z0-9:_-]+$/.test(coin);
    return `<b>${esc(t)}</b>${ok ? `<img src="https://app.hyperliquid.xyz/coins/${coin}.svg" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}`; };
  const logo = (coin, sym, cl = '') => `<span class="ic lg ${cl}">${logoIn(coin, sym)}</span>`;
  const cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : 'mu';

  // animation helpers
  function roll(el, text) {
    if (!el) return; text = String(text); const old = el.dataset.rt != null ? el.dataset.rt : el.textContent; el.dataset.rt = text;
    if (RM || old === text || !old || old === '—') { el.textContent = text; return; }
    const up = parseFloat(text.replace(/[^\d.-]/g, '')) >= parseFloat(old.replace(/[^\d.-]/g, ''));
    const n = Math.max(old.length, text.length), o = old.padStart(n), t = text.padStart(n); el.textContent = '';
    for (let i = 0; i < n; i++) { if (t[i] === ' ' && o[i] === ' ') continue; const s = document.createElement('span'); s.className = 'rl'; s.textContent = t[i];
      el.append(s); if (t[i] !== o[i]) s.animate([{ transform: `translateY(${up ? .55 : -.55}em)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380 + i * 18, easing: 'cubic-bezier(.2,.9,.3,1.15)' }); }
    clearTimeout(el._rt); el._rt = setTimeout(() => { if (el.dataset.rt === text) el.textContent = text; }, 1100);
  }
  function countTo(el, to, fmt, ms = 1200) {
    if (!el) return; if (RM || !isFinite(to)) { el.textContent = fmt(to); return; } const t0 = performance.now();
    const go = T => { const u = Math.min(1, (T - t0) / ms), e = 1 - Math.pow(1 - u, 4); el.textContent = fmt(to * e); if (u < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
  }
  function flash(el, dir) { if (!el || RM) return; el.classList.remove('flash-up', 'flash-dn'); void el.offsetWidth; el.classList.add(dir > 0 ? 'flash-up' : 'flash-dn'); }
  function reveal(root = document) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .14, rootMargin: '0px 0px -40px 0px' });
    $$('.rv:not(.in)', root).forEach(el => io.observe(el));
  }
  function spark(vals, w = 120, h = 34, up = true) {
    if (!vals || vals.length < 2) return '';
    const mn = Math.min(...vals), mx = Math.max(...vals), k = (mx - mn) || 1;
    const p = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / k * (h - 6)).toFixed(1)}`).join(' ');
    const c = up ? 'var(--up)' : 'var(--dn)';
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="spark"><polyline points="${p}" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  const mark = (s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><path d="M21,80 V44 A14.5,14.5 0 0 1 50,44 V80 M50,44 A14.5,14.5 0 0 1 79,44" fill="none" stroke="#e9eef6" stroke-width="15"/><rect x="71.5" y="22" width="15" height="44" rx="1" fill="#45e6a0"/><path d="M79,8 V22 M79,66 V82" stroke="#45e6a0" stroke-width="4" stroke-linecap="round"/></svg>`;

  // nav, the same on every page
  function nav() {
    const page = document.body.dataset.page || 'home';
    const L = [['explore', '/explore', 'Overview'], ['app', '/app', 'Terminal'], ['markets', '/markets', 'Markets'], ['traders', '/traders', 'Traders'], ['funding', '/funding', 'Funding'], ['calc', '/calc', 'Calculator'], ['docs', '/docs', 'Docs']];
    const h = document.createElement('header'); h.className = 'nav';
    h.innerHTML = `<a class="brand" href="/" aria-label="mrkts home">${mark(24)}mrkts</a>
      <nav class="links">${L.map(([k, href, t]) => `<a href="${href}" class="${k === page ? 'on' : ''}">${t}</a>`).join('')}</nav>
      <div class="cta"><button class="btn ghost cbtn" type="button" data-conn>Connect</button><a class="btn" href="/app">Open terminal <span class="ar">→</span></a><button class="menu" aria-label="Menu" aria-expanded="false"><i></i><i></i></button></div>
      <div class="drop">${L.map(([k, href, t]) => `<a href="${href}" class="${k === page ? 'on' : ''}">${t}</a>`).join('')}<button type="button" class="dcon" data-conn>Connect</button></div>`;
    document.body.prepend(h);
    const mb = h.querySelector('.menu'); mb.addEventListener('click', () => { const o = h.classList.toggle('mopen'); mb.setAttribute('aria-expanded', o); });
    const shut = () => { h.classList.remove('mopen'); mb.setAttribute('aria-expanded', false); };
    document.addEventListener('click', e => { if (h.classList.contains('mopen') && !h.contains(e.target)) shut(); }); addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
    const onScroll = () => h.classList.toggle('solid', scrollY > 30 || page !== 'explore'); onScroll(); addEventListener('scroll', onScroll, { passive: true });
  }
  // connect: mrkts only reads an address (from a browser wallet, or pasted) to show that account's Hyperliquid positions.
  // It never asks a wallet to sign or send anything.
  const WAL = new Map();
  addEventListener('eip6963:announceProvider', e => { const d = e.detail; if (d && d.info && d.provider) WAL.set(d.info.uuid || d.info.name, d); });
  try { dispatchEvent(new Event('eip6963:requestProvider')); } catch (e) { }
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } } };
  const isAddr = a => /^0x[0-9a-f]{40}$/.test(a || '');
  const conn = { get: () => { const a = ls.get('mrkts:conn'); return isAddr(a) ? a : null; }, wallet: () => ls.get('mrkts:wallet') || '' };
  function setConn(a, w, rdns) { a = a ? a.toLowerCase() : null; ls.set('mrkts:conn', a); ls.set('mrkts:wallet', a ? (w || 'Address') : null); ls.set('mrkts:wrdns', a && rdns ? rdns : null); if (a) ls.set('mrkts:addr', JSON.stringify(a)); paintConn(); dispatchEvent(new CustomEvent('mrkts:conn', { detail: a })); }
  // the wallet behind the connected address (none when an address was pasted)
  function provider() { const w = conn.wallet(), r = ls.get('mrkts:wrdns'); if (!conn.get() || !w || w === 'Address') return null;
    for (const d of WAL.values()) if ((r && d.info.rdns === r) || d.info.name === w) return d.provider; return w === 'Browser wallet' ? window.ethereum || null : null; }
  function paintConn() { const a = conn.get(); $$('[data-conn]').forEach(b => { b.classList.toggle('on', !!a); b.innerHTML = a ? `<i class="cdot"></i>${short(a)}` : 'Connect'; b.setAttribute('aria-label', a ? 'Connected ' + a : 'Connect a wallet'); }); }
  function cxOpen() {
    let el = $('#cx'); if (!el) { el = document.createElement('div'); el.id = 'cx'; el.className = 'cx'; document.body.append(el); }
    const a = conn.get(), list = [...WAL.values()], fallback = !list.length && window.ethereum;
    const icon = d => { const u = String(d.info.icon || '').trim(); return /^data:image\/(svg\+xml|png|jpeg|jpg|webp|gif)[;,]/i.test(u) ? `<img src="${esc(u)}" alt="" width="28" height="28">` : `<i>${esc((d.info.name || '?').slice(0, 1))}</i>`; };
    const ws = list.map(d => `<button class="cxb" data-w="${esc(d.info.uuid || d.info.name)}">${icon(d)}<span>${esc(d.info.name)}<small>Detected</small></span><em>${conn.get() && conn.wallet() === d.info.name ? 'Connected' : 'Connect'}</em></button>`).join('')
      + (fallback ? '<button class="cxb" data-w="__eth"><i></i><span>Browser wallet</span><em>Connect</em></button>' : '');
    el.innerHTML = `<div class="cxp" role="dialog" aria-modal="true" aria-label="Connect"><button class="cxx" aria-label="Close">×</button>
      <b class="cxt">${a ? 'Connected' : 'Connect'}</b><p class="cxs">Connecting shares your address, so mrkts can show your positions and P&amp;L. To trade, your wallet approves a trading key on Hyperliquid once: it can place and cancel orders and can never withdraw. mrkts never asks your wallet to send funds.</p>
      ${a ? `<div class="cxc"><span>${esc(conn.wallet())}</span><b class="mono">${short(a)}</b><a class="btn" href="/app?a=${a}">My positions <span class="ar">→</span></a><button class="btn ghost cxd" type="button">Disconnect</button></div>` : ''}
      <div class="cxw">${ws || '<p class="cxn">No browser wallet found here. Paste an address below, or open mrkts in your wallet app\'s browser.</p>'}</div>
      <form class="cxf"><input placeholder="or paste any 0x… address" spellcheck="false" autocomplete="off" aria-label="Hyperliquid address"><button class="btn ghost" type="submit">Use it</button></form>
      <p class="cxe" aria-live="polite"></p></div>`;
    el.hidden = false; requestAnimationFrame(() => el.classList.add('in'));
    const err = t => { $('.cxe', el).textContent = t; };
    el.onclick = async e => {
      if (e.target === el || e.target.closest('.cxx')) return cxClose();
      if (e.target.closest('.cxd')) { setConn(null); return cxClose(); }
      const b = e.target.closest('.cxb'); if (!b) return;
      const d = b.dataset.w === '__eth' ? { provider: window.ethereum, info: { name: 'Browser wallet' } } : WAL.get(b.dataset.w); if (!d) return;
      err('Check your wallet…');
      try { const acc = await d.provider.request({ method: 'eth_requestAccounts' }); const x = acc && acc[0]; if (!x) throw new Error('No account was shared.'); setConn(x, d.info.name, d.info.rdns); cxClose(); }
      catch (x) { err(x && x.code === 4001 ? 'Connection cancelled in your wallet.' : 'Couldn\'t connect: ' + ((x && x.message) || 'unknown error').slice(0, 120)); } };
    $('.cxf', el).onsubmit = e => { e.preventDefault(); const v = $('.cxf input', el).value.trim().toLowerCase(); if (!isAddr(v)) return err('That isn\'t a Hyperliquid address. It starts with 0x and has 40 characters after it.'); setConn(v, 'Address'); cxClose(); };
  }
  function cxClose() { const el = $('#cx'); if (!el) return; el.classList.remove('in'); setTimeout(() => { el.hidden = true; }, 200); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-conn]'); if (b) { e.preventDefault(); cxOpen(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') cxClose(); });
  addEventListener('DOMContentLoaded', paintConn);
  const START = document.body.dataset.page === 'start';
  if (!START) nav();
  // headings rise word by word; cards light up under the cursor; main buttons lean toward it
  function words() {
    $$('.h2.rv, .end h2.rv').forEach(h => { let i = 0;
      const walk = node => [...node.childNodes].forEach(n => { if (n.nodeType === 3) { const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; } const sp = document.createElement('span'); sp.className = 'sw'; sp.style.transitionDelay = (i++ * 55) + 'ms'; sp.textContent = w; f.append(sp); });
        n.replaceWith(f); } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n); });
      walk(h); h.classList.add('wd'); });
  }
  function hover() {
    if (RM || matchMedia('(hover: none)').matches) return;
    document.addEventListener('pointermove', e => { const c = e.target.closest('.card, .tc, .kt, .ex, .step, .pc, .tst'); if (!c) return; const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
    $$('.btn').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 6}px, ${((e.clientY - r.top) / r.height - .5) * 6 - 1}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; }); });
  }
  function progress() { const b = document.createElement('div'); b.className = 'prog'; document.body.append(b);
    const f = () => { const h = document.documentElement.scrollHeight - innerHeight; b.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; }; f(); addEventListener('scroll', f, { passive: true }); }
  addEventListener('DOMContentLoaded', () => { words(); reveal(); hover(); if (!START) progress(); });
  return { logo, logoIn, conn, setConn, provider, cxOpen, venue, session, zone, funding, DEXNAME, ws, live: () => LIVE, $, $$, esc, RM, info, markets, mids, candles, book, trades, account, top, px, pct, usd, short, cls, roll, countTo, flash, reveal, spark, mark, NAMES };
})();
