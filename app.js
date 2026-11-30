'use strict';
const LW = LightweightCharts;
const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); } kids.flat().forEach(c => e.append(c)); return e; };
const fmt = (v, d = 2) => v == null || !isFinite(v) ? '–' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v) => v == null || !isFinite(v) ? '–' : (v >= 0 ? '+' : '') + (v * 100).toFixed(2) + '%';
const cls = (v) => v == null ? '' : v >= 0 ? 'u' : 'd';
const L2 = (ar, en) => lang === 'ar' ? ar : en;
const store = { get: (k, d) => { try { const v = localStorage.getItem('egx.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('egx.' + k, JSON.stringify(v)); } catch { } } };

/* ---------------- i18n ---------------- */
const I18N = {
  ar: { fv: 'قيمة عادلة ⚗', picks: 'اختيارات', opp: 'فرص', search: 'ابحث عن سهم (COMI)', log: 'لوغاريتمي', indicators: 'المؤشرات', script: 'سكربت', stats: 'إحصائيات', drawings: 'الرسومات', fav: '★ المفضلة', screener: 'الماسح',
    add: 'إضافة', compare: 'مقارنة / نسبة سهم لسهم آخر', cmpPh: 'رمز السهم الثاني (مثال ETEL)', apply: 'تطبيق', cmpHint: 'بيرسم النسبة (سعر السهم ÷ سعر السهم التاني) في نافذة جديدة، وبيحسب الارتباط في الإحصائيات.',
    load: 'تحميل', run: 'تشغيل', save: 'حفظ', clearOut: 'مسح', autorun: 'تشغيل تلقائي', apiTitle: 'توثيق واجهة السكربت',
    undo: 'تراجع', clearAll: 'مسح الكل', drawHint: 'اختار أداة من الشريط الجانبي واضغط نقطتين على الشارت. اضغط على رسمة لتحديدها ثم Delete لمسحها. Esc للإلغاء.',
    scan: 'مسح كل الأسهم', price: 'السعر', chg: 'يومي', rsi: 'RSI', fromHigh: 'من القمة', filter: 'الكل',
    dataNote: 'بيانات يومية (EOD) – آخر تحديث', noData: 'لا توجد بيانات لهذا الرمز', unknown: 'رمز غير معروف',
    t_vp: 'بروفايل الحجم (نطاق ثابت)', t_cursor: 'مؤشر', t_trend: 'خط اتجاه', t_ray: 'شعاع', t_hline: 'خط أفقي', t_vline: 'خط رأسي', t_rect: 'مستطيل', t_fib: 'فيبوناتشي', t_text: 'نص', t_measure: 'قياس', t_magnet: 'مغناطيس', t_color: 'اللون',
    enterText: 'اكتب النص ثم Enter', ex: 'أمثلة سكربت', savedPh: 'سكربتاتي المحفوظة', saveName: 'اسم السكربت؟', ranges: ['شهر', '3 شهور', '6 شهور', 'سنة', '3 سنين', '5 سنين', 'الكل'],
    noIntra: 'لا توجد بيانات داخل اليوم لهذا السهم', alerts: 'تنبيهات', aboutTxt: 'الرسوم البيانية بواسطة', tf: { '15m': '15 دقيقة', '1h': 'ساعة', '2h': 'ساعتان', '3h': '3 ساعات', '4h': '4 ساعات', D: 'يوم', W: 'أسبوع', M: 'شهر', Q: 'ربع', Y: 'سنة' }, types: { candle: 'شموع', bar: 'أعمدة', line: 'خط', area: 'مساحة' },
    stat: { last: 'آخر سعر', date: 'آخر تاريخ بيانات', since: 'أول تاريخ بيانات', d1: 'يومي', w1: 'أسبوع (5 جلسات)', m1: 'شهر (21)', m3: '3 شهور (63)', m6: '6 شهور (126)', y1: 'سنة (252)', ytd: 'منذ بداية السنة', hi: 'أعلى سعر 52 أسبوع', lo: 'أقل سعر 52 أسبوع', fromHi: 'البعد عن القمة', fromLo: 'البعد عن القاع', avgVol: 'متوسط الحجم 30 يوم', turn: 'متوسط قيمة التداول 30 يوم (جنيه)', vol: 'التذبذب السنوي', dd: 'أقصى تراجع (سنة)', rsi: 'RSI(14)', atr: 'ATR(14) كنسبة', trend: 'الاتجاه', up: 'صاعد (50 > 200)', down: 'هابط (50 < 200)', ratio: 'النسبة الحالية', ratioPct: 'مكان النسبة في آخر سنة', corr: 'الارتباط (60 جلسة)', corr1: 'الارتباط (سنة)', cmp: 'مقارنة مع', note: 'مفيش نسب مالية (P/E مثلاً) في المصدر المجاني. تقدر تحسب أي نسبة سعرية بالسكربت.' },
    cols: { sym: 'الرمز', trend: 'الاتجاه' }, filters: ['الكل', 'RSI أقل من 30', 'RSI أكبر من 70', 'قريب من القمة (أقل من 5%)', 'صاعد (50>200)', 'هابط (50<200)', 'المفضلة فقط ★', 'علامة ▲ (صاعد + سيولة + مؤكد)'] },
  en: { fv: 'Fair value ⚗', picks: 'Picks', opp: 'Opportunities', search: 'Search symbol (COMI)', log: 'Log', indicators: 'Indicators', script: 'Script', stats: 'Stats', drawings: 'Drawings', fav: '★ Favorites', screener: 'Screener',
    add: 'Add', compare: 'Compare / ratio to another stock', cmpPh: 'Second symbol (e.g. ETEL)', apply: 'Apply', cmpHint: 'Plots price ratio (this ÷ other) in its own pane and adds correlation to Stats.',
    load: 'Load', run: 'Run', save: 'Save', clearOut: 'Clear', autorun: 'Auto-run', apiTitle: 'Script API reference',
    undo: 'Undo', clearAll: 'Clear all', drawHint: 'Pick a tool on the left and click two points on the chart. Click a drawing to select it, Delete removes it. Esc cancels.',
    scan: 'Scan all stocks', price: 'Price', chg: '1D', rsi: 'RSI', fromHigh: 'From high', filter: 'All',
    dataNote: 'Daily (EOD) data, fetched', noData: 'No data for this symbol', unknown: 'Unknown symbol',
    t_vp: 'Volume Profile (Fixed Range)', t_cursor: 'Cursor', t_trend: 'Trend line', t_ray: 'Ray', t_hline: 'Horizontal line', t_vline: 'Vertical line', t_rect: 'Rectangle', t_fib: 'Fib retracement', t_text: 'Text', t_measure: 'Measure', t_magnet: 'Magnet', t_color: 'Color',
    enterText: 'Type text, Enter', ex: 'Script examples', savedPh: 'My saved scripts', saveName: 'Script name?', ranges: ['1M', '3M', '6M', '1Y', '3Y', '5Y', 'All'],
    noIntra: 'No intraday data for this symbol', alerts: 'Alerts', aboutTxt: 'Charts powered by', tf: { '15m': '15 minutes', '1h': '1 hour', '2h': '2 hours', '3h': '3 hours', '4h': '4 hours', D: 'Day', W: 'Week', M: 'Month', Q: 'Quarter', Y: 'Year' }, types: { candle: 'Candles', bar: 'Bars', line: 'Line', area: 'Area' },
    stat: { last: 'Last close', date: 'Last data date', since: 'First data date', d1: '1 day', w1: '1 week (5 sessions)', m1: '1 month (21)', m3: '3 months (63)', m6: '6 months (126)', y1: '1 year (252)', ytd: 'Year to date', hi: '52w high', lo: '52w low', fromHi: 'From high', fromLo: 'From low', avgVol: 'Avg volume 30d', turn: 'Avg turnover 30d (EGP)', vol: 'Annualised volatility', dd: 'Max drawdown (1y)', rsi: 'RSI(14)', atr: 'ATR(14) % of price', trend: 'Trend', up: 'Up (50 > 200)', down: 'Down (50 < 200)', ratio: 'Current ratio', ratioPct: 'Ratio percentile (1y)', corr: 'Correlation (60 sessions)', corr1: 'Correlation (1y)', cmp: 'Compared with', note: 'No fundamental ratios (e.g. P/E) in the free data source. Any price-based ratio can be computed in a script.' },
    cols: { sym: 'Symbol', trend: 'Trend' }, filters: ['All', 'RSI below 30', 'RSI above 70', 'Near 52w high (<5%)', 'Uptrend (50>200)', 'Downtrend (50<200)', 'Favorites only ★', 'Mark ▲ (uptrend, liquid, verified)'] }
};
let lang = store.get('lang', 'ar');
const T = () => I18N[lang];

/* ---------------- data ---------------- */
const SYMS = window.EGX_SYMBOLS || [];
const symMap = Object.fromEntries(SYMS.map(s => [s.id, s]));
const splitsOf = (id) => { const sp = (window.EGX_DATA && window.EGX_DATA[id] && window.EGX_DATA[id].splits) || []; return (symMap[id] && symMap[id].old) || !autoOn() ? sp.filter(q => q[2] !== 'auto') : sp; };
const allSplitsOf = (id) => (window.EGX_DATA && window.EGX_DATA[id] && window.EGX_DATA[id].splits) || []; // inferred splits are not trusted on inactive stocks
const divsOf = (id) => (window.EGX_DATA && window.EGX_DATA[id] && window.EGX_DATA[id].divs) || [];
const adjOn = () => store.get('adj', false);
const autoOn = () => store.get('autospl', false);
const divOn = () => store.get('divadj', false);
// Returns d -> [price divisor, volume multiplier]. Splits are on by default; dividend adjustment is optional (default: raw prices as traded).
function adjFn(id) { const sp = adjOn() ? splitsOf(id) : [], dv = divOn() ? divsOf(id) : []; if (!sp.length && !dv.length) return null; return (d) => { let f = 1, g = 1; for (const q of sp) if (q[0] > d) f *= q[1]; for (const q of dv) if (q[0] > d) g *= q[1]; return [f / g, f]; }; }
const adjRow = (r, t, af) => { const a = af ? af(t) : null, p = a ? a[0] : 1, v = a ? a[1] : 1; return p === 1 && v === 1 ? { time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] } : { time: r[0], open: r4(r[1] / p), high: r4(r[2] / p), low: r4(r[3] / p), close: r4(r[4] / p), volume: Math.round(r[5] * v) }; };
const r4 = (x) => Math.round(x * 10000) / 10000;
function loadDaily(id) {
  id = id.toUpperCase();
  if (!symMap[id]) return Promise.reject(new Error(T().unknown + ': ' + id));
  if (window.EGX_DATA && window.EGX_DATA[id]) { const af = adjFn(id); return Promise.resolve(window.EGX_DATA[id].rows.map(r => adjRow(r, r[0], af))); }
  if (!symMap[id].src) return Promise.reject(new Error(noReliable(id)));
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'data/' + id + '.js'; s.onload = () => res(loadDaily(id)); s.onerror = () => rej(new Error(T().noData + ': ' + id)); document.head.append(s); });
}
function noReliable(id) { const m = symMap[id] || {}, ar = lang === 'ar'; if (m.bad) return ar ? id + ': لا توجد بيانات موثوقة. سعر مصدر البيانات مختلف جدا عن السوق (غالبا خطأ في تجزئة السهم)، فتم إخفاء الشارت.' : id + ': no reliable data. The data source price is far from the market price (likely a split error), so the chart is hidden.'; if (m.stale !== undefined) return ar ? id + ': لا توجد بيانات موثوقة. ' + (m.stale ? 'آخر تداول مسجل في ' + m.stale + ' (قديم)' : 'مفيش أي تداول فعلي في البيانات') + '، فتم إخفاء الشارت بدل عرض أسعار قديمة.' : id + ': no reliable data. ' + (m.stale ? 'Last recorded trade was ' + m.stale + ' (old)' : 'No actual trades in the data') + ', so the chart is hidden instead of showing old prices.'; return ar ? id + ': لا توجد أي تداولات فعلية على هذا السهم في بيانات السوق (المنصات الأخرى تعرض سعرا اسميا ثابتا وحجم صفر)، فلا توجد شموع حقيقية لعرضها.' : id + ': no actual trades for this stock in market data (other platforms show a flat nominal price with zero volume), so there are no real candles to show.'; }
const days = (d) => typeof d === 'number' ? d / 86400 : Date.parse(d + 'T00:00:00Z') / 86400000;
const INTRA_IDS = new Set(window.EGX_INTRA_IDS || []);
const INTRA = ['15m', '1h', '2h', '3h', '4h'], isIntra = (tf) => INTRA.includes(tf);
const tlabel = (t) => typeof t === 'number' ? new Date(t * 1000).toISOString().slice(0, 16).replace('T', ' ') : t;
// Today's provisional daily bar (from Yahoo's delayed 15m bars, refreshed by the in-session job). Only when it is newer than the last daily close.
let LIVE_ON = false;
function withLive(id, d) { LIVE_ON = false; const L = window.EGX_LIVE && window.EGX_LIVE.rows && window.EGX_LIVE.rows[id]; if (!L || (d.length && L[0] <= d.at(-1).time)) return d; LIVE_ON = L[6] || true; return d.concat([{ time: L[0], open: L[1], high: L[2], low: L[3], close: L[4], volume: L[5], live: true }]); }
function loadIntra(id) {
  id = id.toUpperCase(); window.EGX_INTRA = window.EGX_INTRA || {};
  if (window.EGX_INTRA[id]) return Promise.resolve(window.EGX_INTRA[id]);
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'data/i/' + id + '.js'; s.onload = () => res(window.EGX_INTRA[id]); s.onerror = () => rej(new Error(T().noIntra)); document.head.append(s); });
}
const toBars = (rows, af) => rows.map(r => adjRow(r, new Date(r[0] * 1000).toISOString().slice(0, 10), af));
// Same price on every timeframe: the daily bar of today comes from the delayed live source, so the last intraday bar's close (and today's first open) is set to that same value and time.
function liveAlign(bars) {
  const L = window.EGX_LIVE && window.EGX_LIVE.rows && window.EGX_LIVE.rows[S.sym]; if (!L || !bars.length) return bars;
  const dayOf = (b) => new Date(b.time * 1000).toISOString().slice(0, 10);
  const last = bars[bars.length - 1]; if (dayOf(last) !== L[0]) return bars;
  last.close = L[4]; last.high = Math.max(last.high, L[4]); last.low = Math.min(last.low, L[4]);
  for (let i = bars.length - 1; i >= 0 && dayOf(bars[i]) === L[0]; i--) if (i === 0 || dayOf(bars[i - 1]) !== L[0]) { bars[i].open = L[1]; bars[i].high = Math.max(bars[i].high, L[1]); bars[i].low = Math.min(bars[i].low, L[1]); }
  return bars;
}
function intraBars(tf) { return liveAlign(intraBars0(tf)); }
function intraBars0(tf) {
  if (!S.intra) return [];
  if (tf === '15m') return toBars(S.intra.m, adjFn(S.sym));
  const h = toBars(S.intra.h, adjFn(S.sym)); if (tf === '1h') return h;
  const n = tf === '2h' ? 2 : tf === '3h' ? 3 : 4, out = []; let day = null, cnt = 0, cur = null;
  for (const b of h) { const d = new Date(b.time * 1000).toISOString().slice(0, 10); if (d !== day) { day = d; cnt = 0; cur = null; } if (cnt % n === 0) { cur = { ...b }; out.push(cur); } else { cur.high = Math.max(cur.high, b.high); cur.low = Math.min(cur.low, b.low); cur.close = b.close; cur.volume += b.volume; } cnt++; }
  return out;
}
function aggregate(rows, tf) {
  if (tf === 'D') return rows;
  if (isIntra(tf)) return rows.length && typeof rows[0].time === 'number' ? rows : [];
  const key = (d) => { if (tf === 'W') { const n = days(d); const dow = new Date(n * 86400000).getUTCDay(); return n - dow; } if (tf === 'M') return d.slice(0, 7); if (tf === 'Q') return d.slice(0, 4) + 'Q' + Math.floor((+d.slice(5, 7) - 1) / 3); return d.slice(0, 4); };
  const out = []; let k = null, cur = null;
  for (const r of rows) { const kk = key(r.time); if (kk !== k) { k = kk; cur = { time: r.time, open: r.open, high: r.high, low: r.low, close: r.close, volume: r.volume }; out.push(cur); } else { cur.high = Math.max(cur.high, r.high); cur.low = Math.min(cur.low, r.low); cur.close = r.close; cur.volume += r.volume; } }
  return out;
}
const col = (bars, k) => bars.map(b => b[k]);
function alignTo(bars, other) { // forward-fill other onto bars' times
  const o = { time: [], open: [], high: [], low: [], close: [], volume: [] }; let j = -1;
  for (const b of bars) { while (j + 1 < other.length && other[j + 1].time <= b.time) j++; const x = j >= 0 ? other[j] : null; o.time.push(b.time); for (const k of ['open', 'high', 'low', 'close', 'volume']) o[k].push(x ? x[k] : null); }
  return o;
}

/* ---------------- state ---------------- */
const S = { sym: store.get('sym', 'COMI'), tf: store.get('tf', 'D'), type: store.get('type', 'candle'), range: store.get('range', 3), log: store.get('log', false), daily: [], bars: [], idxByTime: {},
  inds: store.get('inds', [{ id: 'volume', p: [] }, { id: 'sma', p: [50] }, { id: 'sma', p: [200] }]), cmp: null, cmpDaily: null, tool: 'cursor', magnet: store.get('magnet', true), color: store.get('dcolor', '#f5c542'), scriptOn: false, nextPane: 1 };

/* ---------------- chart ---------------- */
const chartEl = $('#chart');
const chart = LW.createChart(chartEl, { autoSize: true, layout: { attributionLogo: false, background: { color: '#0e1116' }, textColor: '#8593a3', panes: { separatorColor: '#2a3340', separatorHoverColor: '#2f81f7' } }, grid: { vertLines: { color: '#1a212b' }, horzLines: { color: '#1a212b' } }, rightPriceScale: { borderColor: '#2a3340' }, timeScale: { borderColor: '#2a3340', rightOffset: 6, timeVisible: false }, crosshair: { mode: LW.CrosshairMode.Normal } });
let wm = null;
function makeWatermark() { try { if (wm) return; wm = LW.createTextWatermark(chart.panes()[0], { horzAlign: 'center', vertAlign: 'center', lines: [{ text: 'TradinGo', color: 'rgba(133,147,163,0.13)', fontSize: 44, fontStyle: 'bold' }] }); } catch (e) { } }
let main = null, markersApi = null, extra = [], scriptSeries = [], curVals = [];

function makeMain() {
  if (main) { try { chart.removeSeries(main); } catch { } main = null; markersApi = null; }
  const up = '#26a69a', dn = '#ef5350';
  if (S.type === 'candle') main = chart.addSeries(LW.CandlestickSeries, { upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn }, 0);
  else if (S.type === 'bar') main = chart.addSeries(LW.BarSeries, { upColor: up, downColor: dn }, 0);
  else if (S.type === 'line') main = chart.addSeries(LW.LineSeries, { color: '#2f81f7', lineWidth: 2 }, 0);
  else main = chart.addSeries(LW.AreaSeries, { lineColor: '#2f81f7', topColor: 'rgba(47,129,247,.35)', bottomColor: 'rgba(47,129,247,0)' }, 0);
  main.applyOptions({ priceLineColor: '#8593a3' }); makeWatermark();
  main.setData(S.bars.map(b => (S.type === 'line' || S.type === 'area') ? { time: b.time, value: b.close } : b));
  markersApi = LW.createSeriesMarkers(main, []);
}

/* ---------------- indicators ---------------- */
const PAL = ['#f5c542', '#2f81f7', '#e5534b', '#a371f7', '#3fb950', '#ff8f40', '#56d4dd', '#f778ba'];
const IND = {
  vpvr: { label: 'Volume Profile (Fixed Range)', pane: 0, params: [0, 24], vp: true, build: () => [], title: (p) => 'Volume Profile ' + (p[0] > 0 ? L2('آخر ', 'last ') + p[0] + L2(' شمعة', ' bars') : L2('النطاق المرئي', 'visible range')) + ' · ' + (p[1] || 24) + L2(' صف', ' rows') },
  volume: { label: 'Volume', pane: 1, params: [], build: (B) => [{ name: 'Volume', type: 'hist', values: B.volume, colors: B.close.map((c, i) => (c >= B.open[i]) ? 'rgba(38,166,154,.55)' : 'rgba(239,83,80,.55)') }] },
  sma: { label: 'SMA', pane: 0, params: [20], build: (B, p, ci) => [{ name: 'SMA ' + p[0], values: TA.sma(B.close, p[0]), color: PAL[ci % PAL.length] }] },
  ema: { label: 'EMA', pane: 0, params: [20], build: (B, p, ci) => [{ name: 'EMA ' + p[0], values: TA.ema(B.close, p[0]), color: PAL[ci % PAL.length] }] },
  wma: { label: 'WMA', pane: 0, params: [20], build: (B, p, ci) => [{ name: 'WMA ' + p[0], values: TA.wma(B.close, p[0]), color: PAL[ci % PAL.length] }] },
  bb: { label: 'Bollinger Bands', pane: 0, params: [20, 2], build: (B, p) => { const r = TA.bb(B.close, p[0], p[1]); return [{ name: 'BB mid', values: r.mid, color: '#f5c542' }, { name: 'BB upper', values: r.upper, color: '#2f81f7' }, { name: 'BB lower', values: r.lower, color: '#2f81f7' }]; } },
  donchian: { label: 'Donchian Channel', pane: 0, params: [20], build: (B, p) => { const r = TA.donchian(B.high, B.low, p[0]); return [{ name: 'DC up', values: r.upper, color: '#3fb950' }, { name: 'DC mid', values: r.mid, color: '#8593a3' }, { name: 'DC low', values: r.lower, color: '#e5534b' }]; } },
  supertrend: { label: 'Supertrend', pane: 0, params: [10, 3], build: (B, p) => { const r = TA.supertrend(B.high, B.low, B.close, p[0], p[1]); return [{ name: 'Supertrend', values: r.line, colors: r.dir.map(d => d === 1 ? '#26a69a' : '#ef5350') }]; } },
  vwap: { label: 'Rolling VWAP', pane: 0, params: [20], build: (B, p) => [{ name: 'VWAP ' + p[0], values: TA.vwap(B.high, B.low, B.close, B.volume, p[0]), color: '#a371f7' }] },
  rsi: { label: 'RSI', pane: 'new', band: true, params: [14], build: (B, p) => [{ name: 'RSI', values: TA.rsi(B.close, p[0]), color: '#7e57c2', levels: [30, 50, 70] }] },
  macd: { label: 'MACD', pane: 'new', params: [12, 26, 9], build: (B, p) => { const r = TA.macd(B.close, p[0], p[1], p[2]); return [{ name: 'Hist', type: 'hist', values: r.hist, colors: r.hist.map(v => v >= 0 ? 'rgba(38,166,154,.7)' : 'rgba(239,83,80,.7)') }, { name: 'MACD', values: r.macd, color: '#2f81f7' }, { name: 'Signal', values: r.signal, color: '#f5c542' }]; } },
  stoch: { band: true, label: 'Stochastic', pane: 'new', params: [14, 3, 3], build: (B, p) => { const r = TA.stoch(B.high, B.low, B.close, p[0], p[1], p[2]); return [{ name: '%K', values: r.k, color: '#2f81f7', levels: [20, 80] }, { name: '%D', values: r.d, color: '#f5c542' }]; } },
  cci: { band: true, label: 'CCI', pane: 'new', params: [20], build: (B, p) => [{ name: 'CCI', values: TA.cci(B.high, B.low, B.close, p[0]), color: '#56d4dd', levels: [-100, 100] }] },
  atr: { label: 'ATR', pane: 'new', params: [14], build: (B, p) => [{ name: 'ATR', values: TA.atr(B.high, B.low, B.close, p[0]), color: '#ff8f40' }] },
  adx: { label: 'ADX / DMI', pane: 'new', params: [14], build: (B, p) => { const r = TA.adx(B.high, B.low, B.close, p[0]); return [{ name: 'ADX', values: r.adx, color: '#f5c542', levels: [25] }, { name: '+DI', values: r.plus, color: '#26a69a' }, { name: '-DI', values: r.minus, color: '#ef5350' }]; } },
  obv: { label: 'OBV', pane: 'new', params: [], build: (B) => [{ name: 'OBV', values: TA.obv(B.close, B.volume), color: '#3fb950' }] },
  roc: { label: 'ROC %', pane: 'new', params: [12], build: (B, p) => [{ name: 'ROC', values: TA.roc(B.close, p[0]), color: '#f778ba', levels: [0] }] },
  willr: { band: true, label: 'Williams %R', pane: 'new', params: [14], build: (B, p) => [{ name: '%R', values: TA.willr(B.high, B.low, B.close, p[0]), color: '#56d4dd', levels: [-20, -80] }] },
  mfi: { band: true, label: 'MFI', pane: 'new', params: [14], build: (B, p) => [{ name: 'MFI', values: TA.mfi(B.high, B.low, B.close, B.volume, p[0]), color: '#e5534b', levels: [20, 80] }] }
};
function barsObj() { return { time: col(S.bars, 'time'), open: col(S.bars, 'open'), high: col(S.bars, 'high'), low: col(S.bars, 'low'), close: col(S.bars, 'close'), volume: col(S.bars, 'volume') }; }
function lineData(times, values, colors) { const o = []; for (let i = 0; i < times.length; i++) { const v = values[i]; if (v == null || !isFinite(v)) o.push({ time: times[i] }); else { const d = { time: times[i], value: v }; if (colors && colors[i]) d.color = colors[i]; o.push(d); } } return o; }
function addSpec(spec, B, paneIdx, list, o) {
  o = o || {};
  let s;
  if (spec.type === 'hist') { s = chart.addSeries(LW.HistogramSeries, { visible: !o.hidden, priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false, base: 0 }, paneIdx); }
  else s = chart.addSeries(LW.LineSeries, { color: spec.color || '#2f81f7', lineWidth: o.width || spec.width || 1.5, visible: !o.hidden, priceLineVisible: false, lastValueVisible: paneIdx !== 0 || !!spec.last, crosshairMarkerVisible: false, title: '' }, paneIdx);
  s.setData(lineData(B.time, spec.values, spec.colors));
  (o.levels || spec.levels || []).forEach(v => s.createPriceLine({ price: v, color: o.levelColor || '#787b86', lineWidth: 1, lineStyle: 2, axisLabelVisible: false, title: '' }));
  list.push(s); return s;
}
function rebuildExtras() {
  [...extra, ...scriptSeries].forEach(s => { try { chart.removeSeries(s); } catch { } });
  extra = []; scriptSeries = []; curVals = [];
  const B = barsObj(); let nextPane = 1, ci = 0;
  S.inds.forEach((ind, k) => {
    const d = IND[ind.id]; if (!d) return;
    const o = ind.o = ind.o || {};
    const p = ind.p.length ? ind.p : d.params;
    const BB = (o.src && o.src !== 'close' && SRC_OK.has(ind.id)) ? { ...B, close: srcArr(B, o.src) } : B;
    const specs = d.build(BB, p, ci);
    if (ind.id === 'rsi' && (o.ma ?? true)) specs.push({ name: 'MA', values: (o.maType === 'EMA' ? TA.ema : TA.sma)(specs[0].values, o.maLen || 14), color: '#f5c542' });
    if (d.pane === 0) ci++;
    const pane = d.pane === 0 ? 0 : nextPane++;
    const series = specs.map((sp, j) => addSpec(sp, B, pane, extra, { hidden: o.hidden, width: o.width, levelColor: o.levelColor, levels: j === 0 ? o.levels : [], ...(o.colors && o.colors[j] && !sp.colors ? {} : {}) }));
    series.forEach((sr, j) => { if (o.colors && o.colors[j] && specs[j].type !== 'hist' && !specs[j].colors) sr.applyOptions({ color: o.colors[j] }); });
    curVals[k] = { specs, series, pane };
  });
  S.nextPane = nextPane;
  if (S.cmp && S.cmpDaily) { const o = alignTo(S.bars, aggregate(S.cmpDaily, S.tf)); const r = TA.ratio(B.close, o.close); addSpec({ name: 'ratio', values: r, color: '#f778ba', width: 1.5, last: true }, B, S.nextPane++, extra); }
  try { chart.panes().forEach((p, i) => p.setStretchFactor(i === 0 ? 4 : 1)); } catch { }
  renderIndList(); renderPaneLegends();
  if (S.scriptOn) runScript(true);
}

function renderIndList() {
  const box = $('#indList'); box.innerHTML = '';
  S.inds.forEach((ind, k) => {
    const d = IND[ind.id]; if (!d) return;
    const inp = d.params.length ? el('input', { type: 'text', value: (ind.p.length ? ind.p : d.params).join(','), title: 'params', onchange: (e) => { const v = e.target.value.split(',').map(x => parseFloat(x)).filter(x => !isNaN(x) && (x > 0 || (ind.id === 'vpvr' && x === 0))); if (v.length) { ind.p = v; saveInds(); rebuildExtras(); } } }) : el('span');
    box.append(el('div', { class: 'ind' }, el('span', { class: 'nm' }, d.label), inp, el('span', { class: 'v', id: 'iv' + k }), el('button', { title: 'hide/show', onclick: () => { (ind.o = ind.o || {}).hidden = !ind.o.hidden; saveInds(); rebuildExtras(); } }, '👁'), el('button', { title: 'settings', onclick: () => openIndSettings(k) }, '⚙'), el('button', { title: 'remove', onclick: () => { S.inds.splice(k, 1); saveInds(); rebuildExtras(); } }, '×')));
  });
}
const saveInds = () => store.set('inds', S.inds);
function updateIndValues(time) {
  const i = S.idxByTime[time] ?? S.bars.length - 1; lastLegI = i; paintLegendValues();
  S.inds.forEach((ind, k) => { const c = curVals[k], e = $('#iv' + k); if (!c || !e) return; e.textContent = c.specs.filter(s => s.type !== 'hist' || ind.id === 'volume').map(s => fmt(s.values[i], ind.id === 'volume' ? 0 : 2)).join(' / '); });
}

/* ---------------- legend / crosshair ---------------- */
function legendFor(i) {
  const b = S.bars[i]; if (!b) return; const p = S.bars[i - 1], c = p ? b.close / p.close - 1 : null;
  $('#legend').innerHTML = `<b>${S.sym}</b> ${tlabel(b.time)} &nbsp; O <b${(!isIntra(S.tf) && p && i < S.bars.length - 1 && Math.abs(b.open - p.close) < 1e-6) ? ' style="opacity:.55" title="' + L2('الفتح غير موثوق للشموع القديمة (يساوي إغلاق اليوم السابق في مصدر البيانات)', 'Open not reliable on older bars (equals previous close in the data source)') + '"' : ''}>${fmt(b.open)}${(!isIntra(S.tf) && p && i < S.bars.length - 1 && Math.abs(b.open - p.close) < 1e-6) ? '*' : ''}</b> H <b>${fmt(b.high)}</b> L <b>${fmt(b.low)}</b> C <b class="${cls(c)}">${fmt(b.close)}</b> <span class="${cls(c)}">${pct(c)}</span> &nbsp; Vol <b>${fmt(b.volume, 0)}</b>`;
}
chart.subscribeCrosshairMove((p) => { const t = p.time; const i = t != null ? S.idxByTime[t] : S.bars.length - 1; if (i != null) { legendFor(i); updateIndValues(t ?? S.bars.at(-1).time); } });

/* ---------------- ranges ---------------- */
const RANGE_DAYS = [30, 91, 182, 365, 1095, 1825, 0];
function applyRange() {
  const n = S.bars.length; if (!n) return; const d = RANGE_DAYS[S.range];
  if (!d) { chart.timeScale().fitContent(); return; }
  const last = days(S.bars[n - 1].time); let from = 0; for (let i = n - 1; i >= 0; i--) { if (last - days(S.bars[i].time) > d) { from = i; break; } }
  chart.timeScale().setVisibleLogicalRange({ from: Math.max(from, 0) - 1, to: n + 5 });
}

/* ---------------- symbol / timeframe ---------------- */
async function setSymbol(id, keepRange) {
  id = id.toUpperCase().trim();
  if (!symMap[id]) { $('#symInput').value = S.sym; return; }
  try { S.daily = withLive(id, await loadDaily(id)); } catch (e) { if (!isIntra(S.tf)) { alert(e.message); return; } S.daily = []; }
  if (isIntra(S.tf) && !INTRA_IDS.has(id.toUpperCase())) { S.tf = 'D'; store.set('tf', 'D'); }
  S.intra = null; if (isIntra(S.tf)) { try { S.intra = await loadIntra(id); } catch (e) { alert(e.message); } }
  S.sym = id; store.set('sym', id); $('#symInput').value = id; buildTop(); updFavBtn();
  setName();
  document.title = id + ' | TradinGo';
  refreshBars(); if (!keepRange) applyRange(); loadDrawings(); selected = null; renderDrawList(); redrawSoon(); renderStats(); checkAlerts(false);
}
function setName() { const m = symMap[S.sym]; if (m) $('#symName').textContent = (BADDATA[S.sym] ? '⚠ ' : '') + (lang === 'ar' ? m.ar : m.en) + ' · ' + (lang === 'ar' ? m.secAr : m.secEn) + (m.src === 'hourly' ? (lang === 'ar' ? ' · (يومي مشتق من بيانات الساعة)' : ' · (daily derived from hourly)') : '') + (!m.src ? (lang === 'ar' ? ' · لا توجد بيانات أسعار' : ' · no price data') : ''); }
const BADDATA = {};


const VW = { unv: ['بيانات غير مؤكدة، مفيش تحليل', 'Data not verified, no verdict'], liq: ['سيولة ضعيفة، مفيش تحليل', 'Too illiquid for a verdict'], down: ['اتجاه هابط، الأفضل تبعد', 'Downtrend, better to stay out'], brk: ['كسر الدعم الأخير', 'Broke its recent support'], nosup: ['مفيش دعم واضح قريب', 'No clear support nearby'], conf: ['على الدعم لكن لسه مفيش إغلاق أخضر', 'At support, wait for a green close'], rr: ['قريب من الدعم لكن العائد مش كفاية', 'Near support but reward is too small'], pull: ['السعر فوق منطقة الدخول، استنى تراجع', 'Price is above the entry zone, wait for a pullback'], sup: ['السعر عند دعم قوي وبدأ يثبت', 'Price sits on support and is stabilising'] };
function verdictOf(r) {
  if (!r || !r.sig) return null; const ar = lang === 'ar', L = (x) => x[ar ? 0 : 1], f = (x) => x == null ? '' : +(+x).toFixed(x < 10 ? 3 : 2);
  const why = L(VW[r.why] || ['', '']);
  const lbl = { E: ['🟢 ادخل', '🟢 Enter'], W: ['🟡 استنى', '🟡 Wait'], A: ['🔴 ابعد', '🔴 Avoid'], N: ['⚪ غير متاح', '⚪ No verdict'] }[r.sig];
  const cls = { E: 'ok', W: 'warn', A: 'bad', N: '' }[r.sig];
  const zone = r.zlo != null ? (r.sig === 'E' ? '' : '') + f(r.zlo) + ' – ' + f(r.zhi) : '';
  let parts = [L(lbl)];
  if (r.sig === 'E' || r.sig === 'W') { parts.push((ar ? 'دخول ' : 'entry ') + zone); if (r.tgt) parts.push((ar ? 'هدف ' : 'target ') + f(r.tgt), (ar ? 'وقف ' : 'stop ') + f(r.stop), '~' + r.days + (ar ? ' يوم' : ' days')); }
  const vs = r.vs != null && r.sig !== 'N' ? (r.vs <= -3 ? (ar ? 'أقل من مستواه المعتاد بـ' : 'Below its usual level by ') + Math.abs(r.vs) + '%' : r.vs >= 3 ? (ar ? 'أعلى من مستواه المعتاد بـ' : 'Above its usual level by ') + r.vs + '%' : (ar ? 'قريب من مستواه المعتاد' : 'Near its usual level')) : '';
  return { cls, head: parts.join(' · '), why, vs, disc: ar ? 'تحليل حركة سعر، مش نصيحة ولا ضمان' : 'Price-action analysis, not advice, not a guarantee' };
}
const ADJ_MEMO = {};
function hasAdjOld(id) {
  if (id in ADJ_MEMO) return ADJ_MEMO[id]; const D = window.EGX_DATA && window.EGX_DATA[id]; if (!D) return false;
  const bad = (v) => v >= 2 && v < 1000 && Math.abs(v * 100 - Math.round(v * 100)) > 0.011;
  return (ADJ_MEMO[id] = D.rows.some(r => bad(r[1]) || bad(r[2]) || bad(r[3]) || bad(r[4])));
}
function renderStrip(m, b, intra, warn) {
  const box = document.getElementById('srcStrip'); if (!box) return; const ar = lang === 'ar', ml = window.EGX_MARKET_LAST;
  const chip = (txt, c, tip) => { const s = el('span', { class: 'sc ' + (c || '') }, txt); if (tip) s.title = tip; return s; };
  const lt = typeof b.time === 'number' ? new Date(b.time * 1000).toISOString().slice(0, 16).replace('T', ' ') + (ar ? ' القاهرة' : ' Cairo') : b.time;
  const f = (window.EGX_FETCHED || '').slice(0, 16).replace('T', ' ');
  const chips = [];
  chips.push(chip((ar ? 'المصدر: Yahoo Finance (غير رسمي)' : 'Source: Yahoo Finance (unofficial)'), '', ar ? 'ليس مصدر البورصة الرسمي. قد تختلف الأرقام عن شاشة الوسيط' : 'Not the official EGX feed. Numbers can differ from your broker screen'));
  chips.push(chip((ar ? 'آخر شمعة: ' : 'Last bar: ') + lt + (f ? (ar ? ' · تحديث ' : ' · updated ') + f + ' UTC' : ''), ''));
  const liveD = !intra && LIVE_ON && S.daily.length && S.daily.at(-1).live;
  if (liveD) chips.push(chip((ar ? 'مباشر اليوم (متأخر ~15 دقيقة) حتى ' : 'LIVE today (delayed ~15 min) to ') + LIVE_ON + (ar ? ' القاهرة' : ' Cairo'), 'ok', ar ? 'شمعة اليوم مؤقتة وتتحدث خلال الجلسة. تُثبَّت بعد الإغلاق' : 'Today\'s bar is provisional and updates during the session. It is finalised after the close'));
  chips.push(chip(intra ? (ar ? 'متأخر 15 دقيقة أو أكثر' : 'Delayed 15+ min') : liveD ? (ar ? 'الجلسة مفتوحة' : 'Session open') : (ar ? 'إغلاق يومي، متأخر' : 'End-of-day, delayed'), ''));
  const sp = adjOn() ? splitsOf(S.sym).length : 0, dv = divOn() && divsOf(S.sym).length;
  const basis = (!sp && !dv) ? (ar ? 'أسعار فعلية (خام)' : 'RAW, as traded') : (ar ? 'معدّلة: ' : 'ADJUSTED: ') + [sp ? (ar ? 'تجزئة' : 'splits') : '', dv ? (ar ? 'توزيعات' : 'dividends') : ''].filter(Boolean).join(' + ');
  chips.push(chip(basis, (!sp && !dv) ? 'ok' : 'warn', ar ? 'الأسعار الحالية والأخيرة دائما خام. التعديل يغيّر التاريخ القديم فقط' : 'The latest prices are always raw. Adjustment only changes older history'));
  const ac = allSplitsOf(S.sym).filter(q => q[2] === 'auto');
  if (ac.length) chips.push(chip((ar ? 'تجزئات غير مؤكدة: ' : 'Unconfirmed splits: ') + ac.map(q => q[0] + ' x' + Math.round(q[1] * 1000) / 1000).join(', ') + (adjOn() && autoOn() ? (ar ? ' (مطبّقة)' : ' (applied)') : (ar ? ' (غير مطبّقة)' : ' (not applied)')), 'warn'));
  if (!intra) {
    if (m.old) chip && chips.push(chip(ar ? 'غير نشط: لا تداول حديث' : 'Inactive: no recent trades', 'bad'));
    else if (m.chk === 1) chips.push(chip((ar ? 'تطابق مع مصدر ثانٍ في ' : 'Close matches 2nd source on ') + m.last, 'ok'));
    else if (m.chk === 0) chips.push(chip((ar ? 'غير مؤكد: يختلف ' : 'UNVERIFIED: differs ') + (Math.abs(m.gap * 100)).toFixed(1) + '%' + (ar ? ' عن مصدر ثانٍ' : ' from a 2nd source'), 'bad'));
    else chips.push(chip(ar ? 'غير مُتحقَّق منه مع مصدر ثانٍ' : 'Not checked against a 2nd source', 'warn'));
    if (m.src === 'hourly') chips.push(chip(ar ? 'حجم التداول تقريبي وأقل من الفعلي' : 'Volume approximate, understated', 'warn', ar ? 'اليوم مبني من شموع الساعة' : 'Daily bars built from hourly bars'));
    chips.push(chip(ar ? 'الفتح للشموع القديمة غير موثوق' : 'Older opens unreliable', 'warn', ar ? 'يساوي إغلاق اليوم السابق في كثير من الشموع' : 'Often equals the previous close'));
  }
  const intraNow = intra || !!(LIVE_ON && S.daily.length && S.daily.at(-1).live); let badge;
  if (m.old) badge = chip(ar ? '⚠ سهم غير نشط' : '⚠ Inactive stock', 'bad', ar ? 'لا تداول حديث' : 'No recent trades');
  else if (m.chk === 1) badge = chip(intraNow ? (ar ? '✔ إغلاق آخر جلسة مطابق لمصدر ثانٍ' : '✔ Last session close verified vs 2nd source') : (ar ? '✔ مطابق لمصدر ثانٍ' : '✔ Verified vs 2nd source'), 'ok', (ar ? 'إغلاق ' + m.last + ' يطابق مصدراً ثانياً' : 'Close of ' + m.last + ' matches a second source') + (intraNow ? (ar ? '. شموع اليوم متأخرة حوالي 15 دقيقة' : '. Today\'s bars are delayed about 15 minutes') : ''));
  else if (m.chk === 0 && intraNow && !intra) badge = chip(ar ? '⚠ إغلاق ' + m.last + ' يختلف ' + (Math.abs((m.gap || 0) * 100)).toFixed(1) + '% عن مصدر ثانٍ: قيمة Yahoo قبل المزاد' : '⚠ Close of ' + m.last + ' differs from the second source by ' + (Math.abs((m.gap || 0) * 100)).toFixed(1) + '%: Yahoo\'s pre-auction value', 'bad', ar ? 'آخر إغلاق مؤكد لم يتطابق مع مصدر ثانٍ، وبيتصلح بعد إغلاق اليوم' : 'The last confirmed close does not match the second source; it is replaced after today\'s close');
  else if (m.chk === 0) badge = chip((ar ? '⚠ غير مؤكد: يختلف ' : '⚠ Unverified: differs ') + (Math.abs((m.gap || 0) * 100)).toFixed(1) + '%' + (ar ? ' عن مصدر ثانٍ' : ' vs a 2nd source'), 'bad', ar ? 'آخر إغلاق يومي لم يتأكد من مصدر ثانٍ' : 'The last daily close is not confirmed by a second source');
  else badge = chip(ar ? '⚠ غير مُتحقَّق منه مع مصدر ثانٍ' : '⚠ Not checked vs a 2nd source', 'warn', ar ? 'لم يتأكد الإغلاق من مصدر ثانٍ' : 'Close not confirmed by a second source');
  badge.classList.add('main');
  box.innerHTML = ''; box.append(el('div', { class: 'srow' }, badge));
  const v = verdictOf(window.EGX_SCAN && window.EGX_SCAN.rows.find(x => x.id === S.sym));
  if (v && !intra) { const vc = chip(v.head, v.cls, v.disc); vc.classList.add('main'); box.append(el('div', { class: 'srow vrow' }, vc), el('div', { class: 'vwhy' }, [v.why, v.vs].filter(Boolean).join(' · ') + ' ⓘ ' + v.disc)); }
  const sr = window.EGX_SCAN && window.EGX_SCAN.rows.find(x => x.id === S.sym);
  if (!intra && sr && sr.tr) {
    const fx = (x) => +(+x).toFixed(x < 10 ? 3 : 2);
    const WHY = { unv: ['لا توجد بيانات مؤكدة', 'no verified data'], vol: ['حجم التداول تقريبي', 'volume only approximate'], liq: ['سيولة ضعيفة', 'low liquidity'], trend: ['مش في ترند صاعد', 'not in an uptrend'], rs: ['أضعف من EGX30', 'weaker than EGX30'] };
    const head = sr.tr === 'S' ? (ar ? '🔵 إعداد الترند: مؤكد' : '🔵 Trend setup: confirmed') : sr.tr === 'U' ? (ar ? '🔵 إعداد الترند: مستني تأكيد' : '🔵 Trend setup: waiting for confirmation') : (ar ? '⚪ إعداد الترند: مش مناسب الآن · ' : '⚪ Trend setup: not suitable now · ') + (WHY[sr.trr] || ['', ''])[ar ? 0 : 1];
    const tip = (ar ? 'شروط فقط، مش توقع ولا نصيحة ولا ضمان. الاختبار 2019-2026: أفضل قليلاً من الدخول العشوائي في ترند صاعد، مش مثبت إحصائياً' : 'Conditions only, not a prediction, advice or guarantee. Tested 2019-2026: slightly better than random entries in an uptrend, not statistically proven');
    const tc = chip(head, sr.tr === 'S' ? 'ok' : '', tip); tc.classList.add('main');
    box.append(el('div', { class: 'srow vrow' }, tc));
    if (sr.tr === 'S' || sr.tr === 'U') {
      const body = sr.tr === 'S'
        ? (ar ? 'سحب لمتوسط 20 يوم ثم أغلق فوق قمة اليوم السابق · وقف أولي ' + fx(sr.tstop) + ' (2×ATR) ثم وقف متحرك 3×ATR' : 'Pulled back to the 20-day average, then closed above the prior day high · initial stop ' + fx(sr.tstop) + ' (2×ATR), then a 3×ATR trailing stop')
        : (ar ? 'ترند صاعد وأقوى من EGX30. الشرط: سحب للمتوسط 20 يوم ثم إغلاق فوق قمة اليوم السابق' : 'Uptrend, stronger than EGX30. Needs a pullback to the 20-day average, then a close above the prior day high');
      const warnT = (ar ? 'توقع تخسر أغلب الصفقات (حوالي 6 من 10) والمكسب من قليل كبير' : 'Expect to lose most trades (about 6 in 10); gains come from a few big winners')
        + (sr.treg === 0 ? (ar ? ' · EGX30 مش في ترند صاعد حاليا، فالثقة أقل' : ' · EGX30 is not in an uptrend now, so confidence is lower') : '');
      box.append(el('div', { class: 'vwhy' }, body + ' · ' + warnT + ' · ' + (ar ? 'مش نصيحة ولا ضمان' : 'not advice, not a guarantee')));
    }
  }
  if (!intra && hasAdjOld(S.sym)) box.append(el('div', { class: 'vwhy' }, ar ? 'التاريخ القديم قد يكون معدّلًا من المصدر' : 'Older history may be adjusted by the source'));
}
function updStamp() {
  try {
    const m = symMap[S.sym], b = S.bars && S.bars.at(-1); if (!m || !b) return; const ar = lang === 'ar', intra = isIntra(S.tf);
    const lt = typeof b.time === 'number' ? new Date(b.time * 1000).toISOString().slice(0, 16).replace('T', ' ') + (ar ? ' (توقيت القاهرة)' : ' Cairo') : b.time;
    const f = (window.EGX_FETCHED || '').slice(0, 16).replace('T', ' ');
    const liveK = !intra && LIVE_ON && S.daily.length && S.daily.at(-1).live;
    const kind = liveK ? (ar ? 'الجلسة مفتوحة: شمعة اليوم مباشرة ومتأخرة ~15 دقيقة (آخر تحديث ' + (window.EGX_LIVE.fetched || '').slice(11, 16) + ' UTC)، وآخر إغلاق مؤكد قبلها' : 'Session open: today\'s bar is live, delayed ~15 min (updated ' + (window.EGX_LIVE.fetched || '').slice(11, 16) + ' UTC); the last confirmed close is the one before it') : intra ? (ar ? 'بيانات داخل اليوم متأخرة (15 دقيقة أو أكثر) وليست لحظية' : 'Intraday data, delayed (15 min or more), not real-time') : m.src === 'hourly' ? (ar ? 'إغلاق يومي مشتق من شموع الساعة، وليس لحظياً' : 'End-of-day closes built from hourly bars, not real-time') : (ar ? 'إغلاق يومي (EOD)، وليس لحظياً' : 'End-of-day close, not real-time');
    const spl = allSplitsOf(S.sym).length, ai = allSplitsOf(S.sym).filter(q => q[2] === 'auto').length;
    const adj = spl ? (adjOn() ? (ar ? ` · معدّل للتجزئة (${spl}${ai ? '، منها ' + ai + ' مستنتجة' : ''})` : ` · split-adjusted (${spl}${ai ? ', ' + ai + ' inferred' : ''})`) : (ar ? ' · أسعار خام بدون تعديل' : ' · raw prices, not adjusted')) : '';
    $('#dataNote').textContent = (ar ? 'آخر شمعة: ' : 'Last bar: ') + lt + ' · ' + kind + (f ? (ar ? ' · جُلبت ' : ' · fetched ') + f + ' UTC' : '') + adj;
    const bd = BADDATA[S.sym]; if (bd) $('#dataNote').textContent = '⚠ ' + bd[ar ? 0 : 1] + ' · ' + $('#dataNote').textContent; $('#dataNote').style.color = bd ? '#ef5350' : ''; $('#dataNote').style.fontWeight = bd ? 'bold' : '';
    const warn = [], ml = window.EGX_MARKET_LAST;
    if (m.old) warn.push(ar ? '⚠ سهم متوقف أو غير نشط: آخر تداول فعلي ' + m.last + ' بنفس السعر المعروض، ولا تداولات بعده (TradingView يعرض نفس السعر ثابت وحجم صفر). الشموع هي التداولات الفعلية فقط' : '⚠ Suspended or inactive stock: last actual trade ' + m.last + ' at the price shown, no trades since (TradingView shows the same flat price with zero volume). Candles are actual trades only');
    else if (m.last && ml && m.last < ml) warn.push(ar ? 'آخر تداول فعلي ' + m.last + ' (مفيش تداول بعده)' : 'Last actual trade ' + m.last + ' (no trades since)');
    if (m.chk === 0) warn.push(ar ? 'آخر إغلاق يختلف عن مصدر ثانٍ بنسبة ' + (Math.abs(m.gap * 100)).toFixed(1) + '% ولم يتأكد، راجعه قبل الاعتماد' : 'Latest close differs from a second source by ' + (Math.abs(m.gap * 100)).toFixed(1) + '% and is unconfirmed. Check it before relying on it');
    warn.push(ar ? 'الفتح للشموع القديمة من Yahoo وقد يساوي إغلاق اليوم السابق (القمة والقاع والإغلاق والحجم فعلية)' : 'Opens of older candles come from Yahoo and may equal the previous close (high, low, close, volume are actual)');
    $('#dataNote').textContent += ' · ' + warn.join(' · '); if (warn.length > 1) { $('#dataNote').style.color = m.old ? '#ef5350' : '#ffa726'; }
    $('#dataNote').title = $('#dataNote').textContent;
    renderStrip(m, b, intra, warn);
    let a = document.getElementById('adjBox');
    if (!a) { a = el('label', { class: 'chk', id: 'adjBox' }, el('input', { type: 'checkbox', id: 'adjChk' }), el('span', { id: 'adjTxt' })); document.getElementById('logScale').parentElement.after(a); document.getElementById('adjChk').onchange = (e) => { store.set('adj', e.target.checked); scrRows = null; setSymbol(S.sym, true); }; }
    document.getElementById('adjChk').checked = adjOn(); document.getElementById('adjTxt').textContent = ar ? 'تعديل التجزئة' : 'Split-adjust'; a.style.display = allSplitsOf(S.sym).length ? '' : 'none';
    const nauto = allSplitsOf(S.sym).filter(q => q[2] === 'auto').length; let ab = document.getElementById('autoBox');
    if (!ab) { ab = el('label', { class: 'chk', id: 'autoBox' }, el('input', { type: 'checkbox', id: 'autoChk' }), el('span', { id: 'autoTxt' })); document.getElementById('adjBox').after(ab); document.getElementById('autoChk').onchange = (e) => { store.set('autospl', e.target.checked); setSymbol(S.sym, true); }; }
    document.getElementById('autoChk').checked = autoOn(); document.getElementById('autoTxt').textContent = ar ? 'تجزئات غير مؤكدة' : 'Unconfirmed splits'; ab.style.display = nauto && adjOn() ? '' : 'none'; ab.title = ar ? 'تجزئات استنتجتها من قفزات السعر وليست من مصدر مؤكد' : 'Splits inferred from price jumps, not confirmed by the data source';
    const dv = divsOf(S.sym).length; let db = document.getElementById('divBox');
    if (!db) { db = el('label', { class: 'chk', id: 'divBox' }, el('input', { type: 'checkbox', id: 'divChk' }), el('span', { id: 'divTxt' })); document.getElementById('adjBox').after(db); document.getElementById('divChk').onchange = (e) => { store.set('divadj', e.target.checked); scrRows = null; setSymbol(S.sym, true); }; }
    document.getElementById('divChk').checked = divOn(); document.getElementById('divTxt').textContent = ar ? 'تعديل التوزيعات (اختياري)' : 'Dividend-adjust (optional)'; db.style.display = dv ? '' : 'none'; db.title = ar ? 'الافتراضي: أسعار السوق الفعلية بدون تعديل. التفعيل يطابق TradingView.' : 'Default: actual traded prices. Turn on to match TradingView adjusted history.';
  } catch (e) { }
}
function refreshBars() {
  chart.applyOptions({ timeScale: { timeVisible: isIntra(S.tf), secondsVisible: false } });
  S.bars = isIntra(S.tf) ? intraBars(S.tf) : aggregate(S.daily, S.tf); S.idxByTime = {}; S.bars.forEach((b, i) => S.idxByTime[b.time] = i);
  makeMain(); rebuildExtras(); legendFor(S.bars.length - 1); updateIndValues(S.bars.at(-1).time); updStamp();
}

/* ---------------- UI wiring ---------------- */
function buildTop() {
  const tf = $('#tfGroup'); tf.innerHTML = '';
  ['15m', '1h', '2h', '3h', '4h', 'D', 'W', 'M', 'Q', 'Y'].forEach(k => tf.append(el('button', { class: (S.tf === k ? 'on' : '') + (isIntra(k) && !INTRA_IDS.has(S.sym) ? ' off' : ''), title: isIntra(k) && !INTRA_IDS.has(S.sym) ? T().noIntra : T().tf[k], onclick: async () => { if (isIntra(k) && !INTRA_IDS.has(S.sym)) { const dn = document.getElementById('dataNote'); if (dn) { const o = dn.innerHTML; dn.textContent = T().noIntra; setTimeout(() => updStamp && updStamp(), 2500); } return; } S.tf = k; store.set('tf', k); S.intra = isIntra(k) ? await loadIntra(S.sym).catch(() => null) : null; buildTop(); refreshBars(); applyRange(); loadDrawings(); renderDrawList(); redrawSoon(); } }, k)));
  const ty = $('#typeGroup'); ty.innerHTML = '';
  [['candle', '🕯'], ['bar', '▥'], ['line', '📈'], ['area', '◭']].forEach(([k, ic]) => ty.append(el('button', { class: S.type === k ? 'on' : '', title: T().types[k], onclick: () => { S.type = k; store.set('type', k); buildTop(); makeMain(); rebuildExtras(); redrawSoon(); } }, ic)));
  const rs = $('#rangeSel'); rs.innerHTML = ''; T().ranges.forEach((r, i) => rs.append(el('option', { value: i }, r))); rs.value = S.range;
  const dl = $('#symList'); if (!dl.children.length) SYMS.forEach(s => dl.append(el('option', { value: s.id }, (s.secEn === 'Indices' ? '📊 ' : '') + s.id + ' - ' + (s.en || '') + ' - ' + s.ar)));
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'ع';
  updStamp();
}
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(e => e.textContent = T()[e.dataset.i18n]);
  document.querySelectorAll('[data-i18n-ph]').forEach(e => e.placeholder = T()[e.dataset.i18nPh]);
  buildTop(); buildTools(); buildSelects(); if (typeof labelsIO === 'function') { labelsIO(); buildAlertsUI(); } $('#apiDoc').textContent = API_DOC; setName();
  if (S.daily.length) { renderStats(); renderDrawList(); }
  if (scrRows) renderScreener();
  renderFav(); updFavBtn();
}
function buildSelects() {
  const si = $('#indSel'); si.innerHTML = ''; Object.entries(IND).forEach(([k, d]) => si.append(el('option', { value: k }, d.label)));
  const ex = $('#exSel'); ex.innerHTML = ''; ex.append(el('option', { value: '' }, T().ex)); EXAMPLES.forEach((e, i) => ex.append(el('option', { value: i }, e.name)));
  refreshSaved();
}
$('#indAdd').onclick = () => { const id = $('#indSel').value; S.inds.push({ id, p: [] }); saveInds(); rebuildExtras(); };
$('#symInput').addEventListener('change', (e) => setSymbol(e.target.value));
$('#symInput').addEventListener('focus', (e) => e.target.select());
$('#rangeSel').onchange = (e) => { S.range = +e.target.value; store.set('range', S.range); applyRange(); };
$('#logScale').checked = S.log; $('#logScale').onchange = (e) => { S.log = e.target.checked; store.set('log', S.log); chart.priceScale('right').applyOptions({ mode: S.log ? LW.PriceScaleMode.Logarithmic : LW.PriceScaleMode.Normal }); redrawSoon(); };
chart.priceScale('right').applyOptions({ mode: S.log ? LW.PriceScaleMode.Logarithmic : LW.PriceScaleMode.Normal });
$('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); applyLang(); };
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.tab').forEach(t => t.hidden = t.id !== 'tab-' + b.dataset.tab); if (b.dataset.tab === 'stats') renderStats(); if (b.dataset.tab === 'fav') renderFav(); if (b.dataset.tab === 'opp') renderOpp(); if (b.dataset.tab === 'fv') renderFV(); if (b.dataset.tab === 'picks') renderPicks(); });
$('#cmpBtn').onclick = async () => { const id = $('#cmpInput').value.toUpperCase().trim(); if (!symMap[id]) return; S.cmp = id; S.cmpDaily = await loadDaily(id); rebuildExtras(); renderStats(); };
$('#cmpClr').onclick = () => { S.cmp = null; S.cmpDaily = null; $('#cmpInput').value = ''; rebuildExtras(); renderStats(); };

/* ---------------- stats ---------------- */
function statsFor(daily, cmpDaily) {
  const n = daily.length, c = col(daily, 'close'), last = c[n - 1]; const ret = (k) => n > k ? last / c[n - 1 - k] - 1 : null;
  const yr = daily[n - 1].time.slice(0, 4); const fi = daily.findIndex(b => b.time.slice(0, 4) === yr); const ytd = fi > 0 ? last / daily[fi - 1].close - 1 : null;
  const y = daily.slice(-252), hi = Math.max(...y.map(b => b.high)), lo = Math.min(...y.map(b => b.low));
  const v30 = daily.slice(-30), avgV = v30.reduce((a, b) => a + b.volume, 0) / v30.length, turn = v30.reduce((a, b) => a + b.volume * b.close, 0) / v30.length;
  const r = TA.returns(c).slice(-252).filter(x => x != null), mean = r.reduce((a, b) => a + b, 0) / r.length, vol = Math.sqrt(r.reduce((a, b) => a + (b - mean) ** 2, 0) / r.length) * Math.sqrt(252);
  let peak = -Infinity, dd = 0; y.forEach(b => { peak = Math.max(peak, b.close); dd = Math.min(dd, b.close / peak - 1); });
  const rsi = TA.rsi(c, 14)[n - 1], atr = TA.atr(col(daily, 'high'), col(daily, 'low'), c, 14)[n - 1], s50 = TA.sma(c, 50)[n - 1], s200 = TA.sma(c, 200)[n - 1];
  const o = { last, date: daily[n - 1].time, since: daily[0].time, d1: ret(1), w1: ret(5), m1: ret(21), m3: ret(63), m6: ret(126), y1: ret(252), ytd, hi, lo, fromHi: last / hi - 1, fromLo: last / lo - 1, avgV, turn, vol, dd, rsi, atrp: atr / last, s50, s200 };
  if (cmpDaily) { const al = alignTo(daily, cmpDaily), rt = TA.ratio(c, al.close), ry = rt.slice(-252).filter(x => x != null), cur = rt[n - 1]; o.ratio = cur; o.ratioPct = ry.filter(x => x <= cur).length / ry.length; const r2 = TA.returns(al.close); o.corr60 = TA.correlation(TA.returns(c), r2, 60)[n - 1]; o.corr252 = TA.correlation(TA.returns(c), r2, 252)[n - 1]; }
  return o;
}
function renderStats() {
  const box = $('#statsBox'); if (!S.daily.length) return; const s = statsFor(S.daily, S.cmpDaily), t = T().stat;
  const row = (k, v, c) => [el('div', {}, k), el('div', { class: c || '' }, v)];
  const items = [row(t.last, fmt(s.last)), row(t.date, s.date), row(t.since, s.since), row(t.d1, pct(s.d1), cls(s.d1)), row(t.w1, pct(s.w1), cls(s.w1)), row(t.m1, pct(s.m1), cls(s.m1)), row(t.m3, pct(s.m3), cls(s.m3)), row(t.m6, pct(s.m6), cls(s.m6)), row(t.y1, pct(s.y1), cls(s.y1)), row(t.ytd, pct(s.ytd), cls(s.ytd)),
  row(t.hi, fmt(s.hi)), row(t.lo, fmt(s.lo)), row(t.fromHi, pct(s.fromHi), cls(s.fromHi)), row(t.fromLo, pct(s.fromLo), cls(s.fromLo)), row(t.avgVol, fmt(s.avgV, 0)), row(t.turn, fmt(s.turn, 0)), row(t.vol, (s.vol * 100).toFixed(1) + '%'), row(t.dd, pct(s.dd), 'd'), row(t.rsi, fmt(s.rsi, 1)), row(t.atr, (s.atrp * 100).toFixed(2) + '%'),
  row(t.trend, s.s200 == null ? '–' : s.s50 > s.s200 ? t.up : t.down, s.s200 == null ? '' : s.s50 > s.s200 ? 'u' : 'd')];
  if (S.cmpDaily) items.push(row(t.cmp, S.cmp), row(t.ratio, fmt(s.ratio, 4)), row(t.ratioPct, fmt(s.ratioPct * 100, 0) + '%'), row(t.corr, fmt(s.corr60, 2)), row(t.corr1, fmt(s.corr252, 2)));
  box.innerHTML = ''; box.append(el('div', { class: 'kv' }, items.flat()), el('p', { class: 'hint' }, t.note));
}

/* ---------------- screener ---------------- */

function favs() { return store.get('fav', []); }
function toggleFav(id) { const f = favs(), i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.push(id); store.set('fav', f); updFavBtn(); renderFav(); if (scrRows) renderScreener(); }
function updFavBtn() { const b = $('#favBtn'); if (!b) return; const on = favs().includes(S.sym); b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on); b.title = on ? L2('إزالة من المفضلة', 'Remove from favorites') : L2('أضف للمفضلة', 'Add to favorites'); }
function ovl(r) { const L = r && window.EGX_LIVE && window.EGX_LIVE.rows && window.EGX_LIVE.rows[r.id]; if (!L || !r.date || L[0] <= r.date || !(r.last > 0) || !(L[4] > 0)) return r; const hi = r.hi != null ? Math.max(r.hi, L[4]) : null; return { ...r, last: L[4], d1: L[4] / r.last - 1, date: L[0], live: 1, fromHi: hi ? L[4] / hi - 1 : r.fromHi }; }
function favRow(id) { if (window.EGX_SCAN) { const r = window.EGX_SCAN.rows.find(x => x.id === id); if (r) return ovl(r); } return null; }
function renderFav() {
  const box = $('#favBox'); if (!box) return; box.innerHTML = ''; const f = favs();
  const inp = el('input', { id: 'favIn', list: 'symList', autocomplete: 'off', placeholder: L2('أضف سهم (مثال COMI)', 'Add a stock (e.g. COMI)'), style: 'flex:1;min-width:0' });
  const add = el('button', { class: 'btn', onclick: () => { const v = inp.value.toUpperCase().trim(); if (!symMap[v]) { inp.value = ''; inp.placeholder = L2('رمز غير معروف', 'Unknown symbol'); return; } if (!favs().includes(v)) toggleFav(v); else inp.value = ''; } }, L2('إضافة', 'Add'));
  box.append(el('div', { class: 'row' }, inp, add));
  if (!f.length) { box.append(el('div', { class: 'hint' }, L2('مفيش أسهم في المفضلة. اضغط ☆ جنب اسم السهم فوق، أو ★ في الماسح، أو اكتب الرمز هنا.', 'No favorites yet. Tap ☆ next to the symbol above, ★ in the screener, or type a symbol here.'))); return; }
  const trs = f.filter(id => symMap[id]).map(id => { const r = favRow(id), m = symMap[id];
    return el('tr', { class: 'clk', onclick: () => { setSymbol(id); hidePanel(); } },
      el('td', {}, el('span', {}, id, el('br'), el('small', { style: 'color:var(--mut);font-size:10px' }, ((lang === 'ar' ? m.ar : m.en) || '').slice(0, 26)))),
      el('td', { class: 'n' }, r ? fmt(r.last) : '–'), el('td', { class: 'n ' + (r ? cls(r.d1) : '') }, r ? pct(r.d1) : '–'),
      el('td', { class: 'n' }, el('button', { class: 'favx on', title: L2('إزالة', 'Remove'), onclick: (e) => { e.stopPropagation(); toggleFav(id); } }, '★'))); });
  box.append(el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, L2('الرمز', 'Symbol')), el('th', {}, L2('السعر', 'Price')), el('th', {}, L2('يومي', 'Day')), el('th', {}, ''))), el('tbody', {}, trs)));
}
let scrRows = null, scrSort = { k: 'turn', d: -1 }, scrFilter = 0;
$('#scrRun').onclick = async () => {
  const rows = []; let done = 0;
  await Promise.all(SYMS.filter(m => m.src).map(async m => { try { const d = await loadDaily(m.id); if (d.length > 60) { const s = statsFor(d); rows.push({ id: m.id, ...s }); } } catch { } $('#scrProg').textContent = ++done + '/' + SYMS.length; }));
  scrRows = rows; $('#scrProg').textContent = ''; renderScreener();
};
function scrQ() { return ($('#scrQ') ? $('#scrQ').value : '').trim().toLowerCase(); }
function ensureScrSearch() {
  if ($('#scrQ')) { $('#scrQ').placeholder = lang === 'ar' ? 'ابحث عن سهم (الرمز أو الاسم)...' : 'Search a stock (symbol or name)...'; return; }
  const i = el('input', { id: 'scrQ', type: 'search', style: 'width:100%;margin:6px 0;padding:8px 10px;box-sizing:border-box;border-radius:6px;border:1px solid var(--line);background:var(--bg3);color:var(--tx);font-size:14px', autocomplete: 'off' });
  i.placeholder = lang === 'ar' ? 'ابحث عن سهم (الرمز أو الاسم)...' : 'Search a stock (symbol or name)...';
  i.oninput = () => { if (scrRows) renderScreener(); };
  $('#scrBox').before(i);
}
ensureScrSearch();
document.querySelector('[data-tab="scr"]').addEventListener('click', () => { if (scrRows) return; if (window.EGX_SCAN && !!window.EGX_SCAN.div === divOn()) { scrRows = window.EGX_SCAN.rows.filter(r => symMap[r.id]); renderScreener(); } else setTimeout(() => $('#scrRun').click(), 50); });
const STRONG_TXT = ['صاعد، سيولة كافية، بيانات مؤكدة (مش إشارة شراء)', 'Uptrend, liquid, verified (not a buy signal)'];
function strongOf(r) { r = ovl(r); return !!(r && r.turn >= 1e6 && r.s200 != null && r.s50 > r.s200 && r.last > r.s200 && !r.unv && !r.unc && r.rsi >= 40 && r.rsi <= 70); }
function renderScreener() {
  ensureScrSearch();
  const box = $('#scrBox'); box.innerHTML = ''; const sel = el('select', {}, T().filters.map((f, i) => el('option', { value: i }, f))); sel.value = scrFilter; sel.onchange = (e) => { scrFilter = +e.target.value; renderScreener(); };
  const F = [() => true, r => r.rsi < 30, r => r.rsi > 70, r => r.fromHi > -0.05, r => r.s200 != null && r.s50 > r.s200, r => r.s200 != null && r.s50 < r.s200, r => favs().includes(r.id), r => strongOf(r)][scrFilter];
  const cols = [['id', T().cols.sym], ['last', T().price], ['d1', T().chg], ['m1', '1M'], ['y1', '1Y'], ['rsi', 'RSI'], ['fromHi', T().fromHigh], ['turn', 'EGP/d']];
  const q = scrQ(), nameOf = (r) => { const m = symMap[r.id] || {}; return (r.id + ' ' + (m.en || '') + ' ' + (m.ar || '')).toLowerCase(); };
  const data = scrRows.map(ovl).filter(F).filter(r => !q || nameOf(r).includes(q)).sort((a, b) => { const x = a[scrSort.k] ?? -Infinity, y = b[scrSort.k] ?? -Infinity; return (x > y ? 1 : x < y ? -1 : 0) * scrSort.d; });
  const th = [el('th', {}, '★')].concat(cols.map(([k, n]) => el('th', { onclick: () => { scrSort = { k, d: scrSort.k === k ? -scrSort.d : -1 }; renderScreener(); } }, n)));
  const fm = { last: v => fmt(v), d1: pct, m1: pct, y1: pct, rsi: v => fmt(v, 0), fromHi: pct, turn: v => v == null ? '–' : fmt(v / 1e6, 1) + 'M' };
  const trs = data.map(r => el('tr', { class: 'clk', onclick: () => { setSymbol(r.id); hidePanel(); } }, [el('td', {}, el('button', { class: 'favx' + (favs().includes(r.id) ? ' on' : ''), onclick: (e) => { e.stopPropagation(); toggleFav(r.id); } }, favs().includes(r.id) ? '★' : '☆'))].concat(cols.map(([k]) => el('td', { class: k === 'id' ? '' : 'n ' + (['d1', 'm1', 'y1', 'fromHi'].includes(k) ? cls(r[k]) : '') }, k === 'id' ? el('span', {}, r.id + (r.unc ? ' ⚠' : '') + (strongOf(r) ? ' ▲' : ''), el('br'), el('small', { style: 'color:var(--mut);font-size:10px' }, ((symMap[r.id] || {})[lang === 'ar' ? 'ar' : 'en'] || '').slice(0, 26))) : k === 'last' ? el('span', {}, fm.last(r[k]) + (r.unv ? ' ⚠' : ''), el('br'), el('small', { style: 'color:var(--mut);font-size:10px', title: r.unv ? L2('الإغلاق غير مؤكد من مصدر ثانٍ', 'Close unconfirmed by a 2nd source') : '' }, r.date || '')) : fm[k](r[k]))))));
  box.append(sel, el('span', { class: 'hint', style: 'margin:0 8px' }, data.length + ' / ' + scrRows.length), el('div', { class: 'hint' }, L2('السعر = آخر إغلاق خام مع تاريخه. العوائد وRSI والمتوسطات محسوبة على أسعار معدّلة للتجزئة. ⚠ بجانب الرمز: تجزئة غير مؤكدة في آخر سنة. ⚠ بجانب السعر: إغلاق غير مؤكد. العملة: جنيه، والبيانات من Yahoo (غير رسمي)', 'Price = latest raw close with its date. Returns, RSI and SMAs use split-adjusted history. ⚠ by symbol: unconfirmed split in the last year. ⚠ by price: close unconfirmed by a 2nd source. Data: Yahoo Finance (unofficial)')), el('table', {}, el('thead', {}, el('tr', {}, th)), el('tbody', {}, trs)));
}

/* ---------------- drawings ---------------- */
const cv = $('#overlay'), cx = cv.getContext('2d'), wrap = $('#chartWrap');
let drawings = {}, pending = null, hover = null, selected = null, lastSig = '';
const dkey = () => 'draw.' + S.sym + (isIntra(S.tf) ? '.i' : '');
const HIST = {};
const hist = () => HIST[dkey()] || (HIST[dkey()] = { u: [], r: [], last: null });
const loadDrawings = () => { if (!drawings[S.sym]) drawings[S.sym] = store.get(dkey(), []); const h = hist(); if (h.last == null) h.last = JSON.stringify(drawings[S.sym]); return drawings[S.sym]; };
const saveDrawings = () => { const h = hist(), js = JSON.stringify(drawings[S.sym]); if (h.last != null && h.last !== js) { h.u.push(h.last); if (h.u.length > 100) h.u.shift(); h.r = []; } h.last = js; store.set(dkey(), drawings[S.sym]); try { updUndo(); } catch { } };
function pickImage(d) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 128 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); d.img = c.toDataURL('image/png'); loadDrawings().push(d); saveDrawings(); renderDrawList(); redrawSoon(); }; im.src = fr.result; }; fr.readAsDataURL(f); };
  inp.click();
}
function undoDraw() { loadDrawings(); const h = hist(); if (!h.u.length) return; h.r.push(h.last); h.last = h.u.pop(); drawings[S.sym] = JSON.parse(h.last); store.set(dkey(), drawings[S.sym]); selected = null; renderDrawList(); redrawSoon(); updUndo(); }
function redoDraw() { loadDrawings(); const h = hist(); if (!h.r.length) return; h.u.push(h.last); h.last = h.r.pop(); drawings[S.sym] = JSON.parse(h.last); store.set(dkey(), drawings[S.sym]); selected = null; renderDrawList(); redrawSoon(); updUndo(); }
function updUndo() { const h = hist(), u = document.getElementById('btnUndo'), r = document.getElementById('btnRedo'); if (u) u.style.opacity = h.u.length ? 1 : .35; if (r) r.style.opacity = h.r.length ? 1 : .35; }
document.addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undoDraw(); } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redoDraw(); } });
/* ---------------- drawing tool groups ---------------- */
const ICONS = ['★', '✔', '✖', '⚑', '🔥', '💡', '⚠', '❤', '🚀', '📈', '📉', '💰'];
const TG = [
  { id: 'cur', items: [['cursor', '↖', 1, 'مؤشر', 'Cursor'], ['eraser', '⌫', 0, 'ممحاة (اضغط على رسم لحذفه)', 'Eraser (tap a drawing to delete)']] },
  { id: 'lines', items: [['trend', '╱', 2, 'خط اتجاه', 'Trend line'], ['ray', '↗', 2, 'شعاع', 'Ray'], ['info', 'ⓘ', 2, 'خط معلومات', 'Info line'], ['extended', '⟷', 2, 'خط ممتد', 'Extended line'], ['hline', '─', 1, 'خط أفقي', 'Horizontal line'], ['hray', '⇥', 1, 'شعاع أفقي', 'Horizontal ray'], ['vline', '│', 1, 'خط رأسي', 'Vertical line'], ['cross', '✚', 1, 'خط متقاطع', 'Cross line'], ['arrow', '➚', 2, 'سهم', 'Arrow'], ['trendangle', '∠', 2, 'زاوية الاتجاه', 'Trend angle']] },
  { id: 'chan', items: [['channel', '⫽', 3, 'قناة موازية', 'Parallel channel'], ['regr', '≈', 2, 'اتجاه الانحدار', 'Regression trend'], ['flat', '⎺', 3, 'قمة/قاع مسطح', 'Flat top/bottom'], ['disjoint', '⫿', 4, 'قناة منفصلة', 'Disjoint channel'], ['pitchfork', 'ψ', 3, 'مذراة أندروز', 'Andrews pitchfork']] },
  { id: 'fib', items: [['fib', '≡', 2, 'فيبوناتشي ارتداد', 'Fib retracement'], ['fibext', '≣', 3, 'فيبوناتشي امتداد', 'Trend-based fib extension'], ['fibtime', '⦙', 2, 'مناطق فيبو الزمنية', 'Fib time zones'], ['fibfan', '◣', 2, 'مروحة فيبوناتشي', 'Fib speed fan'], ['fibcirc', '◎', 2, 'دوائر فيبوناتشي', 'Fib circles'], ['gann', '▨', 2, 'مروحة جان', 'Gann fan'], ['gannbox', '▦', 2, 'صندوق جان', 'Gann box']] },
  { id: 'pat', items: [['abcd', 'Ꭺ', 4, 'نموذج ABCD', 'ABCD pattern'], ['xabcd', '✕', 5, 'نموذج XABCD', 'XABCD pattern'], ['hs', '⩔', 7, 'رأس وكتفين', 'Head and shoulders'], ['cypher', '☍', 5, 'نموذج Cypher (خطوط)', 'Cypher (lines)'], ['drives', 'ᗰ', 7, 'ثلاث دوافع (خطوط)', 'Three drives (lines)'], ['elliott5', '⑤', 6, 'موجة إليوت دافعة', 'Elliott impulse (0-5)'], ['elliott3', '③', 4, 'موجة إليوت تصحيحية', 'Elliott correction (0-ABC)'], ['cycle', '⦀', 2, 'خطوط الدورة', 'Cycle lines']] },
  { id: 'fc', items: [['long', '⬆', 3, 'مركز شراء (دخول، هدف، وقف)', 'Long position (entry, target, stop)'], ['short', '⬇', 3, 'مركز بيع (دخول، هدف، وقف)', 'Short position (entry, target, stop)'], ['measure', '↔', 2, 'قياس', 'Measure'], ['prange', '⇳', 2, 'نطاق سعري', 'Price range'], ['drange', '⇔', 2, 'نطاق زمني', 'Date range'], ['pdrange', '⬚', 2, 'نطاق سعر وزمن', 'Date and price range'], ['avwap', '≋', 1, 'VWAP مثبت', 'Anchored VWAP'], ['vp', '▤', 2, 'بروفايل الحجم (نطاق ثابت)', 'Volume Profile (Fixed Range)']] },
  { id: 'shape', items: [['rect', '▭', 2, 'مستطيل', 'Rectangle'], ['ellipse', '⬭', 2, 'قطع ناقص', 'Ellipse'], ['triangle', '△', 3, 'مثلث', 'Triangle'], ['circle', '○', 2, 'دائرة', 'Circle'], ['rotrect', '▱', 3, 'مستطيل مائل', 'Rotated rectangle'], ['polyline', '⌇', 0, 'خط متعدد (اضغط على آخر نقطة للإنهاء)', 'Polyline (tap the last point again to finish)'], ['brush', '✎', 0, 'فرشاة (اسحب)', 'Brush (drag)']] },
  { id: 'note', items: [['text', 'T', 1, 'نص', 'Text'], ['plabel', '🏷', 1, 'علامة سعر', 'Price label'], ['arrowup', '▲', 1, 'سهم لأعلى', 'Arrow marker up'], ['arrowdn', '▼', 1, 'سهم لأسفل', 'Arrow marker down'], ['note', '🗒', 1, 'ملاحظة', 'Note'], ['callout', '💬', 2, 'نص مع سهم', 'Callout']] },
  { id: 'icons', items: ICONS.map((ic, i) => ['ic' + i, ic, 1, 'أيقونة ' + ic, 'Icon ' + ic]) },
];
const NEED = {}, TLAB = {}; TG.forEach(g => g.items.forEach(([k, , n, ar, en]) => { NEED[k] = n; TLAB[k] = [ar, en]; }));
(function () {
  const add = (gid, items) => TG.find(g => g.id === gid).items.push(...items);
  add('chan', [['schiff', 'ψ', 3, 'مذراة شيف', 'Schiff pitchfork'], ['modschiff', 'ψ', 3, 'مذراة شيف معدلة', 'Modified Schiff pitchfork']]);
  add('fib', [['fibchannel', '⩶', 3, 'قناة فيبوناتشي', 'Fib channel'], ['fibwedge', '◔', 3, 'إسفين فيبوناتشي', 'Fib wedge'], ['fibspiral', '@', 2, 'حلزون فيبوناتشي', 'Fib spiral'], ['gannsquare', '▦', 2, 'مربع جان', 'Gann square']]);
  add('pat', [['gartley', 'G', 5, 'Gartley (مع فحص النسب)', 'Gartley (ratio check)'], ['bat', 'B', 5, 'Bat (مع فحص النسب)', 'Bat (ratio check)'], ['butterfly', 'F', 5, 'Butterfly (مع فحص النسب)', 'Butterfly (ratio check)'], ['crab', 'C', 5, 'Crab (مع فحص النسب)', 'Crab (ratio check)'], ['shark', 'S', 5, 'Shark (مع فحص النسب)', 'Shark (ratio check)']]);
  add('shape', [['arc', '◜', 3, 'قوس', 'Arc'], ['curve', '∿', 3, 'منحنى', 'Curve'], ['sine', '〜', 2, 'خط جيبي', 'Sine line']]);
  add('note', [['flagmark', '⚐', 1, 'علم', 'Flag mark'], ['signpost', '🪧', 1, 'لافتة', 'Signpost']]);
  add('chan', [['insidepf', 'ψ', 3, 'مذراة داخلية', 'Inside pitchfork']]);
  add('fib', [['fibarcs', '◠', 2, 'أقواس فيبوناتشي', 'Fib speed arcs']]);
  add('fc', [['gannfan', '✲', 2, 'مروحة جان', 'Gann fan']]);
  add('note', [['image', '🖼', 1, 'صورة (ملصق)', 'Image sticker']]);
  add('fc', [['barspattern', '▥', 3, 'نمط الشموع (نسخ وإسقاط)', 'Bars pattern (copy and project)']]);
  TG.forEach(g => g.items.forEach(([k, , n, ar, en]) => { NEED[k] = n; TLAB[k] = [ar, en]; }));
})();
const toolLabel = (k) => (TLAB[k] || [k, k])[lang === 'ar' ? 0 : 1];
const grpLast = store.get('grpLast', {});
function closeFly() { document.querySelector('#fly')?.remove(); }
function buildTools() {
  const t = $('#tools'); t.innerHTML = ''; closeFly();
  TG.forEach((g) => {
    const cur = g.items.find(i => i[0] === (g.items.some(i => i[0] === S.tool) ? S.tool : grpLast[g.id])) || g.items[0];
    const on = g.items.some(i => i[0] === S.tool);
    const b = el('button', { class: (on ? 'on ' : '') + (g.items.length > 1 ? 'grp' : ''), title: toolLabel(cur[0]), 'data-g': g.id }, cur[1]);
    b.onclick = (e) => {
      e.stopPropagation();
      if (g.items.length === 1) { grpLast[g.id] = cur[0]; setTool(cur[0]); return; }
      if (document.querySelector('#fly')?.dataset.g === g.id) { closeFly(); return; }
      closeFly();
      const r = b.getBoundingClientRect(), horiz = getComputedStyle(t).flexDirection === 'row';
      const fly = el('div', { id: 'fly', 'data-g': g.id }, ...g.items.map(it => el('button', { class: it[0] === S.tool ? 'on' : '', onclick: (ev) => { ev.stopPropagation(); grpLast[g.id] = it[0]; store.set('grpLast', grpLast); setTool(it[0]); } }, el('span', { class: 'ic' }, it[1]), el('span', {}, toolLabel(it[0])))));
      document.body.append(fly);
      const fw = fly.offsetWidth, fh = fly.offsetHeight;
      let x = horiz ? Math.min(r.left, innerWidth - fw - 4) : r.right + 4, y = horiz ? r.bottom + 4 : Math.min(r.top, innerHeight - fh - 4);
      fly.style.left = Math.max(4, x) + 'px'; fly.style.top = Math.max(4, y) + 'px';
    };
    t.append(b);
  });
  t.append(el('hr'), el('button', { id: 'btnUndo', title: L2('تراجع (Ctrl+Z)', 'Undo (Ctrl+Z)'), onclick: () => undoDraw() }, '↶'), el('button', { id: 'btnRedo', title: L2('إعادة (Ctrl+Y)', 'Redo (Ctrl+Y)'), onclick: () => redoDraw() }, '↷'), el('button', { class: S.magnet ? 'on' : '', title: T().t_magnet, onclick: () => { S.magnet = !S.magnet; store.set('magnet', S.magnet); buildTools(); } }, '🧲'));
  setTimeout(() => { try { updUndo(); } catch { } }, 0);
  const c = el('input', { type: 'color', value: S.color, title: T().t_color, style: 'width:30px;height:26px;padding:0;border:0;background:none' }); c.oninput = (e) => { S.color = e.target.value; store.set('dcolor', S.color); };
  t.append(c, el('button', { title: L2('مسح كل الرسومات', 'Remove all drawings'), onclick: () => { if (loadDrawings().length && confirm(L2('مسح كل الرسومات لهذا السهم؟', 'Remove all drawings for this symbol?'))) { drawings[S.sym] = []; saveDrawings(); selected = null; renderDrawList(); redrawSoon(); } } }, '🗑'));
}
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#fly') && !e.target.closest('#tools')) closeFly(); });
function setTool(k) { S.tool = k; pending = null; hover = null; cv.classList.toggle('active', k !== 'cursor'); document.body.classList.toggle('drawing', k !== 'cursor'); buildTools(); redrawSoon(); }

const FA = (d, v) => d.fa == null ? v : d.fa;
let HT = 6, drag = null, dragFlag = false, lastSelShown = null;
function drawMore(d, P, W, H, line, ext) {
  const ty = d.type, D = d.pts, p0 = P[0], p1 = P[1], p2 = P[2], color = d.color || '#f5c542';
  const tag = (txt, x, y, bg) => { cx.save(); cx.font = '11px system-ui'; const w = cx.measureText(txt).width + 8; cx.globalAlpha = .85; cx.fillStyle = bg || '#0e1116'; cx.fillRect(x, y - 13, w, 17); cx.globalAlpha = 1; cx.fillStyle = color; cx.fillText(txt, x + 4, y); cx.restore(); };
  const poly = (arr, fillA) => { cx.beginPath(); arr.forEach((q, i) => i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y)); if (fillA) { cx.closePath(); cx.globalAlpha = fillA; cx.fill(); cx.globalAlpha = 1; } cx.stroke(); };
  const X = (i) => chart.timeScale().logicalToCoordinate(i), Y = (p) => main.priceToCoordinate(p);
  const info = (a, b, A, B) => `${pct(B.p / A.p - 1)} (${fmt(B.p - A.p)})  ${findIdx(B.d) - findIdx(A.d)} bars`;
  if (ty === 'info') { line(p0, p1); tag(info(0, 0, D[0], D[1]), p1.x + 6, p1.y - 6); }
  else if (ty === 'extended') line(ext(p1, p0), ext(p0, p1));
  else if (ty === 'hray') { line({ x: p0.x, y: p0.y }, { x: W, y: p0.y }); cx.fillText(fmt(D[0].p), p0.x + 4, p0.y - 4); }
  else if (ty === 'cross') { line({ x: 0, y: p0.y }, { x: W, y: p0.y }); line({ x: p0.x, y: 0 }, { x: p0.x, y: H }); }
  else if (ty === 'arrow') { line(p0, p1); const a = Math.atan2(p1.y - p0.y, p1.x - p0.x); poly([{ x: p1.x - 12 * Math.cos(a - .4), y: p1.y - 12 * Math.sin(a - .4) }, p1, { x: p1.x - 12 * Math.cos(a + .4), y: p1.y - 12 * Math.sin(a + .4) }], 0); }
  else if (ty === 'channel') { const s = (p1.y - p0.y) / ((p1.x - p0.x) || 1), v = p2.y - (p0.y + s * (p2.x - p0.x)); const a = { x: p0.x, y: p0.y + v }, b = { x: p1.x, y: p1.y + v }; cx.globalAlpha = FA(d, .1); cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p1.x, p1.y); cx.lineTo(b.x, b.y); cx.lineTo(a.x, a.y); cx.closePath(); cx.fill(); cx.globalAlpha = 1; line(p0, p1); line(a, b); cx.setLineDash([4, 4]); line({ x: p0.x, y: p0.y + v / 2 }, { x: p1.x, y: p1.y + v / 2 }); cx.setLineDash([]); }
  else if (ty === 'flat') { line(p0, p1); const y = p2.y; cx.globalAlpha = FA(d, .1); cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p1.x, p1.y); cx.lineTo(p1.x, y); cx.lineTo(p0.x, y); cx.closePath(); cx.fill(); cx.globalAlpha = 1; line({ x: p0.x, y }, { x: p1.x, y }); }
  else if (ty === 'regr') {
    const a = findIdx(D[0].d), b = findIdx(D[1].d), i1 = Math.min(a, b), i2 = Math.max(a, b); if (i2 - i1 < 2) return; const n = i2 - i1 + 1; let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let i = i1; i <= i2; i++) { const x = i - i1, y = S.bars[i].close; sx += x; sy += y; sxy += x * y; sxx += x * x; }
    const sl = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), ic = (sy - sl * sx) / n; let ss = 0; for (let i = i1; i <= i2; i++) { const e = S.bars[i].close - (ic + sl * (i - i1)); ss += e * e; } const sd = Math.sqrt(ss / n);
    const seg = (off) => { const ya = Y(ic + off), yb = Y(ic + sl * (n - 1) + off), xa = X(i1), xb = X(i2); if (ya == null || yb == null || xa == null || xb == null) return null; return [{ x: xa, y: ya }, { x: xb, y: yb }]; };
    const c = seg(0), u = seg(2 * sd), l = seg(-2 * sd); if (!c || !u || !l) return; cx.globalAlpha = FA(d, .08); cx.beginPath(); cx.moveTo(u[0].x, u[0].y); cx.lineTo(u[1].x, u[1].y); cx.lineTo(l[1].x, l[1].y); cx.lineTo(l[0].x, l[0].y); cx.closePath(); cx.fill(); cx.globalAlpha = 1; line(c[0], c[1]); line(u[0], u[1]); line(l[0], l[1]);
  }
  else if (ty === 'fibext') { const A = D[0], B = D[1], C = D[2], xr = Math.max(p0.x, p1.x, p2.x) + 80; cx.setLineDash([4, 4]); line(p0, p1); line(p1, p2); cx.setLineDash([]); [0, .618, 1, 1.618, 2.618, 4.236].forEach(l => { const pr = C.p + (B.p - A.p) * l, y = Y(pr); if (y == null) return; cx.globalAlpha = .8; line({ x: p2.x, y }, { x: xr, y }); cx.globalAlpha = 1; cx.fillText(l + '  ' + fmt(pr), xr + 4, y + 4); }); }
  else if (ty === 'fibtime') { const i0 = findIdx(D[0].d), st = Math.max(1, findIdx(D[1].d) - i0); [0, 1, 2, 3, 5, 8, 13, 21, 34, 55].forEach(f => { const x = X(i0 + f * st); if (x == null) return; cx.globalAlpha = .6; line({ x, y: 0 }, { x, y: H }); cx.globalAlpha = 1; cx.fillText(String(f), x + 3, 12); }); }
  else if (ty === 'fibfan') { line(p0, ext(p0, p1)); [.382, .5, .618].forEach(l => { const q = { x: p1.x, y: p0.y + (p1.y - p0.y) * l }; cx.globalAlpha = .75; line(p0, ext(p0, q)); cx.globalAlpha = 1; cx.fillText(String(l), q.x + 4, q.y); }); line(p0, { x: p1.x, y: p0.y }); }
  else if (ty === 'fibcirc') { const r = Math.hypot(p1.x - p0.x, p1.y - p0.y); [.382, .5, .618, 1, 1.618].forEach(l => { cx.globalAlpha = .7; cx.beginPath(); cx.arc(p0.x, p0.y, r * l, 0, 7); cx.stroke(); cx.globalAlpha = 1; }); line(p0, p1); }
  else if (ty === 'gann') { [[1 / 8, '8x1'], [1 / 4, '4x1'], [1 / 3, '3x1'], [1 / 2, '2x1'], [1, '1x1'], [2, '1x2'], [3, '1x3'], [4, '1x4'], [8, '1x8']].forEach(([r, nm]) => { const q = { x: p1.x, y: p0.y + (p1.y - p0.y) * r }; cx.globalAlpha = r === 1 ? 1 : .6; line(p0, ext(p0, q)); cx.globalAlpha = 1; if (q.x === q.x) cx.fillText(nm, q.x + 3, Math.max(10, Math.min(H - 4, q.y))); }); }
  else if (ty === 'abcd' || ty === 'xabcd' || ty === 'hs') {
    const lab = ty === 'abcd' ? ['A', 'B', 'C', 'D'] : ty === 'xabcd' ? ['X', 'A', 'B', 'C', 'D'] : ['', 'LS', '', 'H', '', 'RS', ''];
    poly(P, ty === 'hs' ? 0 : 0); cx.setLineDash([4, 4]); if (ty === 'abcd') { line(P[0], P[2]); line(P[1], P[3]); } if (ty === 'xabcd') { line(P[0], P[2]); line(P[1], P[3]); line(P[2], P[4]); line(P[0], P[4]); } if (ty === 'hs' && P.length > 4) { line(P[2], P[4]); } cx.setLineDash([]);
    P.forEach((q, i) => { if (lab[i]) cx.fillText(lab[i], q.x + 4, q.y - 6); });
  }
  else if (ty === 'long' || ty === 'short') {
    const E = D[0].p, TP = D[1].p, SL = D[2].p, yE = Y(E), yT = Y(TP), yS = Y(SL); if (yE == null || yT == null || yS == null) return;
    const xa = p0.x; let xb = p1.x; if (Math.abs(xb - xa) < 40) xb = xa + 120; const x1 = Math.min(xa, xb), w = Math.abs(xb - xa);
    cx.globalAlpha = FA(d, .18); cx.fillStyle = '#26a69a'; cx.fillRect(x1, Math.min(yE, yT), w, Math.abs(yT - yE)); cx.fillStyle = '#ef5350'; cx.fillRect(x1, Math.min(yE, yS), w, Math.abs(yS - yE)); cx.globalAlpha = 1; cx.fillStyle = color;
    line({ x: x1, y: yE }, { x: x1 + w, y: yE }); const rr = Math.abs(SL - E) > 0 ? Math.abs(TP - E) / Math.abs(SL - E) : 0;
    tag(L2(ty === 'long' ? 'شراء' : 'بيع', ty === 'long' ? 'Long' : 'Short') + '  R:R ' + rr.toFixed(2), x1 + 4, Math.min(yE, yT, yS) - 6);
    tag(L2('هدف ', 'Target ') + fmt(TP) + ' (' + pct(TP / E - 1) + ')', x1 + 4, yT + (yT < yE ? 14 : -4), 'rgba(38,166,154,.4)'); tag(L2('وقف ', 'Stop ') + fmt(SL) + ' (' + pct(SL / E - 1) + ')', x1 + 4, yS + (yS < yE ? 14 : -4), 'rgba(239,83,80,.4)');
  }
  else if (ty === 'prange' || ty === 'drange' || ty === 'pdrange') {
    const x1 = Math.min(p0.x, p1.x), x2 = Math.max(p0.x, p1.x), y1 = Math.min(p0.y, p1.y), y2 = Math.max(p0.y, p1.y), bars = Math.abs(findIdx(D[1].d) - findIdx(D[0].d));
    cx.globalAlpha = FA(d, .12); if (ty === 'pdrange') cx.fillRect(x1, y1, x2 - x1, y2 - y1); else if (ty === 'prange') cx.fillRect(x1, y1, Math.max(x2 - x1, 60), y2 - y1); else cx.fillRect(x1, 0, x2 - x1, H); cx.globalAlpha = 1;
    if (ty !== 'drange') { line({ x: x1, y: y1 }, { x: Math.max(x2, x1 + 60), y: y1 }); line({ x: x1, y: y2 }, { x: Math.max(x2, x1 + 60), y: y2 }); const mx = (x1 + Math.max(x2, x1 + 60)) / 2; line({ x: mx, y: y1 }, { x: mx, y: y2 }); }
    if (ty !== 'prange') { line({ x: x1, y: 0 }, { x: x1, y: H }); line({ x: x2, y: 0 }, { x: x2, y: H }); line({ x: x1, y: p0.y }, { x: x2, y: p0.y }); }
    const dp = D[1].p - D[0].p; tag((ty === 'drange' ? '' : pct(D[1].p / D[0].p - 1) + ' (' + fmt(dp) + ')  ') + (ty === 'prange' ? '' : bars + ' bars'), x2 + 6, p1.y - 6);
  }
  else if (ty === 'brush' || ty === 'polyline') { cx.lineJoin = 'round'; poly(P, 0); }
  else if (ty === 'trendangle') { line(p0, p1); const ang = Math.atan2(-(p1.y - p0.y), p1.x - p0.x) * 180 / Math.PI; tag(ang.toFixed(1) + '°', p1.x + 6, p1.y - 6); }
  else if (ty === 'disjoint') { line(p0, p1); line(P[2], P[3]); cx.globalAlpha = FA(d, .1); cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p1.x, p1.y); cx.lineTo(P[3].x, P[3].y); cx.lineTo(P[2].x, P[2].y); cx.closePath(); cx.fill(); cx.globalAlpha = 1; }
  else if (ty === 'pitchfork') { const M = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }, v = { x: M.x - p0.x, y: M.y - p0.y }; line(p0, ext(p0, M)); line(p1, ext(p1, { x: p1.x + v.x, y: p1.y + v.y })); line(p2, ext(p2, { x: p2.x + v.x, y: p2.y + v.y })); cx.setLineDash([4, 4]); line(p1, p2); cx.setLineDash([]); }
  else if (ty === 'gannbox') { const x1 = Math.min(p0.x, p1.x), x2 = Math.max(p0.x, p1.x), y1 = Math.min(p0.y, p1.y), y2 = Math.max(p0.y, p1.y), w = x2 - x1, h = y2 - y1; cx.globalAlpha = FA(d, .08); cx.fillRect(x1, y1, w, h); cx.globalAlpha = 1; cx.strokeRect(x1, y1, w, h); cx.globalAlpha = .6;[.25, .382, .5, .618, .75].forEach(l => { line({ x: x1, y: y1 + h * l }, { x: x2, y: y1 + h * l }); line({ x: x1 + w * l, y: y1 }, { x: x1 + w * l, y: y2 }); }); line({ x: x1, y: y1 }, { x: x2, y: y2 }); line({ x: x1, y: y2 }, { x: x2, y: y1 }); cx.globalAlpha = 1; }
  else if (ty === 'cypher' || ty === 'drives' || ty === 'elliott5' || ty === 'elliott3') { const lab = ty === 'cypher' ? ['X', 'A', 'B', 'C', 'D'] : ty === 'drives' ? ['', '1', '', '2', '', '3', ''] : ty === 'elliott5' ? ['0', '1', '2', '3', '4', '5'] : ['0', 'A', 'B', 'C']; poly(P, 0); P.forEach((q, i) => { if (lab[i]) cx.fillText(lab[i], q.x + 4, q.y - 6); }); }
  else if (ty === 'cycle') { const i0 = findIdx(D[0].d), st = Math.max(1, findIdx(D[1].d) - i0); for (let k = -20; k < 80; k++) { const x = X(i0 + k * st); if (x == null || x < 0 || x > W) continue; cx.globalAlpha = k === 0 ? 1 : .55; line({ x, y: 0 }, { x, y: H }); cx.globalAlpha = 1; } }
  else if (ty === 'avwap') { const i0 = findIdx(D[0].d); let sv = 0, spv = 0; cx.beginPath(); let started = false; for (let i = i0; i < S.bars.length; i++) { const b = S.bars[i], v = b.volume || 0; sv += v; spv += v * (b.high + b.low + b.close) / 3; const val = sv ? spv / sv : (b.high + b.low + b.close) / 3, x = X(i), y = Y(val); if (x == null || y == null) continue; if (!started) { cx.moveTo(x, y); started = true; } else cx.lineTo(x, y); } cx.stroke(); cx.fillText('AVWAP', p0.x + 4, p0.y - 6); }
  else if (ty === 'circle') { const r = Math.hypot(p1.x - p0.x, p1.y - p0.y); cx.beginPath(); cx.arc(p0.x, p0.y, r, 0, 7); cx.globalAlpha = FA(d, .1); cx.fill(); cx.globalAlpha = 1; cx.stroke(); }
  else if (ty === 'rotrect') { const bx = p1.x - p0.x, by = p1.y - p0.y, bl = Math.hypot(bx, by) || 1, nx = -by / bl, ny = bx / bl, dist = (p2.x - p0.x) * nx + (p2.y - p0.y) * ny; poly([p0, p1, { x: p1.x + nx * dist, y: p1.y + ny * dist }, { x: p0.x + nx * dist, y: p0.y + ny * dist }, p0], FA(d, .12)); }
  else if (ty === 'note' || ty === 'callout') { const t = d.text || ''; cx.save(); cx.font = '13px system-ui'; const bp = ty === 'callout' ? p1 : p0, w = cx.measureText(t).width + 14; if (ty === 'callout') line(p0, p1); cx.globalAlpha = .92; cx.fillStyle = '#161b22'; cx.fillRect(bp.x, bp.y - 16, w, 26); cx.globalAlpha = 1; cx.strokeRect(bp.x, bp.y - 16, w, 26); cx.fillStyle = color; cx.fillText(t, bp.x + 7, bp.y + 2); cx.restore(); }
  else if (ty === 'icon') { cx.save(); cx.font = '24px system-ui'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(d.icon || '★', p0.x, p0.y); cx.restore(); }
  else if (ty === 'ellipse') { const cxx = (p0.x + p1.x) / 2, cyy = (p0.y + p1.y) / 2, rx = Math.abs(p1.x - p0.x) / 2, ry = Math.abs(p1.y - p0.y) / 2; cx.beginPath(); cx.ellipse(cxx, cyy, Math.max(1, rx), Math.max(1, ry), 0, 0, 7); cx.globalAlpha = FA(d, .12); cx.fill(); cx.globalAlpha = 1; cx.stroke(); }
  else if (ty === 'triangle') { poly(P.length >= 3 ? [P[0], P[1], P[2], P[0]] : P, FA(d, .12)); }
  else if (ty === 'plabel') { const t = fmt(D[0].p); cx.font = 'bold 12px system-ui'; const w = cx.measureText(t).width + 10; cx.fillRect(p0.x, p0.y - 10, w, 20); cx.fillStyle = '#0e1116'; cx.fillText(t, p0.x + 5, p0.y + 4); cx.fillStyle = color; cx.beginPath(); cx.arc(p0.x, p0.y, 3, 0, 7); cx.fill(); }
  else if (ty === 'arrowup') { poly([{ x: p0.x, y: p0.y }, { x: p0.x - 9, y: p0.y + 16 }, { x: p0.x + 9, y: p0.y + 16 }, { x: p0.x, y: p0.y }], .9); }
  else if (ty === 'arrowdn') { poly([{ x: p0.x, y: p0.y }, { x: p0.x - 9, y: p0.y - 16 }, { x: p0.x + 9, y: p0.y - 16 }, { x: p0.x, y: p0.y }], .9); }
}
function findIdx(d) { const b = S.bars; let lo = 0, hi = b.length - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (b[m].time <= d) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
function toPx(pt) { const x = chart.timeScale().logicalToCoordinate(findIdx(pt.d)), y = main.priceToCoordinate(pt.p); return x == null || y == null ? null : { x, y }; }
function plotSize() { let w = wrap.clientWidth - chart.priceScale('right').width(); let h; try { h = chart.panes()[0].getHeight(); } catch { h = wrap.clientHeight - 26; } return { w, h }; }
function fromPx(x, y) {
  const lg = chart.timeScale().coordinateToLogical(x); if (lg == null) return null; const i = Math.max(0, Math.min(S.bars.length - 1, Math.round(lg))); let p = main.coordinateToPrice(y); if (p == null) return null;
  if (S.magnet) { const b = S.bars[i]; let best = null, bd = 12; for (const v of [b.open, b.high, b.low, b.close]) { const yy = main.priceToCoordinate(v); if (yy != null && Math.abs(yy - y) < bd) { bd = Math.abs(yy - y); best = v; } } if (best != null) p = best; }
  return { d: S.bars[i].time, p };
}
function fitCanvas() { const dpr = window.devicePixelRatio || 1, { w, h } = plotSize(); const W = Math.max(10, Math.round(w)), H = Math.max(10, Math.round(h)); if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; } cx.setTransform(dpr, 0, 0, dpr, 0, 0); return { W, H }; }

function vpCompute(d, rows) {
  const a = findIdx(d.pts[0].d), b = findIdx(d.pts[1].d), i1 = Math.min(a, b), i2 = Math.max(a, b), bars = S.bars.slice(i1, i2 + 1);
  if (!bars.length) return null; let hi = -Infinity, lo = Infinity; bars.forEach(x => { hi = Math.max(hi, x.high); lo = Math.min(lo, x.low); });
  if (!(hi > lo)) hi = lo + 0.01; const step = (hi - lo) / rows, up = new Array(rows).fill(0), dn = new Array(rows).fill(0);
  bars.forEach(x => { const v = x.volume || 0, bi = Math.max(0, Math.min(rows - 1, Math.floor((x.low - lo) / step))), bj = Math.max(0, Math.min(rows - 1, Math.floor((x.high - lo) / step))), n = bj - bi + 1, arr = x.close >= x.open ? up : dn; for (let r = bi; r <= bj; r++) arr[r] += v / n; });
  const tot = up.map((u, i) => u + dn[i]); let poc = 0; tot.forEach((v, i) => { if (v > tot[poc]) poc = v === tot[poc] ? poc : i; });
  const sum = tot.reduce((m, v) => m + v, 0); let acc = tot[poc], l = poc, h = poc; while (acc < sum * 0.7 && (l > 0 || h < rows - 1)) { const nl = l > 0 ? tot[l - 1] : -1, nh = h < rows - 1 ? tot[h + 1] : -1; if (nh >= nl) { h++; acc += tot[h]; } else { l--; acc += tot[l]; } }
  return { lo, hi, step, up, dn, tot, poc, va: [l, h], i1, i2, sum };
}
function drawVP(d, pts, W, H, isSel) {
  const rows = d.rows || 24, r = vpCompute(d, rows); if (!r || !r.sum) { cx.fillText(L2('لا يوجد حجم في النطاق', 'No volume in range'), pts[0].x, pts[0].y); return; }
  const xa = Math.min(pts[0].x, pts[1].x), xb = Math.max(pts[0].x, pts[1].x), maxW = Math.max(40, (xb - xa) * (d.frac || 0.6)), mx = Math.max(...r.tot);
  const y = (p) => main.priceToCoordinate(p); const yt = y(r.hi), yb = y(r.lo); if (yt == null || yb == null) return;
  cx.setLineDash([]); cx.globalAlpha = 1; cx.strokeStyle = 'rgba(133,147,163,.5)'; cx.lineWidth = 1; cx.strokeRect(xa, Math.min(yt, yb), xb - xa, Math.abs(yb - yt));
  for (let i = 0; i < rows; i++) {
    const y1 = y(r.lo + (i + 1) * r.step), y2 = y(r.lo + i * r.step); if (y1 == null || y2 == null) continue; const inVA = i >= r.va[0] && i <= r.va[1], w = r.tot[i] / mx * maxW, wu = r.up[i] / mx * maxW, top = Math.min(y1, y2), hh = Math.max(1, Math.abs(y2 - y1) - 1);
    cx.globalAlpha = inVA ? .75 : .35; cx.fillStyle = '#2f81f7'; cx.fillRect(xa, top, wu, hh); cx.fillStyle = '#f5c542'; cx.fillRect(xa + wu, top, w - wu, hh);
  }
  cx.globalAlpha = 1;
  const pocP = r.lo + (r.poc + 0.5) * r.step, yp = y(pocP); cx.strokeStyle = '#ef5350'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(xa, yp); cx.lineTo(xb, yp); cx.stroke();
  cx.setLineDash([4, 4]); cx.lineWidth = 1; cx.strokeStyle = '#8593a3'; [r.lo + (r.va[1] + 1) * r.step, r.lo + r.va[0] * r.step].forEach(p => { const yy = y(p); cx.beginPath(); cx.moveTo(xa, yy); cx.lineTo(xb, yy); cx.stroke(); }); cx.setLineDash([]);
  cx.font = 'bold 12px system-ui'; cx.fillStyle = '#ef5350'; cx.fillText('POC ' + fmt(pocP), xb - 78, yp - 4);
  cx.font = '11px system-ui'; cx.fillStyle = '#8593a3'; cx.fillText('VAH ' + fmt(r.lo + (r.va[1] + 1) * r.step), xb - 78, y(r.lo + (r.va[1] + 1) * r.step) - 3); cx.fillText('VAL ' + fmt(r.lo + r.va[0] * r.step), xb - 78, y(r.lo + r.va[0] * r.step) + 12);
}
function drawAutoVP(W, H) {
  if (!S.bars.length) return; const n = S.bars.length;
  S.inds.forEach((ind) => {
    if (ind.id !== 'vpvr' || (ind.o && ind.o.hidden)) return;
    const pr = ind.p.length ? ind.p : IND.vpvr.params; let i1, i2;
    if (pr[0] > 0) { i2 = n - 1; i1 = Math.max(0, n - Math.round(pr[0])); }
    else { const r = chart.timeScale().getVisibleLogicalRange(); if (!r) return; i1 = Math.max(0, Math.ceil(r.from)); i2 = Math.min(n - 1, Math.floor(r.to)); }
    if (i2 <= i1) return;
    const ts = chart.timeScale(), x1 = ts.logicalToCoordinate(i1), x2 = ts.logicalToCoordinate(i2); if (x1 == null || x2 == null) return;
    const d = { type: 'vp', rows: Math.max(4, Math.min(100, Math.round(pr[1] || 24))), frac: 0.35, pts: [{ d: S.bars[i1].time }, { d: S.bars[i2].time }] };
    drawVP(d, [{ x: x1, y: 0 }, { x: x2, y: 0 }], W, H, false);
  });
}
function vpSummary(d) { const r = vpCompute(d, d.rows || 24); return r && r.sum ? 'POC ' + fmt(r.lo + (r.poc + 0.5) * r.step) : ''; }

/* ---------------- stage 4: more tools ---------------- */
const IMGC = {};
const REG = { gartley: ['Gartley', [[.618, .618], [.382, .886], [1.13, 1.618], [.786, .786]]], bat: ['Bat', [[.382, .5], [.382, .886], [1.618, 2.618], [.886, .886]]], butterfly: ['Butterfly', [[.786, .786], [.382, .886], [1.618, 2.24], [1.27, 1.618]]], crab: ['Crab', [[.382, .618], [.382, .886], [2.24, 3.618], [1.618, 1.618]]], shark: ['Shark', [[1.13, 1.618], [1.618, 2.24]]] };
function drawS4(d, P, W, H, line, ext) {
  const ty = d.type, D = d.pts, p0 = P[0], p1 = P[1], p2 = P[2], color = d.color || '#f5c542';
  const tag = (txt, x, y, col) => { cx.save(); cx.font = '11px system-ui'; const w = cx.measureText(txt).width + 8; cx.globalAlpha = .85; cx.fillStyle = '#0e1116'; cx.fillRect(x, y - 13, w, 17); cx.globalAlpha = 1; cx.fillStyle = col || color; cx.fillText(txt, x + 4, y); cx.restore(); };
  const poly = (arr, fillA) => { cx.beginPath(); arr.forEach((q, i) => i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y)); if (fillA) { cx.closePath(); cx.globalAlpha = fillA; cx.fill(); cx.globalAlpha = 1; } cx.stroke(); };
  const fork = (o, a, b) => { const M = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v = { x: M.x - o.x, y: M.y - o.y }; line(o, ext(o, M)); line(a, ext(a, { x: a.x + v.x, y: a.y + v.y })); line(b, ext(b, { x: b.x + v.x, y: b.y + v.y })); cx.setLineDash([4, 4]); line(a, b); cx.setLineDash([]); };
  if (ty === 'schiff' || ty === 'modschiff') { const o = ty === 'schiff' ? { x: p0.x, y: (p0.y + p1.y) / 2 } : { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }; cx.globalAlpha = .5; cx.setLineDash([3, 4]); line(p0, p1); line(p0, p2); cx.setLineDash([]); cx.globalAlpha = 1; fork(o, p1, p2); }
  else if (ty === 'fibchannel') { const s = (p1.y - p0.y) / ((p1.x - p0.x) || 1), v = p2.y - (p0.y + s * (p2.x - p0.x)); [0, .236, .382, .5, .618, .786, 1, 1.618, 2.618].forEach(l => { const a = { x: p0.x, y: p0.y + v * l }, b = { x: p1.x, y: p1.y + v * l }; cx.globalAlpha = l === 0 || l === 1 ? 1 : .7; line(ext(b, a), ext(a, b)); cx.globalAlpha = 1; cx.fillText(String(l), Math.max(p1.x, p0.x) + 6, Math.max(p1.y, p0.y) + v * l - (s * 0) + 0 * 1); }); }
  else if (ty === 'fibwedge') { const r = Math.hypot(p1.x - p0.x, p1.y - p0.y), a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x), a2 = Math.atan2(p2.y - p0.y, p2.x - p0.x); let df = a2 - a1; while (df > Math.PI) df -= 2 * Math.PI; while (df <= -Math.PI) df += 2 * Math.PI; line(p0, ext(p0, p1)); line(p0, ext(p0, p2)); [.236, .382, .5, .618, .786, 1, 1.618].forEach(l => { cx.beginPath(); cx.arc(p0.x, p0.y, r * l, a1, a1 + df, df < 0); cx.stroke(); cx.fillText(String(l), p0.x + r * l * Math.cos(a1 + df) + 3, p0.y + r * l * Math.sin(a1 + df)); }); }
  else if (ty === 'fibspiral') { const R = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x), g = 1.618034; cx.beginPath(); for (let t = -6 * Math.PI; t <= 0.0001; t += .05) { const r = R * Math.pow(g, 2 * t / Math.PI), a = a1 + t; const x = p0.x + r * Math.cos(a), y = p0.y + r * Math.sin(a); t === -6 * Math.PI ? cx.moveTo(x, y) : cx.lineTo(x, y); } cx.stroke(); cx.setLineDash([3, 4]); line(p0, p1); cx.setLineDash([]); }
  else if (ty === 'gannsquare') { const sz = Math.abs(p1.x - p0.x), sy = p1.y >= p0.y ? 1 : -1, sx = p1.x >= p0.x ? 1 : -1, x0 = p0.x, y0 = p0.y; cx.globalAlpha = FA(d, .06); cx.fillRect(Math.min(x0, x0 + sx * sz), Math.min(y0, y0 + sy * sz), sz, sz); cx.globalAlpha = 1; cx.strokeRect(Math.min(x0, x0 + sx * sz), Math.min(y0, y0 + sy * sz), sz, sz); cx.globalAlpha = .6; for (let i = 1; i < 8; i++) { line({ x: x0 + sx * sz * i / 8, y: y0 }, { x: x0 + sx * sz * i / 8, y: y0 + sy * sz }); line({ x: x0, y: y0 + sy * sz * i / 8 }, { x: x0 + sx * sz, y: y0 + sy * sz * i / 8 }); } cx.globalAlpha = 1; line({ x: x0, y: y0 }, { x: x0 + sx * sz, y: y0 + sy * sz }); line({ x: x0 + sx * sz, y: y0 }, { x: x0, y: y0 + sy * sz }); cx.fillText('1x1', x0 + sx * sz / 2, y0 + sy * sz / 2); }
  else if (ty === 'arc') { const ax = p0.x, ay = p0.y, bx = p1.x, by = p1.y, qx = p2.x, qy = p2.y; const Dn = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by)); if (Math.abs(Dn) < 1e-6) { line(p0, p1); return true; } const ux = ((ax * ax + ay * ay) * (by - qy) + (bx * bx + by * by) * (qy - ay) + (qx * qx + qy * qy) * (ay - by)) / Dn, uy = ((ax * ax + ay * ay) * (qx - bx) + (bx * bx + by * by) * (ax - qx) + (qx * qx + qy * qy) * (bx - ax)) / Dn, r = Math.hypot(ax - ux, ay - uy), TP = 2 * Math.PI, ang = (x, y) => Math.atan2(y - uy, x - ux), md = (v) => ((v % TP) + TP) % TP, a0 = ang(ax, ay), a1 = ang(bx, by), a2 = ang(qx, qy), ccw = md(a2 - a0) < md(a1 - a0); cx.beginPath(); cx.arc(ux, uy, r, a0, a1, !ccw); cx.globalAlpha = FA(d, .08); cx.fill(); cx.globalAlpha = 1; cx.beginPath(); cx.arc(ux, uy, r, a0, a1, !ccw); cx.stroke(); }
  else if (ty === 'curve') { const c = { x: 2 * p2.x - (p0.x + p1.x) / 2, y: 2 * p2.y - (p0.y + p1.y) / 2 }; cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.quadraticCurveTo(c.x, c.y, p1.x, p1.y); cx.stroke(); }
  else if (ty === 'sine') { const dx = (p1.x - p0.x) || 1, A = (p0.y - p1.y) / 2, M = (p0.y + p1.y) / 2; cx.beginPath(); for (let x = 0; x <= W; x += 3) { const y = M + A * Math.cos(Math.PI * (x - p0.x) / dx); x ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke(); }
  else if (REG[ty]) {
    if (P.length < 5 && ty !== 'shark') return true;
    const [nm, rules] = REG[ty], pr = D.map(z => z.p), ab = (i, j) => Math.abs(pr[j] - pr[i]);
    const vals = ty === 'shark' ? [ab(1, 2) / (ab(0, 1) || 1), ab(2, 3) / (ab(1, 2) || 1)] : [ab(1, 2) / (ab(0, 1) || 1), ab(2, 3) / (ab(1, 2) || 1), ab(3, 4) / (ab(2, 3) || 1), ab(1, 4) / (ab(0, 1) || 1)];
    const names = ty === 'shark' ? ['AB/XA', 'BC/AB'] : ['AB/XA', 'BC/AB', 'CD/BC', 'AD/XA'];
    const ok = vals.map((v, i) => v >= rules[i][0] - .03 && v <= rules[i][1] + .03), lab = ty === 'shark' ? ['O', 'X', 'A', 'B', 'C'] : ['X', 'A', 'B', 'C', 'D'];
    cx.globalAlpha = FA(d, .1); poly([P[0], P[1], P[2]], 0.1); poly([P[2], P[3], P[4]], 0.1); cx.globalAlpha = 1; poly(P, 0); cx.setLineDash([4, 4]); if (ty !== 'shark') { line(P[0], P[2]); line(P[1], P[3]); line(P[2], P[4]); line(P[0], P[4]); } cx.setLineDash([]);
    P.forEach((q, i) => cx.fillText(lab[i], q.x + 4, q.y - 6));
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), segs = ty === 'shark' ? [[1, 2], [2, 3]] : [[0, 1], [1, 2], [2, 3], [1, 4]];
    // place ratio labels on the leg each ratio measures
    const where = ty === 'shark' ? [[1, 3], [2, 4]] : [[0, 2], [1, 3], [2, 4], [0, 4]];
    vals.forEach((v, i) => { const m = mid(P[where[i][0]], P[where[i][1]]); tag(names[i] + ' ' + v.toFixed(3) + (ok[i] ? ' ✓' : ' ✗'), m.x - 30, m.y + (i % 2 ? 14 : -4), ok[i] ? '#26a69a' : '#ef5350'); });
    tag(nm + (ok.every(Boolean) ? ' ✓ valid' : ' ✗ ratios off'), P[0].x, P[0].y - 22, ok.every(Boolean) ? '#26a69a' : '#ef5350');
  }
  else if (ty === 'flagmark') { cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p0.x, p0.y - 34); cx.stroke(); poly([{ x: p0.x, y: p0.y - 34 }, { x: p0.x + 22, y: p0.y - 28 }, { x: p0.x, y: p0.y - 20 }], 1); cx.beginPath(); cx.arc(p0.x, p0.y, 3, 0, 7); cx.fill(); }
  else if (ty === 'signpost') { cx.setLineDash([5, 4]); line({ x: p0.x, y: 0 }, { x: p0.x, y: H }); cx.setLineDash([]); const t = d.text || 'Signpost', w = cx.measureText(t).width + 14; cx.fillStyle = color; cx.fillRect(p0.x - w / 2, H - 30, w, 20); cx.fillStyle = '#0e1116'; cx.font = 'bold 12px system-ui'; cx.fillText(t, p0.x - w / 2 + 7, H - 16); }
  else if (ty === 'barspattern') { const i0 = findIdx(D[0].d), i1 = findIdx(D[1].d), ia = findIdx(D[2].d), a = Math.min(i0, i1), b = Math.max(i0, i1), base = S.bars[a].close, off = D[2].p - base; cx.beginPath(); let first = true; for (let i = a; i <= b; i++) { const x = chart.timeScale().logicalToCoordinate(ia + (i - a)), y = main.priceToCoordinate(S.bars[i].close + off); if (x == null || y == null) continue; first ? cx.moveTo(x, y) : cx.lineTo(x, y); first = false; } cx.stroke(); cx.setLineDash([3, 4]); cx.globalAlpha = .5; line(p0, p1); cx.globalAlpha = 1; cx.setLineDash([]); }
  else if (ty === 'insidepf') { const M = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }, v = { x: M.x - p0.x, y: M.y - p0.y }; const A = { x: (p1.x + M.x) / 2, y: (p1.y + M.y) / 2 }, B = { x: (p2.x + M.x) / 2, y: (p2.y + M.y) / 2 }; line(p0, ext(p0, M)); [p1, p2].forEach(q => line(q, ext(q, { x: q.x + v.x, y: q.y + v.y }))); cx.globalAlpha = .7; [A, B].forEach(q => line(q, ext(q, { x: q.x + v.x, y: q.y + v.y }))); cx.globalAlpha = 1; cx.setLineDash([4, 4]); line(p1, p2); cx.setLineDash([]); }
  else if (ty === 'fibarcs') { const r = Math.hypot(p1.x - p0.x, p1.y - p0.y), a = Math.atan2(p0.y - p1.y, p0.x - p1.x); cx.setLineDash([3, 4]); line(p0, p1); cx.setLineDash([]); [.382, .5, .618, .786, 1].forEach(l => { cx.beginPath(); cx.arc(p1.x, p1.y, r * l, a - Math.PI / 2, a + Math.PI / 2); cx.stroke(); cx.fillText(String(l), p1.x + r * l * Math.cos(a) - 14, p1.y + r * l * Math.sin(a) - 4); }); }
  else if (ty === 'gannfan') { const dx = p1.x - p0.x, dy = p1.y - p0.y; [[1, 8, '1x8'], [1, 4, '1x4'], [1, 3, '1x3'], [1, 2, '1x2'], [1, 1, '1x1'], [2, 1, '2x1'], [3, 1, '3x1'], [4, 1, '4x1'], [8, 1, '8x1']].forEach(([a, b, nm]) => { const k = b / a; const e = ext(p0, { x: p0.x + dx, y: p0.y + dy * k }); cx.globalAlpha = nm === '1x1' ? 1 : .65; line(p0, e); cx.globalAlpha = 1; cx.fillText(nm, p0.x + dx * 1.15, p0.y + dy * k * 1.15 - 2); }); }
  else if (ty === 'image') { const im = IMGC[d.img] || (IMGC[d.img] = (() => { const i = new Image(); i.onload = () => redrawSoon(); i.src = d.img; return i; })()); if (im.complete && im.naturalWidth) { const w = Math.min(96, im.naturalWidth), h = w * im.naturalHeight / im.naturalWidth; cx.drawImage(im, p0.x - w / 2, p0.y - h / 2, w, h); } else cx.strokeRect(p0.x - 20, p0.y - 20, 40, 40); }
  else return false;
  return true;
}

function ratioTags(d, P) {
  const pr = d.pts.map(z => z.p), L = (i, j) => Math.abs(pr[j] - pr[i]) || 1e-9;
  const items = []; const rg = (nm, v, lo, hi, at) => items.push([nm + ' ' + v.toFixed(3), v >= lo - .03 && v <= hi + .03, at, 1]);
  const ck = (nm, ok, at) => items.push([nm, ok, at, 1]), inf = (nm, v, at) => items.push([nm + ' ' + v.toFixed(3), true, at, 0]);
  if (d.type === 'cypher' && P.length >= 5) { rg('AB/XA', L(1, 2) / L(0, 1), .382, .618, 2); rg('XC ext', L(0, 3) / L(0, 1), 1.272, 1.414, 3); rg('CD/XC', L(3, 4) / L(0, 3), .786, .786, 4); }
  else if (d.type === 'drives' && P.length >= 6) { rg('corr1', L(1, 2) / L(0, 1), .618, .786, 2); rg('drive2', L(2, 3) / L(1, 2), 1.272, 1.618, 3); rg('corr2', L(3, 4) / L(2, 3), .618, .786, 4); rg('drive3', L(4, 5) / L(3, 4), 1.272, 1.618, 5); }
  else if (d.type === 'elliott5' && P.length >= 6) {
    const s = pr[1] > pr[0] ? 1 : -1, w1 = L(0, 1), w3 = L(2, 3), w5 = L(4, 5);
    ck('W2 holds above W0', s * (pr[2] - pr[0]) > 0, 2); ck('W3 not shortest', !(w3 < w1 && w3 < w5), 3); ck('W4 no overlap W1', s * (pr[4] - pr[1]) > 0, 4);
    inf('W2/W1', L(1, 2) / w1, 2); inf('W3/W1', w3 / w1, 3); inf('W4/W3', L(3, 4) / w3, 4); inf('W5/W1', w5 / w1, 5);
  }
  else if (d.type === 'elliott3' && P.length >= 4) { rg('B/A', L(1, 2) / L(0, 1), .382, .886, 2); rg('C/A', L(2, 3) / L(0, 1), .618, 1.618, 3); }
  if (!items.length) return; cx.save(); cx.font = '11px system-ui'; cx.setLineDash([]);
  const cnt = {}; items.forEach(([t, ok, at, chk]) => { const n = cnt[at] = (cnt[at] || 0) + 1, q = P[at], txt = t + (chk ? (ok ? ' ✓' : ' ✗') : ''), w = cx.measureText(txt).width + 8, y = q.y + 14 * n + 4; cx.globalAlpha = .85; cx.fillStyle = '#0e1116'; cx.fillRect(q.x + 6, y - 12, w, 15); cx.globalAlpha = 1; cx.fillStyle = !chk ? '#9aa4b2' : ok ? '#26a69a' : '#ef5350'; cx.fillText(txt, q.x + 10, y); });
  cx.restore();
}
function drawOne(d, W, H, isSel) {
  const pts = d.pts.map(toPx); if (pts.some(p => !p)) return; const color = d.color || '#f5c542'; cx.strokeStyle = color; cx.fillStyle = color; cx.lineWidth = (d.w || 1.5) + (isSel ? 1 : 0); cx.font = '12px system-ui'; cx.setLineDash(d.ls === 'dash' ? [8, 5] : d.ls === 'dot' ? [2, 4] : []);
  const ext = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y; if (!dx && !dy) return b; const t = Math.max(W, H) * 20 / Math.hypot(dx, dy); return { x: a.x + dx * t, y: a.y + dy * t }; };
  const line = (a, b) => { cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); };
  if (d.type === 'trend') line(pts[0], pts[1]);
  else if (d.type === 'ray') line(pts[0], ext(pts[0], pts[1]));
  else if (d.type === 'hline') { line({ x: 0, y: pts[0].y }, { x: W, y: pts[0].y }); cx.fillText(fmt(d.pts[0].p), 6, pts[0].y - 4); }
  else if (d.type === 'vline') line({ x: pts[0].x, y: 0 }, { x: pts[0].x, y: H });
  else if (d.type === 'rect') { const x = Math.min(pts[0].x, pts[1].x), y = Math.min(pts[0].y, pts[1].y), w = Math.abs(pts[0].x - pts[1].x), h = Math.abs(pts[0].y - pts[1].y); cx.globalAlpha = FA(d, .12); cx.fillRect(x, y, w, h); cx.globalAlpha = 1; cx.strokeRect(x, y, w, h); }
  else if (d.type === 'fib') { const [a, b] = d.pts, x1 = pts[0].x, x2 = pts[1].x; [0, .236, .382, .5, .618, .786, 1].forEach(l => { const p = b.p + (a.p - b.p) * l, y = main.priceToCoordinate(p); if (y == null) return; cx.globalAlpha = l === 0 || l === 1 ? 1 : .75; cx.beginPath(); cx.moveTo(Math.min(x1, x2), y); cx.lineTo(Math.max(x1, x2, Math.min(x1, x2) + 40), y); cx.stroke(); cx.globalAlpha = 1; cx.fillText(l + '  (' + fmt(p) + ')', Math.min(x1, x2) + 4, y - 3); }); cx.setLineDash([4, 4]); line(pts[0], pts[1]); cx.setLineDash([]); }
  else if (d.type === 'text') { cx.font = 'bold 13px system-ui'; cx.fillText(d.text || '', pts[0].x, pts[0].y); }
  else if (d.type === 'measure') { cx.setLineDash([5, 4]); line(pts[0], pts[1]); cx.setLineDash([]); const [a, b] = d.pts, nb = findIdx(b.d) - findIdx(a.d), ch = b.p / a.p - 1; const txt = `${pct(ch)}  (${fmt(b.p - a.p)})  ${nb} bars`; cx.fillStyle = '#0e1116'; const tw = cx.measureText(txt).width + 10; cx.fillRect(pts[1].x + 6, pts[1].y - 18, tw, 20); cx.fillStyle = color; cx.fillText(txt, pts[1].x + 11, pts[1].y - 4); }
  else if (d.type === 'vp') { drawVP(d, pts, W, H, isSel); }
  else if (!drawS4(d, pts, W, H, line, ext)) { drawMore(d, pts, W, H, line, ext); if (pts.length >= 4 && ['cypher', 'drives', 'elliott5', 'elliott3'].includes(d.type)) ratioTags(d, pts); }
  if (isSel) (pts.length > 14 ? [pts[0], pts.at(-1)] : pts).forEach(p => { cx.setLineDash([]); cx.beginPath(); cx.arc(p.x, p.y, HT > 6 ? 7 : 5, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = color; cx.stroke(); });
}
function redraw() {
  if (!main) return; const { W, H } = fitCanvas(); cx.clearRect(0, 0, W, H);
  loadDrawings().forEach(d => drawOne(d, W, H, d === selected));
  drawAutoVP(W, H);
  if (pending && hover) { const pp = pending.pts.concat([hover]); while (pp.length < NEED[pending.type]) pp.push(hover); drawOne({ type: pending.type, color: S.color, pts: pp }, W, H, false); }
}
const redrawSoon = () => { lastSig = ''; };
function loop() { try { if (selected !== lastSelShown) { lastSelShown = selected; showDtool(); } placeLegends(); if (main && S.bars.length) { const r = chart.timeScale().getVisibleLogicalRange(), sig = [r && r.from.toFixed(2), r && r.to.toFixed(2), main.priceToCoordinate(1), main.priceToCoordinate(1000), wrap.clientWidth, wrap.clientHeight, S.sym, S.tf, drawings[S.sym]?.length, selected && 1, hover && hover.d + hover.p, S.type, chart.priceScale('right').width(), S.inds.map(x => x.id + (x.p || []) + ((x.o && x.o.hidden) ? 'h' : '')).join()].join('|'); if (sig !== lastSig) { lastSig = sig; redraw(); } } } catch (e) { } requestAnimationFrame(loop); }
cv.addEventListener('pointermove', (e) => { if (!pending) return; const r = cv.getBoundingClientRect(); hover = fromPx(e.clientX - r.left, e.clientY - r.top); });
const placeClick = (e) => {
  const r = cv.getBoundingClientRect(), pt = fromPx(e.clientX - r.left, e.clientY - r.top); if (!pt) return;
  if (S.tool === 'cursor') return;
  if (S.tool === 'brush') return;
  if (S.tool === 'polyline') { const R = cv.getBoundingClientRect(), q = { x: e.clientX - R.left, y: e.clientY - R.top }; if (!pending) pending = { type: 'polyline', pts: [pt] }; else { const lp = toPx(pending.pts.at(-1)); if (lp && Math.hypot(lp.x - q.x, lp.y - q.y) < 14) { if (pending.pts.length >= 2) finishPoly(); return; } pending.pts.push(pt); } return; }
  if (S.tool === 'eraser') { const l = loadDrawings(), q = { x: e.clientX - r.left, y: e.clientY - r.top }; for (let i = l.length - 1; i >= 0; i--) if (hit(l[i], q)) { l.splice(i, 1); selected = null; saveDrawings(); renderDrawList(); redrawSoon(); break; } return; }
  if (!pending) pending = { type: S.tool, pts: [pt] }; else pending.pts.push(pt);
  if (pending.pts.length >= NEED[pending.type]) { const d = { type: pending.type, pts: pending.pts, color: S.color }; if (/^ic\d+$/.test(d.type)) { d.icon = ICONS[+d.type.slice(2)]; d.type = 'icon'; } if (d.type === 'image') { pending = null; hover = null; pickImage(d); setTool('cursor'); return; } if (d.type === 'note' || d.type === 'callout' || d.type === 'signpost') { const tx = prompt(L2('النص', 'Text'), ''); if (tx == null) { pending = null; hover = null; redrawSoon(); return; } d.text = tx; } pending = null; hover = null; if (d.type === 'text') { askText(e.clientX - r.left, e.clientY - r.top, (t) => { if (t) { d.text = t; loadDrawings().push(d); saveDrawings(); renderDrawList(); } redrawSoon(); }); } else { loadDrawings().push(d); saveDrawings(); renderDrawList(); } setTool('cursor'); }
};
let pdn = null, lastUp = 0;
cv.addEventListener('click', (e) => { if (Date.now() - lastUp < 600) return; placeClick(e); });
cv.addEventListener('pointerdown', (e) => { pdn = { x: e.clientX, y: e.clientY, t: Date.now() }; });
cv.addEventListener('pointerup', (e) => { const g = pdn; pdn = null; if (!g || S.tool === 'cursor' || S.tool === 'brush' || dragFlag) return; if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 12 && Date.now() - g.t < 700) { lastUp = Date.now(); placeClick(e); } });
function askText(x, y, cb) { const box = $('#textPrompt'); box.hidden = false; box.style.left = x + 'px'; box.style.top = y + 'px'; box.innerHTML = ''; const i = el('input', { placeholder: T().enterText }); i.onkeydown = (e) => { if (e.key === 'Enter') { box.hidden = true; cb(i.value); } else if (e.key === 'Escape') { box.hidden = true; cb(''); } }; box.append(i); i.focus(); }
function distSeg(p, a, b) { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy; let t = L ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)); }
function hit(d, p) {
  const q = d.pts.map(toPx); if (q.some(x => !x)) return false;
  if (d.type === 'hray') return Math.abs(p.y - q[0].y) < HT && p.x >= q[0].x - 5; if (d.type === 'cross') return Math.abs(p.y - q[0].y) < HT || Math.abs(p.x - q[0].x) < HT;
  if (d.type === 'avwap' || d.type === 'icon' || d.type === 'note') return Math.abs(p.x - q[0].x) < 30 && Math.abs(p.y - q[0].y) < 22;
  if (d.type === 'plabel' || d.type === 'arrowup' || d.type === 'arrowdn') return Math.abs(p.x - q[0].x) < 30 && Math.abs(p.y - q[0].y) < 20;
  if (d.type === 'image') return Math.abs(p.x - q[0].x) < 50 && Math.abs(p.y - q[0].y) < 50;
  if (d.type === 'flagmark') return Math.abs(p.x - q[0].x) < 26 && p.y > q[0].y - 40 && p.y < q[0].y + 8;
  if (d.type === 'signpost') return Math.abs(p.x - q[0].x) < HT + 4;
  if (d.type === 'sine' && q.length > 1) { const dx = (q[1].x - q[0].x) || 1, A = (q[0].y - q[1].y) / 2, M = (q[0].y + q[1].y) / 2; return Math.abs(p.y - (M + A * Math.cos(Math.PI * (p.x - q[0].x) / dx))) < HT + 2; }
  if (q.length < 2 && !['hline', 'vline', 'text'].includes(d.type)) return false;
  if (d.type === 'trend' || d.type === 'measure' || d.type === 'trendangle') return distSeg(p, q[0], q[1]) < HT;
  if (d.type === 'ray') { const dx = q[1].x - q[0].x, dy = q[1].y - q[0].y, L = Math.hypot(dx, dy) || 1; return distSeg(p, q[0], { x: q[0].x + dx / L * 5000, y: q[0].y + dy / L * 5000 }) < HT; }
  if (d.type === 'hline') return Math.abs(p.y - q[0].y) < HT; if (d.type === 'vline') return Math.abs(p.x - q[0].x) < HT;
  if (d.type === 'text') return Math.abs(p.x - q[0].x) < HT0 && Math.abs(p.y - q[0].y) < 14;
  const x1 = Math.min(q[0].x, q[1].x), x2 = Math.max(q[0].x, q[1].x), y1 = Math.min(q[0].y, q[1].y), y2 = Math.max(q[0].y, q[1].y);
  if (d.type === 'rect') return (p.x >= x1 - 5 && p.x <= x2 + 5 && p.y >= y1 - 5 && p.y <= y2 + 5) && (Math.abs(p.x - x1) < HT || Math.abs(p.x - x2) < HT || Math.abs(p.y - y1) < HT || Math.abs(p.y - y2) < HT);
  if (d.type === 'fib') return p.x >= x1 - 5 && p.x <= x2 + 60 && p.y >= y1 - 5 && p.y <= y2 + 5;
  const bx1 = Math.min(...q.map(z => z.x)), bx2 = Math.max(...q.map(z => z.x)), by1 = Math.min(...q.map(z => z.y)), by2 = Math.max(...q.map(z => z.y));
  if (d.type === 'hray') return Math.abs(p.y - q[0].y) < HT && p.x >= q[0].x - 5; if (d.type === 'cross') return Math.abs(p.y - q[0].y) < HT || Math.abs(p.x - q[0].x) < HT;
  if (d.type === 'extended' || d.type === 'info' || d.type === 'arrow') return distSeg(p, q[0], q[1]) < HT || (d.type === 'extended' && distSeg(p, q[0], { x: q[0].x + (q[0].x - q[1].x) * 1000, y: q[0].y + (q[0].y - q[1].y) * 1000 }) < HT);
  if (['abcd', 'xabcd', 'hs', 'brush', 'polyline', 'cypher', 'drives', 'elliott5', 'elliott3'].includes(d.type)) { for (let i = 0; i < q.length - 1; i++) if (distSeg(p, q[i], q[i + 1]) < 7) return true; return false; }
  if (d.type === 'avwap' || d.type === 'icon' || d.type === 'note') return Math.abs(p.x - q[0].x) < 30 && Math.abs(p.y - q[0].y) < 22;
  if (d.type === 'plabel' || d.type === 'arrowup' || d.type === 'arrowdn') return Math.abs(p.x - q[0].x) < 30 && Math.abs(p.y - q[0].y) < 20;
  if (['fibtime', 'drange'].includes(d.type)) return Math.abs(p.x - q[0].x) < HT || Math.abs(p.x - q[1].x) < HT;
  return p.x >= bx1 - 6 && p.x <= bx2 + 90 && p.y >= by1 - 6 && p.y <= by2 + 6;
}
chart.subscribeClick((param) => { if (S.tool !== 'cursor' || !param.point) return; selected = null; const l = loadDrawings(); for (let i = l.length - 1; i >= 0; i--) if (hit(l[i], param.point)) { selected = l[i]; break; } redrawSoon(); renderDrawList(); });
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if (e.key === 'Escape') { setTool('cursor'); selected = null; redrawSoon(); } if ((e.key === 'Delete' || e.key === 'Backspace') && selected) { const l = loadDrawings(); l.splice(l.indexOf(selected), 1); selected = null; saveDrawings(); renderDrawList(); redrawSoon(); } });
function renderDrawList() {
  const box = $('#drawList'); box.innerHTML = ''; const l = loadDrawings();
  l.forEach((d, i) => box.append(el('div', { class: 'dr', style: d === selected ? 'background:var(--bg3)' : '' }, el('span', { style: 'color:' + d.color }, '● ' + toolLabel(d.type) + ' · ' + d.pts[0].d + (d.text ? ' · ' + d.text : '') + (d.type === 'vp' ? ' · ' + vpSummary(d) : '')), el('button', { onclick: () => { selected = d; redrawSoon(); renderDrawList(); } }, '◎'), el('button', { onclick: () => { l.splice(i, 1); if (selected === d) selected = null; saveDrawings(); renderDrawList(); redrawSoon(); } }, '×'))));
}
$('#undoDraw').onclick = undoDraw;
$('#clearDraw').onclick = () => { drawings[S.sym] = []; saveDrawings(); selected = null; renderDrawList(); redrawSoon(); };

/* ---------------- user scripts ---------------- */
const AsyncFunction = Object.getPrototypeOf(async function () { }).constructor;
const API_DOC = `Your script is the body of an async function. Available:

  time, open, high, low, close, volume   arrays, one value per bar
  symbol, timeframe                       e.g. "COMI", "D"
  ta.sma/ema/wma/rma(arr, n)  ta.rsi(close, n)  ta.atr(h, l, c, n)
  ta.macd(close, f, s, sig) -> {macd, signal, hist}
  ta.bb(close, n, k) -> {mid, upper, lower}
  ta.stoch / cci / adx / obv / mfi / willr / roc / supertrend / donchian / vwap
  ta.highest(arr, n)  ta.lowest(arr, n)  ta.stdev(arr, n)  ta.sum(arr, n)
  ta.change(arr, n)  ta.returns(arr)  ta.ratio(a, b)  ta.correlation(a, b, n)
  ta.crossover(a, b) / ta.crossunder(a, b) -> boolean arrays

  plot(name, values, {color, width, pane, type})
      pane: "main" (price pane, default) or any other name => its own pane
      type: "line" (default) or "hist"; colors: [..] per-bar colors for hist
  hline(value, {color, pane})            horizontal level
  marker(barIndex, {text, shape, position, color})
      shape: arrowUp | arrowDown | circle | square
      position: aboveBar | belowBar
  await load("ETEL")   -> {time, open, high, low, close, volume} of another
                          stock aligned to this chart's bars
  await ratio("ETEL")  -> close / other.close, array
  input(name, default) -> default (edit the number in the code)
  log(...)             prints to the output box

Values are arrays; use null where there is no value. Scripts run in your
own browser only. Do not paste code you do not understand.`;
const EXAMPLES = [
  { name: 'SMA 20/50 cross signals', code: `// Buy/sell arrows when SMA(20) crosses SMA(50)
const fast = ta.sma(close, input('fast', 20));
const slow = ta.sma(close, input('slow', 50));
plot('Fast', fast, { color: '#f5c542' });
plot('Slow', slow, { color: '#2f81f7' });
const up = ta.crossover(fast, slow), dn = ta.crossunder(fast, slow);
let n = 0;
for (let i = 0; i < close.length; i++) {
  if (up[i]) { marker(i, { text: 'Buy', shape: 'arrowUp', position: 'belowBar', color: '#26a69a' }); n++; }
  if (dn[i]) { marker(i, { text: 'Sell', shape: 'arrowDown', position: 'aboveBar', color: '#ef5350' }); n++; }
}
log(n + ' signals');` },
  { name: 'Price ratio vs another stock', code: `// Ratio of this stock to another one, in its own pane
const other = input('other', 'COMI');
const r = await ratio(other);
plot(symbol + ' / ' + other, r, { color: '#f778ba', pane: 'ratio' });
plot('avg 50', ta.sma(r, 50), { color: '#8593a3', pane: 'ratio' });` },
  { name: 'Close / SMA200 ratio', code: `// How stretched is price versus its 200-bar average? 1.0 = equal
const r = ta.ratio(close, ta.sma(close, 200));
plot('Close/SMA200', r, { color: '#a371f7', pane: 'stretch' });
hline(1, { pane: 'stretch' });
hline(1.2, { pane: 'stretch', color: '#ef5350' });
hline(0.8, { pane: 'stretch', color: '#26a69a' });` },
  { name: '20-bar breakout markers', code: `// Mark closes above the previous 20-bar high
const hh = ta.highest(high, 20);
let n = 0;
for (let i = 21; i < close.length; i++) {
  if (hh[i - 1] != null && close[i] > hh[i - 1]) { marker(i, { shape: 'circle', position: 'belowBar', color: '#f5c542' }); n++; }
}
plot('20-bar high', hh.map((v, i) => i ? hh[i - 1] : null), { color: '#3fb950' });
log(n + ' breakouts');` },
  { name: 'Percent change histogram', code: `// Bar-to-bar % change as colored histogram
const ch = ta.returns(close).map(v => v == null ? null : v * 100);
plot('% change', ch, { type: 'hist', pane: 'chg', colors: ch.map(v => v >= 0 ? '#26a69a' : '#ef5350') });` },
  { name: 'RSI with overbought/oversold', code: `const r = ta.rsi(close, input('len', 14));
plot('RSI', r, { color: '#a371f7', pane: 'rsi' });
hline(70, { pane: 'rsi', color: '#ef5350' }); hline(30, { pane: 'rsi', color: '#26a69a' });
for (let i = 1; i < r.length; i++) {
  if (r[i - 1] != null && r[i - 1] < 30 && r[i] >= 30) marker(i, { text: 'RSI>30', shape: 'arrowUp', position: 'belowBar', color: '#26a69a' });
}` },
  { name: 'Correlation with another stock', code: `const other = await load(input('other', 'COMI'));
const c = ta.correlation(ta.returns(close), ta.returns(other.close), 60);
plot('Corr 60', c, { color: '#56d4dd', pane: 'corr' });
hline(0, { pane: 'corr' });` }
];
const out = $('#out');
const logOut = (msg, err) => { out.append(el('div', { class: err ? 'err' : '' }, msg)); out.scrollTop = out.scrollHeight; };
function clearScript() { scriptSeries.forEach(s => { try { chart.removeSeries(s); } catch { } }); scriptSeries = []; if (markersApi) markersApi.setMarkers([]); }
async function runScript(quiet) {
  clearScript(); out.innerHTML = '';
  const B = barsObj(); const panes = {}; let next = S.nextPane || 1; const markers = [];
  const paneOf = (n) => { if (!n || n === 'main') return 0; if (panes[n] == null) panes[n] = next++; return panes[n]; };
  const api = {
    plot: (name, values, o = {}) => { if (!Array.isArray(values)) throw new Error('plot: values must be an array'); const spec = { name, values, color: o.color || PAL[scriptSeries.length % PAL.length], width: o.width, type: o.type === 'hist' ? 'hist' : 'line', colors: o.colors, last: true }; const s = addSpec(spec, B, paneOf(o.pane), scriptSeries); if (spec.type === 'line') s.applyOptions({ title: name }); },
    hline: (v, o = {}) => { const idx = paneOf(o.pane); const s = chart.addSeries(LW.LineSeries, { color: 'rgba(0,0,0,0)', lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }, idx); s.setData([]); s.createPriceLine({ price: v, color: o.color || '#8593a3', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' }); scriptSeries.push(s); },
    marker: (i, o = {}) => { if (i < 0 || i >= B.time.length) return; markers.push({ time: B.time[i], position: o.position || 'aboveBar', shape: o.shape || 'circle', color: o.color || '#f5c542', text: o.text || '' }); },
    load: async (sym) => { const d = await loadDaily(String(sym)); return alignTo(S.bars, aggregate(d, S.tf)); },
    ratio: async (sym) => { const o = await api.load(sym); return TA.ratio(B.close, o.close); },
    input: (n, d) => d, log: (...a) => logOut(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' '))
  };
  try {
    const fn = new AsyncFunction('time', 'open', 'high', 'low', 'close', 'volume', 'symbol', 'timeframe', 'ta', 'plot', 'hline', 'marker', 'load', 'ratio', 'input', 'log', $('#code').value);
    await fn(B.time, B.open, B.high, B.low, B.close, B.volume, S.sym, S.tf, TA, api.plot, api.hline, api.marker, api.load, api.ratio, api.input, api.log);
    markers.sort((a, b) => a.time < b.time ? -1 : 1); markersApi.setMarkers(markers);
    try { chart.panes().forEach((p, i) => p.setStretchFactor(i === 0 ? 4 : 1)); } catch { }
    logOut('OK · ' + scriptSeries.length + ' series, ' + markers.length + ' markers');
  } catch (e) { clearScript(); logOut('Error: ' + e.message, true); }
}
$('#runBtn').onclick = () => { S.scriptOn = true; runScript(); };
$('#clrScript').onclick = () => { S.scriptOn = false; clearScript(); out.innerHTML = ''; };
$('#exLoad').onclick = () => { const v = $('#exSel').value; if (v !== '') { $('#code').value = EXAMPLES[v].code; store.set('code', $('#code').value); } };
$('#code').value = store.get('code', EXAMPLES[0].code);
$('#code').addEventListener('input', () => store.set('code', $('#code').value));
$('#code').addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart; t.value = t.value.slice(0, s) + '  ' + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = s + 2; } if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { S.scriptOn = true; runScript(); } });
function refreshSaved() { const sv = store.get('scripts', {}), s = $('#savedSel'); s.innerHTML = ''; s.append(el('option', { value: '' }, T().savedPh)); Object.keys(sv).forEach(k => s.append(el('option', { value: k }, k))); }
$('#saveBtn').onclick = () => { const n = prompt(T().saveName); if (!n) return; const sv = store.get('scripts', {}); sv[n] = $('#code').value; store.set('scripts', sv); refreshSaved(); };
$('#savedLoad').onclick = () => { const sv = store.get('scripts', {}), k = $('#savedSel').value; if (k && sv[k]) { $('#code').value = sv[k]; store.set('code', sv[k]); } };
$('#savedDel').onclick = () => { const sv = store.get('scripts', {}), k = $('#savedSel').value; if (k) { delete sv[k]; store.set('scripts', sv); refreshSaved(); } };



/* ---------------- TradingView-style indicator legends + settings ---------------- */
const SRC_OK = new Set(['sma', 'ema', 'wma', 'bb', 'rsi', 'macd', 'roc', 'cci']);
const SRC_LIST = ['close', 'open', 'high', 'low', 'hl2', 'hlc3', 'ohlc4'];
const srcArr = (B, s) => B.close.map((c, i) => s === 'open' ? B.open[i] : s === 'high' ? B.high[i] : s === 'low' ? B.low[i] : s === 'hl2' ? (B.high[i] + B.low[i]) / 2 : s === 'hlc3' ? (B.high[i] + B.low[i] + c) / 3 : s === 'ohlc4' ? (B.open[i] + B.high[i] + B.low[i] + c) / 4 : c);
const PN = { vpvr: [L2('عدد الشموع (0 = النطاق المرئي)', 'Last bars (0 = visible range)'), L2('عدد الصفوف', 'Rows')], bb: ['Length', 'StdDev'], macd: ['Fast', 'Slow', 'Signal'], stoch: ['%K length', '%D', 'Smooth'], supertrend: ['ATR length', 'Factor'] };
let lastLegI = -1;
const legLayer = document.createElement('div'); legLayer.id = 'paneLegends'; $('#chartWrap').append(legLayer);
function renderPaneLegends() {
  legLayer.innerHTML = '';
  S.inds.forEach((ind, k) => {
    const d = IND[ind.id]; if (!d || !curVals[k]) return; const o = ind.o || {};
    const pr = ind.p.length ? ind.p : d.params; const src = SRC_OK.has(ind.id) ? ' ' + (o.src || 'close') : '';
    const row = el('div', { class: 'plg' + (o.hidden ? ' off' : ''), 'data-k': k },
      el('span', { class: 'pn' }, d.title ? d.title(pr) : d.label + (pr.length ? ' ' + pr.join(' ') : '') + src), el('span', { class: 'pv', dir: 'ltr' }),
      el('button', { title: 'hide/show', onclick: () => { o.hidden = !o.hidden; ind.o = o; saveInds(); rebuildExtras(); } }, o.hidden ? '🚫' : '👁'),
      el('button', { title: 'settings', onclick: () => openIndSettings(k) }, '⚙'),
      el('button', { title: 'remove', onclick: () => { S.inds.splice(k, 1); saveInds(); rebuildExtras(); } }, '🗑'));
    legLayer.append(row);
    if (d.band && (o.fill ?? true) && !o.hidden) { const lv = (o.levels || curVals[k].specs[0].levels || []); if (lv.length >= 2) legLayer.append(el('div', { class: 'band', 'data-k': k, style: 'background:' + (o.fillColor || 'rgba(126,87,194,.12)') })); }
  });
  lastLegKey = ''; paintLegendValues(); placeLegends();
}
function paintLegendValues() {
  legLayer.querySelectorAll('.plg').forEach(r => { const k = +r.dataset.k, c = curVals[k], ind = S.inds[k]; if (!c || !ind) return; const i = lastLegI < 0 ? S.bars.length - 1 : lastLegI; const sp = c.specs.map((s, j) => ({ s, j })).filter(x => x.s.type !== 'hist' || ind.id === 'volume'); const o = ind.o || {};
    r.querySelector('.pv').innerHTML = sp.map(x => { const col = (o.colors && o.colors[x.j]) || x.s.color || '#8593a3'; return '<span style="color:' + col + '">' + fmt(x.s.values[i], ind.id === 'volume' ? 0 : 2) + '</span>'; }).join(' '); });
}
let lastLegKey = '';
function placeLegends() {
  try {
    const panes = chart.panes(), wr = $('#chartWrap').getBoundingClientRect(), stack = {};
    const key = [wr.width, wr.height, panes.length, panes.map(p => p.getHTMLElement().getBoundingClientRect().top.toFixed(0)).join(',')].join('|');
    const rows = legLayer.querySelectorAll('.plg'), bands = legLayer.querySelectorAll('.band');
    if (key === lastLegKey && !bands.length) return; lastLegKey = key;
    rows.forEach(r => { const c = curVals[+r.dataset.k]; if (!c) return; const pe = panes[c.pane]; if (!pe) return; const rc = pe.getHTMLElement().getBoundingClientRect(); const n = stack[c.pane] = (stack[c.pane] || 0); stack[c.pane]++; r.style.top = (rc.top - wr.top + 4 + n * 26) + 'px'; });
    bands.forEach(b => { const k = +b.dataset.k, c = curVals[k]; if (!c) return; const pe = panes[c.pane]; const o = S.inds[k].o || {}; const lv = o.levels || c.specs[0].levels; const hi = Math.max(...lv), lo = Math.min(...lv); const y1 = c.series[0].priceToCoordinate(hi), y2 = c.series[0].priceToCoordinate(lo); if (y1 == null || y2 == null || !pe) { b.style.display = 'none'; return; } const rc = pe.getHTMLElement().getBoundingClientRect(); b.style.display = 'block'; b.style.top = (rc.top - wr.top + Math.min(y1, y2)) + 'px'; b.style.height = Math.abs(y2 - y1) + 'px'; b.style.left = '0px'; b.style.width = chart.timeScale().width() + 'px'; });
  } catch (e) { }
}
function openIndSettings(k) {
  const ind = S.inds[k], d = IND[ind.id]; if (!ind || !d) return; const o = ind.o = ind.o || {};
  document.querySelector('#dlg')?.remove();
  const apply = () => { saveInds(); rebuildExtras(); };
  const row = (label, ctl) => el('div', { class: 'drow' }, el('label', {}, label), ctl);
  const num = (v, fn, step) => el('input', { type: 'number', step: step || 'any', value: v, onchange: (e) => { const x = parseFloat(e.target.value); if (isFinite(x)) fn(x); } });
  const body = el('div', { class: 'dbody' });
  const pr = ind.p.length ? ind.p : d.params.slice();
  const names = PN[ind.id] || pr.map((_, i) => pr.length === 1 ? L2('الفترة', 'Length') : 'P' + (i + 1));
  body.append(el('h5', {}, L2('المدخلات', 'Inputs')));
  pr.forEach((v, i) => body.append(row(names[i], num(v, (x) => { const a = (ind.p.length ? ind.p : d.params).slice(); a[i] = x; ind.p = a; apply(); }, i === 1 && ind.id === 'bb' || ind.id === 'supertrend' && i === 1 ? '0.1' : '1'))));
  if (SRC_OK.has(ind.id)) { const sel = el('select', { onchange: (e) => { o.src = e.target.value; apply(); } }, ...SRC_LIST.map(x => el('option', { value: x }, x))); sel.value = o.src || 'close'; body.append(row(L2('المصدر', 'Source'), sel)); }
  if (ind.id === 'rsi') {
    body.append(row(L2('متوسط RSI', 'RSI moving average'), el('input', { type: 'checkbox', checked: o.ma ?? true, onchange: (e) => { o.ma = e.target.checked; apply(); } })));
    const t = el('select', { onchange: (e) => { o.maType = e.target.value; apply(); } }, el('option', { value: 'SMA' }, 'SMA'), el('option', { value: 'EMA' }, 'EMA')); t.value = o.maType || 'SMA'; body.append(row(L2('نوع المتوسط', 'MA type'), t));
    body.append(row(L2('طول المتوسط', 'MA length'), num(o.maLen || 14, (x) => { o.maLen = Math.max(1, Math.round(x)); apply(); }, '1')));
  }
  const isVP = ind.id === 'vpvr';
  if (isVP) body.append(el('div', { class: 'hint' }, L2('الفترة = 0 يعني النطاق المرئي على الشارت، أو اكتب عدد الشموع الأخيرة.', 'Bars = 0 uses the visible range; or enter the number of last bars.')));
  body.append(el('h5', {}, L2('النمط', 'Style')));
  const sp = curVals[k] ? curVals[k].specs : [];
  sp.forEach((s, j) => { if (s.type === 'hist' || s.colors) return; body.append(row(s.name, el('input', { type: 'color', value: (o.colors && o.colors[j]) || s.color || '#2f81f7', onchange: (e) => { o.colors = o.colors || []; o.colors[j] = e.target.value; apply(); } }))); });
  const w = isVP ? el('span') : el('select', { onchange: (e) => { o.width = +e.target.value; apply(); } }, ...[1, 1.5, 2, 3, 4].map(x => el('option', { value: x }, x))); if (!isVP) { w.value = o.width || 1.5; body.append(row(L2('سمك الخط', 'Line width'), w)); }
  const lv = o.levels || (sp[0] && sp[0].levels) || [];
  if (lv.length) {
    body.append(el('h5', {}, L2('المستويات', 'Levels')));
    lv.forEach((v, i) => body.append(row(L2('مستوى ', 'Level ') + (i + 1), num(v, (x) => { const a = (o.levels || (sp[0].levels || [])).slice(); a[i] = x; o.levels = a; apply(); }))));
    body.append(row(L2('لون المستويات', 'Levels color'), el('input', { type: 'color', value: o.levelColor || '#787b86', onchange: (e) => { o.levelColor = e.target.value; apply(); } })));
    if (d.band) { body.append(row(L2('تظليل الخلفية', 'Background fill'), el('input', { type: 'checkbox', checked: o.fill ?? true, onchange: (e) => { o.fill = e.target.checked; apply(); } }))); body.append(row(L2('لون التظليل', 'Fill color'), el('input', { type: 'color', value: o.fillHex || '#7e57c2', onchange: (e) => { const h = e.target.value; o.fillHex = h; const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); o.fillColor = `rgba(${r},${g},${b},.14)`; apply(); } }))); }
  }
  body.append(row(L2('إظهار', 'Visible'), el('input', { type: 'checkbox', checked: !o.hidden, onchange: (e) => { o.hidden = !e.target.checked; apply(); } })));
  const dlg = el('div', { id: 'dlg' }, el('div', { class: 'dbox' }, el('div', { class: 'dhead' }, el('b', {}, d.label), el('span', { class: 'sp' }), el('button', { class: 'btn', onclick: () => { ind.p = []; ind.o = {}; apply(); openIndSettings(k); } }, L2('افتراضي', 'Defaults')), el('button', { class: 'btn primary', onclick: () => dlg.remove() }, L2('تم', 'OK'))), body));
  dlg.addEventListener('pointerdown', (e) => { if (e.target === dlg) dlg.remove(); });
  document.body.append(dlg);
}

/* ---------------- script export / import ---------------- */
function labelsIO() { $('#expScripts').textContent = L2('تصدير السكربتات', 'Export scripts'); $('#impScripts').textContent = L2('استيراد', 'Import'); }
$('#expScripts').onclick = () => {
  const data = { app: 'egx-charts', scripts: store.get('scripts', {}), current: $('#code').value };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'egx-scripts.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('#impScripts').onclick = () => $('#impFile').click();
$('#impFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d || typeof d.scripts !== 'object') throw new Error('bad file'); const sv = store.get('scripts', {}); let n = 0; for (const k of Object.keys(d.scripts)) { if (typeof d.scripts[k] === 'string') { sv[k] = d.scripts[k]; n++; } } store.set('scripts', sv); refreshSaved(); logOut(L2('تم استيراد ', 'Imported ') + n + L2(' سكربت', ' scripts')); }
  catch (err) { logOut(L2('ملف غير صالح: ', 'Invalid file: ') + err.message, true); }
  e.target.value = '';
};

/* ---------------- alerts (checked while the page is open) ---------------- */
const AL_KINDS = { 'price>': ['السعر أعلى من', 'Price above'], 'price<': ['السعر أقل من', 'Price below'], 'rsi>': ['RSI(14) أعلى من', 'RSI(14) above'], 'rsi<': ['RSI(14) أقل من', 'RSI(14) below'], 'smaUp': ['السعر يخترق SMA لأعلى (الفترة)', 'Price crosses above SMA (period)'], 'smaDn': ['السعر يخترق SMA لأسفل (الفترة)', 'Price crosses below SMA (period)'] };
let alerts = store.get('alerts', []);
const saveAlerts = () => store.set('alerts', alerts);
function alKindLabel(k) { return AL_KINDS[k][lang === 'ar' ? 0 : 1]; }
function buildAlertsUI() {
  const sel = $('#alKind'); const cur = sel.value; sel.innerHTML = ''; Object.keys(AL_KINDS).forEach(k => sel.append(el('option', { value: k }, alKindLabel(k)))); if (cur) sel.value = cur;
  $('#alVal').placeholder = L2('القيمة', 'value'); $('#alAdd').textContent = L2('+ أضف تنبيه للسهم الحالي', '+ Alert on current symbol');
  $('#alPerm').textContent = L2('تفعيل إشعارات المتصفح', 'Enable browser notifications'); $('#alSoundLbl').textContent = L2('صوت', 'sound');
  $('#alHint').textContent = L2('التنبيهات تعمل والصفحة مفتوحة فقط (تتحقق كل 5 دقائق من أحدث بيانات الموقع وعند فتح السهم). تُحفظ في هذا المتصفح. البيانات متأخرة وليست لحظية.', 'Alerts only work while this page is open (checked every 5 minutes against the latest site data, and when you open a symbol). Saved in this browser. Data is delayed, not live.');
  renderAlerts();
}
function renderAlerts() {
  const box = $('#alList'); box.innerHTML = '';
  if (!alerts.length) { box.append(el('div', { class: 'hint' }, L2('لا توجد تنبيهات', 'No alerts'))); return; }
  alerts.forEach(a => box.append(el('div', { class: 'ind' }, el('span', { class: 'nm' }, a.sym), el('span', {}, alKindLabel(a.kind) + ' ' + a.val), el('span', { class: 'v' }, a.fired ? '✔ ' + a.fired : L2('نشط', 'active')), a.fired ? el('button', { title: 're-arm', onclick: () => { a.fired = null; saveAlerts(); renderAlerts(); } }, '↻') : el('span'), el('button', { title: 'remove', onclick: () => { alerts = alerts.filter(x => x !== a); saveAlerts(); renderAlerts(); } }, '×'))));
}
$('#alAdd').onclick = () => { const v = parseFloat($('#alVal').value); if (!isFinite(v) || v <= 0) { $('#alVal').focus(); return; } alerts.push({ id: Date.now(), sym: S.sym, kind: $('#alKind').value, val: v, fired: null }); saveAlerts(); renderAlerts(); checkAlerts(); };
$('#alPerm').onclick = async () => { if (!('Notification' in window)) { alert(L2('المتصفح لا يدعم الإشعارات', 'Notifications not supported in this browser')); return; } const r = await Notification.requestPermission(); $('#alPerm').textContent = L2('الإشعارات: ', 'Notifications: ') + r; };
function fireAlert(a, msg) {
  a.fired = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' '); saveAlerts(); renderAlerts();
  const text = a.sym + ': ' + msg;
  let shown = false; try { if ('Notification' in window && Notification.permission === 'granted') { new Notification('EGX Charts', { body: text }); shown = true; } } catch { }
  if ($('#alSound').checked) { try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(); o.connect(ac.destination); o.frequency.value = 880; o.start(); setTimeout(() => { o.stop(); ac.close(); }, 400); } catch { } }
  const t = el('div', { class: 'toast' }, text); document.body.append(t); setTimeout(() => t.remove(), 15000); t.onclick = () => t.remove();
  return shown;
}
function evalAlert(a, bars) {
  const c = bars.map(b => b.close), n = c.length; if (n < 2) return null; const last = c[n - 1];
  switch (a.kind) {
    case 'price>': return last > a.val ? L2('السعر ', 'price ') + last + L2(' أعلى من ', ' above ') + a.val : null;
    case 'price<': return last < a.val ? L2('السعر ', 'price ') + last + L2(' أقل من ', ' below ') + a.val : null;
    case 'rsi>': { const r = TA.rsi(c, 14)[n - 1]; return r != null && r > a.val ? 'RSI ' + r.toFixed(1) + ' > ' + a.val : null; }
    case 'rsi<': { const r = TA.rsi(c, 14)[n - 1]; return r != null && r < a.val ? 'RSI ' + r.toFixed(1) + ' < ' + a.val : null; }
    case 'smaUp': { const m = TA.sma(c, Math.round(a.val)), x = TA.crossover(c, m); return x[n - 1] ? L2('السعر اخترق SMA ', 'price crossed above SMA ') + a.val : null; }
    case 'smaDn': { const m = TA.sma(c, Math.round(a.val)), x = TA.crossunder(c, m); return x[n - 1] ? L2('السعر كسر SMA ', 'price crossed below SMA ') + a.val : null; }
  }
  return null;
}
function loadFresh(path) { return new Promise((res) => { const s = document.createElement('script'); s.src = path + '?t=' + Date.now(); s.onload = () => { s.remove(); res(true); }; s.onerror = () => { s.remove(); res(false); }; document.head.append(s); }); }
async function checkAlerts(fresh) {
  const act = alerts.filter(a => !a.fired); if (!act.length) return;
  for (const sym of [...new Set(act.map(a => a.sym))]) {
    let bars = null;
    try {
      if (fresh && location.protocol.startsWith('http')) { await loadFresh('data/' + sym + '.js'); }
      bars = await loadDaily(sym);
      if (fresh && location.protocol.startsWith('http') && INTRA_IDS.has(sym)) { delete (window.EGX_INTRA || {})[sym]; const im = await loadIntra(sym).catch(() => null); const m = im && im.m && im.m.length ? im.m : null; if (m) { const lastD = bars.at(-1).time, ld = new Date(m.at(-1)[0] * 1000).toISOString().slice(0, 10); if (ld >= lastD) bars = bars.slice(0, ld === lastD ? -1 : undefined).concat([{ time: ld, open: m.at(-1)[1], high: m.at(-1)[2], low: m.at(-1)[3], close: m.at(-1)[4], volume: 0 }]); } }
    } catch { continue; }
    for (const a of act.filter(x => x.sym === sym)) { const msg = evalAlert(a, bars); if (msg) fireAlert(a, msg); }
  }
}
setInterval(() => checkAlerts(true), 300000);
// While a session is running, pick up the in-session refresh without a reload (the job redeploys about every 20 minutes).
// Direct live bars: the page asks the delayed data service for today's bars every 60 s (about 15 minutes behind the market) and overlays them on the deployed data.
// If the call fails, the last deployed bars stay (data/live.js). Rows are accepted only when they are today's Cairo session, have a real trade and a consistent range.
const DIRECT = { at: 0 };
async function pollDirect() {
  try {
    if (document.hidden || !location.protocol.startsWith('http')) return;
    const fz = (t, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', ...o }).formatToParts(new Date(t)).reduce((a, x) => (a[x.type] = x.value, a), {});
    const nw = Date.now(), c = fz(nw, { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const mins = +c.hour * 60 + +c.minute; if (!['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(c.weekday) || mins < 10 * 60 + 5 || mins > 15 * 60 + 30) return;
    const today = `${c.year}-${c.month}-${c.day}`;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch('https://scanner.tradingview.com/egypt/scan', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ columns: ['name', 'open', 'high', 'low', 'close', 'volume', 'time'], range: [0, 1000] }), cache: 'no-store', signal: ctl.signal }); clearTimeout(to);
    if (!r.ok) return; const j = await r.json(); if (!j || !Array.isArray(j.data) || j.data.length < 100) return;
    const dt = fz(nw - 15 * 60000, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); let hhmm = `${dt.hour}:${dt.minute}`; if (hhmm > '14:30') hhmm = '14:30';
    const known = new Set((window.EGX_SYMBOLS || []).map(m => m.id)), rows = {};
    for (const d of j.data) { const [n, o, h, l, cl, v, t] = d.d; if (!known.has(n) || !(o > 0 && h > 0 && l > 0 && cl > 0 && v > 0 && t > 0) || h < l || cl > h * 1.0000001 || cl < l * 0.9999999) continue; const k = fz(t * 1000, { year: 'numeric', month: '2-digit', day: '2-digit' }); if (`${k.year}-${k.month}-${k.day}` !== today) continue; rows[n] = [today, o, h, l, cl, v, hhmm]; }
    if (Object.keys(rows).length < 20) return;
    const old = window.EGX_LIVE && window.EGX_LIVE.rows && window.EGX_LIVE.rows[S.sym], oldRows = (window.EGX_LIVE && window.EGX_LIVE.rows) || {};
    window.EGX_LIVE = { fetched: new Date().toISOString(), rows: { ...oldRows, ...rows }, direct: true }; DIRECT.at = nw;
    const nn = rows[S.sym]; if (S.sym && nn && (!old || old[4] !== nn[4] || old[2] !== nn[2] || old[3] !== nn[3] || old[5] !== nn[5])) { delete (window.EGX_INTRA || {})[S.sym]; await setSymbol(S.sym, true); }
    if (document.getElementById('tab-picks') && !$('#tab-picks').hidden) renderPicks();
    for (const [t, f] of [['fav', renderFav], ['scr', () => scrRows && renderScreener()], ['opp', renderOpp], ['fv', () => FV && renderFV()], ['stats', renderStats]]) { try { const e = document.getElementById('tab-' + t); if (e && !e.hidden) f(); } catch { } }
  } catch { }
}
setTimeout(pollDirect, 2500); setInterval(pollDirect, 30000);
setInterval(async () => { try { if (document.hidden || !location.protocol.startsWith('http')) return; if (Date.now() - DIRECT.at < 300000) { await loadFresh('data/scan.js'); await loadFresh('data/picks.js'); if (!$('#tab-picks').hidden) renderPicks(); return; } const before = window.EGX_LIVE && window.EGX_LIVE.fetched; await loadFresh('data/live.js'); await loadFresh('data/scan.js'); await loadFresh('data/picks.js'); if (!$('#tab-picks').hidden) renderPicks(); const nw = window.EGX_LIVE && window.EGX_LIVE.fetched; if (nw && nw !== before) { if (S.sym) delete (window.EGX_INTRA || {})[S.sym]; await setSymbol(S.sym, true); } } catch { } }, 240000);

/* ---------------- boot ---------------- */
applyLang(); labelsIO(); buildAlertsUI();
setSymbol(symMap[S.sym] ? S.sym : SYMS[0].id);
loop();
window.addEventListener('resize', redrawSoon);

const isMob = () => window.innerWidth <= 760;
function showPanel() { document.body.classList.remove('nopanel'); document.body.classList.add('drawer'); setTimeout(redrawSoon, 300); }
function hidePanel() { document.body.classList.add('nopanel'); document.body.classList.remove('drawer'); setTimeout(redrawSoon, 300); }
const panelOpen = () => isMob() ? document.body.classList.contains('drawer') : !document.body.classList.contains('nopanel');
$('#favBtn').onclick = () => toggleFav(S.sym);
$('#panelBtn').onclick = () => { panelOpen() ? hidePanel() : showPanel(); };
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', showPanel));
{ const x = el('button', { class: 'xbtn', title: 'close' }, '✕'); x.onclick = (e) => { e.stopPropagation(); hidePanel(); }; $('#tabs').append(x); }
chartEl.addEventListener('pointerdown', () => { if (window.innerWidth <= 760) document.body.classList.remove('drawer'); });

/* ---------------- About / licences ---------------- */
$('#about').onclick = () => {
  document.querySelector('#dlg')?.remove();
  const body = el('div', { class: 'dbody' },
    el('h5', {}, 'TradinGo'),
    el('p', {}, L2('منصة شارتات للبورصة المصرية. البيانات من Yahoo Finance، متأخرة وغير لحظية، وللأغراض المعلوماتية فقط وليست نصيحة استثمارية.', 'EGX charting platform. Data from Yahoo Finance: delayed, not real-time, for information only and not investment advice.')),
    el('h5', {}, L2('التراخيص', 'Licences')),
    el('p', {}, L2('الرسم البياني يعمل بمكتبة ', 'Charting is powered by '), el('a', { href: 'https://www.tradingview.com/', target: '_blank', rel: 'noopener' }, 'TradingView Lightweight Charts™'), ' (Apache License 2.0). © TradingView, Inc.'),
    el('p', {}, el('a', { href: 'https://github.com/tradingview/lightweight-charts/blob/master/LICENSE', target: '_blank', rel: 'noopener' }, 'LICENSE'), ' · ', el('a', { href: 'NOTICE.txt', target: '_blank' }, 'NOTICE')));
  const dlg = el('div', { id: 'dlg' }, el('div', { class: 'dbox' }, el('div', { class: 'dhead' }, el('b', {}, L2('حول / التراخيص', 'About / Licences')), el('span', { class: 'sp' }), el('button', { class: 'btn primary', onclick: () => dlg.remove() }, L2('تم', 'OK'))), body));
  dlg.addEventListener('pointerdown', (e) => { if (e.target === dlg) dlg.remove(); });
  document.body.append(dlg);
};

/* ---------------- drawing editing (stage 2) ---------------- */
const FILL_TYPES = new Set(['rect', 'channel', 'flat', 'regr', 'ellipse', 'triangle', 'prange', 'drange', 'pdrange']);
function showDtool() {
  document.querySelector('#dtool')?.remove(); const d = selected; if (!d) return;
  const l = loadDrawings(), save = () => { saveDrawings(); redrawSoon(); renderDrawList(); };
  const sel = (opts, val, fn) => { const s = el('select', { onchange: (e) => fn(e.target.value) }, ...opts.map(([v, t]) => el('option', { value: v }, t))); s.value = String(val); return s; };
  const bar = el('div', { id: 'dtool' },
    el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#f5c542', title: L2('اللون', 'Colour'), oninput: (e) => { d.color = e.target.value; save(); } }),
    sel([[1, '1'], [1.5, '1.5'], [2, '2'], [3, '3'], [4, '4']], d.w || 1.5, (v) => { d.w = +v; save(); }),
    sel([['solid', '—'], ['dash', '- -'], ['dot', '···']], d.ls || 'solid', (v) => { d.ls = v; save(); }));
  if (FILL_TYPES.has(d.type)) bar.append(sel([[0, L2('بدون تعبئة', 'No fill')], [0.08, '8%'], [0.12, '12%'], [0.2, '20%'], [0.35, '35%']], d.fa == null ? 0.12 : d.fa, (v) => { d.fa = +v; save(); }));
  if (d.type === 'text') bar.append(el('button', { title: L2('تعديل النص', 'Edit text'), onclick: () => { const t = prompt(L2('النص', 'Text'), d.text || ''); if (t != null) { d.text = t; save(); } } }, '✎'));
  bar.append(el('button', { title: L2('نسخ', 'Duplicate'), onclick: () => { const c = JSON.parse(JSON.stringify(d)); l.push(c); selected = c; save(); } }, '⧉'),
    el('button', { title: L2('حذف', 'Delete'), onclick: () => { const i = l.indexOf(d); if (i >= 0) l.splice(i, 1); selected = null; save(); } }, '🗑'),
    el('button', { title: L2('إغلاق', 'Close'), onclick: () => { selected = null; redrawSoon(); } }, '✕'));
  wrap.append(bar);
}
function ptrXY(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function noMagnetPx(x, y) { const m = S.magnet; S.magnet = false; const r = fromPx(x, y); S.magnet = m; return r; }
wrap.addEventListener('pointerdown', (e) => {
  dragFlag = false; if (S.tool !== 'cursor' || (e.button != null && e.button > 0)) return; if (e.target.closest('#dtool,.plg,#textPrompt')) return;
  HT = e.pointerType === 'touch' ? 14 : 6; const p = ptrXY(e); let mode = null;
  if (selected) { const q = selected.pts.map(toPx); if (q.every(Boolean)) { const i = q.findIndex(z => Math.hypot(z.x - p.x, z.y - p.y) <= HT + 4); if (i >= 0) mode = { k: 'pt', i }; } }
  if (!mode) { const l = loadDrawings(); let h = null; for (let i = l.length - 1; i >= 0; i--) if (hit(l[i], p)) { h = l[i]; break; } if (h) { selected = h; mode = { k: 'all' }; renderDrawList(); } }
  if (!mode) return;
  drag = { mode, start: p, q0: selected.pts.map(toPx), moved: false }; dragFlag = true; e.stopPropagation(); e.preventDefault(); redrawSoon();
}, true);
['mousedown', 'touchstart', 'click'].forEach(t => wrap.addEventListener(t, (e) => { if (dragFlag && !e.target.closest('#dtool')) { e.stopPropagation(); } }, true));
wrap.addEventListener('touchmove', (e) => { if (drag) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, passive: false });
window.addEventListener('pointermove', (e) => {
  if (!drag) return; const p = ptrXY(e), dx = p.x - drag.start.x, dy = p.y - drag.start.y; if (!drag.moved && Math.hypot(dx, dy) < 4) return; drag.moved = true; e.preventDefault();
  if (drag.mode.k === 'pt') { const np = (S.magnet ? fromPx : noMagnetPx)(p.x, p.y); if (np) selected.pts[drag.mode.i] = np; }
  else { const np = drag.q0.map(z => noMagnetPx(z.x + dx, z.y + dy)); if (np.every(Boolean)) selected.pts = np; }
  redrawSoon();
}, { passive: false });
const endDrag = () => { if (!drag) return; if (drag.moved) { saveDrawings(); renderDrawList(); } drag = null; setTimeout(() => { dragFlag = false; }, 60); };
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { const l = loadDrawings(), i = l.indexOf(selected); if (i >= 0) { l.splice(i, 1); selected = null; saveDrawings(); renderDrawList(); redrawSoon(); } } });

/* ---------------- stage 3: polyline, brush ---------------- */
function finishPoly() { if (!pending || pending.pts.length < 2) { pending = null; hover = null; return; } loadDrawings().push({ type: pending.type, pts: pending.pts, color: S.color }); pending = null; hover = null; saveDrawings(); renderDrawList(); setTool('cursor'); }
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && pending && pending.type === 'polyline') finishPoly(); if (e.key === 'Escape' && pending) { pending = null; hover = null; redrawSoon(); } });
let brushing = false;
cv.addEventListener('pointerdown', (e) => { if (S.tool !== 'brush') return; const r = cv.getBoundingClientRect(), pt = noMagnetPx(e.clientX - r.left, e.clientY - r.top); if (!pt) return; brushing = true; pending = { type: 'brush', pts: [pt] }; hover = pt; try { cv.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (!brushing) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, lp = toPx(pending.pts.at(-1)); if (lp && Math.hypot(lp.x - x, lp.y - y) < 3) return; const pt = noMagnetPx(x, y); if (pt) { pending.pts.push(pt); hover = pt; } });
const endBrush = () => { if (!brushing) return; brushing = false; if (pending && pending.pts.length > 1) { loadDrawings().push({ type: 'brush', pts: pending.pts, color: S.color }); saveDrawings(); renderDrawList(); } pending = null; hover = null; setTool('cursor'); };
cv.addEventListener('pointerup', endBrush); cv.addEventListener('pointercancel', endBrush);

function renderPicks() {
  const box = $('#picksBox'), ar = lang === 'ar', L = window.EGX_PICKS; box.innerHTML = '';
  const tx = (a, e) => ar ? a : e, pc = (x) => x == null ? '' : (x > 0 ? '+' : '') + (x * 100).toFixed(1) + '%';
  box.append(el('div', { class: 'hint' }, tx('أوضاع شارت مش نصيحة ولا ضمان. اختباراتنا ماوجدتش ميزة مثبتة، فالنتيجة الفعلية في الجدول تحت هي الاختبار الحقيقي. أقل من حوالي 50 اختيار اتنفّذ مايثبتش حاجة.', 'Chart conditions, not advice or a guarantee. Our tests found no proven edge, so the scorecard below is the real test. Fewer than about 50 triggered picks proves nothing.')));
  if (!L || !L.picks) { box.append(el('div', { class: 'hint' }, tx('السجل لسه مش متاح.', 'The picks log is not available yet.'))); return; }
  const st = L.status || {}, fm = (iso) => iso ? new Date(iso).toLocaleString(ar ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' }) : '';
  const msg = st.text === 'ok' ? tx('اختيارات إغلاق ' + st.date + ' (إغلاق متأكد منه لـ ' + st.verified + ' من ' + st.of + ' سهم). آخر تحديث ', 'Picks from the verified close of ' + st.date + ' (' + st.verified + ' of ' + st.of + ' stocks verified). Updated ') + fm(st.at)
    : st.text === 'hold' ? tx('الاختيارات متوقفة: الإغلاق لسه مش متأكد منه (', 'Picks on hold: the close is not verified yet (') + st.why + ')'
    : st.text === 'session' ? tx('الجلسة شغالة: اختيارات الإغلاق بتظهر بعد الإغلاق والتأكد من الأسعار.', 'Session open: picks appear after the close, once prices are verified.')
    : st.text === 'error' ? tx('آخر تحديث للاختيارات فشل، بنعرض آخر سجل سليم.', 'The last picks update failed. Showing the last good log.') : tx('السجل بدأ.', 'The log has started.');
  box.append(el('div', { class: 'hint' }, msg));
  const P = L.picks, P0 = L.picks, latest = P.reduce((m, p) => p.date > m ? p.date : m, '');
  const tier = (p) => p.tier === 1 ? tx('1 مؤكد', '1 confirmed') : tx('2 انتظار + ادخل', '2 waiting + Enter');
  const go = (id) => () => { setSymbol(id); hidePanel(); };
  const LV = window.EGX_LIVE && window.EGX_LIVE.rows || {}, PR = window.PICKRULES;
  const lvTxt = (p) => { if (!PR) return ''; const bar = LV[p.id]; const s = bar && PR.liveStatus(p, bar); if (!s) return ''; const t = bar[6] ? bar[6] : '';
    const lab = { wait: tx('مستني (فوق المنطقة)', 'waiting (above zone)'), zone: tx('داخل المنطقة', 'in zone'), stop: tx('لمس الوقف', 'stop touched'), target: tx('وصل الهدف', 'target hit'), open: tx('مفتوح', 'open') + (s.pct != null ? ' ' + pc(s.pct) : '') }[s.code];
    return lab + ' · ' + s.price + (t ? tx(' · بيانات لحد ', ' · data to ') + t : ''); };
  const anyLive = P0.some(p => lvTxt(p));
  const cur = P.filter(p => p.date === latest).sort((a, b) => a.tier - b.tier || (a.id < b.id ? -1 : 1));
  if (cur.length) {
    box.append(el('h4', {}, tx('اختيارات إغلاق ', 'Picks of the close of ') + latest + ' (' + cur.length + ')'));
    box.append(el('table', { class: 'tbl', style: 'font-size:11px' }, el('tr', {}, ...[tx('السهم', 'Symbol'), tx('النوع', 'Tier'), tx('الإغلاق', 'Close'), tx('منطقة الدخول', 'Entry zone'), tx('وقف', 'Stop'), tx('هدف', 'Target')].concat(anyLive ? [tx('الحالة الآن', 'Live status')] : []).map(x => el('th', {}, x))),
      ...cur.map(p => el('tr', { class: 'clk', onclick: go(p.id) }, el('td', {}, p.id), el('td', {}, tier(p)), el('td', {}, '' + p.close), el('td', {}, p.zlo + '–' + p.zhi), el('td', {}, '' + p.stop), el('td', {}, '' + p.tgt), ...(anyLive ? [el('td', {}, lvTxt(p))] : [])))));
    box.append(el('div', { class: 'hint' }, tx('الدخول عند افتتاح الجلسة الجاية لو السعر جوه المنطقة أو أقل، أو لو نزل للمنطقة خلال 3 جلسات. غير كده الاختيار بيتلغي. بيتقفل عند الوقف أو الهدف أو بعد 20 جلسة. لو الاتنين في نفس اليوم بنحسبها وقف.', 'Entry at the next session open if it is inside or below the zone, or if price trades down into the zone within 3 sessions; otherwise the pick is not triggered. It closes at the stop, the target, or after 20 sessions. If both happen on one day it counts as stopped.')));
    if (anyLive) box.append(el('div', { class: 'hint' }, tx('الحالة الآن مؤقتة من بيانات متأخرة حوالي 15 دقيقة (فتح وأعلى وأقل الجلسة من الفيد ده، ممكن يختلف شوية عن بيانات الإغلاق). التقييم النهائي بيتحسب بعد الإغلاق من شمعة اليوم.', 'Live status is provisional, from a feed delayed about 15 minutes (the session open, high and low come from that feed and can differ slightly from the official bar). The final grade is set after the close from the daily bar.')));
  } else box.append(el('div', { class: 'hint' }, tx('مفيش اختيارات النهاردة.', 'No picks today.')));
  const trig = P.filter(p => ['hit', 'stopped', 'expired', 'open'].includes(p.st)), closed = P.filter(p => ['hit', 'stopped', 'expired'].includes(p.st));
  const n = (s) => P.filter(p => p.st === s).length, avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const nets = closed.map(p => p.net), bms = closed.filter(p => p.bm != null).map(p => p.bm), wins = nets.filter(x => x > 0).length;
  box.append(el('h4', {}, tx('النتيجة الفعلية', 'Scorecard')));
  box.append(el('table', { class: 'tbl', style: 'font-size:11px' },
    ...[[tx('كل الاختيارات', 'Picks logged'), P.length], [tx('اتنفّذت', 'Triggered'), trig.length], [tx('وصلت الهدف', 'Hit target'), n('hit')], [tx('ضربت الوقف', 'Stopped'), n('stopped')], [tx('انتهت (20 جلسة)', 'Expired (20 sessions)'), n('expired')], [tx('لسه مفتوحة', 'Still open'), n('open')], [tx('ماتنفّذتش', 'Not triggered'), n('notrig')], [tx('لسه مستنية', 'Waiting / new'), n('wait') + n('new')],
    [tx('متوسط الصافي للمقفول (بعد 0.4% تكلفة)', 'Average net, closed picks (after 0.4% costs)'), pc(avg(nets))], [tx('نسبة الرابحة', 'Win rate, closed'), closed.length ? Math.round(100 * wins / closed.length) + '%' : ''], [tx('EGX30 في نفس الفترات', 'EGX30 over the same periods'), pc(avg(bms))]]
      .map(r => el('tr', {}, el('td', {}, r[0]), el('td', {}, '' + r[1])))));
  const H = [...P].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? -1 : 1)).slice(0, 300);
  const stl = { hit: tx('وصل الهدف', 'hit target'), stopped: tx('وقف', 'stopped'), expired: tx('انتهى', 'expired'), open: tx('مفتوح', 'open'), notrig: tx('ماتنفّذش', 'not triggered'), wait: tx('مستني', 'waiting'), new: tx('جديد', 'new'), void: tx('ملغي', 'void') };
  box.append(el('h4', {}, tx('كل الاختيارات', 'All picks') + ' (' + P.length + ')'));
  box.append(el('table', { class: 'tbl', style: 'font-size:11px' }, el('tr', {}, ...[tx('التاريخ', 'Date'), tx('السهم', 'Symbol'), tx('نوع', 'Tier'), tx('الدخول', 'Zone'), tx('وقف', 'Stop'), tx('هدف', 'Target'), tx('الحالة', 'Status'), tx('دخل', 'In'), tx('خرج', 'Out'), tx('الصافي', 'Net')].concat(anyLive ? [tx('الحالة الآن', 'Live status')] : []).map(x => el('th', {}, x))),
    ...H.map(p => el('tr', { class: 'clk', onclick: go(p.id) }, el('td', {}, p.date), el('td', {}, p.id), el('td', {}, '' + p.tier), el('td', {}, p.zlo + '–' + p.zhi), el('td', {}, '' + p.stop), el('td', {}, '' + p.tgt), el('td', {}, stl[p.st] || p.st), el('td', {}, p.ent != null ? p.ent + ' (' + (p.ed || '').slice(5) + ')' : ''), el('td', {}, p.ex != null ? p.ex + ' (' + (p.xd || '').slice(5) + ')' : p.last != null ? tx('الآن ', 'now ') + p.last : ''), el('td', {}, pc(p.net)), ...(anyLive ? [el('td', {}, lvTxt(p))] : [])))));
}

function renderOpp() {
  const box = $('#oppBox'), ar = lang === 'ar', R = (window.EGX_SCAN && window.EGX_SCAN.rows) || []; box.innerHTML = '';
  const E = R.filter(r => r.sig === 'E').sort((x, y) => y.rr - x.rr), W = R.filter(r => r.sig === 'W' && r.why !== 'nosup' && r.zhi != null && r.last <= r.zhi * 1.04).sort((x, y) => y.rr - x.rr).slice(0, 15);
  box.append(el('div', { class: 'hint' }, (ar ? 'تحليل حركة سعر، مش نصيحة ولا ضمان. الأسهم المؤكدة بياناتها بس.' : 'Price-action analysis, not advice, not a guarantee. Verified-data stocks only.')));
  const tbl = (rows, title) => { if (!rows.length) return; box.append(el('h4', {}, title + ' (' + rows.length + ')')); const t = el('table', { class: 'tbl' }, el('tr', {}, ...[ar ? 'السهم' : 'Symbol', ar ? 'السعر' : 'Price', ar ? 'دخول' : 'Entry', ar ? 'هدف' : 'Target', ar ? 'وقف' : 'Stop', ar ? 'أيام' : 'Days', ar ? 'مقابل المعتاد' : 'vs usual'].map(x => el('th', {}, x))));
    rows.forEach(r => { const v = verdictOf(r); t.append(el('tr', { class: 'clk', title: v.why, onclick: () => { setSymbol(r.id); hidePanel(); } }, el('td', {}, r.id), el('td', {}, '' + ovl(r).last), el('td', {}, r.zlo + '–' + r.zhi), el('td', {}, '' + r.tgt), el('td', {}, '' + r.stop), el('td', {}, '~' + r.days), el('td', {}, (r.vs > 0 ? '+' : '') + r.vs + '%'))); }); box.append(t); };
  tbl(E, ar ? '🟢 ادخل دلوقتي' : '🟢 Enter now'); tbl(W, ar ? '🟡 قريب من الدخول' : '🟡 Close to entry zone');
  if (!E.length && !W.length) box.append(el('div', { class: 'hint' }, ar ? 'مفيش فرص واضحة النهاردة' : 'No clear opportunities today'));
}
window.__dbg = { favRow, statsFor, ovl, get S() { return S; } };

/* ---------------- fair value (experimental, separate from Picks and rules) ---------------- */
let FV = null, FVQ = '', FVF = 0, FVS = { k: 'gap', d: 1 };
const FV_PEERS = 5, FV_MAXAGE = 200, FV_RATIO = 2;
async function loadFV() {
  if (FV) return FV;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  const r = await fetch('https://scanner.tradingview.com/egypt/scan', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ columns: ['name', 'earnings_per_share_basic_ttm', 'earnings_per_share_basic_fy', 'book_value_per_share_fq', 'book_value_per_share_fy', 'fiscal_period_end_fq', 'fiscal_period_end_fy', 'net_income_ttm', 'net_income_fy', 'total_shares_outstanding_fundamental', 'fundamental_currency_code', 'sector'], range: [0, 1000] }), signal: ctl.signal }); clearTimeout(to);
  const j = await r.json(); if (!j || !Array.isArray(j.data) || j.data.length < 100) throw new Error('fv');
  const now = Date.now() / 1000, age = (t) => (now - t) / 86400, dstr = (t) => new Date(t * 1000).toISOString().slice(0, 10), med = (a) => { a = a.slice().sort((p, q) => p - q); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const rows = j.data.map(d => { const [id, et, ef, bq, bf, fq, fy, nit, nif, sh, cur, sec] = d.d; return { id, et, ef, bq, bf, fq, fy, nit, nif, sh, cur, sec }; }).filter(x => symMap[x.id]);
  rows.forEach(x => {
    const f = favRow(x.id); x.px = f ? f.last : null;
    if (x.et != null && x.fq && age(x.fq) <= FV_MAXAGE) { x.eps = x.et; x.epsT = 'TTM'; x.epsD = dstr(x.fq); x.ni = x.nit; }
    else if (x.ef != null && x.fy && age(x.fy) <= 365) { x.eps = x.ef; x.epsT = 'FY'; x.epsD = dstr(x.fy); x.ni = x.nif; }
    if (x.bq != null && x.fq && age(x.fq) <= FV_MAXAGE) { x.bv = x.bq; x.bvD = dstr(x.fq); }
    else if (x.bf != null && x.fy && age(x.fy) <= 365) { x.bv = x.bf; x.bvD = dstr(x.fy); }
    x.why = (x.et == null && x.ef == null) || (x.bq == null && x.bf == null) ? 'noeps' : x.cur !== 'EGP' ? 'cur' : x.eps == null || x.bv == null ? 'stale' : !(x.eps > 0) ? 'loss' : !(x.bv > 0) ? 'bv' : !(x.px > 0) ? 'nopx' : !x.sec ? 'sec' : (x.px / x.eps < 1.5 || x.px / x.eps > 80 || x.px / x.bv < 0.1 || x.px / x.bv > 15) ? 'unit' : (x.ni && x.sh && (x.ni / x.sh / x.eps < 0.75 || x.ni / x.sh / x.eps > 1.33)) ? 'incons' : null;
  });
  const ok = rows.filter(x => !x.why);
  ok.forEach(x => {
    const peers = ok.filter(y => y.sec === x.sec && y.id !== x.id).map(y => y.px / y.eps); x.np = peers.length;
    x.G = Math.sqrt(22.5 * x.eps * x.bv);
    if (peers.length >= 3) { x.pe = med(peers); x.E = x.eps * x.pe; if (Math.max(x.G, x.E) / Math.min(x.G, x.E) > FV_RATIO) { x.why = 'dis'; return; } }
    if (x.pe == null) { x.tier = 'C'; x.tr = 'peers'; }
    else if (x.epsT === 'TTM' && x.np >= FV_PEERS) x.tier = 'A';
    else { x.tier = 'B'; x.tr = x.epsT === 'FY' ? 'fy' : 'fewpeers'; }
  });
  FV = rows; return FV;
}
function fvCalc(x) {
  const o = { id: x.id, px: x.px, x };
  if (x.why) { o.v = 'none'; o.why = x.why; return o; }
  o.tier = x.tier; if (x.E == null) { o.lo = o.hi = o.mid = x.G; } else { o.lo = Math.min(x.G, x.E); o.hi = Math.max(x.G, x.E); o.mid = (o.lo + o.hi) / 2; }
  o.gap = x.px / o.mid - 1; if (o.gap > 2 || o.gap < -0.7) { o.v = 'none'; o.why = 'extreme'; o.tier = null; return o; } o.v = x.px < o.lo ? 'cheap' : x.px > o.hi ? 'exp' : 'fair'; return o;
}
function strongRow(id) { const r = window.EGX_SCAN && window.EGX_SCAN.rows.find(x => x.id === id); return !!r && strongOf(r); }
function renderFV() {
  const box = $('#fvBox'), ar = lang === 'ar'; box.innerHTML = '';
  box.append(el('div', { class: 'hint', style: 'border:1px solid var(--mut);padding:6px;margin-bottom:8px' }, ar ? '⚗ تجريبي. ده تقدير بنموذج حسابي، مش سعر اتأكد من السوق، ومش إشارة ومش نصيحة. بيتحسب بس من أرقام حقيقية منشورة بالجنيه (ربحية السهم والقيمة الدفترية من الميزانية، وتاريخها ظاهر). ثقة عالية: ربحية آخر 12 شهر + ميزانية لا أقدم من 200 يوم + 5 أسهم أو أكتر من القطاع + طريقتين متقاربتين. ثقة متوسطة: ربحية السنة المالية (لا أقدم من 12 شهر) أو 3-4 أسهم من القطاع فقط. ثقة منخفضة: طريقة واحدة بس (رقم جراهام) لأن القطاع صغير. لو الطريقتين اختلفوا أكتر من الضعف، أو أي مدخل ناقص أو قديم أو خسارة أو غير متسق، بيظهر "لا يوجد تقدير". تنبيه: ربحية السهم هنا من مصدر البيانات وممكن تكون أقل من الربحية المعلنة في تقرير الشركة (في فحصنا: صافي ربح التليكوم 20.4 مليار في المصدر مقابل 22.6 معلن، والبنك التجاري الدولي 61.6 مقابل 82.2)، فالسعر العادل ممكن يطلع أقل من الحقيقي. مفيش أي رقم بيتملى بالافتراض. مفصول عن الاختيارات ومش داخل في أي قاعدة.' : '⚗ Experimental. A model estimate, not a market-proven price, not a signal and not advice. Computed only from real reported figures in EGP (EPS and book value per share from the balance sheet, dates shown). High confidence: EPS for the last 12 months + balance sheet no older than 200 days + 5 or more sector peers + two methods within 2x. Medium: fiscal-year EPS (under 12 months old) or only 3-4 sector peers. Low: one method only (Graham number) because the sector is too small. If the two methods differ by more than 2x, or any input is missing, stale, a loss or inconsistent, it shows "No estimate". Note: EPS here comes from the data feed and can be lower than the figure in the company own report (our check: Telecom Egypt net profit 20.4bn in the feed vs 22.6bn reported, CIB 61.6bn vs 82.2bn), so a fair price can come out lower than the true one. No number is ever filled by assumption. Kept separate from Picks and used by no rule.'));
  if (!FV) { box.append(el('div', { class: 'hint' }, ar ? 'بحمّل بيانات الأرباح…' : 'Loading fundamentals…')); loadFV().then(() => { if (!$('#tab-fv').hidden) renderFV(); }).catch(() => { box.append(el('div', { class: 'hint' }, ar ? 'تعذر تحميل بيانات الأرباح الآن.' : 'Could not load fundamentals right now.')); }); return; }
  const all = FV.map(fvCalc), cov = all.filter(o => o.v !== 'none'), nt = (t) => cov.filter(o => o.tier === t).length;
  const names = ar ? { cheap: 'السعر أقل من النطاق', fair: 'داخل النطاق', exp: 'السعر أعلى من النطاق', none: 'لا يوجد تقدير' } : { cheap: 'Price below range', fair: 'In range', exp: 'Price above range', none: 'No estimate' };
  const tn = ar ? { A: 'ثقة عالية', B: 'ثقة متوسطة', C: 'ثقة منخفضة' } : { A: 'High confidence', B: 'Medium confidence', C: 'Low confidence' };
  const tr = ar ? { fy: 'ربحية السنة المالية', fewpeers: 'أسهم قطاع قليلة (3-4)', peers: 'طريقة واحدة، القطاع صغير' } : { fy: 'fiscal-year EPS', fewpeers: 'only 3-4 sector peers', peers: 'one method, sector too small' };
  const why = ar ? { noeps: 'مفيش أرباح منشورة', cur: 'عملة غير الجنيه', stale: 'بيانات قديمة', loss: 'خسارة', bv: 'قيمة دفترية غير موجبة', nopx: 'مفيش سعر', sec: 'مفيش قطاع', unit: 'السعر والأرباح مش متطابقين (عملة أو فئة أسهم مختلفة)', dis: 'الطريقتين مختلفتين أكتر من الضعف', incons: 'الأرباح مش متسقة مع صافي الدخل وعدد الأسهم', extreme: 'الفرق كبير جداً (النموذج غالباً مش مناسب للسهم ده)' } : { noeps: 'No reported earnings', cur: 'Not in EGP', stale: 'Data too old', loss: 'Loss-making', bv: 'Book value not positive', nopx: 'No price', sec: 'No sector', unit: 'Price and earnings do not match (different currency or share class)', dis: 'Methods differ by more than 2x', incons: 'Earnings inconsistent with net income and share count', extreme: 'Gap too extreme (the model likely does not fit this stock)' };
  const opts = [ar ? 'الكل' : 'All', tn.A, tn.B, tn.C, names.none, ar ? 'علامة ▲ فقط' : 'Mark ▲ only'];
  const sel = el('select', {}, opts.map((t, i) => el('option', { value: i }, t))); sel.value = FVF; sel.onchange = (e) => { FVF = +e.target.value; renderFV(); };
  const inp = el('input', { type: 'text', placeholder: ar ? 'بحث' : 'Search', value: FVQ }); inp.oninput = (e) => { FVQ = e.target.value.toUpperCase().trim(); renderFV(); const n = $('#fvBox input'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  const f = FVF; let rows = all.filter(o => (f === 0 || (f === 5 ? strongRow(o.id) : f === 4 ? o.v === 'none' : o.tier === ['', 'A', 'B', 'C'][f])) && (!FVQ || o.id.includes(FVQ)));
  rows.sort((a, b) => { const x = a[FVS.k], y = b[FVS.k]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * FVS.d; });
  box.append(el('div', { class: 'row' }, sel, inp), el('div', { class: 'hint' }, (ar ? 'علامة ▲ = ' : 'Mark ▲ = ') + STRONG_TXT[ar ? 0 : 1] + ' · ' + all.filter(o => strongRow(o.id)).length + ' ' + (ar ? 'سهم. منفصلة عن الاختيارات والسجل، والسعر العادل مش جزء من شروطها.' : 'stocks. Separate from Picks and the log; fair price is not one of its criteria.')), el('div', { class: 'hint' }, (ar ? 'عندها تقدير: ' : 'With an estimate: ') + cov.length + ' / ' + all.length + ' · ' + tn.A + ' ' + nt('A') + ' · ' + tn.B + ' ' + nt('B') + ' · ' + tn.C + ' ' + nt('C')));
  const th = [['id', ar ? 'الرمز' : 'Symbol'], ['px', ar ? 'السعر' : 'Price'], ['mid', ar ? 'السعر العادل (النطاق)' : 'Fair price (range)'], ['gap', ar ? 'الفرق' : 'Gap'], ['v', ar ? 'الحالة' : 'Status'], ['sg', ar ? 'العلامة' : 'Mark']].map(([k, n]) => el('th', { onclick: () => { FVS = { k, d: FVS.k === k ? -FVS.d : 1 }; renderFV(); } }, n));
  const trs = rows.map(o => { const x = o.x, inputs = x.eps != null && x.bv != null ? 'EPS ' + fmt(x.eps) + ' (' + x.epsT + ' ' + (ar ? 'حتى ' : 'to ') + x.epsD + ') · BV ' + fmt(x.bv) + ' (' + x.bvD + ')' : '';
    const tip = o.v === 'none' ? inputs : inputs + ' · Graham ' + fmt(x.G) + (x.E != null ? ' · P/E×EPS ' + fmt(x.E) + ' (P/E ' + fmt(x.pe, 1) + ', ' + x.np + (ar ? ' سهم من القطاع' : ' sector peers') + ')' : '');
    const status = o.v === 'none' ? names.none + ': ' + (why[o.why] || '') : names[o.v] + ' · ' + tn[o.tier] + (o.tier === 'A' ? '' : ' (' + tr[x.tr] + ')');
    return el('tr', { class: 'clk', title: tip, onclick: () => { setSymbol(o.id); hidePanel(); } }, el('td', {}, el('span', {}, o.id, inputs ? el('br') : '', inputs ? el('small', { style: 'color:var(--mut);font-size:9px' }, inputs) : '')), el('td', { class: 'n' }, fmt(o.px)),
      el('td', { class: 'n' }, o.v === 'none' ? '–' : el('span', {}, el('b', {}, fmt(o.mid)), o.tier === 'C' ? ' †' : '', o.tier === 'C' ? '' : el('br'), o.tier === 'C' ? '' : el('small', { style: 'color:var(--mut);font-size:10px' }, fmt(o.lo) + '–' + fmt(o.hi)))), el('td', { class: 'n ' + (o.gap == null ? '' : o.gap < 0 ? 'u' : 'd') }, o.gap == null ? '–' : pct(o.gap)), el('td', {}, status), el('td', { title: STRONG_TXT[ar ? 0 : 1] }, strongRow(o.id) ? '▲' : '')); });
  box.append(el('table', {}, el('thead', {}, el('tr', {}, th)), el('tbody', {}, trs)), el('div', { class: 'hint' }, ar ? 'السعر العادل = منتصف نتيجة طريقتين: رقم جراهام (جذر 22.5 × الربحية × القيمة الدفترية) وربحية السهم × متوسط مكرر ربحية القطاع (من باقي أسهم القطاع، بدون السهم نفسه). † = رقم جراهام فقط. الفرق = السعر مقابل السعر العادل (سالب = أقل من العادل). بيانات الربحية والميزانية بتتحدث ربع سنوي وتاريخها ظاهر تحت الرمز.' : 'Fair price = the middle of two methods: the Graham number (square root of 22.5 x EPS x book value) and EPS x the median P/E of the sector (other stocks in the sector, excluding the stock itself). † = Graham number only. Gap = price vs fair price (negative = below fair). Earnings and balance sheet data update quarterly and its date is shown under the symbol.'));
}
