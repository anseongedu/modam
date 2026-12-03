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
class Sheet { constructor(name) { this.name = name; this.data = []; }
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
    newBlob: (bytes, mime, name) => ({ bytes, mime, name, getBytes: () => bytes, getContentType: () => mime }),
    formatDate: () => '2026-12-03'
  },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => store[k] ?? null, setProperty: (k, v) => { store[k] = String(v); }, setProperties: o => Object.assign(store, o), deleteProperty: k => delete store[k] }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => delete cache[k] }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp: { openById: id => sheetsById[id], create: n => new SS(n), getActiveSpreadsheet: () => ACTIVE },
  DriveApp: { getFolderById: id => { if (!folders[id]) throw new Error('없음'); return folders[id]; }, getFileById: id => files[id], createFolder: n => new Folder(n), Access: {}, Permission: {} },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  HtmlService: { createHtmlOutput: s => ({ s, setTitle() { return this; }, setXFrameOptionsMode() { return this; } }), XFrameOptionsMode: {} },
  ScriptApp: { getService: () => ({ getUrl: () => LIVE_URL }), getScriptId: () => 'SCRIPT1', getOAuthToken: () => 'tok' },
  UrlFetchApp: { fetch: (url, o) => {
    if (url.indexOf('raw.githubusercontent.com') >= 0) {
      const body = url.indexOf('Code.gs') >= 0 ? "const APP_VERSION = '9.9.9';\n// code" : "const SETUP_VERSION = '1.3.0';\n// setup";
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
vm.createContext(ctx);
const src = ['Code.gs', 'Setup.gs'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
vm.runInContext(src + '\nthis.__api = { doPost, doGet, ensureSheet_, setTeacherPassword_, H, st_setup, st_status, st_register, st_editorUrl, st_updateInfo, st_liveVersion };', ctx);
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
assert(ok('aiRun', { token: T, prompt: 'hi' }).text.includes('[#1]'), 'AI 호출');
assert(ok('getFile', { token: S1.token, boardId: b.id, fileId: p1.attachments[0].id }).data === Buffer.from('png').toString('base64'), '이미지 대체 전달');
assert(!call('listRosters', { token: S1.token }).ok, '학생은 선생님 기능 못 씀');
assert(api.doGet({ parameter: { b: b.id } }).s.includes('?s=DEPLOYXYZ&b=' + b.id), '웹앱 주소는 공통 화면으로 이동');
ok('archiveBoard', { token: T, boardId: fb.id });
assert(ok('listBoards', { token: T }).length === 1, '보드 보관');

console.log('11. 원클릭 설치');
Object.keys(store).forEach(k => delete store[k]);
ACTIVE = new SS('사본');
assert(!api.st_status().ready && !api.st_status().hasPw, '설치 전 상태');
let threw = false; try { api.st_setup('12'); } catch (e) { threw = true; }
assert(threw, '짧은 비밀번호 거부');
const st1 = api.st_setup('abcd');
assert(st1.ready && st1.hasPw && !st1.deployed, '비밀번호·폴더·시트 준비');
assert(ACTIVE.getSheetByName('boards') && ACTIVE.name.indexOf('모담') === 0, '데이터 시트와 이름');
assert(api.st_editorUrl() === 'https://script.google.com/d/SCRIPT1/edit', '편집기 열기 주소');
LIVE_URL = 'https://script.google.com/macros/s/DEVHEAD/dev';
assert(api.doGet({ parameter: {} }).s.indexOf('테스트 주소') >= 0 && !store.DEPLOY_ID, '테스트 주소로 열면 안내만');
LIVE_URL = 'https://script.google.com/macros/s/NEWDEP/exec';
assert(api.doGet({ parameter: {} }).s.indexOf('?s=NEWDEP') >= 0 && store.DEPLOY_ID === 'NEWDEP', '웹 앱 주소를 처음 열면 자동으로 기억');
assert(api.st_status().deployed && api.st_status().url.endsWith('?s=NEWDEP'), '설치 창이 완료를 알아챔');
LIVE_URL = 'https://script.google.com/macros/s/OTHER/exec';
api.doGet({ parameter: {} });
assert(store.DEPLOY_ID === 'NEWDEP', '이미 기억한 주소는 바뀌지 않음');
delete store.DEPLOY_ID;
assert(api.st_register('https://script.google.com/macros/s/MANUAL1/exec').url.endsWith('?s=MANUAL1'), '직접 배포 주소 등록');
console.log('12. 업데이트 도우미');
const ui = api.st_updateInfo();
assert(ui.needCode && !ui.needSetup && ui.remoteApp === '9.9.9' && ui.code.indexOf('// code') > 0, '바뀐 파일만 골라 복사 버튼으로 보여 줌');
assert(api.st_liveVersion() === '1.3.0', '배포된 주소의 실제 버전 확인');
console.log('\n모든 검사 통과 ✅');
