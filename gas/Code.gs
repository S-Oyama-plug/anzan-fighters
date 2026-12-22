/**
 * あんざんファイターズ　授業モードの記録の受け取り口（Google Apps Script）
 *
 * 計算用の新しいスプレッドシートの「拡張機能 → Apps Script」に貼りつけて使います。
 * 最初に一度だけ、関数「setup」を実行してください。
 *
 * シート
 *   授業 … 先生が作った授業コードと、その授業で出す問題（単元）
 *   算数 … 児童から届いた授業モードの記録（1試合ごとに1行）
 *   ボス戦 … ボス戦が終わったときの一人ひとりの結果
 *   設定 … 先生用コード（B1）。ゲームの先生用画面で結果を読みこむときに入れる
 */

/** この受け取り口の版。ゲームが必要とする版と合っているかを確かめるのに使う */
const VERSION = 3;

const SH_CONF = '設定';

/** 最初に一度だけ実行する。シートと先生用コードを作る */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  anzanSheet_();
  lessonSheet_();
  let s = ss.getSheetByName(SH_CONF);
  if (!s) {
    s = ss.insertSheet(SH_CONF);
    s.getRange('A1:B1').setValues([['先生用コード', newCode_(10)]]);
    s.getRange('A2').setValue('ゲームの先生用画面で結果を読みこむときに入れるコードです。児童には教えないでください。変えるときはB1を書きかえます。');
  }
  const blank = ss.getSheetByName('シート1') || ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  Logger.log('準備ができました。「設定」シートのB1が先生用コードです。');
}

function newCode_(n) {
  const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 見まちがえやすい I O 0 1 は使わない
  let s = '';
  for (let i = 0; i < n; i++) s += ch[Math.floor(Math.random() * ch.length)];
  return s;
}

/* ---------- 受け取り ---------- */

function doGet() {
  return out_({ ok: true, app: 'anzan-fighters', v: VERSION });
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    switch (q && q.a) {
      case 'aget': return out_(aget_(q));
      case 'asend': return out_(asend_(q));
      case 'amk': return out_(teacher_(q, amk_));
      case 'rpoll': return out_(rpoll_(q));
      case 'rstart': return out_(teacher_(q, rstart_));
      case 'rstate': return out_(teacher_(q, rstate_));
      case 'rreset': return out_(teacher_(q, rreset_));
      case 'alist': return out_(teacher_(q, alist_));
      case 'adel': return out_(teacher_(q, adel_));
      default: return out_({ ok: false, err: 'bad' });
    }
  } catch (err) {
    console.error(err);
    return out_({ ok: false, err: 'server' });
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function teacher_(q, f) {
  if (tooMany_('t')) return { ok: false, err: 'locked' };
  const key = String(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF).getRange('B1').getValue()).trim();
  if (!key || String(q.t || '').trim() !== key) { miss_('t'); Utilities.sleep(800); return { ok: false, err: 'key' }; }
  return f(q);
}

function int_(v, a, b) { return typeof v === 'number' && Math.floor(v) === v && v >= a && v <= b; }

/** まちがったコードが続いたら10分止める */
function tooMany_(kind) {
  return Number(CacheService.getScriptCache().get('miss_' + kind) || 0) >= (kind === 't' ? 10 : 300);
}
function miss_(kind) {
  const c = CacheService.getScriptCache(), k = 'miss_' + kind;
  c.put(k, String(Number(c.get(k) || 0) + 1), 600);
}

/* ---------- 授業モードの記録 ---------- */

const SH_ANZAN = '算数';
const A_HEAD = ['記録ID', '授業コード', '番号', '日時', 'CPUレベル', '勝敗', '正解', 'まちがい', '最高連続', 'タイム（秒）', '平均の答える時間（秒）', 'ファイター', '受信日時'];

function anzanSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SH_ANZAN);
  if (!s) { s = ss.insertSheet(SH_ANZAN); s.appendRow(A_HEAD); s.setFrozenRows(1); }
  return s;
}

/* 授業コード：5けたの数字＋打ち間違いを見つける1けた（ルーンの方法） */
function luhn_(body) {
  let sum = 0;
  for (let i = 0; i < body.length; i++) { let d = Number(body[body.length - 1 - i]); if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } sum += d; }
  return (10 - sum % 10) % 10;
}

const SH_LES = '授業';
const L_HEAD = ['授業コード', '問題（単元ID）', '問題の名前', '作成日時', '授業の形', 'グループの数', '制限時間（秒）', 'ボスの体力（1人1分あたり）'];
const FORMS = { cpu: 'CPUと対戦', all: 'みんなでボス', grp: 'グループでボス' };
function lessonSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SH_LES);
  if (!s) { s = ss.insertSheet(SH_LES); s.appendRow(L_HEAD); s.setFrozenRows(1); }
  return s;
}

function lessons_() {
  const v = lessonSheet_().getDataRange().getValues(), out = [];
  for (let i = 1; i < v.length; i++) {
    const k = String(v[i][0]).replace(/^'/, '').padStart(6, '0');
    if (!/^\d{6}$/.test(k)) continue;
    const m = keyOf_(FORMS, v[i][4]) || 'cpu';
    out.push({ k: k, u: String(v[i][1]).split(',').filter(function (x) { return /^[a-f][1-9]$/.test(x); }),
      n: String(v[i][2]), t: v[i][3] instanceof Date ? Math.round(v[i][3].getTime() / 1000) : 0,
      m: m, gn: Number(v[i][5]) || 1, tl: Number(v[i][6]) || 300, hp: Number(v[i][7]) || 60 });
  }
  return out;
}

/** 授業コード → 授業の中身 {u, m, gn, tl, hp}。見つからなければ null */
function lessonInfo_(c) {
  c = String(c || '');
  if (!/^\d{6}$/.test(c) || luhn_(c.slice(0, 5)) !== Number(c[5])) return null;
  const cache = CacheService.getScriptCache(), hit = cache.get('L' + c);
  if (hit) return JSON.parse(hit);
  const l = lessons_().filter(function (x) { return x.k === c; })[0];
  if (!l || !l.u.length) return null;
  const info = { u: l.u, m: l.m, gn: l.gn, tl: l.tl, hp: l.hp };
  cache.put('L' + c, JSON.stringify(info), 21600);
  return info;
}

/** 児童：授業コードから出す問題を受け取る */
function aget_(q) {
  if (tooMany_('c')) return { ok: false, err: 'locked' };
  const l = lessonInfo_(q.k);
  if (!l) { miss_('c'); return { ok: false, err: 'code' }; }
  return { ok: true, u: l.u, m: l.m, gn: l.gn, tl: l.tl };
}

/** 先生：出す問題を選んで授業コードを作る */
function amk_(q) {
  const u = (Array.isArray(q.u) ? q.u : []).map(String).filter(function (x, i, a) { return /^[a-f][1-9]$/.test(x) && a.indexOf(x) === i; }).slice(0, 40);
  if (!u.length) return { ok: false, err: 'bad' };
  const name = String(q.n || '').replace(/^[=+\-@]/, '').slice(0, 300);
  const m = FORMS[q.m] ? q.m : 'cpu';
  const gn = m === 'grp' ? Math.min(10, Math.max(2, Math.floor(Number(q.gn)) || 4)) : 1;
  const tl = Math.min(1200, Math.max(60, Math.floor(Number(q.tl)) || 300));
  const hp = Math.min(500, Math.max(10, Math.floor(Number(q.hp)) || 60));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const have = new Set(lessons_().map(function (x) { return x.k; }));
    let code = '';
    for (let n = 0; n < 50 && (!code || have.has(code)); n++) {
      const body = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
      code = body + luhn_(body);
    }
    lessonSheet_().appendRow(["'" + code, u.join(','), name, new Date(), FORMS[m], gn, tl, hp]);
    return { ok: true, code: code };
  } finally { lock.releaseLock(); }
}

function avalid_(r) {
  if (!r || typeof r !== 'object') return null;
  if (!/^[0-9a-z]{6,20}$/.test(r.i) || !int_(r.b, 1, 45) || !int_(r.t, 1.5e9, 4e9) || !int_(r.lv, 1, 10) || !int_(r.w, 0, 1) ||
    !int_(r.o, 0, 300) || !int_(r.ng, 0, 300) || !int_(r.m, 0, 300) || !int_(r.tm, 0, 7200) ||
    typeof r.av !== 'number' || !(r.av >= 0 && r.av <= 120) || !int_(r.f, 0, 30)) return null;
  return { i: r.i, b: r.b, t: r.t, lv: r.lv, w: r.w, o: r.o, ng: r.ng, m: r.m, tm: r.tm, av: Math.round(r.av * 10) / 10, f: r.f };
}

function asend_(q) {
  if (tooMany_('c')) return { ok: false, err: 'locked' };
  if (!lessonInfo_(q.k)) { miss_('c'); return { ok: false, err: 'code' }; }
  const recs = (Array.isArray(q.r) ? q.r : []).slice(0, 30).map(avalid_).filter(Boolean);
  if (recs.length) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = anzanSheet_(), last = sh.getLastRow();
      const have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : []);
      const now = new Date(), rows = [];
      recs.forEach(function (r) {
        if (have.has(r.i)) return;
        have.add(r.i);
        rows.push([r.i, "'" + q.k, r.b, new Date(r.t * 1000), r.lv, r.w ? '勝ち' : '負け', r.o, r.ng, r.m, r.tm, r.av, r.f, now]);
      });
      if (rows.length) sh.getRange(last + 1, 1, rows.length, A_HEAD.length).setValues(rows);
    } finally { lock.releaseLock(); }
  }
  return { ok: true, ids: recs.map(function (r) { return r.i; }) };
}

function alist_() {
  const v = anzanSheet_().getDataRange().getValues(), r = [];
  for (let i = 1; i < v.length; i++) {
    const x = v[i];
    if (!x[0]) continue;
    r.push({ i: String(x[0]), k: String(x[1]).replace(/^'/, '').padStart(6, '0'), b: Number(x[2]),
      t: x[3] instanceof Date ? Math.round(x[3].getTime() / 1000) : 0, lv: Number(x[4]), w: x[5] === '勝ち' ? 1 : 0,
      o: Number(x[6]), ng: Number(x[7]), m: Number(x[8]), tm: Number(x[9]), av: Number(x[10]), f: Number(x[11]) });
  }
  return { ok: true, r: r, l: lessons_(), rr: raidRows_() };
}

function adel_(q) {
  const ids = new Set((Array.isArray(q.ids) ? q.ids : []).map(String));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = anzanSheet_(), v = sh.getDataRange().getValues();
    const keep = v.filter(function (x, i) { return i === 0 || !ids.has(String(x[0])); });
    const n = v.length - keep.length;
    if (n) { sh.getRange(1, 1, v.length, A_HEAD.length).clearContent(); sh.getRange(1, 1, keep.length, A_HEAD.length).setValues(keep); }
    return { ok: true, deleted: n };
  } finally { lock.releaseLock(); }
}

/* ---------- ボス戦（みんなでボス・グループでボス） ----------
 * 戦いのようすはキャッシュに置き、終わったときの結果だけを「ボス戦」シートに書く。
 * 児童の端末は数秒ごとに、その間に与えたダメージを送り、ボスの残りの体力を受け取る。 */

const SH_RAID = 'ボス戦';
const R_HEAD = ['授業コード', '番号', 'グループ', 'ダメージ', '正解', 'まちがい', '結果', '日時'];

function raidSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SH_RAID);
  if (!s) { s = ss.insertSheet(SH_RAID); s.appendRow(R_HEAD); s.setFrozenRows(1); }
  return s;
}
function raidRows_() {
  const v = raidSheet_().getDataRange().getValues(), r = [];
  for (let i = 1; i < v.length; i++) {
    const x = v[i];
    if (!x[0]) continue;
    r.push({ k: String(x[0]).replace(/^'/, '').padStart(6, '0'), b: Number(x[1]), g: Number(x[2]), d: Number(x[3]), o: Number(x[4]), ng: Number(x[5]),
      w: x[6] === '勝ち' ? 1 : 0, t: x[7] instanceof Date ? Math.round(x[7].getTime() / 1000) : 0 });
  }
  return r;
}

function rload_(k) { const v = CacheService.getScriptCache().get('R' + k); return v ? JSON.parse(v) : null; }
function rsave_(k, s) { CacheService.getScriptCache().put('R' + k, JSON.stringify(s), 21600); }
function rnew_() { return { st: 'wait', pl: {}, g: {} }; }

/** 時間切れ、または全部のボスを倒したら終わりにして、結果をシートに書く */
function rtick_(k, s) {
  if (s.st !== 'run') return;
  const gs = Object.keys(s.g);
  const allDown = gs.length && gs.every(function (g) { return s.g[g].hp <= 0; });
  if (Date.now() < s.t0 + s.tl * 1000 && !allDown) return;
  s.st = 'end';
  s.te = Date.now();
  const now = new Date(), rows = [];
  Object.keys(s.pl).forEach(function (b) {
    const p = s.pl[b];
    if (!p.g) return;
    rows.push(["'" + k, Number(b), p.g, p.d, p.o, p.ng, s.g[p.g].hp <= 0 ? '勝ち' : '負け', now]);
  });
  if (rows.length) { const sh = raidSheet_(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, R_HEAD.length).setValues(rows); }
}

function rleft_(s) { return s.st === 'run' ? Math.max(0, Math.round((s.t0 + s.tl * 1000 - Date.now()) / 1000)) : s.st === 'wait' ? s.tl || 0 : 0; }

function rgroups_(s) {
  return Object.keys(s.g).map(function (g) {
    const n = Object.keys(s.pl).filter(function (b) { return String(s.pl[b].g) === g; }).length;
    return { g: Number(g), hp: s.g[g].hp, max: s.g[g].max, n: n, dn: s.g[g].dn || 0 };
  });
}

/** これまでの記録から、1分あたりの正解の数（力の目安）を出す */
function strength_() {
  const v = anzanSheet_().getDataRange().getValues(), o = {}, t = {};
  for (let i = 1; i < v.length; i++) { const b = v[i][2]; o[b] = (o[b] || 0) + Number(v[i][6]); t[b] = (t[b] || 0) + Number(v[i][9]); }
  const out = {};
  Object.keys(o).forEach(function (b) { if (t[b] > 0) out[b] = o[b] / (t[b] / 60); });
  return out;
}

/** 児童：参加・ダメージの報告・ようすの受け取りを1回でする */
function rpoll_(q) {
  if (tooMany_('c')) return { ok: false, err: 'locked' };
  const L = lessonInfo_(q.k);
  if (!L || L.m === 'cpu') { miss_('c'); return { ok: false, err: 'code' }; }
  if (!int_(q.b, 1, 45)) return { ok: false, err: 'bad' };
  const k = String(q.k), b = String(q.b);
  const o = int_(q.o, 0, 30) ? q.o : 0, ng = int_(q.ng, 0, 60) ? q.ng : 0;
  const d = typeof q.d === 'number' && q.d >= 0 ? Math.min(Math.floor(q.d), o * 20) : 0;
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const s = rload_(k) || rnew_();
    s.tl = s.tl || L.tl;
    rtick_(k, s);
    let p = s.pl[b];
    if (!p) {
      p = s.pl[b] = { g: 0, d: 0, o: 0, ng: 0, f: int_(q.f, 0, 30) ? q.f : 0 };
      if (s.st === 'run') {
        // 途中から入った人は、人数がいちばん少ないグループへ。その分ボスの体力を足す
        const gs = rgroups_(s).sort(function (a, c) { return a.n - c.n; });
        p.g = gs[0].g;
        const add = Math.round(L.hp * rleft_(s) / 60);
        s.g[p.g].hp += add; s.g[p.g].max += add;
      }
    }
    if (s.st === 'run' && p.g) {
      const gg = s.g[p.g];
      const dealt = Math.min(d, Math.max(0, gg.hp)); // たおしたあとのダメージは数えない
      if (dealt > 0) { gg.hp -= dealt; if (gg.hp <= 0) gg.dn = Date.now(); }
      p.d += dealt; p.o += o; p.ng += ng;
      rtick_(k, s);
    }
    rsave_(k, s);
    const mine = p.g ? s.g[p.g] : null;
    return { ok: true, st: s.st, left: rleft_(s), m: L.m, g: p.g, hp: mine ? mine.hp : 0, max: mine ? mine.max : 0,
      n: Object.keys(s.pl).length, gs: rgroups_(s), myd: p.d };
  } finally { lock.releaseLock(); }
}

/** 先生：スタート。参加している児童を、力がそろうようにグループに分ける */
function rstart_(q) {
  const L = lessonInfo_(q.k);
  if (!L || L.m === 'cpu') return { ok: false, err: 'code' };
  const k = String(q.k);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const s = rload_(k) || rnew_();
    if (s.st !== 'wait') return { ok: false, err: 'started' };
    const bs = Object.keys(s.pl);
    if (!bs.length) return { ok: false, err: 'nobody' };
    const st = strength_(), known = bs.map(function (b) { return st[b]; }).filter(function (x) { return x > 0; }).sort(function (a, c) { return a - c; });
    const mid = known.length ? known[Math.floor(known.length / 2)] : 1;
    const gn = L.m === 'all' ? 1 : Math.min(L.gn, bs.length);
    // 強い順にならべて、1→2→…→n→n→…→1 の順にくばる
    bs.sort(function (a, c) { return ((st[c] || mid) - (st[a] || mid)) || (Math.random() - .5); })
      .forEach(function (b, i) { const r = Math.floor(i / gn), c = i % gn; s.pl[b].g = (r % 2 ? gn - c : c + 1); });
    s.g = {};
    for (let g = 1; g <= gn; g++) {
      const n = bs.filter(function (b) { return s.pl[b].g === g; }).length;
      const hp = Math.max(1, Math.round(L.hp * n * L.tl / 60));
      s.g[g] = { hp: hp, max: hp };
    }
    s.st = 'run'; s.t0 = Date.now(); s.tl = L.tl + 4; // はじめの4秒はカウントダウンの分
    rsave_(k, s);
    return rstate_(q, s);
  } finally { lock.releaseLock(); }
}

/** 先生：大きな画面に映すためのようす */
function rstate_(q, given) {
  const L = lessonInfo_(q.k);
  if (!L || L.m === 'cpu') return { ok: false, err: 'code' };
  const k = String(q.k);
  const s = given || rload_(k) || rnew_();
  s.tl = s.tl || L.tl;
  if (!given && s.st === 'run') {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try { const t = rload_(k) || s; rtick_(k, t); rsave_(k, t); Object.assign(s, t); } finally { lock.releaseLock(); }
  }
  const pl = Object.keys(s.pl).map(function (b) { const p = s.pl[b]; return { b: Number(b), g: p.g, d: p.d, o: p.o, ng: p.ng, f: p.f }; });
  return { ok: true, st: s.st, left: rleft_(s), m: L.m, tl: L.tl, gs: rgroups_(s), pl: pl };
}

/** 先生：ボス戦を最初の状態にもどす（参加者も消える） */
function rreset_(q) {
  if (!lessonInfo_(q.k)) return { ok: false, err: 'code' };
  CacheService.getScriptCache().remove('R' + String(q.k));
  return { ok: true };
}

function keyOf_(o, v) { for (const k in o) if (o[k] === v) return k; return ''; }
