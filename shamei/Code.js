// 学習クエスト 写メアプリ
// 写真を Google ドライブの「学習クエスト_写メ」フォルダにためる。
// 「アプリ問題更新」と言われたら、Claude が ?api=list で未処理の写真を取り、問題にして
// 学習クエスト(gakushu/yomikomi.json)へ入れる。問題になった写真は、yomikomi.json の photo で判定する。

var USERS = ['001', '002', '003', '004', '013'];
var FOLDER_NAME = '学習クエスト_写メ';
var YOMI_URL = 'https://abeeeeen1982-debug.github.io/pathology-quest/gakushu/yomikomi.json';

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.api) return api_(p);
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('学習クエスト 写メ')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1,viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function folder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (err) {} }
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  var f = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}

function meta_(file) {
  var m = {};
  try { m = JSON.parse(file.getDescription() || '{}'); } catch (err) {}
  return {
    id: file.getId(), name: file.getName(), user: m.user || '', share: !!m.share,
    subj: m.subj || '', memo: m.memo || '', fname: m.fname || '', at: m.at || '', size: file.getSize(),
    pdf: file.getMimeType() === 'application/pdf'
  };
}

function allPhotos_() {
  var out = [], it = folder_().getFiles();
  while (it.hasNext()) {
    var f = it.next();
    var mime = String(f.getMimeType());
    if (mime.indexOf('image/') === 0 || mime === 'application/pdf') out.push(meta_(f));
  }
  out.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  return out;
}

// 学習クエストに入った問題数(写真ごと)
function doneMap_() {
  var c = CacheService.getScriptCache(), hit = c.get('yomi');
  if (hit) return JSON.parse(hit);
  var m = {};
  try {
    var r = UrlFetchApp.fetch(YOMI_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      (JSON.parse(r.getContentText()).items || []).forEach(function (q) {
        String(q.photo || '').split(',').forEach(function (id) { if (id) m[id] = (m[id] || 0) + 1; });
      });
    }
  } catch (err) {}
  c.put('yomi', JSON.stringify(m), 300);
  return m;
}

// ---- 画面から呼ぶ ----
function upload(o) {
  if (USERS.indexOf(String(o.user)) < 0) throw new Error('ユーザー番号が違います');
  var mt = String(o.data).match(/^data:(image\/[a-z+]+|application\/pdf);base64,(.+)$/);
  if (!mt) throw new Error('画像かPDFではありません');
  var now = new Date();
  var at = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
  var stamp = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyyMMdd-HHmmss');
  var ext = mt[1] === 'application/pdf' ? 'pdf' : mt[1] === 'image/png' ? 'png' : 'jpg';
  var name = o.user + '_' + stamp + '_' + (o.n || 1) + '.' + ext;
  var blob = Utilities.newBlob(Utilities.base64Decode(mt[2]), mt[1], name);
  var f = folder_().createFile(blob);
  f.setDescription(JSON.stringify({
    user: String(o.user), share: !!o.share, subj: String(o.subj || '').slice(0, 40),
    memo: String(o.memo || '').slice(0, 200), fname: String(o.fname || '').slice(0, 120), at: at
  }));
  return { ok: true, id: f.getId(), at: at };
}

function myList(user) {
  if (USERS.indexOf(String(user)) < 0) throw new Error('ユーザー番号が違います');
  var done = doneMap_();
  return allPhotos_().filter(function (x) { return x.user === String(user); }).map(function (x) {
    x.q = done[x.id] || 0; return x;
  });
}

function setShare(user, id, share) {
  var f = DriveApp.getFileById(id), m = meta_(f);
  if (m.user !== String(user)) throw new Error('自分の写真だけ変えられます');
  var d = JSON.parse(f.getDescription() || '{}'); d.share = !!share;
  f.setDescription(JSON.stringify(d));
  return true;
}

function removePhoto(user, id) {
  var f = DriveApp.getFileById(id), m = meta_(f);
  if (m.user !== String(user)) throw new Error('自分の写真だけ消せます');
  if ((doneMap_()[id] || 0) > 0) throw new Error('問題になった写真は消せません');
  f.setTrashed(true);
  return true;
}

// ---- Claude 用(合言葉つき) ----
function api_(p) {
  var out;
  if (typeof API_KEY === 'undefined' || p.key !== API_KEY) out = { error: 'key' };
  else if (p.api === 'list') {
    CacheService.getScriptCache().remove('yomi');
    var done = doneMap_();
    out = { photos: allPhotos_().map(function (x) { x.q = done[x.id] || 0; return x; }) };
  } else if (p.api === 'img') {
    var f = DriveApp.getFileById(p.id), b = f.getBlob();
    out = { id: p.id, name: f.getName(), mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
  } else out = { error: 'api' };
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// 最初に1回、エディタから実行して権限を許可する用
function authorize() {
  folder_();
  UrlFetchApp.fetch(YOMI_URL, { muteHttpExceptions: true });
}
