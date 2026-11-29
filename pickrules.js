// Grading and live status for the picks log. One copy of the rules, used by the daily job (picks.mjs) and by the Picks tab (app.js), so the page and the scorecard cannot disagree.
(function (root) {
  const COST = 0.004, WAIT = 3, MAXD = 20;
  const r4 = (x) => Math.round(x * 10000) / 10000;
  // Grade one pick against real daily bars [date, open, high, low, close, volume] after its date.
  function grade(p, bars) {
    const after = bars.filter(b => b[0] > p.date); if (!after.length) return Object.assign({}, p, { st: 'new' });
    let entry = null, ei = -1;
    for (let k = 0; k < Math.min(after.length, WAIT) && entry == null; k++) {
      const o = after[k][1], l = after[k][3];
      if (o <= p.zhi) { entry = o; ei = k; } else if (l <= p.zhi) { entry = p.zhi; ei = k; }
    }
    if (entry == null) return Object.assign({}, p, { st: after.length >= WAIT ? 'notrig' : 'wait' });
    let exit = null, how = null, xd = null;
    for (let k = ei; k < after.length && k < ei + MAXD; k++) {
      const d = after[k][0], o = after[k][1], h = after[k][2], l = after[k][3], c = after[k][4], first = k === ei;
      if ((first ? entry : o) <= p.stop || l <= p.stop) { exit = Math.min(p.stop, first ? entry : o); how = 'stopped'; xd = d; break; } // stop wins when both happen in one day
      if (h >= p.tgt) { exit = (!first && o >= p.tgt) ? o : p.tgt; how = 'hit'; xd = d; break; }
      if (k === ei + MAXD - 1) { exit = c; how = 'expired'; xd = d; }
    }
    const base = Object.assign({}, p, { ent: r4(entry), ed: after[ei][0] });
    if (exit == null) { const L = after[after.length - 1]; return Object.assign(base, { st: 'open', last: L[4], ld: L[0], net: r4((L[4] / entry - 1) - COST) }); }
    return Object.assign(base, { st: how, ex: r4(exit), xd: xd, net: r4((exit / entry - 1) - COST) });
  }
  // Live status of a pick that is not finished yet, from today's provisional bar [date, open, high, low, last, volume] (built from the delayed 15-minute feed).
  // Same rules as grade(): the bar is treated as the next session after the last graded one. Returns null when it does not apply.
  function liveStatus(p, bar) {
    if (!bar || ['hit', 'stopped', 'expired', 'notrig', 'void'].includes(p.st)) return null;
    const lastDone = p.st === 'open' ? (p.ld || p.ed) : p.date; if (!(bar[0] > lastDone)) return null;
    const o = bar[1], h = bar[2], l = bar[3], c = bar[4];
    if (p.st === 'open') { // already in: stop first, then target, same as the daily grading
      if (o <= p.stop || l <= p.stop) return { code: 'stop', price: c };
      if (h >= p.tgt) return { code: 'target', price: c };
      return { code: 'open', price: c, pct: r4(c / p.ent - 1) };
    }
    const g = grade(p, [[p.date, 0, 0, 0, 0, 0], bar]);
    if (g.st === 'stopped') return { code: 'stop', price: c };
    if (g.st === 'hit') return { code: 'target', price: c };
    if (g.st === 'open') return { code: 'zone', price: c };
    return { code: 'wait', price: c };
  }
  const api = { grade, liveStatus, COST, WAIT, MAXD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PICKRULES = api;
})(typeof window !== 'undefined' ? window : globalThis);
