/**
 * あんざんファイターズ　授業モードの記録の受け取り口（Google Apps Script）
 *
 * 計算用の新しいスプレッドシートの「拡張機能 → Apps Script」に貼りつけて使います。
 * 最初に一度だけ、関数「setup」を実行してください。
 *
 * シート
 *   算数 … 児童から届いた授業モードの記録（1試合ごとに1行）
 *   設定 … 先生用コード（B1）。ゲームの先生用画面で結果を読みこむときに入れる
 */

const SH_CONF = '設定';

/** 最初に一度だけ実行する。シートと先生用コードを作る */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  anzanSheet_();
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
  return out_({ ok: true, app: 'anzan-fighters' });
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    switch (q && q.a) {
      case 'asend': return out_(asend_(q));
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

/** 授業コード（6けた）が正しい形かを調べる。作り方はゲーム側と同じ */
function lessonOk_(c) {
  c = String(c || '');
  if (!/^\d{6}$/.test(c)) return false;
  const body = c.slice(0, 5);
  let sum = 0;
  for (let i = 0; i < 5; i++) { let d = Number(body[4 - i]); if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } sum += d; }
  if ((10 - sum % 10) % 10 !== Number(c[5])) return false;
  const p = ((Number(body) - 12345) % 100000 + 100000) % 100000 * 17679 % 100000;
  const set = p % 512;
  return Math.floor(p / 512) < 195 && (set & 7) > 0 && (set >> 3) > 0;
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
  if (!lessonOk_(q.k)) { miss_('c'); return { ok: false, err: 'code' }; }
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
  return { ok: true, r: r };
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
