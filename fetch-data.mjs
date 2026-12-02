// Downloads price history for the whole EGX register (tools/universe.json) from Yahoo Finance's public chart endpoint.
//  - normal stocks: daily bars from <TICKER>.CA
//  - stocks with no daily history there: daily bars derived from the hourly series of their ISIN symbol (about 3 years)
// Writes data/<ID>.js and data/symbols.js. Usage: node tools/fetch-data.mjs [ID ...]
import fs from 'fs';
const U = JSON.parse(fs.readFileSync(new URL('./universe.json', import.meta.url)));
const only = process.argv.slice(2).map(s => s.toUpperCase());
const out = new URL('../data/', import.meta.url); fs.mkdirSync(out, { recursive: true });
const H = { headers: { 'User-Agent': 'Mozilla/5.0' } };
const r3 = x => Math.round(x * 1000) / 1000;
const cairoDate = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t * 1000));
// EGX trades Sunday to Thursday, 10:00 to 14:30 Cairo. The pipeline needs a closed market: during the session today's bar is
// incomplete and the second source quotes live prices, so a refresh would replace verified closes with numbers nobody can confirm.
// While the session is open, keep the data that is already deployed and let the push publish only the code change.
const cairoClock = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value])); const m = +p.hour * 60 + +p.minute; return { weekday: p.weekday, mins: m, open: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(p.weekday) && m >= 600 && m <= 885 }; };
const clock = cairoClock();
const todayCairo = cairoDate(Date.now() / 1000), SESSION = clock.open;
if (clock.open) {
  const base = 'https://egx-charts-eg.github.io/egx-charts/data/';
  const grab = async (p) => { const r = await fetch(base + p, H); if (!r.ok) throw new Error(p + ' ' + r.status); return await r.text(); };
  const read = (txt) => { const w = {}; new Function('window', txt)(w); return w; };
  const intraTxt = await grab('intra.js');
  const iids = read(intraTxt).EGX_INTRA_IDS || [];
  fs.mkdirSync(new URL('i/', out), { recursive: true });
  fs.writeFileSync(new URL('intra.js', out), intraTxt);
  const jobs = iids.map(id => ['i/' + id + '.js', 'i/' + id + '.js']);
  let k = 0, done = 0;
  async function worker() { while (k < jobs.length) { const [src, dst] = jobs[k++]; const t = await grab(src); fs.writeFileSync(new URL(dst, out), t); done++; } }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  console.log('session open: kept the deployed intraday files', iids.length, done, 'downloaded; daily data is rebuilt below up to the last completed session');
}
const getSplits = (x) => Object.entries(x.events?.splits || {}).map(([k, v]) => [cairoDate(+k), Math.round(v.numerator / v.denominator * 1e6) / 1e6, cairoDate(v.date)]).filter(a => a[1] > 0 && a[1] !== 1).sort((a, b) => a[0] < b[0] ? -1 : 1);

// Yahoo's split dates can be off by days or weeks, and some splits are missing. Align each listed split (factor >= 1.3 or <= 1/1.3) to the day whose
// close-to-close ratio matches it, then add unlisted jumps of 1.8x or more that are close to a multiple of 0.5. Result: [[firstDayAtNewPrice, factor, 'y'|'auto'], ...]
function fitSplits(rows, list) {
  const out = [], used = new Set();
  for (const [d1, f, d2] of list) {
    if (f < 1.3 && f > 1 / 1.3) continue;
    const dd = d1 < d2 ? d1 : d2; let c = rows.findIndex(r => r[0] >= dd); if (c < 1) continue;
    let best = -1, bd = 9;
    for (let i = Math.max(1, c - 25); i < Math.min(rows.length, c + 25); i++) { const r = rows[i - 1][4] / rows[i][4]; if (!(r > 0)) continue; const e = Math.abs(Math.log(r / f)); if (e < bd) { bd = e; best = i; } }
    if (best > 0 && bd < 0.1 && !used.has(best)) { used.add(best); out.push([rows[best][0], f, 'y']); }
  }
  for (let i = 1; i < rows.length; i++) {
    if (used.has(i)) continue; const r = rows[i - 1][4] / rows[i][4]; if (!(r > 0) || (r < 1.8 && r > 1 / 1.8)) continue;
    const g = r >= 1 ? r : 1 / r, h = Math.round(g * 2) / 2; if (Math.abs(g / h - 1) > 0.05) continue; out.push([rows[i][0], r >= 1 ? h : 1 / h, 'auto']);
  }
  return out.sort((a, b) => a[0] < b[0] ? -1 : 1);
}
// Cleaning: no-trade bars (volume 0) are not candles; the 2011 closure window and isolated wrong-scale rows are corrupt; OHLC must be consistent.
const CLOSURE = ['2011-01-27', '2011-03-22'];
// Transitional bars: around a split / rights issue the source re-prices the last few sessions BEFORE the ex-date to the new price scale (prices with more than 2 decimals,
// which cannot be real EGX prints), while older bars stay as traded. Those bars are not as-traded prices, so they are dropped (a gap), never rebuilt.
const odd = (r) => [r[1], r[2], r[3], r[4]].some(v => v >= 2 && v < 1000 && Math.abs(v * 100 - Math.round(v * 100)) > 0.011);
function dropTransit(rows, st) {
  const F = rows.map(odd), drop = new Set(); let s = -1;
  for (let i = 0; i <= rows.length; i++) {
    if (F[i] && s < 0) s = i;
    if (!F[i] && s >= 0) { const a = s, b = i - 1; s = -1; if (a < 1 || b >= rows.length - 1 || b - a + 1 > 20) continue; const q = rows[a - 1][4] / rows[a][4]; if (q >= 1.25 || q <= 0.8) { for (let k = a; k <= b; k++) drop.add(k); } }
  }
  st.transit = (st.transit || 0) + drop.size; return drop.size ? rows.filter((_, i) => !drop.has(i)) : rows;
}
function clean(rows, st) {
  let a = rows.filter(r => r[5] > 0 && !(r[0] >= CLOSURE[0] && r[0] <= CLOSURE[1])); st.zero += rows.length - a.length;
  let keep = [];
  for (let i = 0; i < a.length; i++) {
    const p = keep.length ? keep[keep.length - 1][4] : null, n = a[i + 1] ? a[i + 1][4] : null, c = a[i][4];
    if (p && n) { const lo = Math.min(p, n), hi = Math.max(p, n); if (hi / lo < 1.25 && (c / hi > 2 || c / lo < 0.5)) { st.spike++; continue; } }
    keep.push(a[i]);
  }
  keep = dropTransit(keep, st);
  let prevC = null;
  for (const r of keep) {
    let [d, o, h, l, c, v] = r; const isLast = r === keep[keep.length - 1];
    if (!(c > 0)) continue;
    const carried = !isLast && prevC != null && Math.abs(o - prevC) < 1e-6; // the newest bar's open is a real print (matches the second source), so widen the range instead of moving the open
    h = Math.max(h, c); l = Math.min(l, c); if (l > h) { const t = l; l = h; h = t; }
    if (o > h || o < l) { if (carried || !(o > 0)) { o = Math.min(Math.max(o, l), h); st.openClamp++; } else { h = Math.max(h, o); l = Math.min(l, o); st.rangeWiden++; } }
    r[1] = r3(o); r[2] = r3(h); r[3] = r3(l); prevC = c;
  }
  return keep;
}
// Dividend events -> multiplicative factors (1 - dividend / previous raw close), in raw (as traded) price units. Yahoo gives dividends in split-adjusted units.
function divFactors(x, rows, splits) {
  const out = [];
  for (const [k, v] of Object.entries(x.events?.dividends || {})) {
    const ex = cairoDate(+k); if (!(v.amount > 0)) continue;
    let i = rows.findIndex(r => r[0] >= ex); if (i < 1) continue; const prev = rows[i - 1][4];
    let sf = 1; for (const q of splits) if (q[0] > ex) sf *= q[1];
    const ratio = v.amount * sf / prev; if (!(ratio > 0.0005 && ratio < 0.5)) continue; out.push([ex, Math.round((1 - ratio) * 1e6) / 1e6]);
  }
  return out.sort((a, b) => a[0] < b[0] ? -1 : 1);
}
const CS = { zero: 0, spike: 0, openClamp: 0, rangeWiden: 0, transit: 0 };
async function getJson(url) { for (let k = 0; k < 3; k++) { try { const r = await fetch(url, H); return await r.json(); } catch { await new Promise(r => setTimeout(r, 800)); } } return null; }
async function daily(tk, tvb) {
  const j = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${tk}.CA?period1=1230768000&period2=${Math.floor(Date.now() / 1000) + 86400}&interval=1d&events=div%2Csplits`);
  const x = j?.chart?.result?.[0]; if (!x?.timestamp || x.timestamp.length < 30) return null; const q = x.indicators.quote[0], m = new Map();
  x.timestamp.forEach((t, i) => { if (q.close[i] == null || q.open[i] == null) return; const d = cairoDate(t); m.set(d, [d, r3(q.open[i]), r3(q.high[i]), r3(q.low[i]), r3(q.close[i]), q.volume[i] || 0]); });
  let tvfill = null; if (tvb && !SESSION) { const ly = [...m.keys()].sort().pop(); if (ly && tvb.date === TVMAIN && tvb.date > ly && tvb.date <= todayCairo) { m.set(tvb.date, [tvb.date, r3(tvb.o), r3(tvb.h), r3(tvb.l), r3(tvb.c), tvb.v]); tvfill = tvb.date; } }
  if (tvb && SESSION && PREVD) { const ly = [...m.keys()].sort().pop(), L = ly && m.get(ly), tb = TVB1[tk]; if (L && ly < PREVD && tb && !(L[4] === tb.c && L[1] === tb.o && L[2] === tb.h && L[3] === tb.l)) { m.set(PREVD, [PREVD, r3(tb.o), r3(tb.h), r3(tb.l), r3(tb.c), tb.v]); tvfill = PREVD; } }
  const U1 = U.find(z => z.id === tk), sk = U1 && U1.skip; // known-bad window (e.g. rights-issue adjusted bars from the data source): dropped, shown as a gap
  const rr = clean([...m.values()].filter(r => !(SESSION && r[0] >= todayCairo)).filter(r => !(sk && r[0] >= sk[0] && r[0] <= sk[1])).sort((a, b) => a[0] < b[0] ? -1 : 1), CS); const sp = fitSplits(rr, getSplits(x)); return { rows: rr, src: 'daily', splits: sp, divs: divFactors(x, rr, sp), tvfill };
}
async function derived(isin) {
  const j = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${isin}?range=730d&interval=60m&events=div%2Csplits`);
  const x = j?.chart?.result?.[0]; if (!x?.timestamp || x.timestamp.length < 30) return null; const q = x.indicators.quote[0], by = new Map();
  x.timestamp.forEach((t, i) => { if (q.close[i] == null || q.open[i] == null) return; const d = cairoDate(t), b = by.get(d); if (!b) by.set(d, [d, q.open[i], q.high[i], q.low[i], q.close[i], q.volume[i] || 0]); else { b[2] = Math.max(b[2], q.high[i]); b[3] = Math.min(b[3], q.low[i]); b[4] = q.close[i]; b[5] += q.volume[i] || 0; } });
  const rows = [...by.values()].filter(r => !(SESSION && r[0] >= todayCairo)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(r => [r[0], r3(r[1]), r3(r[2]), r3(r[3]), r3(r[4]), r[5]]).filter(r => r[4] > 0);
  const rr = clean(rows, CS); const sp = fitSplits(rr, getSplits(x));
  return rr.length >= 30 ? { rows: rr, src: 'hourly', splits: sp, divs: divFactors(x, rr, sp) } : null;
}
// Yahoo's daily and hourly bars are snapshots taken before the closing auction, so their last close can be a few percent off the official close.
// Yahoo's own quote for the same instrument carries the final price: when it is from the same session and inside that day's range, it replaces the last close (same source, no outside data).
const FIX = { n: 0 };
async function fixLastClose(res, isin) {
  if (SESSION || !res || !isin || !res.rows.length) return;
  const j = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${isin}?range=1d&interval=60m`);
  const mt = j?.chart?.result?.[0]?.meta; if (!mt || !(mt.regularMarketPrice > 0) || !mt.regularMarketTime) return;
  const L = res.rows[res.rows.length - 1], p = r3(mt.regularMarketPrice);
  if (cairoDate(mt.regularMarketTime) !== L[0] || p === L[4] || p < L[3] || p > L[2]) return;
  res.fix = L[4]; L[4] = p; FIX.n++;
}

// Latest finished day from the second source (TradingView's public scanner) for stocks whose Yahoo daily row is still empty. The bar is used only when Yahoo has no bar for that
// day and the session is over (after 14:45 Cairo, when the 15-minute delay has passed); it is verified against Yahoo's own final quote for the same stock (0.5%), else it stays unverified.
const TVB = {}; let TVOK = false;
const canFill = !SESSION && (clock.mins >= 885 || clock.mins < 600 || !['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(clock.weekday));
if (canFill && !only.length) {
  for (let a = 0; a < 3 && !TVOK; a++) {
    try {
      const j = await (await fetch('https://scanner.tradingview.com/egypt/scan', { method: 'POST', headers: { 'content-type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: JSON.stringify({ columns: ['name', 'open', 'high', 'low', 'close', 'volume', 'time'], range: [0, 1000] }) })).json();
      for (const d of j.data || []) { const [n, o, h, l, c, v, t] = d.d; if (o > 0 && h > 0 && l > 0 && c > 0 && v > 0 && t > 0) TVB[n] = { date: cairoDate(t + 3 * 3600), o, h, l, c, v }; }
      TVOK = Object.keys(TVB).length > 100;
    } catch (e) { console.log('tv bars attempt', a + 1, 'failed:', e.message); }
    if (!TVOK) await new Promise(r => setTimeout(r, 1500 * (a + 1)));
  }
  console.log('second source day bars', Object.keys(TVB).length, 'ok', TVOK);
}
// While the session is open Yahoo's daily row for the previous session can still be missing (and the bars filled after the close are rebuilt on every run): the second source's previous-session bar fills it, verified below.
const TVB1 = {}; let PREVD = null;
if (SESSION && !only.length) {
  PREVD = (() => { const t = new Date(todayCairo + 'T12:00:00Z'); do { t.setUTCDate(t.getUTCDate() - 1); } while ([5, 6].includes(t.getUTCDay())); return t.toISOString().slice(0, 10); })();
  for (let a = 0; a < 3 && !Object.keys(TVB1).length; a++) {
    try {
      const j = await (await fetch('https://scanner.tradingview.com/egypt/scan', { method: 'POST', headers: { 'content-type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: JSON.stringify({ columns: ['name', 'open[1]', 'high[1]', 'low[1]', 'close[1]', 'volume[1]'], range: [0, 1000] }) })).json();
      for (const d of j.data || []) { const [n, o, h, l, c, v] = d.d; if (o > 0 && h > 0 && l > 0 && c > 0 && v > 0 && h >= l) TVB1[n] = { o, h, l, c, v }; }
    } catch (e) { console.log('tv previous-session attempt', a + 1, 'failed:', e.message); }
  }
  if (Object.keys(TVB1).length < 100) { for (const k of Object.keys(TVB1)) delete TVB1[k]; PREVD = null; }
  console.log('second source previous-session bars', Object.keys(TVB1).length, 'for', PREVD);
}
const TVDATES = {}; for (const b of Object.values(TVB)) TVDATES[b.date] = (TVDATES[b.date] || 0) + 1;
const TVMAIN = Object.entries(TVDATES).sort((a, b) => b[1] - a[1])[0]?.[0] || null; // only the newest common session day is used; stragglers with older bars are ignored
console.log('second source bar dates', JSON.stringify(TVDATES), 'main', TVMAIN, 'canFill', canFill);
// Which stocks were filled from the second source in the deployed copy (to log differences once Yahoo posts its own bar).
let PREV = {};
try { const t = await (await fetch('https://egx-charts-eg.github.io/egx-charts/data/symbols.js?t=' + Date.now(), H)).text(); const w0 = {}; new Function('window', t)(w0); for (const m of w0.EGX_SYMBOLS || []) if (m.tvf && m.last) PREV[m.id] = m.last; } catch { }
async function tvVerify(res, isin) {
  res.tvok = false; if (!isin) return;
  const j = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${isin}?range=1d&interval=60m`);
  const mt = j?.chart?.result?.[0]?.meta; if (!mt || !(mt.regularMarketPrice > 0) || !mt.regularMarketTime) return;
  const L = res.rows[res.rows.length - 1];
  if (SESSION) { const cp = r3(mt.chartPreviousClose); res.tvp = cp; res.tvok = cp > 0 && L[0] === PREVD && Math.abs(L[4] / cp - 1) <= 0.005; return; }
  res.tvp = r3(mt.regularMarketPrice);
  res.tvok = cairoDate(mt.regularMarketTime) === L[0] && Math.abs(L[4] / res.tvp - 1) <= 0.005;
}
const TVDIFF = [];
const meta = []; const results = new Map(); let idx = 0;
async function worker() {
  while (idx < U.length) {
    const u = U[idx++]; const file = new URL(u.id + '.js', out);
    let res = null;
    if (only.length && !only.includes(u.id)) { if (fs.existsSync(file)) { const m = fs.readFileSync(file, 'utf8').match(/"src":"(\w+)"/); res = { keep: true, src: m ? m[1] : 'daily' }; } }
    else { res = u.daily ? await daily(u.id, TVB[u.id] || TVB1[u.id]) : null; if (!res && u.isin) res = await derived(u.isin); if (res && res.tvfill) await tvVerify(res, u.isin); else await fixLastClose(res, u.isin); }
    if (res && !res.keep) { fs.writeFileSync(file, `window.EGX_DATA=window.EGX_DATA||{};window.EGX_DATA[${JSON.stringify(u.id)}]=${JSON.stringify({ currency: 'EGP', src: res.src, rows: res.rows, splits: res.splits || [], divs: res.divs || [] })};`); res = { src: res.src, last: res.rows.length ? res.rows[res.rows.length - 1] : null, splits: res.splits, fix: res.fix, tvfill: res.tvfill, tvok: res.tvok, tvp: res.tvp, full: res.fix != null ? { currency: 'EGP', src: res.src, rows: res.rows, splits: res.splits || [], divs: res.divs || [] } : null }; }
    results.set(u.id, res);
    await new Promise(r => setTimeout(r, 120));
  }
}
await Promise.all([worker(), worker(), worker()]);
// Freshness: a stock whose last real trade is more than STALE_DAYS older than the latest market session has no reliable current price, so it gets no chart.
const STALE_DAYS = 14;
const lastOf = (r) => r && r.last ? r.last[0] : null;
const cnt = new Map(); for (const r of results.values()) { const d = lastOf(r); if (d) cnt.set(d, (cnt.get(d) || 0) + 1); }
const marketLast = [...cnt.entries()].filter(e => e[1] >= 20).map(e => e[0]).sort().pop();
// Previous trading session (EGX trades Sunday to Thursday), used only while today's session is still running.
const prevSessionOf = (d) => { const t = new Date(d + 'T12:00:00Z'); do { t.setUTCDate(t.getUTCDate() - 1); } while ([5, 6].includes(t.getUTCDay())); return t.toISOString().slice(0, 10); };
const altLast = null;
console.log('session open', clock.open, 'altLast', altLast);
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
// Second-source check against TradingView's public scanner (verification only, nothing from it is stored except a pass/fail flag and the percent gap).
let tv = {};
for (let a = 0; a < 3; a++) {
  try {
    const j = await (await fetch('https://scanner.tradingview.com/egypt/scan', { method: 'POST', headers: { 'content-type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: JSON.stringify({ columns: ['name', 'close', 'close[1]'], range: [0, 1000] }) })).json();
    for (const d of j.data || []) tv[d.d[0]] = SESSION ? (d.d[2] > 0 ? d.d[2] : d.d[1]) : d.d[1]; // in session: the second source's previous-session close (its live price is not comparable to a finished close)
    if (Object.keys(tv).length > 100) break;
  } catch (e) { console.log('tv attempt', a + 1, 'failed:', e.message); }
  await new Promise(r => setTimeout(r, 1500 * (a + 1)));
}
console.log('second source rows', Object.keys(tv).length);
const report = { stale: [], diverge: [], old: [] };
// When Yahoo posts its own bar for a day that was filled from the second source, Yahoo's bar wins; log how far apart they were.
for (const [id, d] of Object.entries(PREV)) {
  const res = results.get(id); if (!res || res.keep || res.tvfill) continue;
  try {
    const t = await (await fetch('https://egx-charts-eg.github.io/egx-charts/data/' + id + '.js?t=' + Date.now(), H)).text(); const w1 = {}; new Function('window', t)(w1);
    const old = (w1.EGX_DATA[id].rows || []).find(r => r[0] === d); const w2 = {}; new Function('window', fs.readFileSync(new URL(id + '.js', out), 'utf8'))(w2); const y = (w2.EGX_DATA[id].rows || []).find(r => r[0] === d);
    if (old && y) TVDIFF.push(id + ' ' + d + ' close ' + old[4] + '->' + y[4] + ' open ' + old[1] + '->' + y[1] + ' vol ' + old[5] + '->' + y[5]);
  } catch { }
}
if (Object.keys(PREV).length) console.log('second-source bars replaced by Yahoo:', TVDIFF.length, 'of', Object.keys(PREV).length, TVDIFF.slice(0, 40).join(' | '));

for (const u of U) {
  const res = results.get(u.id);
  // The final-quote fix only holds for the latest session; for a stock that did not trade then, keep the original bar close.
  if (res && res.fix != null && res.last && res.last[0] !== marketLast) { res.last[4] = res.fix; fs.writeFileSync(new URL(u.id + '.js', out), `window.EGX_DATA=window.EGX_DATA||{};window.EGX_DATA[${JSON.stringify(u.id)}]=${JSON.stringify(res.full)};`); FIX.n--; }
  const m = { id: u.id, en: u.en, ar: u.ar, secEn: u.secEn, secAr: u.secAr, src: res ? res.src : null };
  if (res && !res.keep) {
    const last = lastOf(res); m.last = last;
    if (!last) { m.src = null; m.stale = ''; report.stale.push(u.id + ' no real trades'); }
    else if (marketLast && dayDiff(last, marketLast) > STALE_DAYS && !(tv[u.id] > 0 && Math.abs(res.last[4] / tv[u.id] - 1) <= 0.005)) { m.src = null; m.stale = last; report.stale.push(u.id + ' ' + last + ' last trade ' + res.last[4] + ' vs second source ' + tv[u.id]); }
    else if (marketLast && dayDiff(last, marketLast) > STALE_DAYS) { m.old = 1; m.chk = 1; report.old.push(u.id + ' last trade ' + last + ' at ' + res.last[4] + ' (second source shows same flat price)'); }
    else {
      const sp = res.splits || [], af = (d) => { let f = 1; for (const q of sp) if (q[0] > d) f *= q[1]; return f; };
      const L = res.last;
      if (res.tvfill && last === res.tvfill) { m.tvf = 1; m.chk = res.tvok ? 1 : 0; if (!m.chk) { m.gap = res.tvp > 0 ? Math.round((L[4] / res.tvp - 1) * 1e4) / 1e4 : null; report.diverge.push(u.id + ' ' + L[4] + ' (second source bar) vs final quote ' + res.tvp); } }
      else if (tv[u.id] > 0 && last !== marketLast && Math.abs(res.last[4] / tv[u.id] - 1) <= 0.005) m.chk = 1;
      if (!m.tvf && tv[u.id] > 0 && last === marketLast) { const gap = (L[4] / af(L[0])) / tv[u.id] - 1; m.chk = Math.abs(gap) <= 0.005 ? 1 : 0; if (Math.abs(gap) > 0.2) { m.src = null; m.bad = 1; report.stale.push(u.id + ' scale mismatch vs second source ' + L[4] + ' vs ' + tv[u.id]); } else if (!m.chk) { m.gap = Math.round(gap * 1e4) / 1e4; report.diverge.push(u.id + ' ' + L[4] + ' vs ' + tv[u.id]); } }
    }
  }
  if (!m.src) try { fs.unlinkSync(new URL(u.id + '.js', out)); } catch { }
  meta.push(m);
}
fs.writeFileSync(new URL('./symbols.js', out), `window.EGX_SYMBOLS=${JSON.stringify(meta)};window.EGX_FETCHED=${JSON.stringify(new Date().toISOString())};window.EGX_MARKET_LAST=${JSON.stringify(marketLast)};`);
fs.writeFileSync('/tmp/egx-report.json', JSON.stringify({ marketLast, CS, ...report }, null, 1));
console.log('last close taken from the final quote:', FIX.n);
console.log('listed', U.length, 'with data', meta.filter(m => m.src).length, 'derived', meta.filter(m => m.src === 'hourly').length, 'no data', meta.filter(m => !m.src).length, 'stale', report.stale.length, 'marketLast', marketLast, 'clean', JSON.stringify(CS));

// Entry verdict (price action only). E = enter now, W = wait, A = avoid, N = not available (data not verified). Uses split-adjusted daily bars.
function verdict(daily, c, s50, s200, rsi, m, turn, marketLast, altLast) {
  const n = daily.length, last = c[n - 1], hi = daily.map(b => b.high), lo = daily.map(b => b.low);
  const r4 = (x) => Math.round(x * 10000) / 10000;
  // While the session is still running only a few stocks have a bar for today, so a stock whose last bar is the previous session is fine too.
  if (m.chk !== 1 || m.old || (daily[n - 1].time !== marketLast && daily[n - 1].time !== altLast)) return { sig: 'N', why: 'unv' };
  if (turn != null && turn < 300000) return { sig: 'N', why: 'liq' };
  let tr = 0; for (let i = n - 14; i < n; i++) tr += Math.max(hi[i] - lo[i], Math.abs(hi[i] - c[i - 1]), Math.abs(lo[i] - c[i - 1])); const atr = tr / 14;
  const ret21 = last / c[n - 22] - 1;
  const down = (s200 != null && s50 < s200 && last < s50) || ret21 < -0.18;
  if (down) return { sig: 'A', why: 'down' };
  // supports: pivot lows (3 bars each side) in the last 90 sessions, below the price and within 20% of it; take the one closest below the price
  let sup = null; for (let i = n - 90; i <= n - 4; i++) { if (i < 3) continue; let ok = true; for (let k = i - 3; k <= i + 3; k++) if (lo[k] < lo[i]) { ok = false; break; } if (ok && lo[i] <= last * 0.995 && lo[i] >= last * 0.8 && (sup == null || lo[i] > sup)) sup = lo[i]; }
  const low20 = Math.min(...lo.slice(n - 21, n - 1)); if (last < low20 * 0.99) return { sig: 'A', why: 'brk' };
  if (sup == null) return { sig: 'W', why: 'nosup' };
  const zlo = sup, zhi = Math.min(sup + 0.6 * atr, last), stop = sup - 0.5 * atr, hi60 = Math.max(...hi.slice(n - 60)), tgt = hi60 > last * 1.04 ? Math.min(hi60, last * 1.2, last + 5 * atr) : last + 2 * atr;
  const rr = (tgt - last) / Math.max(last - stop, 1e-9), inZone = last <= sup + 0.6 * atr * 1.5, up = last >= c[n - 2];
  const md = [...c.slice(n - 60)].sort((a, b) => a - b)[30], dd = (tgt - last) / atr, days = Math.max(3, Math.min(30, Math.round(dd * dd)));
  const base = { vs: Math.round((last / md - 1) * 1000) / 10, days, zlo: r4(zlo), zhi: r4(Math.max(zhi, zlo)), stop: r4(stop), tgt: r4(tgt), rr: Math.round(rr * 10) / 10 };
  // An enter call means the price is at most 0.9 ATR above support, so the printed entry zone has to reach the price itself.
  if (inZone && up && rr >= 1.5 && rsi != null && rsi < 55) return { sig: 'E', why: 'sup', ...base, zhi: r4(Math.max(last, zlo)) };
  if (inZone) return { sig: 'W', why: up ? 'rr' : 'conf', ...base };
  return { sig: 'W', why: 'pull', ...base, zhi: r4(sup + 0.6 * atr) };
}

// Precomputed screener rows (same numbers as the in-browser scan, split-adjusted) so the scanner tab opens instantly.
try {
  const vm = await import('vm');
  const tctx = {}; tctx.window = tctx; vm.runInNewContext(fs.readFileSync(new URL('../ta.js', import.meta.url), 'utf8'), tctx); const TA = tctx.TA;
  const r4 = (x) => Math.round(x * 10000) / 10000, rows = [];
  // Market regime for the trend-setup check: EGX30 above its 200-day average with the 50-day above the 200-day, and its 63-day return.
  let regime = null, idxByDate = new Map(), idxC = [];
  try { const ic = { window: {} }; ic.window.EGX_DATA = {}; vm.runInNewContext(fs.readFileSync(new URL('EGX30.js', out), 'utf8'), { window: ic.window }); const R = ic.window.EGX_DATA.EGX30.rows; idxC = R.map(r => r[4]); R.forEach((r, i) => idxByDate.set(r[0], i)); const s2 = TA.sma(idxC, 200), s5 = TA.sma(idxC, 50), k = idxC.length - 1; regime = s2[k] != null && idxC[k] > s2[k] && s5[k] > s2[k] ? 1 : 0; } catch { }
  for (const m of meta) {
    if (!m.src || m.old) continue;
    const dctx = { window: {} }; dctx.window.EGX_DATA = {}; vm.runInNewContext(fs.readFileSync(new URL(m.id + '.js', out), 'utf8'), { window: dctx.window });
    const D = dctx.window.EGX_DATA[m.id]; if (!D) continue; const sp = D.splits || [];
    const af = (d) => { let f = 1; for (const q of sp) if (q[0] > d) f *= q[1]; return f; };
    const daily = D.rows.map(r => { const f = sp.length ? af(r[0]) : 1; return f === 1 ? { time: r[0], high: r[2], low: r[3], close: r[4], volume: r[5] } : { time: r[0], high: r4(r[2] / f), low: r4(r[3] / f), close: r4(r[4] / f), volume: Math.round(r[5] * f) }; });
    const n = daily.length; if (n <= 60) continue;
    const c = daily.map(b => b.close), last = c[n - 1], ret = (k) => n > k ? last / c[n - 1 - k] - 1 : null;
    const y = daily.slice(-252), hi = Math.max(...y.map(b => b.high)), v30 = daily.slice(-30), turn = v30.reduce((a, b) => a + b.volume * b.close, 0) / v30.length;
    const unc = sp.some(q => q[2] === 'auto' && q[0] >= daily[Math.max(0, n - 252)].time);
    let vd = verdict(daily, c, TA.sma(c, 50)[n - 1], TA.sma(c, 200)[n - 1], TA.rsi(c, 14)[n - 1], m, turn, marketLast, altLast);
    if (unc && vd.sig !== 'A') vd = { sig: 'N', why: 'unv' };
    // Trend setup (display only, conditions plus stop, not a prediction): stock in its own uptrend (price > SMA50 > rising SMA200), stronger than EGX30 over 63 days,
    // traded value over 1M EGP/day, verified close. 'S' = it also pulled back to the 20-day average and closed back above the prior day's high (confirmation); 'U' = qualifies, no confirmation yet.
    let tr = 'X', trr = 'unv', tstop = null, tatr = null;
    try {
      const s20 = TA.sma(c, 20), s50x = TA.sma(c, 50), s200x = TA.sma(c, 200), rs = TA.rsi(c, 14), lo = daily.map(b => b.low), hi2 = daily.map(b => b.high);
      let a = 0; for (let i = n - 14; i < n; i++) a += Math.max(hi2[i] - lo[i], Math.abs(hi2[i] - c[i - 1]), Math.abs(lo[i] - c[i - 1])); a /= 14;
      const ii = idxByDate.get(daily[n - 1].time), ir = ii != null && ii >= 63 ? idxC[ii] / idxC[ii - 63] - 1 : null;
      const upx = s200x[n - 1] != null && s200x[n - 21] != null && last > s50x[n - 1] && s50x[n - 1] > s200x[n - 1] && s200x[n - 1] > s200x[n - 21];
      const rsOk = ir != null && n > 63 && last / c[n - 64] - 1 > ir;
      if (m.chk !== 1 || unc || daily[n - 1].time !== marketLast) trr = 'unv';
      else if (m.src !== 'daily') trr = 'vol';
      else if (!(turn >= 1e6)) trr = 'liq';
      else if (!upx) trr = 'trend';
      else if (!rsOk) trr = 'rs';
      else {
        let mn = 1e9, rm = 1e9; for (let j = n - 6; j < n - 1; j++) { mn = Math.min(mn, lo[j] / s20[j]); rm = Math.min(rm, rs[j] ?? 99); }
        tr = mn <= 1.005 && rm < 45 && last > hi2[n - 2] && last > s20[n - 1] ? 'S' : 'U'; trr = ''; tstop = r4(last - 2 * a); tatr = r4(a);
      }
    } catch { }
    rows.push({ id: m.id, last, tr, trr, tstop, tatr, treg: regime, date: daily[n - 1].time, ...vd, unc: unc ? 1 : 0, unv: m.chk === 0 ? 1 : 0, d1: ret(1), m1: ret(21), y1: ret(252), rsi: TA.rsi(c, 14)[n - 1], fromHi: last / hi - 1, turn: m.src === 'hourly' ? null : turn, s50: TA.sma(c, 50)[n - 1], s200: TA.sma(c, 200)[n - 1] });
  }
  fs.writeFileSync(new URL('./scan.js', out), `window.EGX_SCAN=${JSON.stringify({ adj: true, div: false, fetched: new Date().toISOString(), rows })};`);
  console.log('scan rows', rows.length);
} catch (e) { console.log('scan build failed', e.message); }
