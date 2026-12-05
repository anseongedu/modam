// Apps Script 서비스를 흉내 내서 백엔드 흐름을 Node에서 검사하는 테스트
// 실행: node apps-script/test/mock-test.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const assert = (c, m) => { if (!c) { throw new Error('실패: ' + m); } console.log('  ✓ ' + m); };

let idn = 0; const nid = p => p + (++idn);
const files = {}, folders = {}, sheetsById = {};
class Range { constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr: nr || 1, nc: nc || 1 }); }
  getValues() { const out = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(((this.sh.data[this.r - 1 + i] || [])[this.c - 1 + j]) ?? ''); out.push(row); } return out; }
  setValues(v) { v.forEach((row, i) => row.forEach((x, j) => this.sh.set(this.r + i, this.c + j, x))); return this; }
  setValue(x) { this.sh.set(this.r, this.c, x); return this; }
  setFontWeight() { return this; } setBackground() { return this; } }
let sidn = 0;
class Sheet { constructor(name) { this.name = name; this.data = []; this.sid = ++sidn; }
  set(r, c, x) { if (typeof x === 'string' && x[0] === "'") x = x.slice(1); else if (typeof x === 'string' && x[0] === '=') x = '#FORMULA!'; while (this.data.length < r) this.data.push([]); this.data[r - 1][c - 1] = x; }
  getName() { return this.name; } setName(n) { this.name = n; } getLastRow() { return this.data.length; }
  getRange(r, c, nr, nc) { return new Range(this, r, c, nr, nc); }
  appendRow(row) { const r = this.data.length + 1; row.forEach((x, j) => this.set(r, j + 1, x)); }
  deleteRow(r) { this.data.splice(r - 1, 1); } setFrozenRows() {} }
class SS { constructor(name) { this.id = nid('ss'); this.name = name; this.sheets = [new Sheet('Sheet1')]; sheetsById[this.id] = this; files[this.id] = new File(this.id, name, 0); }
  getId() { return this.id; } getSheets() { return this.sheets; } getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }
  insertSheet(n) { const s = new Sheet(n); this.sheets.push(s); return s; } deleteSheet(s) { this.sheets = this.sheets.filter(x => x !== s); } rename(n) { this.name = n; } }
class File { constructor(id, name, size, blob) { Object.assign(this, { id, name, size, blob, parents: [] }); }
  getId() { return this.id; } moveTo(f) { this.parents = [f.id]; } setSharing() {} getSize() { return this.size; } getBlob() { return this.blob; }
  getParents() { const ps = this.parents.map(id => folders[id]); let i = 0; return { hasNext: () => i < ps.length, next: () => ps[i++] }; } getUrl() { return 'https://docs/' + this.id; } }
class Folder { constructor(name) { this.id = nid('fo'); this.name = name; folders[this.id] = this; }
  getId() { return this.id; } createFolder(n) { const f = new Folder(n); f.parent = this.id; return f; }
  createFile(blob) { const f = new File(nid('fi'), blob.name, blob.bytes.length, blob); f.parents = [this.id]; files[f.id] = f; return f; }
  getFoldersByName(n) { const fs = Object.values(folders).filter(f => f.parent === this.id && f.name === n); let i = 0; return { hasNext: () => i < fs.length, next: () => fs[i++] }; } }
const store = {}, cache = {};
let API_MODE = 'ok'; let ACTIVE = null; let LIVE_URL = 'https://script.google.com/macros/s/DEPLOYXYZ/exec';
const ctx = {
  console, JSON, Date, Math, Number, String, Object, Array, Set, Error, RegExp, encodeURIComponent,
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (a, s) => [...crypto.createHash('sha256').update(s, 'utf8').digest()].map(b => b > 127 ? b - 256 : b),
    base64Decode: s => [...Buffer.from(s, 'base64')], base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'),
    newBlob: (bytes, mime, name) => ({ bytes, mime, name, getBytes: () => bytes, getContentType: () => mime, getName: () => name }),
    formatDate: () => '2026-12-03'
  },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => store[k] ?? null, setProperty: (k, v) => { store[k] = String(v); }, setProperties: o => Object.assign(store, o), deleteProperty: k => delete store[k], deleteAllProperties: () => Object.keys(store).forEach(k => delete store[k]) }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => delete cache[k] }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp: { openById: id => sheetsById[id], create: n => new SS(n), getActiveSpreadsheet: () => ACTIVE },
  DriveApp: { getFolderById: id => { if (!folders[id]) throw new Error('없음'); return folders[id]; }, getFileById: id => files[id], createFolder: n => new Folder(n), Access: {}, Permission: {} },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  HtmlService: { createHtmlOutput: s => ({ s, setTitle() { return this; }, setXFrameOptionsMode() { return this; } }), XFrameOptionsMode: {} },
  ScriptApp: { getService: () => ({ getUrl: () => LIVE_URL }), getScriptId: () => 'SCRIPT1', getOAuthToken: () => 'tok' },
  UrlFetchApp: { fetch: (url, o) => {
    if (url.indexOf('raw.githubusercontent.com') >= 0) {
      const body = url.indexOf('Code.gs') >= 0 ? "const APP_VERSION = '9.9.9';\n// code" : "const SETUP_VERSION = '1.4.0';\n// setup";
      return { getResponseCode: () => 200, getContentText: () => body };
    }
    if (url.indexOf('/exec?api=ping') >= 0) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ ok: true, version: '1.3.0' }) };
    if (url.indexOf('script.googleapis.com') >= 0) {
      const r = (code, body) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(body) });
      if (API_MODE === 'off') return r(403, { error: { message: 'Apps Script API has not been used in project 123 before or it is disabled.' } });
      if (/\/versions$/.test(url)) return r(200, { versionNumber: 7 });
      if (o.method === 'put') return API_MODE === 'putfail' ? r(404, { error: { message: 'Not found' } }) : r(200, { deploymentId: 'X' });
      return r(200, { deploymentId: 'NEWDEP' });
    }
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '요약입니다 [#1]' }] } }] }) };
  } },
  DocumentApp: { create: n => { const d = { id: nid('doc'), getBody: () => ({ appendParagraph: () => ({ setHeading() {} }) }), saveAndClose() {}, getUrl: () => 'https://docs/x', getId() { return this.id; } }; files[d.id] = new File(d.id, n, 0); return d; }, ParagraphHeading: {} }
};
// ── 자동 설치(drive.file + 고급 서비스) 흉내: ADV=1 node apps-script/test/mock-test.js
const ADV = !!process.env.ADV;
if (ADV) {
  const deny = name => new Proxy({}, { get: (t, k) => { throw new Error(name + '.' + String(k) + ' 는 자동 설치에서 쓰면 안 돼요'); } });
  ctx.SpreadsheetApp = deny('SpreadsheetApp'); ctx.DriveApp = deny('DriveApp'); ctx.DocumentApp = deny('DocumentApp');
  const props = ss => ({ spreadsheetId: ss.id, sheets: ss.sheets.map(s => ({ properties: { sheetId: s.sid, title: s.name } })) });
  const parseA1 = a1 => {
    const m = a1.match(/^'((?:[^']|'')*)'(?:!([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?)?$/);
    if (!m) throw new Error('A1 이상: ' + a1);
    const col = x => x.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
    return { name: m[1].replace(/''/g, "'"), c: m[2] ? col(m[2]) : 1, r: m[3] ? Number(m[3]) : 1 };
  };
  const sheetBy = (id, name) => sheetsById[id].sheets.find(s => s.name === name);
  const rawSet = (sh, r, c, x) => { while (sh.data.length < r) sh.data.push([]); sh.data[r - 1][c - 1] = x; };
  ctx.Sheets = { Spreadsheets: {
    create: res => props(new SS(res.properties.title)),
    get: id => props(sheetsById[id]),
    batchUpdate: (res, id) => { const ss = sheetsById[id]; res.requests.forEach(q => {
      if (q.addSheet) ss.insertSheet(q.addSheet.properties.title);
      if (q.deleteSheet) ss.sheets = ss.sheets.filter(s => s.sid !== q.deleteSheet.sheetId);
      if (q.updateSpreadsheetProperties) ss.name = q.updateSpreadsheetProperties.properties.title;
      if (q.updateSheetProperties && q.updateSheetProperties.fields === 'title') ss.sheets.find(s => s.sid === q.updateSheetProperties.properties.sheetId).name = q.updateSheetProperties.properties.title;
      if (q.deleteDimension) { const d = q.deleteDimension.range; ss.sheets.find(s => s.sid === d.sheetId).data.splice(d.startIndex, d.endIndex - d.startIndex); }
    }); return {}; },
    Values: {
      get: (id, a1) => { const sh = sheetBy(id, parseA1(a1).name); return { values: sh.data.map(r => Array.from(r, x => x === undefined ? '' : x)) }; },
      update: (res, id, a1, o) => { assert0(o.valueInputOption === 'RAW'); const p = parseA1(a1), sh = sheetBy(id, p.name); res.values.forEach((row, i) => row.forEach((x, j) => rawSet(sh, p.r + i, p.c + j, x))); return {}; },
      append: (res, id, a1, o) => { assert0(o.valueInputOption === 'RAW'); const sh = sheetBy(id, parseA1(a1).name); res.values.forEach(row => { const r = sh.data.length + 1; row.forEach((x, j) => rawSet(sh, r, j + 1, x)); }); return {}; }
    } } };
  const assert0 = c => { if (!c) throw new Error('RAW로 저장해야 해요'); };
  ctx.Drive = {
    Files: {
      create: (res, blob) => {
        if (res.mimeType === 'application/vnd.google-apps.folder') { const f = new Folder(res.name); f.parent = (res.parents || [])[0]; return { id: f.id }; }
        if (res.mimeType === 'application/vnd.google-apps.spreadsheet') { const ss = new SS(res.name); files[ss.id].parents = (res.parents || []).slice(); files[ss.id].moves = 0; return { id: ss.id }; }
        const f = new File(nid('fi'), res.name, blob ? blob.bytes.length : 0, blob); f.parents = res.parents || []; f.mime = res.mimeType; files[f.id] = f; return { id: f.id };
      },
      get: (id, o) => { const f = files[id] || folders[id]; return { parents: f.parents || (f.parent ? [f.parent] : []), size: String(f.size || 0), thumbnailLink: 'https://lh3.googleusercontent.com/' + id + '=s220' }; },
      update: (res, id, media, o) => { if (!files[id]) throw new Error('권한 없음'); if (o && o.addParents) { files[id].parents = [o.addParents]; files[id].moves = (files[id].moves || 0) + 1; } return {}; },
      list: o => { const m = o.q.match(/^'([^']+)' in parents and name = '((?:[^'\\]|\\.)*)'/); const n = m[2].replace(/\\(.)/g, '$1'); return { files: Object.values(folders).filter(f => f.parent === m[1] && f.name === n).map(f => ({ id: f.id })) }; }
    },
    Permissions: { create: () => ({}) }
  };
}
vm.createContext(ctx);
const src = ['Code.gs', 'legacy/Setup.gs'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
vm.runInContext(src + '\nthis.__api = { doPost, doGet, ensureSheet_, setTeacherPassword_, H, st_status, st_register, st_editorUrl, st_updateInfo, st_liveVersion };', ctx);
const api = ctx.__api;
const call = (action, data) => { const r = JSON.parse(api.doPost({ postData: { contents: JSON.stringify(Object.assign({ action }, data)) } }).s); return r; };
const ok = (action, data) => { const r = call(action, data); if (!r.ok) throw new Error(action + ': ' + r.error); return r.data; };

console.log('1. 설정 전');
assert(!call('listBoards', {}).ok, '설정 전에는 요청이 막힘');

console.log('2. 처음 설정');
const master = new SS('template'); const root = new Folder('모담');
['boards', 'rosters', 'members'].forEach(n => api.ensureSheet_(master, n, api.H[n]));
api.setTeacherPassword_('1234');
Object.assign(store, { MASTER_ID: master.id, ROOT_ID: root.id });
assert(ok('ping', {}).ready, 'ping 준비됨');

console.log('3. 선생님 로그인');
assert(!call('teacherLogin', { password: 'x' }).ok, '틀린 비밀번호 거부');
const T = ok('teacherLogin', { password: '1234' }).token;
assert(T, '맞는 비밀번호로 토큰 발급');
assert(!call('listBoards', { token: 'bad' }).ok, '잘못된 토큰 거부');

console.log('4. 명단');
const ro = ok('saveRoster', { token: T, roster: { name: '3학년 2반', pwType: 'pin', showList: true, members: [{ nickname: '별빛토끼', emoji: '🐰', realName: '김하늘', password: '0123' }, { nickname: '1004', emoji: '🦊', password: '4321' }] } });
assert(ro.members.length === 2 && ro.members[0].hasPw, '명단 저장 + 비밀번호 해시');
assert(ro.members[1].nickname === '1004', '숫자 닉네임도 글자로 유지');
assert(!call('saveRoster', { token: T, roster: { name: 'x', members: [{ nickname: 'a' }, { nickname: 'a' }] } }).ok, '중복 닉네임 거부');

console.log('5. 보드');
const b = ok('createBoard', { token: T, board: { title: '우리 동네', layout: 'columns', columns: ['안전', '환경'], theme: 'spring', entry: 'roster', rosterId: ro.id, hideAnswers: true, allowAnon: true, filterOn: true, extraWords: '바보' } });
assert(b.id && b.columns.length === 2 && b.hideAnswers === true, '보드 생성');
const info = ok('boardInfo', { boardId: b.id });
assert(info.roster.members.length === 2 && !('realName' in info.roster.members[0]), '입장 정보에 실명 없음');
const fb = ok('createBoard', { token: T, board: { title: '한 줄 소감', layout: 'wall', entry: 'free' } });

console.log('6. 학생 입장');
assert(!call('join', { boardId: b.id, memberId: ro.members[0].id, password: '9999' }).ok, '틀린 PIN 거부');
for (let i = 0; i < 4; i++) call('join', { boardId: b.id, memberId: ro.members[1].id, password: '0000' });
assert(/5분/.test(call('join', { boardId: b.id, memberId: ro.members[1].id, password: '0000' }).error + call('join', { boardId: b.id, memberId: ro.members[1].id, password: '4321' }).error), '5번 틀리면 잠금');
const S1 = ok('join', { boardId: b.id, memberId: ro.members[0].id, password: '0123' });
assert(S1.me.name === '별빛토끼', '닉네임으로 입장');
const F1 = ok('join', { boardId: fb.id, name: '하늘', deviceId: 'dev-1' });
assert(F1.me.authorId === 'f:dev-1', '자유 입장');

console.log('7. 글쓰기·답 가리기');
const tp = ok('createPost', { token: T, boardId: b.id, col: 1, text: '선생님 예시 글' });
let lp = ok('listPosts', { token: S1.token, boardId: b.id });
assert(lp.posts.length === 0 && lp.hiddenCount === 1, '내 글 전에는 친구 글이 가려짐');
const p1 = ok('createPost', { token: S1.token, boardId: b.id, col: 0, text: '=IMPORTXML("x") 신호등', anon: true, attachments: [{ name: 'a.png', mime: 'image/png', data: Buffer.from('png').toString('base64') }] });
assert(p1.attachments[0].kind === 'image', '사진 첨부 저장');
lp = ok('listPosts', { token: S1.token, boardId: b.id });
assert(lp.posts.length === 2, '내 글을 올리면 친구 글이 보임');
const stored = sheetsById[ok('listBoards', { token: T }).length && Object.keys(sheetsById).find(k => sheetsById[k].name === '우리 동네 게시물')].getSheetByName('posts').data[2][6];
assert(stored.startsWith('=IMPORTXML'), '수식 모양 글이 실행되지 않고 글자로 저장');
const p2 = ok('createPost', { token: S1.token, boardId: b.id, col: 0, text: '이 바 보 같은' });
assert(p2.status === 'pending', '교사 추가 금칙어(띄어쓰기 섞여도)는 검토 대기');
const p3 = ok('createPost', { token: S1.token, boardId: b.id, col: 0, text: '씨1발' });
assert(p3.status === 'pending', '기본 욕설은 검토 대기');

console.log('8. 익명·선생님 화면');
const tl = ok('listPosts', { token: T, boardId: b.id });
const anonT = tl.posts.find(p => p.id === p1.id);
assert(anonT.authorName === '별빛토끼' && anonT.anon, '선생님은 익명 글 작성자를 봄');
delete cache['f:m:' + ro.members[1].id];
const S2t = ok('join', { boardId: b.id, nickname: '1004', password: '4321' }).token;
ok('createPost', { token: S2t, boardId: b.id, col: 1, text: '분리수거함' });
const l2 = ok('listPosts', { token: S2t, boardId: b.id });
const anonS = l2.posts.find(p => p.id === p1.id);
assert(anonS.authorName === '익명' && !anonS.authorId, '다른 학생에게는 익명');
assert(!l2.posts.some(p => p.status === 'pending'), '검토 대기 글은 다른 학생에게 안 보임');

console.log('9. 하트·삭제·승인');
assert(ok('heart', { token: S2t, boardId: b.id, postId: p1.id }).count === 1, '하트 누르기');
assert(ok('heart', { token: S2t, boardId: b.id, postId: p1.id }).count === 0, '하트 취소');
assert(!call('deletePost', { token: S2t, boardId: b.id, postId: p1.id }).ok, '남의 글은 못 지움');
ok('approvePost', { token: T, boardId: b.id, postId: p2.id });
assert(ok('listPosts', { token: S2t, boardId: b.id }).posts.some(p => p.id === p2.id), '승인하면 모두에게 보임');
ok('deletePost', { token: S1.token, boardId: b.id, postId: p3.id });
assert(!ok('listPosts', { token: T, boardId: b.id }).posts.some(p => p.id === p3.id), '내 글 삭제');
assert(!call('createPost', { token: S1.token, boardId: fb.id, text: 'x' }).ok, '다른 보드에는 못 씀');

console.log('10. 공개·모아보기·AI');
ok('updateBoard', { token: T, boardId: b.id, patch: { revealed: true, theme: 'neon' } });
assert(ok('boardInfo', { boardId: b.id }).theme === 'neon', '테마 변경');
const pf = ok('portfolio', { token: T, rosterId: ro.id, memberIds: ro.members.map(m => m.id) });
assert(pf[0].items.length === 2 && pf[1].items.length === 1, '학생별 모아보기');
ok('aiSaveSettings', { token: T, provider: 'gemini', key: 'k' });
if (!ADV) {
  assert(ok('aiRun', { token: T, prompt: 'hi' }).text.includes('[#1]'), 'AI 호출');
  assert(ok('getFile', { token: S1.token, boardId: b.id, fileId: p1.attachments[0].id }).data === Buffer.from('png').toString('base64'), '이미지 대체 전달');
} else {
  const ai = ok('aiGetSettings', { token: T });
  assert(ai.direct && ai.key === 'k', 'drive.file: AI는 선생님 브라우저에서 바로 호출');
  assert(/=s1600$/.test(ok('getFile', { token: S1.token, boardId: b.id, fileId: p1.attachments[0].id }).url), 'drive.file: 이미지 미리보기 주소 전달');
  const doc = ok('saveDoc', { token: T, title: '분석', text: '# 제목\n본문' });
  assert(/docs\.google\.com\/document/.test(doc.url), 'drive.file: 분석 결과를 구글 문서로 저장');
}
assert(!call('listRosters', { token: S1.token }).ok, '학생은 선생님 기능 못 씀');
assert(api.doGet({ parameter: { b: b.id } }).s.includes('?s=DEPLOYXYZ&b=' + b.id), '웹앱 주소는 공통 화면으로 이동');
ok('archiveBoard', { token: T, boardId: fb.id });
assert(ok('listBoards', { token: T }).length === 1, '보드 보관');

if (ADV) {
  console.log('11. 사본 설치(drive.file): 주소를 처음 열면 드라이브에 폴더·시트가 생김');
  Object.keys(store).forEach(k => delete store[k]);
  const before = new Set(Object.keys(files));
  LIVE_URL = 'https://script.google.com/macros/s/AUTODEP/exec';
  const first = api.doGet({ parameter: {} }).s;
  const m = sheetsById[store.MASTER_ID];
  assert(m && m.name.indexOf('모담 데이터') === 0 && m.getSheetByName('boards') && !m.getSheetByName('Sheet1'), '데이터 시트가 새로 만들어짐');
  assert(files[store.MASTER_ID].parents[0] === store.ROOT_ID && folders[store.ROOT_ID].name === '모담' && !files[store.MASTER_ID].moves, '데이터 시트가 처음부터 "모담" 폴더 안에 생김');
  const inRoot = Object.values(files).filter(f => !before.has(f.id) && !f.parents.length);
  assert(inRoot.length === 0, '내 드라이브 첫 화면에 생기는 파일이 없음');
  assert(first.indexOf('#k=' + store.TEACHER_KEY + '&new=1') >= 0 && store.DEPLOY_ID === 'AUTODEP', '선생님 화면으로 열쇠와 함께 이동');
  const K = ok('teacherLogin', { key: store.TEACHER_KEY }).token;
  const sb = ok('listBoards', { token: K });
  assert(sb.length === 1 && sb[0].title === '샘플 보드' && ok('listPosts', { token: K, boardId: sb[0].id }).posts.length === 6, '처음 설치하면 "샘플 보드"가 글 6개와 함께 생김');
  assert(first.indexOf('여기를 누르면 모담으로 이동합니다') > 0, '이동 버튼 문구');
  const nb = ok('createBoard', { token: K, board: { title: '첫 보드', layout: 'wall', entry: 'free' } });
  const nbRow = sheetsById[Object.keys(sheetsById).find(k => sheetsById[k].name === '첫 보드 게시물')];
  assert(folders[files[nbRow.id].parents[0]].name.indexOf('보드 - 첫 보드') === 0 && !files[nbRow.id].moves, '보드 시트도 처음부터 보드 폴더 안에 생김');
  const pg = ok('ping', {});
  assert(nb.id && pg.mode === 'file' && pg.scriptId === 'SCRIPT1', '보드 만들기 + 업데이트 도우미용 정보');
  const addr = files[store.ADDR_DOC_ID];
  assert(addr && addr.parents[0] === store.ROOT_ID && addr.blob.bytes.indexOf('#k=' + store.TEACHER_KEY) > 0, '"모담" 폴더에 선생님 주소 문서가 생김');
  assert(store.TEACHER_KEY.length === 16, '선생님 열쇠는 짧게(16자)');
  ok('resetTeacherKey', { token: K });
  assert(files[store.ADDR_DOC_ID] === addr, '새 주소를 만들면 같은 문서를 고침');
  console.log('12. 스크립트 사본: 예전 설정값이 따라오면 새로 시작');
  const oldMaster = store.MASTER_ID;
  ctx.ScriptApp.getScriptId = () => 'COPY2';
  LIVE_URL = 'https://script.google.com/macros/s/COPYDEP/exec';
  const c2 = api.doGet({ parameter: {} }).s;
  assert(store.MASTER_ID !== oldMaster && store.SCRIPT_ID === 'COPY2' && store.DEPLOY_ID === 'COPYDEP' && c2.indexOf('&new=1') > 0, '사본은 자기 폴더·시트·열쇠로 새로 시작');
  console.log('\n지금 방식(drive.file) 검사 통과 ✅');
  process.exit(0);
}
console.log('11. 간편 설치 (배포 후 주소 클릭 한 번)');
Object.keys(store).forEach(k => delete store[k]);
ACTIVE = new SS('사본');
assert(!api.st_status().ready && !api.st_status().deployed, '설치 전 상태');
assert(!call('listBoards', {}).ok, '설치 전에는 요청이 막힘');
assert(api.st_editorUrl() === 'https://script.google.com/d/SCRIPT1/edit', '편집기 열기 주소');
LIVE_URL = 'https://script.google.com/macros/s/DEVHEAD/dev';
assert(api.doGet({ parameter: {} }).s.indexOf('테스트 주소') >= 0 && !store.DEPLOY_ID, '테스트 주소로 열면 안내만');
LIVE_URL = 'https://script.google.com/macros/s/NEWDEP/exec';
const first = api.doGet({ parameter: {} }).s;
assert(store.MASTER_ID && store.ROOT_ID && store.DEPLOY_ID === 'NEWDEP' && store.TEACHER_KEY, '주소를 처음 열면 폴더·시트·주소·열쇠가 자동으로 생김');
assert(first.indexOf('#k=' + store.TEACHER_KEY + '&new=1') >= 0, '선생님 화면으로 열쇠와 함께 이동');
assert(ACTIVE.getSheetByName('boards') && ACTIVE.name.indexOf('모담') === 0, '사본 시트가 데이터 창고가 됨');
assert(api.doGet({ parameter: {} }).s.indexOf('#k=') < 0, '두 번째 방문부터는 열쇠를 주소에 싣지 않음');
LIVE_URL = 'https://script.google.com/macros/s/OTHER/exec';
api.doGet({ parameter: {} });
assert(store.DEPLOY_ID === 'NEWDEP', '이미 기억한 주소는 바뀌지 않음');
const KT = ok('teacherLogin', { key: store.TEACHER_KEY });
assert(KT.token && KT.hasPassword === false, '열쇠로 비밀번호 없이 로그인');
assert(!call('teacherLogin', { key: 'wrong' }).ok, '틀린 열쇠 거부');
assert(/비밀번호를 정하지 않았/.test(call('teacherLogin', { password: 'abcd' }).error), '비밀번호 없을 때 안내');
ok('changeTeacherPassword', { token: KT.token, newPassword: 'abcd' });
assert(ok('teacherLogin', { password: 'abcd' }).token, '나중에 비밀번호를 정하면 비밀번호로도 로그인');
const oldKey = store.TEACHER_KEY;
const nk = ok('resetTeacherKey', { token: KT.token }).key;
assert(nk !== oldKey && !call('teacherLogin', { key: oldKey }).ok, '열쇠를 새로 만들면 예전 주소는 막힘');
assert(api.st_status().url.endsWith('#k=' + nk), '메뉴 [내 모담 열기]가 새 주소를 보여 줌');
delete store.DEPLOY_ID;
assert(api.st_register('https://script.google.com/macros/s/MANUAL1/exec').url.indexOf('?s=MANUAL1#k=') >= 0, '예비: 주소 직접 등록');
console.log('12. 업데이트 도우미');
const ui = api.st_updateInfo();
assert(ui.needCode && !ui.needSetup && ui.remoteApp === '9.9.9' && ui.code.indexOf('// code') > 0, '바뀐 파일만 골라 복사 버튼으로 보여 줌');
assert(api.st_liveVersion() === '1.3.0', '배포된 주소의 실제 버전 확인');
console.log('13. 설정값이 따라온 사본');
const tplMaster = store.MASTER_ID, tplKey = store.TEACHER_KEY;
ACTIVE = new SS('사본 2');
LIVE_URL = 'https://script.google.com/macros/s/COPY2/exec';
const c2 = api.doGet({ parameter: {} }).s;
assert(store.MASTER_ID === ACTIVE.getId() && store.MASTER_ID !== tplMaster, '사본은 자기 시트를 새 데이터 창고로 씀');
assert(store.DEPLOY_ID === 'COPY2' && store.TEACHER_KEY !== tplKey && c2.indexOf('&new=1') >= 0, '사본은 새 주소·새 열쇠로 시작');
console.log('\n모든 검사 통과 ✅');
