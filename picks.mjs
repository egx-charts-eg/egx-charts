// Daily picks log and scorecard. Fixed rule, written down, same every day:
//   Tier 1 = trend setup "confirmed" (scan tr = S).  Tier 2 = trend setup "waiting" (tr = U) AND the existing signal is Enter (sig = E).
//   Only verified closes qualify (the scan already marks the rest unverified).  No cap on the number of picks.
// Picks are frozen when logged (never edited, never removed). Grading uses only real daily bars (data/<ID>.js) after the pick date.
// Usage: node tools/picks.mjs carry   -> copy the deployed log into data/picks.js (stops with an error if it cannot be read)
//        node tools/picks.mjs run     -> add new picks (after a verified close) and grade the old ones, validated before writing
import fs from 'fs';
import vm from 'vm';
import { pathToFileURL } from 'url';
const mode = process.argv[2] || 'run';
const DATA = process.env.EGX_DATA_DIR || new URL('../data/', import.meta.url).pathname;
const SITE = process.env.EGX_PICKS_URL || 'https://egx-charts-eg.github.io/egx-charts/data/picks.js';
const FILE = DATA + 'picks.js';
const COST = 0.004, WAIT = 3, MAXD = 20;
const r4 = (x) => Math.round(x * 10000) / 10000;
const cairoDate = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t * 1000));
const clock = process.env.EGX_TODAY ? { open: false } : (() => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value])); const m = p.hour * 60 + +p.minute; return { open: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(p.weekday) && m >= 600 && m < 885 }; })();
const parse = (txt) => { const w = {}; new Function('window', txt)(w); const L = w.EGX_PICKS; if (!L || L.v !== 1 || !Array.isArray(L.picks)) throw new Error('bad picks file'); return L; };
const write = (L) => fs.writeFileSync(FILE, `window.EGX_PICKS=${JSON.stringify(L)};`);

async function carry() {
  let err = null;
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(SITE + '?t=' + Date.now(), { headers: { 'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache' } });
      if (r.status === 404 && process.env.EGX_PICKS_INIT === '1') { fs.writeFileSync(FILE, ''); write({ v: 1, created: new Date().toISOString(), picks: [], status: { text: 'start', at: new Date().toISOString() } }); console.log('picks: first run, empty log created'); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const txt = await r.text(); parse(txt); fs.writeFileSync(FILE, txt); console.log('picks: carried', parse(txt).picks.length, 'picks'); return;
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 2000 * (k + 1))); }
  }
  console.error('picks: cannot read the deployed log, stopping so the history is not lost:', err.message); process.exit(1);
}

const loadDaily = (id) => { try { const c = { window: {} }; c.window.EGX_DATA = {}; vm.runInNewContext(fs.readFileSync(DATA + id + '.js', 'utf8'), { window: c.window }); return c.window.EGX_DATA[id] || null; } catch { return null; } };

// Grade one pick against real daily bars after its date. Pure function (tested in picks-test.mjs).
export function grade(p, bars) {
  const after = bars.filter(b => b[0] > p.date); if (!after.length) return { ...p, st: 'new' };
  let entry = null, ei = -1;
  for (let k = 0; k < Math.min(after.length, WAIT) && entry == null; k++) {
    const [d, o, h, l] = after[k];
    if (o <= p.zhi) { entry = o; ei = k; } else if (l <= p.zhi) { entry = p.zhi; ei = k; }
  }
  if (entry == null) return after.length >= WAIT ? { ...p, st: 'notrig' } : { ...p, st: 'wait' };
  let exit = null, how = null, xd = null;
  for (let k = ei; k < after.length && k < ei + MAXD; k++) {
    const [d, o, h, l, c] = after[k];
    const first = k === ei;
    if ((first ? entry : o) <= p.stop || l <= p.stop) { exit = Math.min(p.stop, first ? entry : o); how = 'stopped'; xd = d; break; } // stop wins when both happen in one day
    if (h >= p.tgt) { exit = (!first && o >= p.tgt) ? o : p.tgt; how = 'hit'; xd = d; break; }
    if (k === ei + MAXD - 1) { exit = c; how = 'expired'; xd = d; }
  }
  const base = { ...p, ent: r4(entry), ed: after[ei][0] };
  if (exit == null) return { ...base, st: 'open', last: after.at(-1)[4], ld: after.at(-1)[0], net: r4((after.at(-1)[4] / entry - 1) - COST) };
  return { ...base, st: how, ex: r4(exit), xd, net: r4((exit / entry - 1) - COST) };
}

export function qualify(row, hi60) {
  if (!(row.tatr > 0)) return null;
  const a = row.tatr, c = row.last;
  if (row.tr === 'S') {
    const tgt = Math.max(c + 2 * a, Math.min(hi60, c + 5 * a));
    return { tier: 1, zlo: r4(c - 0.5 * a), zhi: r4(c + 0.5 * a), stop: r4(row.tstop), tgt: r4(tgt) };
  }
  if (row.tr === 'U' && row.sig === 'E' && row.zlo != null && row.stop != null && row.tgt != null) return { tier: 2, zlo: row.zlo, zhi: row.zhi, stop: row.stop, tgt: row.tgt };
  return null;
}

async function run() {
  const old = parse(fs.readFileSync(FILE, 'utf8')); const now = new Date().toISOString();
  const L = { ...old, picks: old.picks.map(p => ({ ...p })) };
  const w = {}; new Function('window', fs.readFileSync(DATA + 'scan.js', 'utf8'))(w); const rows = w.EGX_SCAN.rows;
  const store = {}; const get = (id) => store[id] ?? (store[id] = loadDaily(id));
  // 1. grade existing picks with real bars (frozen fields stay as they were)
  const ix = get('EGX30'); const ixc = new Map((ix?.rows || []).map(r => [r[0], r[4]]));
  L.picks = L.picks.map(p => {
    if (['hit', 'stopped', 'expired', 'notrig', 'void'].includes(p.st)) return p;
    const D = get(p.id); if (!D) return p;
    if ((D.splits || []).some(q => q[0] > p.date)) return { ...p, st: 'void', why: 'split or rights issue after the pick' };
    const g = grade(p, D.rows); if (g.xd && ixc.has(g.ed) && ixc.has(g.xd)) g.bm = r4(ixc.get(g.xd) / ixc.get(g.ed) - 1); return g;
  });
  // 2. new picks, only on a verified close of the current session day, outside the session
  const today = process.env.EGX_TODAY || cairoDate(Date.now() / 1000);
  const mkt = rows.filter(r => r.id === 'EGX30')[0]?.date;
  const stocks = rows.filter(r => !/^EGX/.test(r.id) && r.turn != null);
  const hasBar = stocks.filter(r => r.date === mkt).length, vOk = stocks.filter(r => r.date === mkt && !r.unv && !r.unc).length;
  let status;
  if (clock.open) status = { text: 'session', at: now };
  else if (mkt !== today) status = { text: 'hold', why: 'the last verified close is ' + mkt + ', not yet today', at: now };
  else if (hasBar < 0.85 * stocks.length || vOk < 0.75 * hasBar) status = { text: 'hold', why: 'the close is in for ' + hasBar + ' of ' + stocks.length + ' stocks and verified for ' + vOk, at: now };
  else {
    let added = 0;
    for (const r of rows) {
      if (r.date !== mkt || /^EGX/.test(r.id)) continue;
      if (L.picks.some(p => p.id === r.id && p.date === mkt)) continue;
      const D = get(r.id); if (!D) continue;
      const hi = D.rows.slice(-60).map(b => b[2]); const q = qualify(r, Math.max(...hi)); if (!q) continue;
      if (!(q.zhi >= q.zlo && q.stop < q.zlo && q.tgt > q.zhi)) continue; // levels must make sense
      L.picks.push({ id: r.id, date: mkt, ...q, close: r.last, atr: r.tatr, st: 'new', added: now }); added++;
    }
    status = { text: 'ok', date: mkt, verified: vOk, of: stocks.length, bars: hasBar, added, at: now };
  }
  L.status = status; L.updated = now;
  // 3. never lose history: every old pick must still be there with the same frozen fields
  const key = (p) => p.id + '|' + p.date;
  const nm = new Map(L.picks.map(p => [key(p), p]));
  for (const p of old.picks) { const q = nm.get(key(p)); if (!q || q.tier !== p.tier || q.zlo !== p.zlo || q.zhi !== p.zhi || q.stop !== p.stop || q.tgt !== p.tgt) throw new Error('validation failed for ' + key(p)); }
  if (L.picks.length < old.picks.length) throw new Error('log shrank');
  write(L);
  const c = {}; L.picks.forEach(p => c[p.st] = (c[p.st] || 0) + 1);
  console.log('picks:', JSON.stringify(status), 'total', L.picks.length, JSON.stringify(c));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (mode === 'carry') await carry();
  else {
    try { await run(); } catch (e) {
      console.error('picks run failed, keeping the carried log unchanged:', e.message);
      try { const L = parse(fs.readFileSync(FILE, 'utf8')); L.status = { text: 'error', why: 'the last update failed', at: new Date().toISOString() }; write(L); } catch { }
    }
  }
}
