// /api/top: Hyperliquid's public leaderboard, trimmed to the top traders per window and cached at the edge.
// The full file is tens of megabytes, so the browser never downloads it; this function does, every few minutes.
export default async function handler(req, res) {
  try {
    const r = await fetch('https://stats-data.hyperliquid.xyz/Mainnet/leaderboard', { headers: { 'accept': 'application/json' } });
    if (!r.ok) throw new Error('upstream ' + r.status);
    const j = await r.json(); const rows = j.leaderboardRows || [];
    const W = (x, k) => { const e = (x.windowPerformances || []).find(p => p[0] === k); return e ? e[1] : {}; };
    const pick = x => ({ a: x.ethAddress, n: x.displayName || '', av: Math.round(+x.accountValue || 0),
      day: Math.round(+W(x, 'day').pnl || 0), week: Math.round(+W(x, 'week').pnl || 0), month: Math.round(+W(x, 'month').pnl || 0), all: Math.round(+W(x, 'allTime').pnl || 0),
      roiD: +(+W(x, 'day').roi || 0), roiW: +(+W(x, 'week').roi || 0), roiM: +(+W(x, 'month').roi || 0), roiA: +(+W(x, 'allTime').roi || 0),
      vlm: Math.round(+W(x, 'month').vlm || 0) });
    const base = rows.filter(x => +x.accountValue >= 10000).map(pick);
    const top = {};
    for (const [k, f, roi] of [['day', 'day', 'roiD'], ['week', 'week', 'roiW'], ['month', 'month', 'roiM'], ['allTime', 'all', 'roiA']])
      top[k] = base.slice().sort((a, b) => b[f] - a[f]).slice(0, 100).map(x => ({ ...x, pnl: x[f], roi: x[roi] }));
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=900');
    res.status(200).json({ asOf: Date.now(), traders: rows.length, top });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=30');
    res.status(502).json({ error: 'leaderboard unavailable', detail: String(e.message || e) });
  }
}
