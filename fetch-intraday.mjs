// Intraday bars (15m for ~60 days, 1h for ~2 years) from Yahoo's chart endpoint using the ISIN-style symbols in universe.json.
// Writes data/i/<ID>.js and data/intra.js. Bar times are Cairo wall-clock seconds (shifted so the chart axis shows Cairo time).
import fs from 'fs';
const live = new Set(); try { const w = {}; new Function('window', fs.readFileSync(new URL('../data/symbols.js', import.meta.url), 'utf8'))(w); for (const m of w.EGX_SYMBOLS) if (m.src) live.add(m.id); } catch { }
const ONLY = (process.env.INTRA_ONLY || '').split(',').filter(Boolean);
const U = JSON.parse(fs.readFileSync(new URL('./universe.json', import.meta.url))).filter(u => u.isin && (!live.size || live.has(u.id)) && (!ONLY.length || ONLY.includes(u.id)));
const dir = new URL(process.env.INTRA_OUT || '../data/i/', import.meta.url); fs.mkdirSync(dir, { recursive: true });
// Same rule as fetch-data: while the session is open the deployed intraday bars are kept (fetch-data copies them over).
const cairoClock = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value])); const m = +p.hour * 60 + +p.minute; return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(p.weekday) && m >= 600 && m <= 885; };
if (cairoClock() && process.env.EGX_ALLOW_SESSION !== '1') { console.log('session open: keeping the deployed intraday bars'); process.exit(0); }
const H = { headers: { 'User-Agent': 'Mozilla/5.0' } };
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
const shift = (t) => { const p = Object.fromEntries(fmt.formatToParts(new Date(t * 1000)).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 1000; };
const r3 = x => Math.round(x * 1000) / 1000;
const cdate = (t) => { const p = Object.fromEntries(fmt.formatToParts(new Date(t * 1000)).map(x => [x.type, x.value])); return p.year + '-' + p.month + '-' + p.day; };
let FIXN = 0;
async function get(isin, iv, rg) {
  for (let k = 0; k < 3; k++) {
    try {
      const j = await (await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${isin}?range=${rg}&interval=${iv}`, H)).json();
      const x = j?.chart?.result?.[0]; if (!x?.timestamp) return null;
      const q = x.indicators.quote[0]; const out = []; let lastRaw = 0;
      x.timestamp.forEach((t, i) => { if (q.close[i] == null || q.open[i] == null || !(q.volume[i] > 0)) return; const o = r3(q.open[i]), c = r3(q.close[i]); let hi = r3(q.high[i]), lo = r3(q.low[i]);
        // Yahoo sometimes returns a bar whose low sits above its own open/close (illiquid symbols). Widen the wick to the body instead of keeping an impossible candle.
        if (hi < Math.max(o, c)) hi = Math.max(o, c); if (lo > Math.min(o, c)) lo = Math.min(o, c); if (lo > hi) { const x = hi; hi = lo; lo = x; }
        out.push([shift(t), o, hi, lo, c, q.volume[i] || 0]); lastRaw = t; });
      // Yahoo's newest bar is a snapshot taken before the closing auction, so its close can miss the day's real close.
      // Replace it with Yahoo's own final quote (same source) when that quote belongs to the same Cairo session and sits inside the bar's range.
      const mt = x.meta;
      if (out.length && mt && mt.regularMarketPrice > 0 && mt.regularMarketTime && cdate(mt.regularMarketTime) === cdate(lastRaw)) {
        const L = out[out.length - 1], p = r3(mt.regularMarketPrice);
        if (p !== L[4] && p >= L[3] && p <= L[2]) { L[4] = p; FIXN++; }
      }
      return out;
    } catch { await new Promise(r => setTimeout(r, 700)); }
  }
  return null;
}
const ids = []; let idx = 0;
async function worker() { while (idx < U.length) { const u = U[idx++]; const m = await get(u.isin, '15m', '60d'), h = await get(u.isin, '60m', '730d'); if (h && h.length > 20) { fs.writeFileSync(new URL(u.id + '.js', dir), `window.EGX_INTRA=window.EGX_INTRA||{};window.EGX_INTRA[${JSON.stringify(u.id)}]=${JSON.stringify({ m: m || [], h })};`); ids.push(u.id); } await new Promise(r => setTimeout(r, 120)); } }
await Promise.all([worker(), worker(), worker()]);
fs.writeFileSync(new URL('../data/intra.js', import.meta.url), `window.EGX_INTRA_IDS=${JSON.stringify(ids.sort())};window.EGX_INTRA_FETCHED=${JSON.stringify(new Date().toISOString())};`);
console.log('intraday for', ids.length, 'of', U.length, 'last bar close taken from the final quote:', FIXN);
