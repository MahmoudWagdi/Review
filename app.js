'use strict';
/* =========================================================
   راجع نفسك — بوصلتك اليومية للحياة والشغل
   أهداف مرنة، متابعة يومية، وقفة أسبوعية، وحلول من الجذور
   كل البيانات محفوظة محلياً على الجهاز (localStorage)
   ========================================================= */

const STORE_KEY = 'raje3_nafsak_v1';
const MAX_GOALS = 6;
const LOCALE = 'ar-EG-u-nu-latn';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = (n) => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const lastNDays = (n, end = new Date()) => Array.from({ length: n }, (_, i) => dkey(addDays(end, -(n - 1 - i))));
const daysRange = (from, to) => { const out = []; let d = parseKey(from); const e = parseKey(to); while (d <= e) { out.push(dkey(d)); d = addDays(d, 1); } return out; };
const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const fmtLong = (k) => new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(parseKey(k));
const fmtShort = (k) => new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' }).format(parseKey(k));
const fmtMonth = (m) => new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' }).format(parseKey(m + '-01'));
const fmtWd = (k) => new Intl.DateTimeFormat(LOCALE, { weekday: 'short' }).format(parseKey(k)).replace('ال', '').slice(0, 3);
const fmtWdFull = (d) => new Intl.DateTimeFormat(LOCALE, { weekday: 'long' }).format(d);
const fmtNum = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
const clip = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
const daysTxt = (n) => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;
const timesTxt = (n) => n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n <= 10 ? `${n} مرات` : `${n} مرة`;

/* ---------- categories & templates ---------- */
const CATS = {
  life:   { label: 'حياتي', icon: '🏠' },
  work:   { label: 'شغلي', icon: '💼' },
  health: { label: 'صحتي', icon: '💪' },
  growth: { label: 'تطويري', icon: '🌱' },
};

const TEMPLATES = [
  { icon: '📱', title: 'السوشيال ميديا والـ Reels', kind: 'daily', dir: 'max', target: 60, unit: 'دقيقة', step: 10, cat: 'life' },
  { icon: '📖', title: 'القراءة', kind: 'daily', dir: 'min', target: 20, unit: 'صفحة', step: 5, cat: 'growth' },
  { icon: '🏃', title: 'الرياضة / الجيم', kind: 'weekly', dir: 'min', target: 3, unit: 'مرات', step: 1, cat: 'health' },
  { icon: '💼', title: 'إنجاز أهم مهمة في الشغل', kind: 'bool', dir: 'min', target: 1, unit: 'مرة', step: 1, cat: 'work' },
  { icon: '😴', title: 'النوم بدري', kind: 'daily', dir: 'min', target: 7, unit: 'ساعات', step: 0.5, cat: 'health' },
  { icon: '🎓', title: 'تعلّم مهارة جديدة', kind: 'daily', dir: 'min', target: 30, unit: 'دقيقة', step: 10, cat: 'growth' },
  { icon: '💧', title: 'شرب المية', kind: 'daily', dir: 'min', target: 8, unit: 'أكواب', step: 1, cat: 'health' },
  { icon: '💸', title: 'الالتزام بالميزانية اليومية', kind: 'bool', dir: 'min', target: 1, unit: 'مرة', step: 1, cat: 'life' },
  { icon: '🕌', title: 'الصلاة في وقتها', kind: 'daily', dir: 'min', target: 5, unit: 'صلوات', step: 1, cat: 'life' },
  { icon: '⏱️', title: 'شغل مركّز بدون تشتت', kind: 'daily', dir: 'min', target: 4, unit: 'ساعات', step: 0.5, cat: 'work' },
  { icon: '👨‍👩‍👧', title: 'وقت مع العيلة', kind: 'daily', dir: 'min', target: 30, unit: 'دقيقة', step: 10, cat: 'life' },
];
const EMOJIS = ['🎯', '📱', '📖', '🏃', '😴', '🎓', '💧', '💸', '🕌', '💼', '👨‍👩‍👧', '🥗', '⏱️', '✍️', '🧘', '🗣️'];

const VERDICT = {
  ok:  { label: 'ممتاز', cls: 'ok', icon: '✅' },
  ofi: { label: 'قريب من الهدف', cls: 'ofi', icon: '🟡' },
  nc:  { label: 'محتاج وقفة', cls: 'nc', icon: '🔴' },
  na:  { label: 'مفيش بيانات', cls: 'na', icon: '⚪' },
};
const ISSUE_STATUS = {
  analysis: { label: 'محتاج نعرف السبب', cls: 'nc', icon: '🔎' },
  action:   { label: 'خطوة قيد التنفيذ', cls: 'ofi', icon: '🛠️' },
  verify:   { label: 'بنتأكد إن الحل نفع', cls: 'info', icon: '⏳' },
  closed:   { label: 'اتحلت واتقفلت', cls: 'ok', icon: '✅' },
};
const WHY_PH = [
  'مثلاً: قعدت 3 ساعات على الـ Reels بالليل',
  'مثلاً: بمسك الموبايل قبل النوم ومش بسيبه',
  'مثلاً: الموبايل بيبقى جنبي على السرير',
  'مثلاً: بشحنه جنب السرير علشان المنبّه',
  'مثلاً: معنديش منبّه غير الموبايل',
];
const WHY_CHIPS = [
  { label: '🏠 المكان والبيئة', starter: 'الحاجة اللي بتشتتني موجودة قدامي طول الوقت' },
  { label: '⏰ ضغط الوقت', starter: 'الوقت ضاع مني ومكنتش مرتب أولوياتي' },
  { label: '🧠 النسيان', starter: 'نسيت أعملها ومكنش فيه حاجة تفكرني' },
  { label: '📱 التشتت', starter: 'الإشعارات والموبايل سحبوا تركيزي' },
  { label: '🔋 الإرهاق', starter: 'كنت مرهق ومش قادر أركز في حاجة صعبة' },
  { label: '📋 نقص التخطيط', starter: 'بدأت اليوم من غير ما أحدد خطوة واضحة' },
];

/* ---------- state ---------- */
function defaultState() {
  return {
    version: 2,
    settings: { name: '', policy: '', onboarded: false, startedAt: '', okPct: 85, ofiPct: 60 },
    goals: [], logs: {}, audits: [], ncs: [], reviews: {},
  };
}
function normalize(d) {
  const base = defaultState();
  const res = { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) } };
  res.goals = (res.goals || []).map((g) => ({ kind: 'daily', cat: 'life', ...g }));
  return res;
}
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { console.warn(e); }
  return defaultState();
}
let S = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { toast('مقدرتش أحفظ البيانات ⚠️'); }
}

const ui = {
  tab: 'today',
  day: dkey(),
  month: dkey().slice(0, 7),
  auditDraft: null,
  whys: null,
  ob: { step: 0, name: '', policy: '', picks: new Set([0, 1, 2, 3]) },
  sos: { mins: 10, left: 600, running: false, timer: null },
};

/* ---------- domain ---------- */
const activeGoals = () => S.goals.filter((g) => !g.archived);
const goalById = (id) => S.goals.find((g) => g.id === id);
const ncById = (id) => S.ncs.find((n) => n.id === id);
const getLog = (k) => S.logs[k] || { values: {}, note: '', rest: false };
const isRestDay = (k) => !!S.logs[k]?.rest;
const goalKind = (g) => g.kind || 'daily';
const valOf = (k, gid) => {
  const v = S.logs[k]?.values?.[gid];
  return v === undefined || v === null || v === '' ? null : Number(v);
};
const isMet = (g, v) => {
  if (v == null) return null;
  if (goalKind(g) !== 'daily') return v >= 1;
  return g.dir === 'max' ? v <= g.target : v >= g.target;
};
function targetText(g) {
  const k = goalKind(g);
  if (k === 'bool') return 'كل يوم (نعم / لا)';
  if (k === 'weekly') return `${timesTxt(g.target)} في الأسبوع`;
  return `${g.dir === 'max' ? 'بحد أقصى' : 'على الأقل'} ${fmtNum(g.target)} ${g.unit} في اليوم`;
}
const dayHasLog = (k) => {
  const l = S.logs[k];
  return !!l && (!!l.rest || Object.keys(l.values || {}).length > 0);
};

function ensureLog(k) { if (!S.logs[k]) S.logs[k] = { values: {}, note: '' }; return S.logs[k]; }
function cleanupLog(k) {
  const l = S.logs[k];
  if (l && !l.rest && !Object.keys(l.values || {}).length && !l.note) delete S.logs[k];
}
function setVal(k, gid, v) {
  const l = ensureLog(k);
  if (v === null || v === '' || Number.isNaN(Number(v))) delete l.values[gid];
  else {
    l.values[gid] = Number(v);
    const g = goalById(gid);
    if (g && k < g.createdAt) g.createdAt = k;
  }
  cleanupLog(k);
  save();
}

/** حساب نسبة الالتزام (نستبعد أيام الراحة عشان متظلمش النسبة) */
function compliance(g, days) {
  const eligible = days.filter((k) => k >= (g.createdAt || '0000') && !isRestDay(k));
  if (!eligible.length) return null;
  const kind = goalKind(g);
  let met = 0, logged = 0, sum = 0;
  for (const k of eligible) {
    const v = valOf(k, g.id);
    if (v != null) { logged++; sum += v; if (isMet(g, v)) met++; }
  }
  if (kind === 'weekly') {
    const expected = Math.max(1, (g.target * eligible.length) / 7);
    const pct = Math.min(100, Math.round((met / expected) * 100));
    return { pct, met, logged, total: eligible.length, expected: Math.round(expected), avg: null, kind };
  }
  return {
    pct: Math.round((met / eligible.length) * 100),
    met, logged, total: eligible.length,
    avg: logged ? Math.round((sum / logged) * 10) / 10 : null,
    kind,
  };
}
function verdict(pct) {
  if (pct == null) return 'na';
  if (pct >= S.settings.okPct) return 'ok';
  if (pct >= S.settings.ofiPct) return 'ofi';
  return 'nc';
}
function streak() {
  let d = new Date();
  if (!dayHasLog(dkey(d))) d = addDays(d, -1);
  let n = 0;
  while (dayHasLog(dkey(d))) { n++; d = addDays(d, -1); }
  return n;
}
function weekCountFor(g, refDay) {
  const d = parseKey(refDay);
  const satOffset = (d.getDay() + 1) % 7; // الأسبوع يبدأ السبت
  const start = addDays(d, -satOffset);
  const days = daysRange(dkey(start), refDay);
  return days.filter((k) => valOf(k, g.id) >= 1).length;
}
const lastAudit = () => S.audits[S.audits.length - 1] || null;
function daysSinceAudit() {
  const la = lastAudit();
  return diffDays(la ? la.date : S.settings.startedAt || dkey(), dkey());
}
const auditDue = () => activeGoals().length > 0 && daysSinceAudit() >= 7;
function auditDueText() {
  const la = lastAudit(); const n = daysSinceAudit(); const left = 7 - n;
  if (la) return n >= 7 ? `آخر مراجعة كانت من ${daysTxt(n)}` : `المراجعة الجاية بعد ${daysTxt(left)}، وتقدر تعملها بدري`;
  return n >= 7 ? `بقالك ${daysTxt(n)} بتسجّل، وده وقت أول مراجعة` : `أول مراجعة بعد ${daysTxt(left)}، وتقدر تجرّبها دلوقتي`;
}
const auditDays = () => (dayHasLog(dkey()) ? lastNDays(7) : lastNDays(7, addDays(new Date(), -1)));

function newNC(o) {
  const date = o.date || dkey();
  const n = {
    id: uid(), goalId: o.goalId || null, cat: o.cat || (o.goalId && goalById(o.goalId)?.cat) || 'life',
    source: o.source || 'manual', auditId: o.auditId || null,
    desc: o.desc, createdAt: date, status: 'analysis', repeat: 1,
    whys: [], rootCause: '', correction: '', action: '', dueDate: '', implementedAt: '', closedAt: '',
    attempts: [], history: [{ date, text: o.source === 'audit' ? 'ظهرت في المراجعة الأسبوعية' : 'اتسجلت يدوياً' }],
  };
  S.ncs.push(n);
  return n;
}

function runAudit(days, date, refl = {}) {
  const results = activeGoals().map((g) => {
    const c = compliance(g, days);
    return {
      goalId: g.id, title: g.title, icon: g.icon, kind: goalKind(g), unit: g.unit, target: g.target, dir: g.dir,
      pct: c ? c.pct : null, met: c ? c.met : 0, logged: c ? c.logged : 0, total: c ? c.total : 0,
      expected: c ? c.expected : null, avg: c ? c.avg : null,
      verdict: verdict(c ? c.pct : null),
    };
  });
  const valid = results.filter((r) => r.pct != null);
  const score = valid.length ? Math.round(valid.reduce((a, r) => a + r.pct, 0) / valid.length) : 0;
  const a = {
    id: uid(), date, from: days[0], to: days[days.length - 1], results, score,
    strengths: refl.strengths || '', obstacles: refl.obstacles || '', lessons: refl.lessons || '',
    prep: refl.prep || '', ncIds: [],
  };
  for (const r of results.filter((x) => x.verdict === 'nc')) {
    const missing = r.total - r.logged;
    const desc = r.kind === 'weekly'
      ? `المستهدف ${timesTxt(r.target)} في الأسبوع، واتنفذت ${timesTxt(r.met)} (${r.pct}%).`
      : `المستهدف ${targetText(r)}، واتحقق في ${r.met} من أصل ${r.total} أيام (${r.pct}%)${missing ? ` — فيه ${daysTxt(missing)} من غير تسجيل` : ''}.`;
    const ex = S.ncs.find((n) => n.goalId === r.goalId && n.status !== 'closed');
    if (ex) {
      ex.repeat = (ex.repeat || 1) + 1;
      ex.desc = desc;
      ex.history.push({ date, text: `اتكررت في مراجعة ${fmtShort(date)} (${r.pct}%)` });
      a.ncIds.push(ex.id);
    } else {
      a.ncIds.push(newNC({ goalId: r.goalId, source: 'audit', auditId: a.id, desc, date }).id);
    }
  }
  S.audits.push(a);
  return a;
}

/* ---------- insights & saved time ---------- */
function savedTimeMonth(days) {
  let mins = 0;
  const maxTimeGoals = S.goals.filter((g) => goalKind(g) === 'daily' && g.dir === 'max' && /دقيق|ساع/.test(g.unit));
  for (const g of maxTimeGoals) {
    const mult = /ساع/.test(g.unit) ? 60 : 1;
    for (const k of days) {
      if (isRestDay(k)) continue;
      const v = valOf(k, g.id);
      if (v != null && v < g.target) mins += (g.target - v) * mult;
    }
  }
  return Math.round(mins);
}
function fmtSaved(mins) {
  if (mins < 60) return `${mins} دقيقة`;
  const h = Math.round((mins / 60) * 10) / 10;
  return `${fmtNum(h)} ساعة`;
}

function computeInsights(days) {
  const out = [];
  const goals = activeGoals();
  const activeDays = days.filter((k) => !isRestDay(k) && dayHasLog(k));
  if (activeDays.length < 7 || !goals.length) return out;

  // 1) أفضل وأضعف يوم في الأسبوع
  const byWd = Array.from({ length: 7 }, () => ({ sum: 0, cnt: 0, days: 0 }));
  for (const k of activeDays) {
    const wd = parseKey(k).getDay();
    let met = 0, tot = 0;
    for (const g of goals) {
      if (goalKind(g) === 'weekly' || k < (g.createdAt || '')) continue;
      const v = valOf(k, g.id);
      if (v != null) { tot++; if (isMet(g, v)) met++; }
    }
    if (tot > 0) { byWd[wd].sum += (met / tot) * 100; byWd[wd].cnt++; byWd[wd].days++; }
  }
  const wdStats = byWd.map((b, i) => ({ wd: i, avg: b.cnt >= 2 ? Math.round(b.sum / b.cnt) : null })).filter((x) => x.avg != null);
  if (wdStats.length >= 3) {
    const best = wdStats.reduce((a, b) => (b.avg > a.avg ? b : a));
    const worst = wdStats.reduce((a, b) => (b.avg < a.avg ? b : a));
    if (best.avg - worst.avg >= 15) {
      const ref = new Date(2026, 0, 4); // Sunday = 0
      const nameOf = (wd) => fmtWdFull(addDays(ref, wd));
      out.push(`📅 <b>إيقاع أسبوعك:</b> أعلى التزام عندك يوم <b>${nameOf(best.wd)}</b> (${best.avg}%)، وأقل يوم هو <b>${nameOf(worst.wd)}</b> (${worst.avg}%).`);
    }
  }

  // 2) تأثير الدومينو بين الأهداف
  const dailyGoals = goals.filter((g) => goalKind(g) !== 'weekly');
  let bestPair = null;
  for (let i = 0; i < dailyGoals.length; i++) {
    for (let j = 0; j < dailyGoals.length; j++) {
      if (i === j) continue;
      const a = dailyGoals[i], b = dailyGoals[j];
      let onMet = 0, onMetTot = 0, onMiss = 0, onMissTot = 0;
      for (const k of activeDays) {
        const va = valOf(k, a.id), vb = valOf(k, b.id);
        if (va == null || vb == null) continue;
        if (isMet(a, va)) { onMetTot++; if (isMet(b, vb)) onMet++; }
        else { onMissTot++; if (isMet(b, vb)) onMiss++; }
      }
      if (onMetTot >= 2 && onMissTot >= 2) {
        const p1 = Math.round((onMet / onMetTot) * 100);
        const p2 = Math.round((onMiss / onMissTot) * 100);
        const diff = p1 - p2;
        if (diff >= 20 && (!bestPair || diff > bestPair.diff)) bestPair = { a, b, p1, p2, diff };
      }
    }
  }
  if (bestPair) {
    out.push(`🔗 <b>تأثير الدومينو:</b> لما بتحقق «${esc(bestPair.a.title)}»، نسبة التزامك بـ «${esc(bestPair.b.title)}» بتوصل لـ <b>${bestPair.p1}%</b> بدل <b>${bestPair.p2}%</b>.`);
  }
  return out;
}

/* ---------- UI primitives ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2000);
}
function openModal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet">${html}</div>`;
  m.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  stopSosTimer();
  const m = $('#modal');
  m.classList.add('hidden');
  m.innerHTML = '';
  document.body.style.overflow = '';
}
const sheetHead = (title) => `<div class="sheet-head"><h2>${title}</h2><button class="icon-btn sm" data-action="closeModal" aria-label="إغلاق">✕</button></div>`;
const chipCls = (m) => (m === true ? 'ok' : m === false ? 'nc' : 'na');
function chipTxt(g, v) {
  if (v == null) return 'متسجلش';
  const m = isMet(g, v);
  if (m === true) return '✓ تمام';
  const k = goalKind(g);
  if (k === 'bool') return '✗ معملتهاش';
  if (k === 'weekly') return '—';
  if (g.dir === 'max') {
    const over = Math.round((v - g.target) * 10) / 10;
    return over > 0 ? `زيادة ${fmtNum(over)}` : 'تخطيت الحد';
  }
  const left = Math.round((g.target - v) * 10) / 10;
  return v > 0 && left > 0 ? `فاضل ${fmtNum(left)}` : 'لسه موصلتش';
}

/* ---------- render ---------- */
function render() {
  const view = $('#view');
  if (!S.settings.onboarded) {
    document.body.classList.add('onboarding');
    view.innerHTML = renderOnboarding();
    return;
  }
  document.body.classList.remove('onboarding');
  const fn = { today: renderToday, plan: renderPlan, audit: renderAudit, act: renderAct, review: renderReview }[ui.tab] || renderToday;
  view.innerHTML = fn();
  $$('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
  updateBadges();
}
function updateBadges() {
  $('.tabbar [data-tab="audit"] .badge').hidden = !auditDue();
  const today = dkey();
  const n = S.ncs.filter((x) => x.status === 'analysis' || (x.status === 'action' && x.dueDate && x.dueDate < today)).length;
  const b = $('.tabbar [data-tab="act"] .badge');
  b.hidden = !n;
  b.textContent = n;
}
const alertCard = (cls, icon, title, sub, tab) =>
  `<button class="alert ${cls}" data-action="tab" data-tab="${tab}"><span>${icon}</span><div><b>${title}</b><span class="sub">${sub}</span></div><span class="chev">‹</span></button>`;

/* ===== اليوم ===== */
function renderToday() {
  const goals = activeGoals();
  const k = ui.day; const today = dkey(); const isToday = k === today;
  const log = getLog(k);
  const rest = !!log.rest;
  const metN = goals.filter((g) => isMet(g, valOf(k, g.id)) === true).length;
  const h = new Date().getHours();
  const greet = h < 12 ? 'صباح الخير' : h < 17 ? 'نهارك سعيد' : 'مساء الخير';
  const name = S.settings.name ? ` يا ${esc(S.settings.name)}` : '';
  const openNC = S.ncs.filter((n) => n.status !== 'closed').length;

  let alerts = '';
  if (auditDue()) alerts += alertCard('info', '🔍', 'وقت وقفتك الأسبوعية', auditDueText(), 'audit');
  const overdue = S.ncs.filter((n) => n.status === 'action' && n.dueDate && n.dueDate < today);
  if (overdue.length) alerts += alertCard('nc', '⏰', `${overdue.length} خطوة حل فات ميعادها`, 'تقدر تبدأ فيها النهارده أو تعدّل وقتها', 'act');
  const analysis = S.ncs.filter((n) => n.status === 'analysis');
  if (analysis.length) alerts += alertCard('ofi', '🔎', `${analysis.length} نقطة مستنية نعرف سببها`, 'دقيقتين نفهم السبب ونشيله من طريقه', 'act');
  if (deferredPrompt) alerts += `<button class="alert ok" data-action="install"><span>📲</span><div><b>ثبّت التطبيق على جهازك</b><span class="sub">يفتح زي أي تطبيق ويشتغل من غير نت</span></div><span class="chev">‹</span></button>`;

  let body = '';
  if (rest) {
    body = `<div class="card center" style="border-color:var(--info);background:var(--info-soft);color:var(--info)">
      <div style="font-size:36px">🏖️</div>
      <h3>النهارده يوم راحة</h3>
      <p class="small">استمتع بوقتك من غير أي ضغط — اليوم ده مش هيأثر على التزامك ولا سلسلتك.</p>
      <button class="btn ghost sm" data-action="toggleRest">إلغاء يوم الراحة</button>
    </div>`;
  } else if (goals.length) {
    body = goals.map((g) => goalCard(g, valOf(k, g.id))).join('');
  } else {
    body = `<div class="card empty"><div class="big">🎯</div><h3>لسه مفيش أهداف</h3><p class="muted">ابدأ بتحديد هدف واحد أو اتنين في حياتك أو شغلك.</p><button class="btn primary" data-action="newGoal">➕ أضف أول هدف</button></div>`;
  }
  if (goals.length || rest) {
    body += `<div class="card"><label class="card-title" for="note" style="margin:0 0 4px">📝 موقف النهارده <small class="muted">(إيه اللي ساعدك أو عطّلك؟)</small></label>
      <textarea id="note" rows="2" data-input="note" placeholder="مثلاً: خلصت الشغل بدري، أو سهرت على الموبايل بالليل…">${esc(log.note)}</textarea></div>`;
  }

  return `
  <section class="hello"><h1>${greet}${name} 👋</h1>
    <p class="muted">${S.settings.policy ? `«${esc(S.settings.policy)}»` : 'كل يوم خطوة صغيرة، وكل أسبوع وقفة ترتّب بيها طريقك.'}</p></section>
  <section class="stats">
    <div class="stat"><span class="stat-v">🔥 ${streak()}</span><span class="stat-l">يوم ورا بعض</span></div>
    <div class="stat"><span class="stat-v" id="metCount">${rest ? '🏖️' : `${metN}/${goals.length}`}</span><span class="stat-l">${rest ? 'يوم راحة' : 'أهداف النهارده'}</span></div>
    <div class="stat"><span class="stat-v">${openNC}</span><span class="stat-l">حلول مفتوحة</span></div>
  </section>
  ${alerts}
  <section class="daynav">
    <button class="icon-btn" data-action="dayPrev" aria-label="اليوم اللي قبله">›</button>
    <div><b>${isToday ? 'النهارده' : diffDays(k, today) === 1 ? 'امبارح' : fmtShort(k)}</b><small>${fmtLong(k)}</small></div>
    <button class="icon-btn" data-action="dayNext" aria-label="اليوم اللي بعده" ${isToday ? 'disabled style="opacity:.3"' : ''}>‹</button>
  </section>
  <div class="day-actions">
    <button class="pill-btn ${rest ? 'active' : ''}" data-action="toggleRest">🏖️ ${rest ? 'يوم راحة ✓' : 'خلّي النهارده راحة'}</button>
    ${isToday ? '<button class="pill-btn sos" data-action="openSos">🧘 حاسس إني هتشتت؟</button>' : ''}
  </div>
  ${body}`;
}

function goalCard(g, v) {
  const k = goalKind(g);
  const m = isMet(g, v);
  const cls = k === 'weekly' ? (v >= 1 ? 'is-met' : '') : (m === true ? 'is-met' : m === false ? 'is-miss' : '');
  const weekSub = k === 'weekly' ? ` · الأسبوع ده: ${weekCountFor(g, ui.day)}/${fmtNum(g.target)}` : '';

  let controls = '';
  if (k === 'bool' || k === 'weekly') {
    const yesTxt = k === 'weekly' ? '✓ عملتها النهارده' : '✓ عملتها';
    const noTxt = k === 'weekly' ? 'النهارده لأ' : '✗ معملتهاش';
    controls = `<div class="yn-row">
      <button class="yn-btn yes ${v === 1 ? 'active' : ''}" data-action="setYn" data-id="${g.id}" data-v="1">${yesTxt}</button>
      <button class="yn-btn no ${v === 0 ? 'active' : ''}" data-action="setYn" data-id="${g.id}" data-v="0">${noTxt}</button>
    </div>`;
  } else {
    const s = g.step || 1;
    const quickBtns = g.dir === 'max'
      ? `<button class="qbtn done" data-action="quickVal" data-id="${g.id}" data-v="0">صفر ✓</button>
         <button class="qbtn" data-action="quickAdd" data-id="${g.id}" data-d="${s}">+${fmtNum(s)}</button>
         <button class="qbtn" data-action="quickAdd" data-id="${g.id}" data-d="${s * 3}">+${fmtNum(s * 3)}</button>`
      : `<button class="qbtn done" data-action="quickVal" data-id="${g.id}" data-v="${g.target}">تم الهدف (${fmtNum(g.target)}) ✓</button>
         <button class="qbtn" data-action="quickAdd" data-id="${g.id}" data-d="${s}">+${fmtNum(s)}</button>`;
    controls = `<div class="stepper">
      <button data-action="step" data-id="${g.id}" data-d="-1" aria-label="أقل">−</button>
      <div class="field"><input type="number" inputmode="decimal" min="0" step="any" value="${v ?? ''}" placeholder="—" data-input="logval" data-id="${g.id}" aria-label="${esc(g.title)}"><span class="unit">${esc(g.unit)}</span></div>
      <button data-action="step" data-id="${g.id}" data-d="1" aria-label="أكتر">+</button>
    </div>
    <div class="quick-row">${quickBtns}</div>`;
  }

  return `<div class="card goal ${cls}" data-gid="${g.id}">
    <div class="goal-head"><span class="gicon">${esc(g.icon)}</span>
      <div class="gtitle"><b>${esc(g.title)}</b><small>${targetText(g)}${weekSub}</small></div>
      <span class="chip ${chipCls(m)}">${chipTxt(g, v)}</span></div>
    ${controls}</div>`;
}

function refreshGoal(gid) {
  const g = goalById(gid);
  const card = $(`.goal[data-gid="${gid}"]`);
  if (!g || !card) return;
  const v = valOf(ui.day, gid);
  const k = goalKind(g);
  const m = isMet(g, v);
  card.classList.toggle('is-met', k === 'weekly' ? v >= 1 : m === true);
  card.classList.toggle('is-miss', k !== 'weekly' && m === false);
  const chip = card.querySelector('.chip');
  chip.className = 'chip ' + chipCls(m);
  chip.textContent = chipTxt(g, v);
  if (k === 'weekly') {
    const sm = card.querySelector('.gtitle small');
    if (sm) sm.textContent = `${targetText(g)} · الأسبوع ده: ${weekCountFor(g, ui.day)}/${fmtNum(g.target)}`;
  }
  if (k !== 'daily') {
    card.querySelector('.yn-btn.yes')?.classList.toggle('active', v === 1);
    card.querySelector('.yn-btn.no')?.classList.toggle('active', v === 0);
  }
  const mc = $('#metCount');
  if (mc && !isRestDay(ui.day)) {
    const gs = activeGoals();
    mc.textContent = `${gs.filter((x) => isMet(x, valOf(ui.day, x.id)) === true).length}/${gs.length}`;
  }
}

/* ===== وقفة تركيز (SOS) ===== */
function stopSosTimer() {
  if (ui.sos.timer) { clearInterval(ui.sos.timer); ui.sos.timer = null; }
  ui.sos.running = false;
}
function fmtClock(sec) {
  const m = Math.floor(sec / 60); const s = sec % 60;
  return `${pad(m)}:${pad(s)}`;
}
function openSosModal() {
  stopSosTimer();
  ui.sos.left = ui.sos.mins * 60;
  drawSosModal();
}
function drawSosModal() {
  const alt = activeGoals().find((g) => g.dir === 'min' && !isMet(g, valOf(ui.day, g.id)));
  const s = ui.sos;
  openModal(`${sheetHead('🧘 وقفة تركيز')}
    <p class="muted small">اسأل نفسك ثانية: <b>محتاج راحة بجد ولا مجرد ملل وتشتيت؟</b></p>
    ${alt ? `<div class="callout info">💡 بدل ما تسرح، جرّب تاخد خطوة صغيرة في: <b>${esc(alt.icon)} ${esc(alt.title)}</b></div>` : ''}
    <div class="timer-box">
      <div class="timer-presets">
        ${[5, 10, 15].map((m) => `<button class="${s.mins === m ? 'active' : ''}" data-action="sosPreset" data-m="${m}">${m} دقايق</button>`).join('')}
      </div>
      <div class="timer-num" id="sosClock">${fmtClock(s.left)}</div>
      <div class="btn-row">
        <button class="btn primary" id="sosToggle" data-action="sosToggle">${s.running ? '⏸️ وقّف مؤقتاً' : '▶️ ابدأ الوقفة'}</button>
        <button class="btn ok" data-action="sosWin">✓ عدّيت اللحظة</button>
      </div>
    </div>`);
}

/* ===== الأهداف ===== */
function renderPlan() {
  const goals = activeGoals();
  const arch = S.goals.filter((g) => g.archived);
  const days = lastNDays(30);
  return `
  <h1 class="page-title"><span class="pdca p">🎯</span> الخطة والأهداف</h1>
  <p class="muted lead">اختار أهداف واضحة في حياتك أو شغلك. كل ما الهدف كان بسيط ومقاس، الالتزام بيه بيبقى أسهل.</p>
  <div class="card policy">
    <span class="card-title">🧭 قاعدتك الذهبية</span>
    ${S.settings.policy ? `<p>${esc(S.settings.policy)}</p>` : '<p class="muted">اكتب جملة واحدة تفكرك ليه عاوز تتحسن.</p>'}
    <button class="btn ghost sm" data-action="editPolicy">✏️ تعديل</button>
  </div>
  <h2 class="section-title">أهدافك (${goals.length}/${MAX_GOALS})</h2>
  ${goals.map((g) => {
    const c = compliance(g, days); const v = verdict(c?.pct);
    const cat = CATS[g.cat || 'life'] || CATS.life;
    return `<div class="card goal-row"><span class="gicon">${esc(g.icon)}</span>
      <div class="grow"><b>${esc(g.title)}</b> <span class="cat-tag">${cat.icon} ${cat.label}</span>
        <small class="muted d-block">${targetText(g)}</small>
        <div class="bar"><span class="${VERDICT[v].cls}" style="width:${c?.pct ?? 0}%"></span></div>
        <small class="muted">التزامك آخر 30 يوم: <b>${c ? c.pct + '%' : '—'}</b></small></div>
      <div class="row-actions"><button class="icon-btn sm" data-action="editGoal" data-id="${g.id}" aria-label="تعديل">✏️</button>
        <button class="icon-btn sm" data-action="archiveGoal" data-id="${g.id}" aria-label="أرشفة">🗄️</button></div></div>`;
  }).join('')}
  ${goals.length < MAX_GOALS
    ? '<button class="btn primary block" data-action="newGoal">➕ هدف جديد</button>'
    : `<p class="muted center small">وصلت للحد الأقصى (${MAX_GOALS} أهداف). التركيز في القليل أحسن من التشتيت في الكتير 🎯</p>`}
  ${arch.length ? `<details class="card"><summary>الأهداف المؤرشفة (${arch.length})</summary>
    ${arch.map((g) => `<div class="arch-row"><span>${esc(g.icon)} ${esc(g.title)}</span><span>
      <button class="btn ghost sm" data-action="restoreGoal" data-id="${g.id}">رجّعه</button>
      <button class="btn ghost sm danger" data-action="deleteGoal" data-id="${g.id}">امسح</button></span></div>`).join('')}</details>` : ''}`;
}

function openGoalForm(id) {
  const g = id ? goalById(id) : { icon: '🎯', title: '', kind: 'daily', dir: 'min', target: '', unit: '', step: 1, cat: 'life' };
  const k = goalKind(g);
  openModal(`${sheetHead(id ? 'تعديل الهدف' : 'هدف جديد')}
    ${id ? '' : `<p class="muted small" style="margin-bottom:0">اختار من الجاهز أو اكتب هدفك:</p><div class="tpl-row">${TEMPLATES.map((t, i) => `<button type="button" data-action="useTemplate" data-i="${i}">${t.icon} ${esc(t.title)}</button>`).join('')}</div>`}
    <form id="goalForm" data-id="${id || ''}">
      <label>الأيقونة</label>
      <div class="emoji-row">${EMOJIS.map((e) => `<button type="button" class="emoji ${e === g.icon ? 'sel' : ''}" data-action="pickEmoji" data-e="${e}">${e}</button>`).join('')}</div>
      <input type="hidden" name="icon" value="${esc(g.icon)}">
      <div class="row2">
        <label>اسم الهدف<input name="title" required maxlength="40" value="${esc(g.title)}" placeholder="مثلاً: القراءة"></label>
        <label>المجال<select name="cat">${Object.entries(CATS).map(([key, c]) => `<option value="${key}" ${(g.cat || 'life') === key ? 'selected' : ''}>${c.icon} ${c.label}</option>`).join('')}</select></label>
      </div>
      <label>بتتابعه إزاي؟</label>
      <div class="seg three">
        <label><input type="radio" name="kind" value="daily" ${k === 'daily' ? 'checked' : ''} data-change="goalKind"><span>🔢 رقم يومي</span></label>
        <label><input type="radio" name="kind" value="bool" ${k === 'bool' ? 'checked' : ''} data-change="goalKind"><span>✅ نعم / لا</span></label>
        <label><input type="radio" name="kind" value="weekly" ${k === 'weekly' ? 'checked' : ''} data-change="goalKind"><span>📅 مرات/أسبوع</span></label>
      </div>
      <div id="gfDaily" ${k !== 'daily' ? 'hidden' : ''}>
        <label>الاتجاه</label>
        <div class="seg">
          <label><input type="radio" name="dir" value="min" ${g.dir !== 'max' ? 'checked' : ''}><span>⬆️ على الأقل</span></label>
          <label><input type="radio" name="dir" value="max" ${g.dir === 'max' ? 'checked' : ''}><span>⬇️ بحد أقصى</span></label>
        </div>
        <div class="row2">
          <label>الهدف في اليوم<input name="target" type="number" min="0" step="any" value="${k === 'daily' ? g.target : 30}" inputmode="decimal"></label>
          <label>الوحدة<input name="unit" maxlength="12" value="${esc(k === 'daily' ? g.unit : 'دقيقة')}" placeholder="دقيقة / صفحة…"></label>
        </div>
        <label>مقدار التغيير في كل ضغطة<input name="step" type="number" min="0.1" step="any" value="${g.step || 1}" inputmode="decimal"></label>
      </div>
      <div id="gfWeekly" ${k !== 'weekly' ? 'hidden' : ''}>
        <label>كام يوم في الأسبوع؟<input name="weeklyTarget" type="number" min="1" max="7" step="1" value="${k === 'weekly' ? g.target : 3}" inputmode="numeric"></label>
      </div>
      <div class="btn-row"><button type="submit" class="btn primary">حفظ</button><button type="button" class="btn ghost" data-action="closeModal">إلغاء</button></div>
    </form>`);
}

/* ===== المراجعة ===== */
function renderAudit() {
  if (ui.auditDraft) return renderAuditForm();
  const la = lastAudit(); const due = auditDue(); const goals = activeGoals();
  const { okPct, ofiPct } = S.settings;
  return `
  <h1 class="page-title"><span class="pdca c">🔍</span> الوقفة الأسبوعية</h1>
  <p class="muted lead">كل أسبوع نبص على أرقامك بهدوء: إيه اللي ظبط، وإيه اللي محتاج نغير طريقته.</p>
  <div class="card audit-cta ${due ? 'due' : ''}"><span class="cta-ico">🔍</span>
    <div class="grow"><b>${due ? 'وقت وقفتك الأسبوعية 🔍' : la ? `آخر مراجعة: ${fmtLong(la.date)}` : 'لسه معملتش أول مراجعة'}</b>
    <small class="muted d-block">${auditDueText()}</small></div></div>
  <button class="btn primary block" data-action="startAudit" ${goals.length ? '' : 'disabled'}>ابدأ المراجعة (5 دقايق)</button>
  <details class="card learn"><summary>📘 التقييم بيتحسب إزاي؟</summary>
    <div class="legend" style="margin-top:10px">
      <div>✅ <b>ممتاز:</b> حققت هدفك في ${okPct}% من الأيام أو أكتر</div>
      <div>🟡 <b>قريب من الهدف:</b> من ${ofiPct}% لحد ${okPct - 1}%</div>
      <div>🔴 <b>محتاج وقفة:</b> أقل من ${ofiPct}%، وبيتفتحله خطوة حل تلقائياً</div>
      <div>🏖️ <b>يوم الراحة:</b> مستبعد من الحساب ومش بيقلل نسبتك</div>
      <div>⚪ <b>يوم متسجلش:</b> بيتحسب كأنه متحققش، عشان تشوف الصورة الحقيقية مش مجرد انطباع.</div>
    </div></details>
  <h2 class="section-title">سجل المراجعات</h2>
  ${S.audits.length ? [...S.audits].reverse().map((a) => `<button class="card" data-action="viewAudit" data-id="${a.id}">
      <span class="score ${VERDICT[verdict(a.score)].cls}">${a.score}%</span>
      <div class="grow"><b>${fmtLong(a.date)}</b><small class="muted d-block">${fmtShort(a.from)} ← ${fmtShort(a.to)} · ${countV(a, 'nc')} محتاج وقفة · ${countV(a, 'ofi')} قريب من الهدف</small></div>
      <span class="chev">‹</span></button>`).join('') : '<p class="muted center">لسه مفيش مراجعات.</p>'}`;
}
const countV = (a, v) => a.results.filter((r) => r.verdict === v).length;
function weekDots(g, days) {
  return `<div class="dots">${days.map((k) => {
    if (k < (g.createdAt || '')) return `<span class="dot off" title="${fmtShort(k)}"><i>${fmtWd(k)}</i></span>`;
    if (isRestDay(k)) return `<span class="dot rest" title="${fmtShort(k)} (راحة)"><i>🏖️</i></span>`;
    const m = isMet(g, valOf(k, g.id));
    return `<span class="dot ${m === true ? 'ok' : m === false ? 'nc' : ''}" title="${fmtShort(k)}"><i>${fmtWd(k)}</i></span>`;
  }).join('')}</div>`;
}
function renderAuditForm() {
  const days = auditDays(); const d = ui.auditDraft;
  const rows = activeGoals().map((g) => {
    const c = compliance(g, days); const v = verdict(c?.pct); const missing = c ? c.total - c.logged : 0;
    const detail = !c ? 'هدف جديد ومفيش أيام كفاية'
      : c.kind === 'weekly'
        ? `<b>${VERDICT[v].label}</b> · اتنفذ ${timesTxt(c.met)} من أصل ${timesTxt(g.target)} في الأسبوع`
        : `<b>${VERDICT[v].label}</b> · اتحقق في ${c.met} من أصل ${c.total} أيام${c.avg != null ? ` · المتوسط ${c.avg} ${esc(g.unit)}` : ''}${missing ? ` · <span class="warn">${daysTxt(missing)} من غير تسجيل</span>` : ''}`;
    return `<div class="card"><div class="goal-head"><span class="gicon">${esc(g.icon)}</span>
        <div class="gtitle"><b>${esc(g.title)}</b><small>${targetText(g)}</small></div>
        <span class="chip ${VERDICT[v].cls}">${VERDICT[v].icon} ${c ? c.pct + '%' : ''}</span></div>
      ${weekDots(g, days)}
      <div class="ev-foot muted">${detail}</div></div>`;
  }).join('');
  return `
  <div class="audit-head"><b>🔍 مراجعة ${fmtShort(days[0])} ← ${fmtShort(days[days.length - 1])}</b><button class="btn ghost sm" data-action="cancelAudit">✕ إلغاء</button></div>
  <h2 class="section-title">١. أرقام الأسبوع</h2>
  <p class="muted small">دي خلاصة اللي سجّلته خلال الأسبوع، عشان الصورة تبقى واضحة قدامك.</p>
  ${rows}
  <h2 class="section-title">٢. أسئلة سريعة مع نفسك</h2>
  <div class="card">
    <label>💪 إيه أكتر حاجة مشيت كويس الأسبوع ده؟<textarea rows="2" data-input="ad" data-k="strengths">${esc(d.strengths)}</textarea></label>
    <label>🧱 إيه اللي وقف في طريقك وعطّلك؟<textarea rows="2" data-input="ad" data-k="obstacles">${esc(d.obstacles)}</textarea></label>
    <label>💡 لو الأسبوع ده يتعاد، هتعمل إيه بشكل مختلف؟<textarea rows="2" data-input="ad" data-k="lessons">${esc(d.lessons)}</textarea></label>
    <label>🛡️ إيه أكتر حاجة ممكن تعطلك الأسبوع الجاي، وهتجهزلها إزاي؟<textarea rows="2" data-input="ad" data-k="prep" placeholder="مثلاً: عندي سفر الخميس، فهجهز شنطتي بدري…">${esc(d.prep)}</textarea></label>
  </div>
  <button class="btn primary block" data-action="submitAudit">✓ اعتماد المراجعة</button>`;
}
function showAuditResult(a, fresh) {
  const c = { ok: 0, ofi: 0, nc: 0, na: 0 };
  a.results.forEach((r) => c[r.verdict]++);
  const refl = [['💪 نقاط القوة', a.strengths], ['🧱 المعوقات', a.obstacles], ['💡 لو الأسبوع يتعاد', a.lessons], ['🛡️ الاستعداد للأسبوع الجاي', a.prep]]
    .filter(([, v]) => v).map(([t, v]) => `<div class="refl"><b>${t}</b>${esc(v)}</div>`).join('');
  openModal(`${sheetHead(fresh ? '🎉 نتيجة المراجعة' : 'ملخص المراجعة')}
    <div class="center"><div class="ring" style="--p:${a.score}"><span>${a.score}%</span></div>
      <p class="muted">${fmtShort(a.from)} ← ${fmtShort(a.to)}</p></div>
    <div class="tally"><span class="chip ok">✅ ${c.ok} ممتاز</span><span class="chip ofi">🟡 ${c.ofi} قريب</span><span class="chip nc">🔴 ${c.nc} محتاج وقفة</span></div>
    ${a.results.map((r) => `<div class="result-row"><span class="gicon">${esc(r.icon)}</span><div class="grow"><b>${esc(r.title)}</b>
      <small class="muted d-block">${r.kind === 'weekly' ? `اتنفذ ${timesTxt(r.met)} من ${timesTxt(r.target)}` : `اتحقق ${r.met} من ${r.total}${r.avg != null ? ` · المتوسط ${r.avg} ${esc(r.unit)}` : ''}`}</small></div>
      <span class="chip ${VERDICT[r.verdict].cls}">${VERDICT[r.verdict].icon} ${r.pct ?? '—'}${r.pct != null ? '%' : ''}</span></div>`).join('')}
    ${refl}
    ${fresh ? (c.nc
      ? `<div class="callout nc">🔴 فيه ${c.nc} نقطة محتاجة حل. خلينا نعرف سببهم الحقيقي ونشيله.</div><button class="btn primary block" data-action="gotoAct">ندوّر على الحل دلوقتي ←</button>`
      : `<div class="callout ok">عاش! أسبوع متوازن ومفيش حاجة محتاجة وقفة 🎉</div><button class="btn primary block" data-action="closeModal">تمام</button>`)
      : ''}`);
}

/* ===== الحلول ===== */
function renderAct() {
  const groups = ['analysis', 'action', 'verify'].map((s) => [s, S.ncs.filter((n) => n.status === s)]);
  const closed = S.ncs.filter((n) => n.status === 'closed');
  const open = groups.reduce((a, [, l]) => a + l.length, 0);
  return `
  <h1 class="page-title"><span class="pdca a">💡</span> الحلول والتحسين</h1>
  <p class="muted lead">بدل ما تلوم نفسك على التكرار، خلينا نوصل للسبب الحقيقي ونغير الظروف اللي بتسببه.</p>
  <details class="card learn"><summary>📘 إزاي نحل مشكلة من جذرها؟</summary>
    <p><b>١. اسأل «ليه؟» لحد ما توصل للسبب الحقيقي:</b> مش «علشان كسلت»، اسأل: إيه في يومي أو مكاني خلاني أكسل؟</p>
    <p><b>٢. حل سريع دلوقتي:</b> خطوة فورية توقف الخسارة النهارده (زي إنك تشيل تطبيق بيشتتك).</p>
    <p><b>٣. الحل الدائم:</b> تغيير في نظام يومك أو بيئتك يمنع المشكلة تتكرر (زي شحن الموبايل بره أوضة النوم).</p>
    <p><b>٤. المتابعة:</b> بعد أسبوع نبص على أرقامك: هل الحل نفع فعلاً ولا محتاج تعديل؟</p>
  </details>
  <button class="btn ghost block" data-action="newNC">➕ مشكلة بتتكرر في شغلك أو حياتك؟ حلّها من جذرها</button>
  ${open ? groups.filter(([, l]) => l.length).map(([s, l]) => `<h2 class="section-title">${ISSUE_STATUS[s].icon} ${ISSUE_STATUS[s].label} (${l.length})</h2>${l.map(ncCard).join('')}`).join('')
    : '<div class="card empty"><div class="big">🌿</div><h3>مفيش مشاكل مفتوحة</h3><p class="muted">أي هدف يقع في المراجعة الأسبوعية هيظهر هنا تلقائياً عشان ندور على حله، وتقدر تسجّل أي مشكلة في الشغل أو الحياة بنفسك.</p></div>'}
  ${closed.length ? `<details class="card"><summary>✅ اتحلت واتقفلت (${closed.length})</summary>${closed.slice().reverse().map(ncCard).join('')}</details>` : ''}`;
}
function verifyEvidence(n) {
  const g = n.goalId ? goalById(n.goalId) : null;
  if (!g || !n.implementedAt) return '🧐 قيّم بنفسك: المشكلة اتكررت من ساعة ما بدأت الحل؟';
  const today = dkey();
  let days = daysRange(n.implementedAt, today);
  if (!dayHasLog(today) && days.length > 1) days = days.slice(0, -1);
  const c = compliance(g, days);
  if (!c) return 'لسه مفيش أيام كفاية للحكم.';
  const v = verdict(c.pct);
  const left = 7 - c.total;
  return `📈 من ساعة التنفيذ (${daysTxt(c.total)}): الهدف اتحقق ${timesTxt(c.met)}، يعني <b>${c.pct}%</b> (${VERDICT[v].icon} ${VERDICT[v].label})
    ${left > 0 ? `<br><small>💡 الأحسن تستنى ${daysTxt(left)} كمان عشان تتأكد إن الحل ثابت.</small>` : ''}`;
}
function ncCard(n) {
  const g = n.goalId ? goalById(n.goalId) : null;
  const st = ISSUE_STATUS[n.status];
  const cat = CATS[n.cat || (g?.cat) || 'life'] || CATS.life;
  const today = dkey();
  let body = ''; let btns = '';
  if (n.rootCause) body += `<div class="kv"><span>🌱 السبب الحقيقي</span><p>${esc(n.rootCause)}</p></div>`;
  if (n.correction) body += `<div class="kv"><span>🧯 حل سريع</span><p>${esc(n.correction)}</p></div>`;
  if (n.action) body += `<div class="kv"><span>🛠️ خطوة الحل الدائمة</span><p>${esc(n.action)}</p></div>`;
  if (n.status === 'analysis') btns = `<button class="btn primary" data-action="whys" data-id="${n.id}">🔎 نعرف السبب والحل</button>`;
  if (n.status === 'action') {
    const late = n.dueDate && n.dueDate < today;
    body += `<div class="due ${late ? 'late' : ''}">📅 الميعاد: ${n.dueDate ? fmtLong(n.dueDate) : '—'} ${late ? '(فات ميعاده!)' : ''}</div>`;
    btns = `<button class="btn primary" data-action="implemented" data-id="${n.id}">✓ نفّذت الخطوة</button><button class="btn ghost" data-action="whys" data-id="${n.id}">✏️ تعديل</button>`;
  }
  if (n.status === 'verify') {
    body += `<div class="evidence">${verifyEvidence(n)}</div>`;
    btns = `<button class="btn ok" data-action="effective" data-id="${n.id}">✅ الحل نفع، اقفلها</button><button class="btn ghost" data-action="ineffective" data-id="${n.id}">❌ منفعش</button>`;
  }
  if (n.status === 'closed') body += `<div class="due">✅ اتحلت ${n.closedAt ? fmtLong(n.closedAt) : ''}</div>`;
  return `<div class="card nc-card s-${n.status}">
    <div class="nc-head"><span class="chip ${st.cls}">${st.icon} ${st.label}</span>
      <span class="cat-tag">${cat.icon} ${cat.label}</span>
      ${n.repeat > 1 ? `<span class="chip nc">🔁 اتكررت ×${n.repeat}</span>` : ''}
      <button class="icon-btn sm" data-action="deleteNC" data-id="${n.id}" aria-label="حذف">🗑️</button></div>
    <h3>${g ? `${esc(g.icon)} ${esc(g.title)}` : '📌 مشكلة'}</h3>
    <p class="desc">${esc(n.desc)}</p>
    ${body}
    ${btns ? `<div class="btn-row">${btns}</div>` : ''}</div>`;
}
function openNewNC() {
  const goals = activeGoals();
  openModal(`${sheetHead('📌 سجّل مشكلة')}
    <p class="muted small">ممكن تكون أي حاجة بتتكرر في الشغل أو الحياة: تأخير تسليمات، تشتت، مصاريف بتزيد… اوصف اللي حصل بوضوح.</p>
    <form id="ncForm">
      <label>إيه المشكلة؟ (حصل إيه، وإمتى، واتكرر كام مرة)<textarea name="desc" rows="3" required placeholder="مثلاً: بسلم التقارير متأخر أو بضيع ساعتين قبل النوم"></textarea></label>
      <div class="row2">
        <label>المجال<select name="cat">${Object.entries(CATS).map(([key, c]) => `<option value="${key}">${c.icon} ${c.label}</option>`).join('')}</select></label>
        ${goals.length ? `<label>مرتبطة بهدف؟<select name="goalId"><option value="">مشكلة عامة</option>${goals.map((g) => `<option value="${g.id}">${esc(g.icon)} ${esc(g.title)}</option>`).join('')}</select></label>` : '<div></div>'}
      </div>
      <button type="submit" class="btn primary block">سجّل وابدأ التحليل ←</button>
    </form>`);
}

function detectExcuse(txt) {
  const t = String(txt || '').trim();
  return /(كسل|نسيت|مفيش وقت|مش فاضي|تعبان|زهقان|مليش نفس|ظروف|ضغط)/.test(t);
}
function openWhys(id) {
  const n = ncById(id); if (!n) return;
  ui.whys = {
    id, step: 'whys', whys: n.whys.length ? [...n.whys] : [''],
    rootCause: n.rootCause, correction: n.correction, action: n.action,
    due: n.dueDate || dkey(addDays(new Date(), 7)),
  };
  drawWhys();
}
function drawWhys(focusLast) {
  const w = ui.whys; const n = ncById(w.id); if (!n) return;
  const g = n.goalId ? goalById(n.goalId) : null;
  let html = `${sheetHead(w.step === 'whys' ? '🔎 ليه المشكلة بتتكرر؟' : '🛠️ خطة الحل')}
    <div class="problem"><small>المشكلة</small><p>${g ? esc(g.icon) + ' ' + esc(g.title) + ': ' : ''}${esc(n.desc)}</p></div>`;
  if (n.attempts.length) html += `<details class="prev"><summary>⚠️ محاولات قبل كده منفعتش (${n.attempts.length})</summary>${n.attempts.map((a) => `<p><b>السبب:</b> ${esc(a.rootCause)}<br><b>الحل:</b> ${esc(a.action)}</p>`).join('')}</details>`;
  if (w.step === 'whys') {
    const lastTxt = w.whys[w.whys.length - 1];
    const showCoach = w.whys.length <= 2 && detectExcuse(lastTxt);
    html += `<p class="muted small">اسأل «ليه؟» لحد ما توصل لسبب <b>تقدر تغيره بإيدك</b>. لو محتار، اختار بداية من هنا:</p>
      <div class="why-chips">${WHY_CHIPS.map((c, i) => `<button type="button" class="wchip" data-action="whyChip" data-i="${i}">${c.label}</button>`).join('')}</div>`;
    html += w.whys.map((a, i) => `<div class="why"><span class="why-n">${i + 1}</span><div class="grow">
        <label for="why${i}">${i === 0 ? 'ليه المشكلة دي حصلت؟' : `طب وليه «${esc(clip(w.whys[i - 1], 50))}»؟`}</label>
        <textarea id="why${i}" rows="2" data-input="why" data-i="${i}" placeholder="${WHY_PH[i]}">${esc(a)}</textarea></div></div>`).join('');
    if (showCoach) {
      html += `<div class="coach-hint">💡 دي غالباً نتيجة مش سبب حقيقي. لو دوست <b>«ليه تاني؟»</b> وسألت إيه اللي خلاك تنسى أو تتعب، هتلاقي حاجة تقدر تغيرها فعلاً.</div>`;
    }
    html += `<div class="btn-row">${w.whys.length < 5 ? '<button class="btn ghost" data-action="whyMore">ليه تاني؟ ➕</button>' : ''}
      <button class="btn primary" data-action="whyDone">وصلت للسبب ←</button></div>`;
  } else {
    html += `<label>🌱 السبب الحقيقي<textarea rows="2" data-input="wf" data-k="rootCause">${esc(w.rootCause)}</textarea></label>
      <label>🧯 حل سريع دلوقتي <small class="muted">(اختياري: يوقف الخسارة النهارده)</small><input data-input="wf" data-k="correction" value="${esc(w.correction)}" placeholder="مثلاً: مسحت تيك توك من الشاشة الرئيسية"></label>
      <label>🛠️ خطوة الحل الدائمة <small class="muted">(تمنع السبب يرجع)</small><textarea rows="3" data-input="wf" data-k="action" placeholder="مثلاً: هشحن الموبايل في الصالة كل يوم من الساعة 11 بالليل">${esc(w.action)}</textarea></label>
      <div class="tips"><b>💡 أفكار لحلول عملية:</b><ul>
        <li>صعّب الحاجة الغلط (امسح التطبيق، ابعد الشاحن عن السرير)</li>
        <li>سهّل الحاجة الصح (حط الكتاب جنب السرير، جهّز لبس الجيم بالليل)</li>
        <li>غيّر البيئة بدل ما تعتمد على قوة الإرادة</li>
        <li>اربطها بعادة ثابتة في يومك (بعد القهوة / بعد الشغل على طول…)</li></ul></div>
      <label>📅 هتنفذها لحد إمتى؟<input type="date" data-input="wf" data-k="due" value="${w.due}"></label>
      <div class="btn-row"><button class="btn ghost" data-action="whyBack">→ رجوع</button><button class="btn primary" data-action="whySave">حفظ الحل ✓</button></div>`;
  }
  openModal(html);
  if (focusLast) { const t = $(`#why${w.whys.length - 1}`); if (t) t.focus(); }
}

/* ===== الملخص ===== */
function lineChart(vals, target, dir) {
  const W = 320, H = 110, PX = 8, PY = 10;
  const nums = vals.filter((v) => v != null);
  const max = Math.max(target, ...nums, 1) * 1.15;
  const n = vals.length;
  const x = (i) => PX + (i * (W - 2 * PX)) / Math.max(n - 1, 1);
  const y = (v) => H - PY - (v / max) * (H - 2 * PY);
  let d = ''; let pen = false;
  vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `; pen = true; });
  const ty = y(target);
  const zone = dir === 'max'
    ? `<rect class="zone" x="0" y="${ty.toFixed(1)}" width="${W}" height="${(H - PY - ty).toFixed(1)}"/>`
    : `<rect class="zone" x="0" y="${PY}" width="${W}" height="${(ty - PY).toFixed(1)}"/>`;
  const dots = vals.map((v, i) => (v == null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" class="${(dir === 'max' ? v <= target : v >= target) ? 'pt-ok' : 'pt-nc'}"/>`)).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="الأداء اليومي مقارنة بالهدف">${zone}
    <line class="target" x1="0" x2="${W}" y1="${ty.toFixed(1)}" y2="${ty.toFixed(1)}"/>
    <path class="line" d="${d}"/>${dots}</svg>
    <div class="chart-axis"><span>1</span><span>${Math.ceil(n / 2)}</span><span>${n}</span></div>`;
}
function renderReview() {
  const m = ui.month; const cur = dkey().slice(0, 7); const today = dkey();
  const [y, mo] = m.split('-').map(Number);
  const dim = new Date(y, mo, 0).getDate();
  const all = Array.from({ length: dim }, (_, i) => `${m}-${pad(i + 1)}`);
  const days = all.filter((k) => k <= today);
  const goals = S.goals.filter((g) => !g.archived || days.some((k) => valOf(k, g.id) != null));
  const rows = goals.map((g) => ({ g, c: compliance(g, days) })).filter((r) => r.c);
  const overall = rows.length ? Math.round(rows.reduce((a, r) => a + r.c.pct, 0) / rows.length) : null;
  const audits = S.audits.filter((a) => a.date.startsWith(m));
  const opened = S.ncs.filter((n) => n.createdAt.startsWith(m)).length;
  const closed = S.ncs.filter((n) => n.closedAt && n.closedAt.startsWith(m)).length;
  const logged = days.filter(dayHasLog).length;
  const best = rows.length ? rows.reduce((a, b) => (b.c.pct > a.c.pct ? b : a)) : null;
  const worst = rows.length > 1 ? rows.reduce((a, b) => (b.c.pct < a.c.pct ? b : a)) : null;
  const savedMins = savedTimeMonth(days);
  const insights = computeInsights(days);

  return `
  <h1 class="page-title"><span class="pdca r">📊</span> حصاد الشهر</h1>
  <p class="muted lead">نظرة كاملة على شهرك: إيه اللي اتحسن، فين ضاع الوقت، وإيه خطتك للشهر الجاي.</p>
  <div class="monthnav no-print">
    <button class="icon-btn" data-action="monthPrev" aria-label="الشهر اللي فات">›</button>
    <b>${fmtMonth(m)}</b>
    <button class="icon-btn" data-action="monthNext" aria-label="الشهر الجاي" ${m >= cur ? 'disabled style="opacity:.3"' : ''}>‹</button>
  </div>
  <div class="card center"><div class="ring" style="--p:${overall ?? 0}"><span>${overall == null ? '—' : overall + '%'}</span></div>
    <p class="muted" style="margin:0">نسبة الالتزام الكلية · ${overall == null ? '' : VERDICT[verdict(overall)].icon + ' ' + VERDICT[verdict(overall)].label}</p></div>
  ${savedMins > 0 ? `<div class="callout ok">⏳ <b>الوقت المسترد:</b> وفّرت <b>${fmtSaved(savedMins)}</b> تحت الحد المسموح الشهر ده!</div>` : ''}
  <section class="stats four">
    <div class="stat"><span class="stat-v">${logged}/${days.length || 0}</span><span class="stat-l">أيام سجّلت فيها</span></div>
    <div class="stat"><span class="stat-v">${audits.length}</span><span class="stat-l">مراجعات أسبوعية</span></div>
    <div class="stat"><span class="stat-v">${opened}</span><span class="stat-l">تحديات ظهرت</span></div>
    <div class="stat"><span class="stat-v">${closed}</span><span class="stat-l">مشاكل اتحلت</span></div>
  </section>
  ${insights.length ? `<div class="card"><span class="card-title">🧠 ملاحظات ذكية من أرقامك</span>${insights.map((x) => `<p class="small" style="margin:6px 0">${x}</p>`).join('')}</div>` : ''}
  ${best ? `<div class="callout ok">🏆 أحسن أداء: ${esc(best.g.icon)} ${esc(best.g.title)} (${best.c.pct}%)</div>` : ''}
  ${worst && worst.g.id !== best.g.id ? `<div class="callout nc">🎯 محتاج تركيز: ${esc(worst.g.icon)} ${esc(worst.g.title)} (${worst.c.pct}%)</div>` : ''}
  <h2 class="section-title">أداء كل هدف</h2>
  ${rows.length ? rows.map(({ g, c }) => {
    const v = verdict(c.pct);
    const foot = c.kind === 'weekly'
      ? `<span>اتنفذ <b>${timesTxt(c.met)}</b> في الشهر</span><span>المستهدف ${timesTxt(g.target)}/أسبوع</span>`
      : `<span>المتوسط: <b>${c.avg ?? '—'}</b> ${esc(g.unit)}</span><span>اتحقق ${c.met} من ${c.total} يوم</span>`;
    return `<div class="card"><div class="goal-head"><span class="gicon">${esc(g.icon)}</span>
        <div class="gtitle"><b>${esc(g.title)}</b><small>${targetText(g)}</small></div>
        <span class="chip ${VERDICT[v].cls}">${c.pct}%</span></div>
      ${c.kind === 'daily' ? lineChart(all.map((k) => valOf(k, g.id)), g.target, g.dir) : ''}
      <div class="chart-foot muted">${foot}</div></div>`;
  }).join('') : '<p class="muted center">مفيش بيانات للشهر ده.</p>'}
  <h2 class="section-title">📝 قرارات للشهر الجاي</h2>
  <div class="card"><textarea rows="4" data-input="decisions" placeholder="مثلاً: هزوّد هدف القراءة لـ 25 صفحة، وهضيف هدف للشغل…">${esc(S.reviews[m] || '')}</textarea></div>
  <button class="btn ghost block no-print" data-action="print">🖨️ تصدير التقرير PDF أو طباعته</button>`;
}

/* ===== Onboarding ===== */
function renderOnboarding() {
  const o = ui.ob;
  const steps = (i) => `<div class="ob-steps">${[0, 1, 2].map((s) => `<span class="${s <= i ? 'on' : ''}"></span>`).join('')}</div>`;
  if (o.step === 0) return `<div class="ob">
    <img src="icons/icon.svg" class="ob-logo" alt="">
    <h1>راجع نفسك</h1>
    <p class="lead muted">رتّب حياتك وشغلك بخطوات صغيرة… وراجع نفسك بالأرقام كل أسبوع، من غير تعقيد.</p>
    <div class="pdca-list">
      <div><span class="pdca p">🎯</span><b>حدّد</b><small>أهداف يومية أو أسبوعية واضحة</small></div>
      <div><span class="pdca d">✅</span><b>سجّل</b><small>متابعة يومك في 30 ثانية</small></div>
      <div><span class="pdca c">🔍</span><b>راجع</b><small>وقفة أسبوعية تشوف بيها الصورة الحقيقية</small></div>
      <div><span class="pdca a">💡</span><b>حلّ</b><small>اعرف السبب الحقيقي للتكرار وغيّره</small></div>
    </div>
    <button class="btn primary block" data-action="obNext">يلا نبدأ</button>
    <button class="btn ghost block" data-action="demo">👀 جرّب ببيانات تجريبية الأول</button>
    <p class="muted small center">🔒 بياناتك بتفضل على جهازك بس، ومحدش غيرك يشوفها.</p></div>`;
  if (o.step === 1) return `<div class="ob">${steps(1)}
    <h2>نتعرّف؟ 👋</h2>
    <label>اسمك<input data-input="ob" data-k="name" value="${esc(o.name)}" placeholder="اسمك" maxlength="30" autocomplete="given-name"></label>
    <label>قاعدتك الذهبية <small class="muted">(جملة واحدة: ليه عاوز تتحسن؟)</small>
      <textarea rows="3" data-input="ob" data-k="policy" placeholder="مثلاً: أعيش حياة متوازنة وأستغل وقتي في حاجات تفيدني في شغلي وحياتي">${esc(o.policy)}</textarea></label>
    <p class="muted small">الجملة دي هتظهرلك كل يوم الصبح تفكرك بالاتجاه اللي ماشي فيه.</p>
    <div class="btn-row"><button class="btn ghost" data-action="obBack">→ رجوع</button><button class="btn primary" style="flex:2" data-action="obNext">التالي ←</button></div></div>`;
  return `<div class="ob">${steps(2)}
    <h2>اختار أهدافك 🎯</h2>
    <p class="muted small">اختار لحد ${MAX_GOALS} أهداف (${o.picks.size}/${MAX_GOALS}). تقدر تعدّلهم أو تضيف أهداف بتاعتك بعدين.</p>
    <div class="tpl-grid">${TEMPLATES.map((t, i) => `<button class="tpl ${o.picks.has(i) ? 'sel' : ''}" data-action="obPick" data-i="${i}">
      <span class="e">${t.icon}</span><b>${esc(t.title)}</b><small>${targetText(t)}</small></button>`).join('')}</div>
    <div class="btn-row"><button class="btn ghost" data-action="obBack">→ رجوع</button><button class="btn primary" style="flex:2" data-action="obFinish" ${o.picks.size ? '' : 'disabled'}>ابدأ رحلتي 🚀</button></div></div>`;
}

/* ===== Settings ===== */
function openSettings() {
  const s = S.settings;
  openModal(`${sheetHead('⚙️ الإعدادات')}
    <form id="settingsForm">
      <label>اسمك<input name="name" value="${esc(s.name)}" maxlength="30"></label>
      <div class="row2">
        <label>حد «ممتاز» %<input type="number" name="okPct" min="1" max="100" value="${s.okPct}"></label>
        <label>حد «قريب من الهدف» %<input type="number" name="ofiPct" min="0" max="99" value="${s.ofiPct}"></label>
      </div>
      <p class="muted small">لو النسبة أقل من حد «قريب من الهدف»، التطبيق بيفتحلك خطوة حل تلقائياً.</p>
      <button class="btn primary block" type="submit">حفظ</button>
    </form>
    <button class="btn ghost block" data-action="downloadIcs">📅 أضف تذكير أسبوعي لتقويم الموبايل</button>
    ${deferredPrompt ? '<button class="btn ghost block" data-action="install">📲 ثبّت التطبيق على جهازك</button>' : ''}
    <h3>بياناتك</h3>
    <p class="muted small">كل بياناتك محفوظة على الجهاز ده بس. اعمل نسخة احتياطية كل فترة.</p>
    <div class="btn-row"><button class="btn ghost" data-action="exportData">⬇️ صدّر نسخة</button>
      <label class="btn ghost" style="margin:0">⬆️ استرجع نسخة<input type="file" accept="application/json,.json" data-change="importData" hidden></label></div>
    <button class="btn ghost block danger" data-action="reset">🗑️ مسح كل البيانات</button>
    <h3>تثبيت التطبيق على الموبايل</h3>
    <p class="muted small"><b>أندرويد (Chrome):</b> القائمة ⋮ ← «تثبيت التطبيق» أو «إضافة للشاشة الرئيسية».<br>
      <b>آيفون (Safari):</b> زرار المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».</p>
    <p class="muted small center">راجع نفسك · v2.0</p>`);
}

/* ===== Demo data ===== */
function seedDemo() {
  S = defaultState();
  const now = new Date();
  const start = dkey(addDays(now, -21));
  Object.assign(S.settings, { name: 'أحمد', policy: 'وقت أقل على الموبايل، ووقت أكتر للشغل والصحة والعيلة.', onboarded: true, startedAt: start });
  S.goals = [0, 1, 2, 3, 4].map((i) => ({ ...TEMPLATES[i], id: uid(), createdAt: start, archived: false }));
  const [reels, read, gym, workTask, sleep] = S.goals;
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 21; i >= 1; i--) {
    const k = dkey(addDays(now, -i));
    if (rnd() < 0.08) continue;
    const better = i <= 7;
    const goodSleep = rnd() < 0.65;
    S.logs[k] = {
      values: {
        [reels.id]: Math.round(((better ? 25 : goodSleep ? 50 : 120) + rnd() * (better ? 35 : 60)) / 5) * 5,
        [read.id]: Math.round(12 + rnd() * 18),
        [gym.id]: i % 2 === 0 ? 1 : 0,
        [workTask.id]: rnd() < 0.72 ? 1 : 0,
        [sleep.id]: goodSleep ? 7.5 : 5.5,
      },
      note: i === 15 ? 'سهرت على الـ Reels لحد 2 بالليل 😅' : '',
    };
  }
  runAudit(lastNDays(7, addDays(now, -8)), dkey(addDays(now, -8)), {
    strengths: 'الشغل المركّز والقراءة ماشيين كويس',
    obstacles: 'الموبايل بالليل بياكل وقتي ونومي',
    lessons: 'لما بنام متأخر اليوم كله بيتلخبط',
    prep: 'هسيب الموبايل بره أوضة النوم من الساعة 11',
  });
  const n = S.ncs.find((x) => x.goalId === reels.id);
  if (n) {
    Object.assign(n, {
      whys: ['بقعد أكتر من ساعتين على الـ Reels كل يوم', 'بفتح الموبايل قبل ما أنام ومش بسيبه', 'الموبايل بيبقى جنبي على السرير', 'بشحنه جنب السرير علشان المنبّه'],
      rootCause: 'الموبايل جنب السرير لأنه هو المنبّه والشاحن هناك',
      correction: 'شلت تيك توك من الشاشة الرئيسية',
      action: 'اشتريت منبّه عادي، وبشحن الموبايل في الصالة من الساعة 11 بالليل',
      dueDate: dkey(addDays(now, -7)), status: 'verify', implementedAt: dkey(addDays(now, -7)),
    });
    n.history.push({ date: dkey(addDays(now, -7)), text: 'تم تنفيذ الحل' });
  }
  save();
}

/* ---------- actions ---------- */
const actions = {
  tab(t) { ui.tab = t.dataset.tab; closeModal(); render(); window.scrollTo({ top: 0 }); },
  settings: openSettings,
  closeModal,
  dayPrev() { ui.day = dkey(addDays(parseKey(ui.day), -1)); render(); },
  dayNext() { if (ui.day < dkey()) { ui.day = dkey(addDays(parseKey(ui.day), 1)); render(); } },
  toggleRest() {
    const l = ensureLog(ui.day);
    l.rest = !l.rest;
    cleanupLog(ui.day);
    save(); render();
    toast(l.rest ? 'يوم راحة سعيد 🏖️' : 'رجعنا للمتابعة العادية 💪');
  },
  setYn(t, id) {
    const nv = Number(t.dataset.v);
    const cur = valOf(ui.day, id);
    setVal(ui.day, id, cur === nv ? null : nv);
    refreshGoal(id);
    if (navigator.vibrate) navigator.vibrate(8);
  },
  quickVal(t, id) {
    const nv = Number(t.dataset.v);
    setVal(ui.day, id, nv);
    const inp = $(`.goal[data-gid="${id}"] input`); if (inp) inp.value = nv;
    refreshGoal(id);
    if (navigator.vibrate) navigator.vibrate(8);
  },
  quickAdd(t, id) {
    const g = goalById(id); if (!g) return;
    const cur = valOf(ui.day, id) ?? 0;
    const nv = Math.max(0, Math.round((cur + Number(t.dataset.d)) * 100) / 100);
    setVal(ui.day, id, nv);
    const inp = $(`.goal[data-gid="${id}"] input`); if (inp) inp.value = nv;
    refreshGoal(id);
    if (navigator.vibrate) navigator.vibrate(8);
  },
  step(t, id) {
    const g = goalById(id); if (!g) return;
    const cur = valOf(ui.day, id) ?? 0;
    const nv = Math.max(0, Math.round((cur + Number(t.dataset.d) * (g.step || 1)) * 100) / 100);
    setVal(ui.day, id, nv);
    const inp = $(`.goal[data-gid="${id}"] input`); if (inp) inp.value = nv;
    refreshGoal(id);
    if (navigator.vibrate) navigator.vibrate(8);
  },
  // SOS timer
  openSos: openSosModal,
  sosPreset(t) {
    stopSosTimer();
    ui.sos.mins = Number(t.dataset.m);
    ui.sos.left = ui.sos.mins * 60;
    drawSosModal();
  },
  sosToggle() {
    const s = ui.sos;
    if (s.running) { stopSosTimer(); }
    else {
      s.running = true;
      s.timer = setInterval(() => {
        s.left--;
        const el = $('#sosClock');
        if (el) el.textContent = fmtClock(Math.max(0, s.left));
        if (s.left <= 0) { stopSosTimer(); toast('عاش! خلّصت وقفة التركيز 🎉'); closeModal(); }
      }, 1000);
    }
    const btn = $('#sosToggle');
    if (btn) btn.textContent = s.running ? '⏸️ وقّف مؤقتاً' : '▶️ ابدأ الوقفة';
  },
  sosWin() { closeModal(); toast('برافو عليك! سيطرت على اللحظة 💪'); },
  // plan
  newGoal() {
    if (activeGoals().length >= MAX_GOALS) return toast(`الحد الأقصى ${MAX_GOALS} أهداف`);
    openGoalForm();
  },
  editGoal(t, id) { openGoalForm(id); },
  archiveGoal(t, id) { const g = goalById(id); if (g && confirm(`تأرشف هدف «${g.title}»؟ بياناته هتفضل محفوظة.`)) { g.archived = true; save(); render(); } },
  restoreGoal(t, id) {
    if (activeGoals().length >= MAX_GOALS) return toast(`الحد الأقصى ${MAX_GOALS} أهداف، أرشف هدف الأول`);
    const g = goalById(id); if (g) { g.archived = false; save(); render(); }
  },
  deleteGoal(t, id) {
    const g = goalById(id);
    if (!g || !confirm(`تمسح «${g.title}» وكل بياناته نهائياً؟`)) return;
    S.goals = S.goals.filter((x) => x.id !== id);
    Object.keys(S.logs).forEach((k) => { delete S.logs[k].values[id]; cleanupLog(k); });
    S.ncs.forEach((n) => { if (n.goalId === id) n.goalId = null; });
    save(); render();
  },
  useTemplate(t) {
    const tp = TEMPLATES[Number(t.dataset.i)]; const f = $('#goalForm'); if (!tp || !f) return;
    f.title.value = tp.title;
    f.cat.value = tp.cat || 'life';
    const k = tp.kind || 'daily';
    f.querySelector(`input[name="kind"][value="${k}"]`).checked = true;
    changes.goalKind(f.querySelector(`input[name="kind"][value="${k}"]`));
    if (k === 'daily') {
      f.target.value = tp.target; f.unit.value = tp.unit; f.step.value = tp.step;
      f.querySelector(`input[name="dir"][value="${tp.dir}"]`).checked = true;
    } else if (k === 'weekly') {
      f.weeklyTarget.value = tp.target;
    }
    f.icon.value = tp.icon;
    $$('.emoji', f).forEach((b) => b.classList.toggle('sel', b.dataset.e === tp.icon));
  },
  pickEmoji(t) {
    const f = $('#goalForm'); f.icon.value = t.dataset.e;
    $$('.emoji', f).forEach((b) => b.classList.toggle('sel', b === t));
  },
  editPolicy() {
    openModal(`${sheetHead('🧭 قاعدتك الذهبية')}
      <form id="policyForm"><label>ليه عاوز تتحسن؟ اكتبها في جملة واحدة
        <textarea name="policy" rows="3" maxlength="200" placeholder="مثلاً: أعيش حياة متوازنة وأستغل وقتي في حاجات تفيدني في شغلي وحياتي">${esc(S.settings.policy)}</textarea></label>
        <button class="btn primary block" type="submit">حفظ</button></form>`);
  },
  // audit
  startAudit() { ui.auditDraft = { strengths: '', obstacles: '', lessons: '', prep: '' }; render(); window.scrollTo({ top: 0 }); },
  cancelAudit() { ui.auditDraft = null; render(); },
  submitAudit() {
    const a = runAudit(auditDays(), dkey(), ui.auditDraft || {});
    ui.auditDraft = null; save(); render(); showAuditResult(a, true);
  },
  viewAudit(t, id) { const a = S.audits.find((x) => x.id === id); if (a) showAuditResult(a, false); },
  gotoAct() { ui.tab = 'act'; closeModal(); render(); window.scrollTo({ top: 0 }); },
  // act
  newNC: openNewNC,
  whys(t, id) { openWhys(id); },
  whyChip(t) {
    const ch = WHY_CHIPS[Number(t.dataset.i)];
    if (!ch || !ui.whys) return;
    const idx = ui.whys.whys.findIndex((x) => !x.trim());
    const targetIdx = idx >= 0 ? idx : ui.whys.whys.length - 1;
    ui.whys.whys[targetIdx] = ch.starter;
    drawWhys(false);
    const el = $(`#why${targetIdx}`); if (el) el.focus();
  },
  whyMore() {
    const w = ui.whys;
    if (!w.whys[w.whys.length - 1].trim()) return toast('جاوب على السؤال اللي فوق الأول');
    w.whys.push(''); drawWhys(true);
  },
  whyDone() {
    const w = ui.whys;
    const filled = w.whys.map((s) => s.trim()).filter(Boolean);
    if (!filled.length) return toast('جاوب على سؤال واحد على الأقل');
    w.whys = filled;
    if (!w.rootCause) w.rootCause = filled[filled.length - 1];
    w.step = 'action'; drawWhys();
  },
  whyBack() { ui.whys.step = 'whys'; drawWhys(); },
  whySave() {
    const w = ui.whys; const n = ncById(w.id); if (!n) return;
    if (!w.rootCause.trim()) return toast('اكتب السبب الحقيقي');
    if (!w.action.trim()) return toast('اكتب خطوة الحل الدائمة');
    if (!w.due) return toast('حدد ميعاد التنفيذ');
    Object.assign(n, { whys: w.whys, rootCause: w.rootCause.trim(), correction: w.correction.trim(), action: w.action.trim(), dueDate: w.due, status: 'action' });
    n.history.push({ date: dkey(), text: 'تم تحديد السبب وخطة الحل' });
    ui.whys = null; save(); closeModal(); render(); toast('حفظنا خطة الحل ✓ نفّذها قبل الميعاد');
  },
  implemented(t, id) {
    const n = ncById(id); if (!n) return;
    Object.assign(n, { status: 'verify', implementedAt: dkey() });
    n.history.push({ date: dkey(), text: 'تم تنفيذ الحل' });
    save(); render(); toast('عاش! هنتابع أسبوع عشان نتأكد إن الحل نفع 👀');
  },
  effective(t, id) {
    const n = ncById(id); if (!n) return;
    Object.assign(n, { status: 'closed', closedAt: dkey() });
    n.history.push({ date: dkey(), text: 'المشكلة اتحلت واتقفلت' });
    save(); render(); toast('عاش! المشكلة اتحلت واتقفلت 🎉');
  },
  ineffective(t, id) {
    const n = ncById(id); if (!n) return;
    if (!confirm('هنرجع نحلل السبب تاني، والمحاولة دي هتتسجل عشان تتعلم منها. تمام؟')) return;
    n.attempts.push({ date: dkey(), rootCause: n.rootCause, action: n.action });
    Object.assign(n, { status: 'analysis', whys: [], rootCause: '', correction: '', action: '', dueDate: '', implementedAt: '' });
    n.history.push({ date: dkey(), text: 'الحل منفعش، وهنعيد التفكير في السبب' });
    save(); render(); openWhys(id);
  },
  deleteNC(t, id) {
    if (!confirm('تمسح السجل ده؟')) return;
    S.ncs = S.ncs.filter((n) => n.id !== id); save(); render();
  },
  // review
  monthPrev() { ui.month = dkey(addDays(parseKey(ui.month + '-01'), -1)).slice(0, 7); render(); },
  monthNext() { const d = parseKey(ui.month + '-01'); d.setMonth(d.getMonth() + 1); const m = dkey(d).slice(0, 7); if (m <= dkey().slice(0, 7)) { ui.month = m; render(); } },
  print() { window.print(); },
  // onboarding
  obNext() { ui.ob.step = Math.min(2, ui.ob.step + 1); render(); window.scrollTo({ top: 0 }); },
  obBack() { ui.ob.step = Math.max(0, ui.ob.step - 1); render(); },
  obPick(t) {
    const i = Number(t.dataset.i); const p = ui.ob.picks;
    if (p.has(i)) p.delete(i);
    else if (p.size >= MAX_GOALS) return toast(`الحد الأقصى ${MAX_GOALS} أهداف`);
    else p.add(i);
    render();
  },
  obFinish() {
    const o = ui.ob; const today = dkey();
    Object.assign(S.settings, { name: o.name.trim(), policy: o.policy.trim(), onboarded: true, startedAt: today });
    S.goals = [...o.picks].sort((a, b) => a - b).map((i) => ({ ...TEMPLATES[i], id: uid(), createdAt: today, archived: false }));
    save(); ui.tab = 'today'; render(); toast('أهلاً بيك 🎉 سجّل أول يوم');
  },
  demo() { seedDemo(); ui.tab = 'today'; ui.day = dkey(); render(); toast('دي بيانات تجريبية، تقدر تمسحها من الإعدادات'); },
  // settings
  downloadIcs() {
    const now = new Date();
    const daysToFri = (5 - now.getDay() + 7) % 7 || 7;
    const fri = addDays(now, daysToFri);
    const dt = `${fri.getFullYear()}${pad(fri.getMonth() + 1)}${pad(fri.getDate())}T200000`;
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Raje3Nafsak//AR',
      'BEGIN:VEVENT', `UID:raje3-${uid()}`, `DTSTART:${dt}`, 'DURATION:PT15M',
      'RRULE:FREQ=WEEKLY;BYDAY=FR',
      'SUMMARY:وقفتك الأسبوعية - راجع نفسك 🔍',
      'DESCRIPTION:5 دقايق تراجع أرقام الأسبوع وتظبط خطة الأسبوع الجاي.',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'raje3-nafsak-reminder.ics';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('نزلنا ملف التذكير 📅 افتحه عشان يتضاف للتقويم');
  },
  install: async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null; closeModal(); render();
  },
  exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `raje3-nafsak-${dkey()}.json`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('جاهز! صدّرنا نسختك الاحتياطية ✓');
  },
  reset() {
    if (!confirm('هتمسح كل الأهداف والتسجيلات والمراجعات. متأكد؟')) return;
    if (!confirm('تأكيد أخير: كل بياناتك هتتمسح ومش هتقدر ترجعها. متأكد؟')) return;
    localStorage.removeItem(STORE_KEY);
    S = defaultState();
    Object.assign(ui, { tab: 'today', day: dkey(), auditDraft: null, whys: null, ob: { step: 0, name: '', policy: '', picks: new Set([0, 1, 2, 3]) } });
    closeModal(); render();
  },
};

const inputs = {
  logval(t) { setVal(ui.day, t.dataset.id, t.value === '' ? null : Number(t.value)); refreshGoal(t.dataset.id); },
  note(t) { const l = ensureLog(ui.day); l.note = t.value; cleanupLog(ui.day); save(); },
  ad(t) { if (ui.auditDraft) ui.auditDraft[t.dataset.k] = t.value; },
  why(t) { if (ui.whys) ui.whys.whys[Number(t.dataset.i)] = t.value; },
  wf(t) { if (ui.whys) ui.whys[t.dataset.k] = t.value; },
  ob(t) { ui.ob[t.dataset.k] = t.value; },
  decisions(t) { S.reviews[ui.month] = t.value; save(); },
};

const changes = {
  goalKind(t) {
    const k = t.value;
    const d = $('#gfDaily'); const w = $('#gfWeekly');
    if (d) d.hidden = k !== 'daily';
    if (w) w.hidden = k !== 'weekly';
  },
  importData(t) {
    const f = t.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.goals) || typeof d.logs !== 'object') throw new Error('bad');
        if (!confirm('هتستبدل كل بياناتك الحالية بالنسخة دي. متأكد؟')) return;
        S = normalize(d); save(); closeModal(); render(); toast('رجّعنا بياناتك بنجاح ✓');
      } catch (e) { toast('الملف ده مش نسخة صحيحة ⚠️'); }
    };
    r.readAsText(f);
  },
};

const forms = {
  goalForm(f, fd) {
    const id = f.dataset.id;
    const kind = String(fd.get('kind') || 'daily');
    const title = String(fd.get('title')).trim();
    const cat = String(fd.get('cat') || 'life');
    const icon = fd.get('icon') || '🎯';
    let data = { icon, title, cat, kind };
    if (kind === 'bool') {
      Object.assign(data, { dir: 'min', target: 1, unit: 'مرة', step: 1 });
    } else if (kind === 'weekly') {
      const wt = Number(fd.get('weeklyTarget'));
      if (!title || !(wt >= 1 && wt <= 7)) return toast('اختار عدد أيام من 1 لـ 7');
      Object.assign(data, { dir: 'min', target: wt, unit: 'مرات', step: 1 });
    } else {
      const target = Number(fd.get('target'));
      const unit = String(fd.get('unit')).trim();
      if (!title || !unit || Number.isNaN(target)) return toast('كمّل البيانات');
      Object.assign(data, { dir: fd.get('dir') === 'max' ? 'max' : 'min', target, unit, step: Number(fd.get('step')) || 1 });
    }
    if (id) Object.assign(goalById(id), data);
    else {
      if (activeGoals().length >= MAX_GOALS) return toast(`الحد الأقصى ${MAX_GOALS} أهداف`);
      S.goals.push({ ...data, id: uid(), createdAt: dkey(), archived: false });
    }
    save(); closeModal(); render(); toast('حفظنا هدفك ✓');
  },
  policyForm(f, fd) { S.settings.policy = String(fd.get('policy')).trim(); save(); closeModal(); render(); toast('حفظنا قاعدتك ✓'); },
  ncForm(f, fd) {
    const desc = String(fd.get('desc')).trim(); if (!desc) return;
    const n = newNC({ desc, goalId: fd.get('goalId') || null, cat: fd.get('cat') || 'life', source: 'manual' });
    save(); render(); openWhys(n.id);
  },
  settingsForm(f, fd) {
    const ok = Number(fd.get('okPct')); const ofi = Number(fd.get('ofiPct'));
    if (!(ok > ofi && ok <= 100 && ofi >= 0)) return toast('حد «ممتاز» لازم يبقى أكبر من حد «قريب من الهدف»');
    Object.assign(S.settings, { name: String(fd.get('name')).trim(), okPct: ok, ofiPct: ofi });
    save(); closeModal(); render(); toast('حفظنا الإعدادات ✓');
  },
};

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-action]');
  if (!t || t.disabled) return;
  const fn = actions[t.dataset.action];
  if (fn) { e.preventDefault(); fn(t, t.dataset.id, e); }
});
document.addEventListener('input', (e) => {
  const t = e.target.closest('[data-input]');
  if (t && inputs[t.dataset.input]) inputs[t.dataset.input](t);
});
document.addEventListener('change', (e) => {
  const t = e.target.closest('[data-change]');
  if (t && changes[t.dataset.change]) changes[t.dataset.change](t);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if (forms[f.id]) forms[f.id](f, new FormData(f));
});
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
ui.lastToday = dkey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !S.settings.onboarded) return;
  const t = dkey();
  if (ui.lastToday === t) return;
  if (ui.day === ui.lastToday) ui.day = t;
  ui.month = t.slice(0, 7);
  ui.lastToday = t;
  if ($('#modal').classList.contains('hidden')) render();
});

/* ---------- PWA ---------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (S.settings.onboarded && ui.tab === 'today' && $('#modal').classList.contains('hidden') && document.activeElement === document.body) render();
});
window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('ثبّتنا التطبيق على جهازك 🎉'); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.warn));
}

/* ---------- boot ---------- */
(() => {
  const p = new URLSearchParams(location.search);
  if (p.has('demo') && !S.settings.onboarded) seedDemo();
  const tab = p.get('tab');
  if (tab && ['today', 'plan', 'audit', 'act', 'review'].includes(tab)) ui.tab = tab;
  render();
})();
