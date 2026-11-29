// In-session refresh (Sun-Thu while the Cairo session runs). Pulls only the last 5 days of 15m and 1h bars per stock from Yahoo (ISIN symbols),
// merges them into the deployed intraday files and writes data/live.js with today's provisional daily bar per stock (built from the 15m bars).
// Runs after fetch-data/fetch-intraday, which copy the verified deployed data during the session. Daily history and the scan are never touched.
import fs from 'fs';
const dataDir = new URL('../data/', import.meta.url);
const clock = (() => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value])); const m = +p.hour * 60 + +p.minute; return { open: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(p.weekday) && m >= 600 && m <= 885 }; })();
if (!clock.open && process.env.EGX_ALLOW_SESSION !== '1') { console.log('market closed: no live refresh'); process.exit(0); }
const H = { headers: { 'User-Agent': 'Mozilla/5.0' } };
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
const shift = (t) => { const p = Object.fromEntries(fmt.formatToParts(new Date(t * 1000)).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 1000; };
const r3 = x => Math.round(x * 1000) / 1000;
const w = {}; new Function('window', fs.readFileSync(new URL('symbols.js', dataDir), 'utf8'))(w);
const intraIds = (() => { const q = {}; new Function('window', fs.readFileSync(new URL('intra.js', dataDir), 'utf8'))(q); return new Set(q.EGX_INTRA_IDS || []); })();
const U = JSON.parse(fs.readFileSync(new URL('./universe.json', import.meta.url))).filter(u => u.isin && intraIds.has(u.id));
const lastDaily = {}; for (const m of w.EGX_SYMBOLS) if (m.src) lastDaily[m.id] = m.last;
async function get(isin, iv) {
  for (let k = 0; k < 3; k++) {
    try {
      const j = await (await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${isin}?range=5d&interval=${iv}`, H)).json();
      const x = j?.chart?.result?.[0]; if (!x?.timestamp) return null;
      const q = x.indicators.quote[0], out = [];
      x.timestamp.forEach((t, i) => { if (q.close[i] == null || q.open[i] == null || !(q.volume[i] > 0)) return; const o = r3(q.open[i]), c = r3(q.close[i]); let hi = r3(q.high[i]), lo = r3(q.low[i]);
        if (hi < Math.max(o, c)) hi = Math.max(o, c); if (lo > Math.min(o, c)) lo = Math.min(o, c); if (lo > hi) { const y = hi; hi = lo; lo = y; }
        out.push([shift(t), o, hi, lo, c, q.volume[i] || 0]); });
      return out;
    } catch { await new Promise(r => setTimeout(r, 700)); }
  }
  return null;
}
const merge = (old, nw) => { if (!nw || !nw.length) return old; const t0 = nw[0][0]; return old.filter(b => b[0] < t0).concat(nw); };
const iso = (s) => new Date(s * 1000).toISOString();
const rows = {}; let idx = 0, upd = 0, fail = 0;
async function worker() {
  while (idx < U.length) {
    const u = U[idx++]; const file = new URL('i/' + u.id + '.js', dataDir);
    try {
      const e = {}; new Function('window', fs.readFileSync(file, 'utf8').replace('window.EGX_INTRA=window.EGX_INTRA||{};', 'window.EGX_INTRA={};'))(e);
      const cur = e.EGX_INTRA && e.EGX_INTRA[u.id]; if (!cur) { fail++; continue; }
      const m = await get(u.isin, '15m'), h = await get(u.isin, '60m');
      if (!m || !m.length) { await new Promise(r => setTimeout(r, 120)); continue; }
      const nm = merge(cur.m, m), nh = merge(cur.h, h);
      // today's bar: all 15m bars on the newest Cairo date, only if it is newer than the last deployed daily close
      const day = iso(m.at(-1)[0]).slice(0, 10), todays = m.filter(b => iso(b[0]).slice(0, 10) === day);
      if (day > (lastDaily[u.id] || '')) rows[u.id] = [day, todays[0][1], Math.max(...todays.map(b => b[2])), Math.min(...todays.map(b => b[3])), todays.at(-1)[4], todays.reduce((s, b) => s + b[5], 0), iso(todays.at(-1)[0]).slice(11, 16)];
      fs.writeFileSync(file, `window.EGX_INTRA=window.EGX_INTRA||{};window.EGX_INTRA[${JSON.stringify(u.id)}]=${JSON.stringify({ m: nm, h: nh })};`); upd++;
    } catch (err) { fail++; }
    await new Promise(r => setTimeout(r, 120));
  }
}
await Promise.all([worker(), worker(), worker()]);
fs.writeFileSync(new URL('live.js', dataDir), `window.EGX_LIVE=${JSON.stringify({ fetched: new Date().toISOString(), rows })};`);
console.log('live refresh: intraday files updated', upd, 'of', U.length, 'failed', fail, 'stocks with a bar today', Object.keys(rows).length);
