/**
 * あんざんファイターズ　受け取り口（Google Apps Script）
 *
 * 計算用のスプレッドシートの「拡張機能 → Apps Script」に貼りつけて使います。
 * はじめて使うときだけ、関数「setup」を実行してください。
 *
 * すること
 *   ・友達との対戦と協力（部屋のようすはキャッシュに置き、シートには残さない）
 *   ・記録とプレイ時間（児童が学級コードの画面で「まとめて送る」を押したときだけ、「記録」に1試合1行、「プレイ時間」に1日1行で残す）
 *   ・引っこし（児童が「パスキーを作る」を押したときだけ、ゲームのデータを7日間あずかる）
 *
 * シート
 *   記録コード … 学級コードと、その期限
 *   記録 … 届いた記録
 *   プレイ時間 … 届いたプレイ時間（秒）
 *   引っこし … パスキーと、あずかっているデータ。手で書きかえないでください
 *   設定 … 先生用コード（B1）、学級コードの期間（B3）、初級・中級・上級の単元（B5〜B7。先生用の画面で変えます）
 * 前の版の「授業」「算数」「ボス戦」シートは使いません。中身はそのまま残ります。
 */

/** この受け取り口の版。変えたら数を上げて、新しいバージョンでデプロイし直す */
const VERSION = 9;

const SH_CONF = '設定', SH_CODE = '記録コード', SH_REC = '記録';
const C_HEAD = ['記録コード', '作成日時', 'メモ', '期限'];
const R_HEAD = ['記録ID', '記録コード', '番号', '日時', '遊び方', '問題', '結果', 'といた問題', '自分でできた', 'まちがい', 'できるようになった', '平均の答える時間（秒）', '受信日時'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  sheet_(SH_CODE, C_HEAD); sheet_(SH_REC, R_HEAD);
  let s = ss.getSheetByName(SH_CONF);
  if (!s) {
    const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let key = '';
    for (let i = 0; i < 10; i++) key += ch[Math.floor(Math.random() * ch.length)];
    s = ss.insertSheet(SH_CONF);
    s.getRange('A1:B1').setValues([['先生用コード', key]]);
    s.getRange('A2').setValue('ゲームの先生用画面で入れるコードです。児童には教えないでください。変えるときはB1を書きかえます。');
  }
  Logger.log('準備ができました。「設定」シートのB1が先生用コードです。');
}
function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}

function doGet() { return out_({ ok: true, app: 'anzan-fighters', v: VERSION }); }
function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    switch (q && q.a) {
      case 'rmk': return out_(rmk_(q));
      case 'rjn': return out_(rjn_(q));
      case 'rgo': return out_(rgo_(q));
      case 'rpl': return out_(rpl_(q));
      case 'rlv': return out_(rlv_(q));
      case 'send': return out_(send_(q));
      case 'pkc': return out_(pkc_(q));
      case 'pkg': return out_(pkg_(q));
      case 'chk': { const u = codeOk_(q.k); return out_(u ? { ok: true, u: u } : badCode_()); }
      case 'cfg': return out_({ ok: true, c: cfg_(), v: VERSION });
      case 'scf': return out_(teacher_(q, scf_));
      case 'cmk': return out_(teacher_(q, cmk_));
      case 'list': return out_(teacher_(q, list_));
      default: return out_({ ok: false, err: 'bad', v: VERSION });
    }
  } catch (err) { console.error(err); return out_({ ok: false, err: 'server' }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function int_(v, a, b) { return typeof v === 'number' && Math.floor(v) === v && v >= a && v <= b; }
function cache_() { return CacheService.getScriptCache(); }
function locked_(f) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return f(); } finally { lock.releaseLock(); }
}

/* ---------- 先生用コード・学級コード ---------- */

function tooMany_(kind) { return Number(cache_().get('miss_' + kind) || 0) >= (kind === 't' ? 10 : 300); }
function miss_(kind) { const k = 'miss_' + kind; cache_().put(k, String(Number(cache_().get(k) || 0) + 1), 600); }
function teacher_(q, f) {
  if (tooMany_('t')) return { ok: false, err: 'locked' };
  const key = String(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF).getRange('B1').getValue()).trim();
  if (!key || String(q.t || '').trim() !== key) { miss_('t'); Utilities.sleep(800); return { ok: false, err: 'key' }; }
  return f(q);
}
function day_(d) { return Utilities.formatDate(d, 'Asia/Tokyo', 'yyyy-MM-dd'); }
/** n日後の終わり（日本時間 23:59:59） */
function endOfDay_(d) { return new Date(day_(d) + 'T23:59:59+09:00'); }

/* 学級コード（シートの名前は、前の版と同じ「記録コード」）
 * いま使えるコードは1つ。期限が来ると、先生が先生用画面を開いたときに新しいコードが自動でできる */
const PERIOD = { w: '1週間', m: '1か月', q: '3か月' };
function period_() {
  const v = String(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF).getRange('B3').getValue());
  return Object.keys(PERIOD).find(function (p) { return PERIOD[p] === v; }) || 'm';
}
function until_(now, p) {
  const e = endOfDay_(now);
  if (p === 'w') return new Date(e.getTime() + 6 * 864e5);
  const a = day_(now).split('-').map(Number), n = p === 'q' ? 3 : 1;
  // 来月（3か月後）の同じ日の前の日まで。同じ日がない月は、その月の終わりまで
  const y = a[0] + Math.floor((a[1] - 1 + n) / 12), m = (a[1] - 1 + n) % 12, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(y, m, a[2] > last ? last : a[2] - 1));
  return new Date(d.toISOString().slice(0, 10) + 'T23:59:59+09:00');
}
function codes_() {
  return sheet_(SH_CODE, C_HEAD).getDataRange().getValues().slice(1).map(function (x, i) {
    const d = x[1] instanceof Date ? x[1] : new Date(0);
    return { row: i + 2, k: String(x[0]).replace(/^'/, '').padStart(5, '0'), d: d, u: x[3] instanceof Date ? x[3] : endOfDay_(d), cur: x[3] instanceof Date };
  });
}
/** 使えるコードなら期限（ミリ秒）、使えなければ0 */
function codeOk_(k) {
  k = String(k || '');
  if (!/^\d{5}$/.test(k) || tooMany_('c')) return 0;
  const hit = Number(cache_().get('U' + k) || 0);
  if (hit) return hit > Date.now() ? hit : 0;
  const c = codes_().find(function (c) { return c.k === k && c.u.getTime() > Date.now(); });
  if (!c) return 0;
  cache_().put('U' + k, String(c.u.getTime()), 600);
  return c.u.getTime();
}
function badCode_() { miss_('c'); return { ok: false, err: 'code' }; }
function newest_(cs) { return cs.filter(function (c) { return c.cur && c.u.getTime() > Date.now(); }).pop(); }
/** いまの学級コード。期限が切れていれば作る。fresh のときは、いまのコードを終わらせて作り直す */
function current_(fresh) {
  if (!fresh) { const c = newest_(codes_()); if (c) return c; }
  return locked_(function () {
    const cs = codes_(), c = newest_(cs), now = new Date(), sh = sheet_(SH_CODE, C_HEAD);
    if (c && !fresh) return c;
    if (sh.getRange('D1').getValue() !== C_HEAD[3]) sh.getRange('D1').setValue(C_HEAD[3]);
    cs.forEach(function (x) { if (x.u.getTime() > now.getTime()) { sh.getRange('D' + x.row).setValue(now); cache_().remove('U' + x.k); } });
    const have = new Set(cs.map(function (x) { return x.k; }));
    let k = '';
    do { k = String(Math.floor(Math.random() * 100000)).padStart(5, '0'); } while (have.has(k));
    const u = until_(now, period_());
    sh.appendRow(["'" + k, now, '', u]);
    return { k: k, d: now, u: u };
  });
}
/** 先生：期間を決めて、新しい学級コードにする */
function cmk_(q) {
  if (PERIOD[q.per]) SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF).getRange('A3:B3').setValues([['学級コードの期間', PERIOD[q.per]]]);
  current_(true);
  return list_({});
}

/* ---------- 記録 ---------- */

const PLAY = { s: 'ひとりで', v: '対戦', c: '協力' }, WIN = ['負け', '勝ち', 'ひきわけ'];
/* 初級・中級・上級で出す単元。'b2:2,b4:3' のように「単元:出す量」を並べる。まだ決めていなければ null（ゲームの最初の設定になる） */
function okCfg_(c) { return Array.isArray(c) && c.length === 3 && c.every(function (s) { return typeof s === 'string' && s.length <= 400 && /^[a-z]\d{1,2}:[1-3](,[a-z]\d{1,2}:[1-3])*$/.test(s); }); }
function cfg_() {
  const hit = cache_().get('CFG');
  if (hit) return JSON.parse(hit);
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF), v = s ? s.getRange('B5:B7').getValues().map(function (x) { return String(x[0]); }) : null, c = okCfg_(v) ? v : null;
  cache_().put('CFG', JSON.stringify(c), 21600);
  return c;
}
function scf_(q) {
  if (!okCfg_(q.c)) return { ok: false, err: 'bad' };
  return locked_(function () {
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH_CONF).getRange('A5:B7').setValues([['初級の単元', q.c[0]], ['中級の単元', q.c[1]], ['上級の単元', q.c[2]]]);
    cache_().put('CFG', JSON.stringify(q.c), 21600);
    return { ok: true };
  });
}

function valid_(r) {
  return r && typeof r === 'object' && /^[0-9a-z]{6,24}$/.test(r.i) && int_(r.b, 1, 45) && int_(r.t, 1.5e9, 4e9) && PLAY[r.m] &&
    typeof r.u === 'string' && /^([1-6]年|初級|中級|上級)[ぁ-んァ-ヶー一-龠・（）□]{0,30}$/.test(r.u) && int_(r.w, 0, 2) && int_(r.n, 0, 500) && int_(r.o, 0, 500) &&
    int_(r.x, 0, 999) && int_(r.c, 0, 500) && typeof r.av === 'number' && r.av >= 0 && r.av <= 999;
}
function send_(q) {
  if (!codeOk_(q.k)) return badCode_();
  const recs = (Array.isArray(q.r) ? q.r : []).slice(0, 200), good = recs.filter(valid_);
  const times = (Array.isArray(q.p) ? q.p : []).slice(0, 200), okT = times.filter(validT_), now = new Date();
  if (good.length || okT.length) locked_(function () {
    if (good.length) add_(sheet_(SH_REC, R_HEAD), R_HEAD.length, good, function (r) {
      return [r.i, "'" + q.k, r.b, new Date(r.t * 1000), PLAY[r.m], r.u, WIN[r.w], r.n, r.o, r.x, r.c, Math.round(r.av * 10) / 10, now];
    });
    if (okT.length) add_(sheet_(SH_TIME, T_HEAD), T_HEAD.length, okT, function (p) { return [p.i, "'" + q.k, p.b, "'" + p.d, p.s, now]; });
  });
  return { ok: true, ids: recs.map(function (r) { return r && r.i; }), n: good.length, pids: times.map(function (p) { return p && p.i; }) };
}
/** 先生：いまの学級コードと、選んだコードの期間に届いた記録 */
function list_(q) {
  const c = current_(false), sec = function (d) { return Math.round(d.getTime() / 1000); };
  const cs = codes_().slice(-40).reverse().map(function (x) { return { k: x.k, t: sec(x.d), u: sec(x.u) }; });
  const k = /^\d{5}$/.test(q.k) ? q.k : c.k;
  const r = sheet_(SH_REC, R_HEAD).getDataRange().getValues().slice(1).filter(function (x) { return String(x[1]).replace(/^'/, '').padStart(5, '0') === k; })
    .map(function (x) { return { b: Number(x[2]), m: x[4], u: x[5], w: x[6], n: Number(x[7]), o: Number(x[8]), x: Number(x[9]), c: Number(x[10]), av: Number(x[11]), at: x[12] instanceof Date ? sec(x[12]) : 0 }; });
  return { ok: true, cur: { k: c.k, u: sec(c.u), per: period_() }, cs: cs, k: k, r: r, p: times_(k) };
}

/* プレイ時間。端末は、まだ送っていない分を「日付ごとの秒数」で送る。IDで見分けるので、2回届いても増えない */
const SH_TIME = 'プレイ時間', T_HEAD = ['時間ID', '学級コード', '番号', '日付', 'プレイ時間（秒）', '受信日時'];
function validT_(p) {
  return p && typeof p === 'object' && /^[0-9a-z]{6,24}$/.test(p.i) && int_(p.b, 1, 45) && /^20\d\d-\d{1,2}-\d{1,2}$/.test(p.d) && int_(p.s, 1, 86400);
}
/** 新しいIDの行だけを足す（ロックの中で呼ぶ） */
function add_(sh, width, list, row) {
  const last = sh.getLastRow(), have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); }) : []), rows = [];
  list.forEach(function (r) { if (!have.has(r.i)) { have.add(r.i); rows.push(row(r)); } });
  if (rows.length) sh.getRange(last + 1, 1, rows.length, width).setValues(rows);
}
function times_(k) {
  return sheet_(SH_TIME, T_HEAD).getDataRange().getValues().slice(1).filter(function (x) { return String(x[1]).replace(/^'/, '').padStart(5, '0') === k; })
    .map(function (x) { return { b: Number(x[2]), d: x[3] instanceof Date ? day_(x[3]) : String(x[3]).replace(/^'/, ''), s: Number(x[4]), at: x[5] instanceof Date ? Math.round(x[5].getTime() / 1000) : 0 }; });
}

/* ---------- 引っこし（ほかの端末で続きから遊ぶ） ----------
 * 児童が「パスキーを作る」をおしたときだけ、その時点のデータを「引っこし」シートに置く。7日たった分は、次にだれかが作るときに消える。
 * データにはゲームの進み具合と、まだ送っていない記録だけが入る。名前は入らない */
const SH_MOVE = '引っこし', M_HEAD = ['パスキー', '作成日時', '期限', 'データ（さわらない）'];
const MOVE_DAYS = 7, CUT = 45000, CUTS = 8;
function pkc_(q) {
  const d = typeof q.d === 'string' ? q.d : '';
  if (d.charAt(0) !== '{') return { ok: false, err: 'bad' };
  if (d.length > CUT * CUTS) return { ok: false, err: 'big' };
  const made = Number(cache_().get('moves') || 0);
  if (made >= 300) return { ok: false, err: 'crowd' }; // いたずらで作り続けられないようにする
  return locked_(function () {
    cache_().put('moves', String(made + 1), 600);
    const sh = sheet_(SH_MOVE, M_HEAD), now = new Date(), last = sh.getLastRow();
    const v = last > 1 ? sh.getRange(2, 1, last - 1, 3).getValues() : [];
    let old = 0;
    while (old < v.length && !(v[old][2] instanceof Date && v[old][2] > now)) old++;
    if (old) { if (sh.getMaxRows() - 1 <= old) sh.insertRowsAfter(sh.getMaxRows(), 1); sh.deleteRows(2, old); }
    const have = new Set(v.map(function (x) { return String(x[0]); }));
    let k = '';
    do { k = ''; for (let i = 0; i < 10; i++) k += Math.floor(Math.random() * 10); } while (have.has('K' + k));
    const u = new Date(now.getTime() + MOVE_DAYS * 864e5), row = ['K' + k, now, u];
    for (let i = 0; i < d.length; i += CUT) row.push('~' + d.slice(i, i + CUT)); // 先頭の ~ は、数式と読まれないようにするため
    sh.appendRow(row);
    return { ok: true, k: k, u: u.getTime() };
  });
}
function pkg_(q) {
  if (tooMany_('p')) return { ok: false, err: 'locked' };
  const sh = sheet_(SH_MOVE, M_HEAD), last = sh.getLastRow(), k = String(q.k || '');
  if (/^\d{10}$/.test(k) && last > 1) {
    const i = sh.getRange(2, 1, last - 1, 3).getValues().findIndex(function (x) { return x[0] === 'K' + k && x[2] instanceof Date && x[2] > new Date(); });
    if (i >= 0) return { ok: true, d: sh.getRange(i + 2, 4, 1, CUTS).getValues()[0].map(function (s) { return String(s).slice(1); }).join('') };
  }
  miss_('p');
  return { ok: false, err: 'pass' };
}

/* ---------- 部屋（対戦・協力） ----------
 * 部屋の情報 M（人・始まりの時刻）は、入る・始めるときだけ書きかえる。
 * 戦いの間は、一人ひとりが自分の P だけを書き、みんなの P を読む。順番待ちがないので、たくさんの部屋が同時に動く。 */

const LIFE = 3600, LEAD = 7000, GONE = 25000;
function mget_(k) { const v = /^\d{4}$/.test(String(k)) ? cache_().get('M' + k) : null; return v ? JSON.parse(v) : null; }
function mput_(k, m) { cache_().put('M' + k, JSON.stringify(m), LIFE); }
function pkey_(k, m, i) { return 'P' + k + '_' + m.g + '_' + i; }
/** 見た目（キャラクターの番号とコスチューム）だけを受け取る。名前は受け取らない */
function look_(p) {
  p = p || {};
  return { f: int_(p.f, 0, 200) ? p.f : 0, c: (Array.isArray(p.c) ? p.c : []).slice(0, 4).filter(function (x) { return x && /^[a-z]\d$/.test(x.id) && int_(x.s, 1, 3); }).map(function (x) { return { id: x.id, s: x.s }; }) };
}
function pid_(q) { return /^[0-9a-z]{6,24}$/.test(q.p) ? q.p : null; }

function rmk_(q) {
  const p = pid_(q);
  if (!p || (q.m !== 'v' && q.m !== 'c') || !int_(q.tl, 60, 600) || !int_(q.bl, 1, 3)) return { ok: false, err: 'bad' };
  return locked_(function () {
    let k = '', n = 0;
    do { k = String(1000 + Math.floor(Math.random() * 9000)); } while (cache_().get('M' + k) && ++n < 50);
    const m = { m: q.m, tl: q.tl, bl: q.bl, st: 'wait', t0: 0, g: 1, pl: [Object.assign({ p: p }, look_(q.l))] };
    mput_(k, m);
    return { ok: true, v: VERSION, k: k, i: 0, m: m.m, tl: m.tl, bl: m.bl, g: m.g };
  });
}
function over_(k, m) {
  if (m.st !== 'run') return false;
  if (Date.now() > m.t0 + m.tl * 1000 + 20000) return true;
  const all = players_(k, m);
  return Date.now() > m.t0 && all.every(function (x) { return x.fin === 2 || x.gone; });
}
function rjn_(q) {
  const p = pid_(q);
  if (!p) return { ok: false, err: 'bad' };
  if (!mget_(q.k)) return { ok: false, err: 'none' };
  return locked_(function () {
    const k = String(q.k), m = mget_(k);
    if (!m) return { ok: false, err: 'none' };
    if (over_(k, m)) { m.st = 'wait'; m.g++; m.pl = []; }
    let i = m.pl.findIndex(function (x) { return x.p === p; });
    if (i < 0) {
      if (m.st !== 'wait') return { ok: false, err: 'busy' };
      if (m.pl.length) { const s = players_(k, m); m.pl = m.pl.filter(function (x, j) { return !s[j].gone; }); if (s.some(function (x) { return x.gone; })) m.g++; }
      if (m.pl.length >= (m.m === 'v' ? 2 : 6)) return { ok: false, err: 'full' };
      m.pl.push(Object.assign({ p: p, at: Date.now() }, look_(q.l)));
      i = m.pl.length - 1;
    }
    mput_(k, m);
    return { ok: true, v: VERSION, k: k, i: i, m: m.m, tl: m.tl, bl: m.bl, g: m.g };
  });
}
function rlv_(q) {
  const p = pid_(q);
  if (!p || !mget_(q.k)) return { ok: true };
  return locked_(function () {
    const k = String(q.k), m = mget_(k);
    if (m && m.st === 'wait') { m.pl = m.pl.filter(function (x) { return x.p !== p; }); m.g++; mput_(k, m); }
    return { ok: true };
  });
}
/** 部屋のいちばん上の人が始める。みんなの画面がそろうように、7秒後を始まりにする */
function rgo_(q) {
  return locked_(function () {
    const k = String(q.k), m = mget_(k);
    if (!m) return { ok: false, err: 'none' };
    if (m.st === 'run') return { ok: true };
    if (!m.pl[0] || m.pl[0].p !== q.p) return { ok: false, err: 'host' };
    const s = players_(k, m), live = m.pl.filter(function (x, i) { return !s[i].gone; });
    if (live.length < 2) return { ok: false, err: 'few' };
    m.pl = live; m.g++; m.st = 'run'; m.t0 = Date.now() + LEAD;
    m.pl.forEach(function (x) { x.at = Date.now(); });
    mput_(k, m);
    return { ok: true };
  });
}
function players_(k, m) {
  const keys = m.pl.map(function (_, i) { return pkey_(k, m, i); }), got = keys.length ? cache_().getAll(keys) : {}, now = Date.now();
  return m.pl.map(function (x, i) {
    const s = got[keys[i]] ? JSON.parse(got[keys[i]]) : { td: 0, got: 0, hp: -1, n: 0, sk: 0, w: '', fin: 0, ts: x.at || now };
    return { f: x.f, c: x.c, td: s.td, got: s.got, hp: s.hp, n: s.n, sk: s.sk, w: s.w, fin: s.fin, gone: now - s.ts > GONE };
  });
}
/** 数秒ごとに、自分のようすを書いて、みんなのようすを受け取る。ダメージは合計で送るので、2回届いても増えない */
function rpl_(q) {
  const p = pid_(q), m = mget_(q.k);
  if (!m || !p) return { ok: false, err: 'none' };
  const k = String(q.k), i = m.pl.findIndex(function (x) { return x.p === p; });
  if (i < 0) return { ok: false, err: 'out' };
  const d = q.d || {}, now = Date.now();
  if (q.g === m.g || m.st === 'wait') {
    const s = { ts: now, td: num_(d.td), got: num_(d.got), hp: typeof d.hp === 'number' ? Math.max(-1, Math.min(1000, d.hp)) : -1, n: int_(d.n, 0, 999) ? d.n : 0,
      sk: int_(d.sk, 0, 999) ? d.sk : 0, w: /^[a-z]\d$/.test(d.w) ? d.w : '', fin: int_(d.fin, 0, 2) ? d.fin : 0 };
    if (m.st === 'wait') s.td = s.got = s.n = s.sk = s.fin = 0;
    cache_().put(pkey_(k, m, i), JSON.stringify(s), LIFE);
  }
  return { ok: true, v: VERSION, st: m.st, g: m.g, i: i, m: m.m, tl: m.tl, bl: m.bl, wait: m.st === 'run' ? m.t0 - now : 0, pl: players_(k, m) };
}
function num_(v) { return typeof v === 'number' && v >= 0 && v <= 100000 ? Math.round(v * 10) / 10 : 0; }
