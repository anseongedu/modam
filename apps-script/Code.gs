// ══════════════════════════════════════════════════════
//   👋 모담 설치, 거의 다 됐어요! 아래 순서대로 눌러 주세요.
//
//   1. ↗ 오른쪽 위 파란 [배포] → [새 배포]
//   2. 📦 새 배포 창 아래 파란 [배포] (웹 앱·모든 사용자는 이미 맞춰져 있어요)
//   3. ✅ [액세스 승인] → 내 계정 → [Continue(계속)]
//   4. 🔗 "웹 앱" 주소(…/exec)를 누르고 20초쯤 기다리면
//      [여기를 누르면 모담으로 이동합니다] → 끝!
//
//   이 아래 코드는 고치지 않아도 돼요.
//   모담은 선생님 드라이브에서 "모담이 만든 파일"만 다뤄요.
// ══════════════════════════════════════════════════════

/**
 * 모담 (함께 나누는 시간에 안성맞춤) — 데이터 처리(백엔드)
 *
 * 이 스크립트는 선생님 본인의 구글 계정에서 실행됩니다.
 * 모든 글·사진·명단은 선생님 구글 드라이브의 "모담" 폴더에만 저장됩니다.
 * 화면(프런트엔드)은 GitHub Pages에 있고, 이 스크립트와 주고받기만 합니다.
 */

const APP_VERSION = '1.6.3';
const APP_NAME = '모담';

// ▼ 배포하는 개발자가 한 번만 바꾸는 값 (선생님은 건드리지 않아요)
//   GitHub Pages 주소. 끝에 / 를 꼭 붙여요. 예: 'https://내아이디.github.io/modam/'
const FRONTEND_URL = 'https://anseongedu.github.io/modam/';
//   최신 코드가 있는 곳. 선생님이 [업데이트하기]를 누르면 여기서 새 코드를 가져와 복사 버튼으로 보여 줘요.
const UPDATE_SOURCE = 'https://raw.githubusercontent.com/anseongedu/modam/main/apps-script/';

const MAX_UPLOAD_MB = 10;          // 첨부 파일 1개 최대 크기
const MAX_ATTACH = 4;              // 글 하나에 붙일 수 있는 파일 수
const MAX_TEXT = 1000;             // 글자 수 제한
const SESSION_SEC = 21600;         // 로그인 유지 시간(6시간, CacheService 최대값)
const LOCK_FAILS = 5;              // 비밀번호 틀림 허용 횟수
const LOCK_SEC = 300;              // 잠금 시간(5분)

const H = {
  boards:  ['id','title','desc','layout','columns','theme','entry','rosterId','hideAnswers','revealed','allowAnon','filterOn','extraWords','folderId','sheetId','filesFolderId','createdAt','archived'],
  rosters: ['id','name','showList','pwType','createdAt'],
  members: ['rosterId','id','nickname','emoji','realName','pwHash','salt','order'],
  posts:   ['id','col','authorId','authorName','authorEmoji','anon','text','attachments','color','status','createdAt','hearts']
};

// ───────────────────────── 진입점 ─────────────────────────

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.api === 'ping') return json_({ ok: true, version: APP_VERSION, ready: isReady_(), mode: ADV_() ? 'file' : 'legacy' });
  const page = (msg) => HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font-family:sans-serif;padding:40px;line-height:1.7;max-width:520px;margin:auto">' + msg + '</div>').setTitle(APP_NAME);
  const live = (ScriptApp.getService().getUrl() || '').match(/\/s\/([^/]+)\/(exec|dev)/);
  if (live && live[2] === 'dev') return page('<h2>테스트 주소예요</h2><p>지금 연 주소는 선생님만 볼 수 있는 <b>테스트 주소</b>라서 학생은 들어올 수 없어요.</p><p>편집기에서 <b>[배포 → 새 배포]</b>로 만든 뒤, 마지막 창의 <b>웹 앱 주소</b>를 눌러 주세요.</p>');
  let welcome = '';
  if (live && live[2] === 'exec') {
    // 배포 직후 선생님이 웹 앱 주소를 처음 누르면: 폴더·데이터 시트를 자동으로 만들고, 주소를 기억하고, 선생님 열쇠를 발급해요.
    withLock_(() => {
      const pr = props_();
      guardCopy_();
      if (!isReady_()) { autoSetup_(); welcome = pr.getProperty('TEACHER_KEY'); }
      if (!pr.getProperty('DEPLOY_ID')) { pr.setProperty('DEPLOY_ID', live[1]); welcome = welcome || pr.getProperty('TEACHER_KEY'); }
    });
    if (welcome) {
      try { writeAddressDoc_(); } catch (err) { /* 주소 문서는 없어도 괜찮아요 */ }
      try { if (!boards_().length) createSampleBoard_(); } catch (err) { /* 샘플 보드는 없어도 괜찮아요 */ }
      try { if (typeof writeStartSheet_ === 'function') writeStartSheet_(); } catch (err) { /* 예전 방식 시작하기 시트 */ }
    }
  }
  const id = deploymentId_();
  let url = FRONTEND_URL + '?s=' + encodeURIComponent(id);
  if (p.b) url += '&b=' + encodeURIComponent(p.b);
  if (welcome) url += '#k=' + encodeURIComponent(welcome) + '&new=1';
  const html = '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<div style="font-family:sans-serif;padding:48px 20px;text-align:center;color:#1E2350">'
    + '<p style="font-size:44px;margin:0">' + (welcome ? '🎉' : '👋') + '</p>'
    + '<h2 style="margin:12px 0 8px">' + (welcome ? '준비가 끝났어요!' : APP_NAME) + '</h2>'
    + '<p style="color:#5B6190;margin:0 0 22px">' + (welcome ? '드라이브에 "' + APP_NAME + '" 폴더와 샘플 보드를 만들었어요.' : '') + '</p>'
    + '<a target="_top" href="' + url + '" style="display:inline-block;background:#3A47B8;color:#fff;text-decoration:none;font-weight:700;font-size:18px;padding:16px 28px;border-radius:14px">여기를 누르면 ' + APP_NAME + '으로 이동합니다</a></div>'
    + '<script>window.top.location.href=' + JSON.stringify(url) + ';</script>';
  return HtmlService.createHtmlOutput(html).setTitle(APP_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('알 수 없는 요청이에요: ' + req.action);
    if (!isReady_() && req.action !== 'ping') throw new Error('아직 처음 설정이 끝나지 않았어요. 배포한 뒤 웹 앱 주소를 한 번 눌러 주세요.');
    return json_({ ok: true, data: fn(req) });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

const ACTIONS = {
  ping: () => ({ version: APP_VERSION, ready: isReady_(), mode: ADV_() ? 'file' : 'legacy', scriptId: ScriptApp.getScriptId() }),
  teacherLogin, resetTeacherKey, boardInfo, join, listPosts, createPost, heart, deletePost,
  approvePost: r => (needTeacher_(r), setPostStatus_(r.boardId, r.postId, 'visible')),
  getFile,
  listBoards: r => (needTeacher_(r), boards_().filter(b => !b.archived).map(publicBoard_)),
  createBoard, updateBoard,
  archiveBoard: r => (needTeacher_(r), updateRow_(sheet_('boards'), H.boards, r.boardId, { archived: true }), true),
  listRosters: r => (needTeacher_(r), rostersFull_()),
  saveRoster, deleteRoster,
  portfolio,
  boardPostsForAnalysis,
  aiGetSettings, aiSaveSettings, aiRun, saveDoc,
  changeTeacherPassword
};

// ───────────────────────── 로그인 ─────────────────────────

function teacherLogin(r) {
  failGuard_('teacher');
  const pr = props_();
  const okKey = r.key && pr.getProperty('TEACHER_KEY') && String(r.key) === pr.getProperty('TEACHER_KEY');
  const okPw = r.password && pr.getProperty('TEACHER_HASH') && hash_(String(r.password), pr.getProperty('TEACHER_SALT')) === pr.getProperty('TEACHER_HASH');
  if (!okKey && !okPw) {
    failCount_('teacher');
    throw new Error(r.key ? '선생님 전용 주소가 바뀌었어요. 드라이브 "' + APP_NAME + '" 폴더의 "내 ' + APP_NAME + ' 주소" 문서에서 새 주소를 확인해 주세요.'
      : (pr.getProperty('TEACHER_HASH') ? '선생님 비밀번호가 맞지 않아요.' : '아직 비밀번호를 정하지 않았어요. 즐겨찾기한 선생님 전용 주소로 들어와 주세요.'));
  }
  failReset_('teacher');
  return { token: newSession_({ role: 'teacher' }), version: APP_VERSION, hasPassword: !!pr.getProperty('TEACHER_HASH') };
}

function changeTeacherPassword(r) {
  needTeacher_(r);
  const pr = props_();
  if (pr.getProperty('TEACHER_HASH') && hash_(String(r.oldPassword || ''), pr.getProperty('TEACHER_SALT')) !== pr.getProperty('TEACHER_HASH')) throw new Error('지금 비밀번호가 맞지 않아요.');
  setTeacherPassword_(String(r.newPassword || ''));
  return true;
}

// 선생님 전용 주소의 열쇠를 새로 만들어요 (예전 주소는 더 이상 안 열려요)
function resetTeacherKey(r) {
  needTeacher_(r);
  const key = newTeacherKey_();
  try { writeAddressDoc_(); } catch (e) { /* 주소 문서는 없어도 괜찮아요 */ }
  return { key: key };
}

function newTeacherKey_() {
  const key = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  props_().setProperty('TEACHER_KEY', key);
  return key;
}

/** 처음 설치: 드라이브 폴더, 데이터 시트, 선생님 열쇠 만들기 */
// 템플릿을 복사할 때 예전 설정값이 따라오면 새 사본으로 깨끗이 시작해요.
function guardCopy_() {
  const pr = props_(), mid = pr.getProperty('MASTER_ID');
  if (!mid) return;
  const sid = pr.getProperty('SCRIPT_ID');
  if (sid && sid !== ScriptApp.getScriptId()) { pr.deleteAllProperties(); return; }
  let ss = null;
  try { ss = SSX().getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (ss && ss.getId() !== mid) pr.deleteAllProperties();
}

function autoSetup_() {
  const pr = props_();
  // 모든 파일은 드라이브 "모담" 폴더 안에만 만들어요 (내 드라이브 첫 화면을 어지럽히지 않게)
  let root = null;
  try { root = pr.getProperty('ROOT_ID') ? DRX().getFolderById(pr.getProperty('ROOT_ID')) : null; } catch (e) { root = null; }
  if (!root) root = DRX().createFolder(APP_NAME);
  let ss = null;
  try { ss = SSX().getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss) ss = SSX().create(APP_NAME + ' 데이터 (지우지 마세요)', root);
  ensureSheet_(ss, 'boards', H.boards);
  ensureSheet_(ss, 'rosters', H.rosters);
  ensureSheet_(ss, 'members', H.members);
  ['시트1', 'Sheet1'].forEach(n => { const s = ss.getSheetByName(n); if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
  DRX().getFileById(ss.getId()).moveTo(root);
  // 설치한 프로그램 파일도 "모담" 폴더로 옮겨 봐요 (구글이 허락하지 않으면 그대로 둬요)
  if (ADV_()) { try { const sid = ScriptApp.getScriptId(); const ps = (Drive.Files.get(sid, { fields: 'parents' }).parents || []).join(','); Drive.Files.update({}, sid, null, { addParents: root.getId(), removeParents: ps }); } catch (e) { /* 권한 밖이면 괜찮아요 */ } }
  ss.rename(APP_NAME + ' 데이터 (지우지 마세요)');
  pr.setProperties({ MASTER_ID: ss.getId(), ROOT_ID: root.getId(), SCRIPT_ID: ScriptApp.getScriptId() });
  if (!pr.getProperty('TEACHER_KEY')) newTeacherKey_();
}

function boardInfo(r) {
  const b = board_(r.boardId);
  const info = publicBoard_(b);
  if (b.entry === 'roster') {
    const ro = rosters_().find(x => x.id === b.rosterId);
    info.roster = ro ? {
      name: ro.name, pwType: ro.pwType, showList: ro.showList,
      members: ro.showList ? members_(ro.id).map(m => ({ id: m.id, nickname: m.nickname, emoji: m.emoji })) : []
    } : null;
  }
  return info;
}

function join(r) {
  const b = board_(r.boardId);
  if (b.entry === 'free') {
    const name = String(r.name || '').trim().slice(0, 12);
    if (!name) throw new Error('이름을 적어 주세요.');
    const did = String(r.deviceId || Utilities.getUuid()).replace(/[^\w-]/g, '').slice(0, 40);
    const me = { authorId: 'f:' + did, name: name, emoji: pickEmoji_(did) };
    return { token: newSession_(Object.assign({ role: 'student', boardId: b.id }, me)), me: me };
  }
  const ro = rosters_().find(x => x.id === b.rosterId);
  if (!ro) throw new Error('이 보드에 연결된 명단을 찾을 수 없어요. 선생님께 알려 주세요.');
  const list = members_(ro.id);
  let m = r.memberId ? list.find(x => x.id === r.memberId) : null;
  if (!m && r.nickname) m = list.find(x => x.nickname === String(r.nickname).trim());
  if (!m) throw new Error('명단에 없는 닉네임이에요.');
  const key = 'm:' + m.id;
  failGuard_(key);
  if (ro.pwType !== 'none') {
    if (!m.pwHash) throw new Error('아직 비밀번호가 정해지지 않았어요. 선생님께 알려 주세요.');
    if (hash_(String(r.password || ''), m.salt) !== m.pwHash) {
      failCount_(key);
      throw new Error('비밀번호가 맞지 않아요.');
    }
  }
  failReset_(key);
  const me = { authorId: 'm:' + m.id, name: m.nickname, emoji: m.emoji || '🙂' };
  return { token: newSession_(Object.assign({ role: 'student', boardId: b.id }, me)), me: me };
}

// ───────────────────────── 게시물 ─────────────────────────

function listPosts(r) {
  const s = session_(r.token);
  const b = board_(r.boardId);
  const isT = s.role === 'teacher';
  if (!isT && s.boardId !== b.id) throw new Error('이 보드에 다시 들어와 주세요.');
  const all = readTable_(postSheet_(b), H.posts).filter(p => p.status !== 'deleted');
  let posts = all, hiddenCount = 0;
  if (!isT) {
    const mine = all.filter(p => p.authorId === s.authorId);
    const lockOn = b.hideAnswers && !b.revealed && mine.length === 0;
    posts = all.filter(p => p.authorId === s.authorId || (!lockOn && p.status === 'visible'));
    if (lockOn) hiddenCount = all.filter(p => p.status === 'visible' && p.authorId !== s.authorId).length;
  }
  const out = posts.map(p => postOut_(p, s, isT));
  return { board: publicBoard_(b), posts: out, hiddenCount: hiddenCount, me: isT ? { teacher: true } : { authorId: s.authorId, name: s.name, emoji: s.emoji } };
}

function createPost(r) {
  const s = session_(r.token);
  const b = board_(r.boardId);
  const isT = s.role === 'teacher';
  if (!isT && s.boardId !== b.id) throw new Error('이 보드에 다시 들어와 주세요.');
  const text = String(r.text || '').trim().slice(0, MAX_TEXT);
  const files = (r.attachments || []).slice(0, MAX_ATTACH);
  if (!text && !files.length) throw new Error('글이나 사진을 넣어 주세요.');
  const cols = b.columns || [];
  const col = b.layout === 'columns' ? Math.max(0, Math.min(cols.length - 1, Number(r.col) || 0)) : 0;
  const folder = DRX().getFolderById(b.filesFolderId);
  const atts = files.map(f => saveUpload_(folder, f));
  const filtered = b.filterOn && hasBadWord_(text, b.extraWords);
  const post = {
    id: uid_(), col: col,
    authorId: isT ? 'teacher' : s.authorId,
    authorName: isT ? '선생님' : s.name,
    authorEmoji: isT ? '🧑‍🏫' : s.emoji,
    anon: !isT && !!r.anon && b.allowAnon,
    text: text, attachments: JSON.stringify(atts),
    color: Number(r.color) || 0,
    status: filtered ? 'pending' : 'visible',
    createdAt: new Date().toISOString(), hearts: '[]'
  };
  withLock_(() => appendRow_(postSheet_(b), H.posts, post));
  return postOut_(post, s, isT);
}

function heart(r) {
  const s = session_(r.token);
  const b = board_(r.boardId);
  const me = s.role === 'teacher' ? 'teacher' : s.authorId;
  return withLock_(() => {
    const sh = postSheet_(b);
    const p = readTable_(sh, H.posts).find(x => x.id === r.postId);
    if (!p) throw new Error('글을 찾을 수 없어요.');
    let hs = parseJson_(p.hearts, []);
    hs = hs.indexOf(me) >= 0 ? hs.filter(x => x !== me) : hs.concat([me]);
    updateRow_(sh, H.posts, p.id, { hearts: JSON.stringify(hs) });
    return { count: hs.length, mine: hs.indexOf(me) >= 0 };
  });
}

function deletePost(r) {
  const s = session_(r.token);
  const b = board_(r.boardId);
  const p = readTable_(postSheet_(b), H.posts).find(x => x.id === r.postId);
  if (!p) throw new Error('글을 찾을 수 없어요.');
  if (s.role !== 'teacher' && p.authorId !== s.authorId) throw new Error('내가 쓴 글만 지울 수 있어요.');
  return setPostStatus_(b.id, p.id, 'deleted');
}

function setPostStatus_(boardId, postId, status) {
  const b = board_(boardId);
  withLock_(() => updateRow_(postSheet_(b), H.posts, postId, { status: status }));
  return true;
}

function postOut_(p, s, isT) {
  const hs = parseJson_(p.hearts, []);
  const me = isT ? 'teacher' : s.authorId;
  const hideName = p.anon && !isT && p.authorId !== s.authorId;
  return {
    id: p.id, col: Number(p.col) || 0, text: p.text,
    authorName: hideName ? '익명' : p.authorName,
    authorEmoji: hideName ? '🙈' : p.authorEmoji,
    authorId: isT ? p.authorId : '',
    anon: !!p.anon, mine: p.authorId === me,
    attachments: parseJson_(p.attachments, []),
    color: Number(p.color) || 0, status: p.status, createdAt: p.createdAt,
    hearts: hs.length, hearted: hs.indexOf(me) >= 0
  };
}

function saveUpload_(folder, f) {
  const bytes = Utilities.base64Decode(String(f.data || ''));
  if (bytes.length > MAX_UPLOAD_MB * 1024 * 1024) throw new Error('파일은 ' + MAX_UPLOAD_MB + 'MB까지 올릴 수 있어요.');
  const mime = String(f.mime || 'application/octet-stream');
  const name = String(f.name || 'file').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
  const file = folder.createFile(Utilities.newBlob(bytes, mime, name));
  try { file.setSharing(DRX().Access.ANYONE_WITH_LINK, DRX().Permission.VIEW); } catch (e) { /* 학교 계정 정책으로 막히면 getFile로 대신 보여줌 */ }
  const kind = mime.indexOf('image/') === 0 ? 'image' : mime.indexOf('video/') === 0 ? 'video' : mime === 'application/pdf' ? 'pdf' : 'file';
  return { id: file.getId(), name: name, mime: mime, size: bytes.length, kind: kind };
}

// 링크 공유가 막힌 계정을 위한 대체 경로: 이미지를 직접 내려줌
function getFile(r) {
  const s = session_(r.token);
  const b = board_(r.boardId);
  if (s.role !== 'teacher' && s.boardId !== b.id) throw new Error('권한이 없어요.');
  const file = DRX().getFileById(r.fileId);
  const parents = file.getParents();
  let ok = false;
  while (parents.hasNext()) if (parents.next().getId() === b.filesFolderId) ok = true;
  if (!ok) throw new Error('이 보드의 파일이 아니에요.');
  if (ADV_()) { const t = file.getThumbnail(); if (!t) throw new Error('미리보기를 만들 수 없는 파일이에요.'); return { url: t.replace(/=s\d+$/, '=s1600') }; }
  if (file.getSize() > 5 * 1024 * 1024) throw new Error('파일이 커서 미리보기를 할 수 없어요.');
  const blob = file.getBlob();
  return { mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// ───────────────────────── 보드 관리 ─────────────────────────

function createBoard(r) {
  needTeacher_(r);
  return makeBoard_(r.board || {});
}

function makeBoard_(d) {
  const title = String(d.title || '').trim().slice(0, 60);
  if (!title) throw new Error('보드 제목을 적어 주세요.');
  const root = DRX().getFolderById(props_().getProperty('ROOT_ID'));
  const stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const folder = root.createFolder('보드 - ' + title + ' (' + stamp + ')');
  const files = folder.createFolder('첨부파일');
  const ss = SSX().create(title + ' 게시물', folder);
  DRX().getFileById(ss.getId()).moveTo(folder);
  const sh = ss.getSheets()[0];
  sh.setName('posts');
  sh.getRange(1, 1, 1, H.posts.length).setValues([H.posts]).setFontWeight('bold');
  sh.setFrozenRows(1);
  const board = Object.assign(cleanBoard_(d), {
    id: uid_(), title: title, folderId: folder.getId(), sheetId: ss.getId(), filesFolderId: files.getId(),
    createdAt: new Date().toISOString(), archived: false, revealed: false
  });
  board.columns = JSON.stringify(board.columns);
  withLock_(() => appendRow_(sheet_('boards'), H.boards, board));
  return publicBoard_(board_(board.id));
}

/** 처음 설치하면 둘러보기용 "샘플 보드"를 하나 만들어 둬요 */
function createSampleBoard_() {
  const b = makeBoard_({ title: '샘플 보드', desc: APP_NAME + '을 둘러보는 연습용 보드예요. 마음껏 써 보고, 필요 없으면 보관하기로 내려도 돼요.',
    layout: 'columns', columns: ['써 보기', '이렇게 써요', '궁금한 점'], theme: 'spring', entry: 'free', allowAnon: true, filterOn: true });
  const sheet = postSheet_(board_(b.id));
  const t0 = Date.now();
  [[0, '오른쪽 아래 [글 쓰기]를 눌러 첫 글을 남겨 보세요. 사진·파일도 붙일 수 있어요.', 1],
   [0, '글에 하트를 눌러 보세요. 마음에 드는 생각을 고를 때 좋아요.', 3],
   [1, '위쪽 [QR 띄우기]를 누르면 학생들이 휴대폰으로 바로 들어와요. 학생은 구글 계정이 없어도 돼요.', 2],
   [1, '톱니바퀴(보드 설정)에서 답 가리기·이름 숨기기·욕설 거르기를 켜고 끌 수 있어요.', 4],
   [1, '글과 사진은 모두 선생님 드라이브 "' + APP_NAME + '" 폴더에 저장돼요.', 0],
   [2, '[AI로 분석]을 누르면 보드 전체 의견을 한눈에 정리해 줘요. 내 AI 키를 연결하거나 프롬프트를 복사해 쓸 수 있어요.', 2]
  ].forEach((x, i) => appendRow_(sheet, H.posts, {
    id: uid_(), col: x[0], authorId: 'helper', authorName: APP_NAME + ' 도우미', authorEmoji: '🤖', anon: false,
    text: x[1], attachments: '[]', color: x[2], status: 'visible', createdAt: new Date(t0 + i * 1000).toISOString(), hearts: '[]'
  }));
  return b;
}

function updateBoard(r) {
  needTeacher_(r);
  const patch = cleanBoard_(r.patch || {}, true);
  if (patch.columns) patch.columns = JSON.stringify(patch.columns);
  withLock_(() => updateRow_(sheet_('boards'), H.boards, r.boardId, patch));
  return publicBoard_(board_(r.boardId));
}

function cleanBoard_(d, partial) {
  const o = {};
  const set = (k, v) => { if (!partial || d[k] !== undefined) o[k] = v; };
  set('title', String(d.title || '').trim().slice(0, 60));
  set('desc', String(d.desc || '').slice(0, 200));
  set('layout', d.layout === 'wall' ? 'wall' : 'columns');
  set('columns', (Array.isArray(d.columns) && d.columns.length ? d.columns : ['첫째 칸', '둘째 칸', '셋째 칸']).map(x => String(x).slice(0, 20)).slice(0, 8));
  set('theme', String(d.theme || 'doran').slice(0, 20));
  set('entry', d.entry === 'roster' ? 'roster' : 'free');
  set('rosterId', String(d.rosterId || ''));
  ['hideAnswers', 'revealed', 'allowAnon', 'filterOn'].forEach(k => set(k, !!d[k]));
  set('extraWords', String(d.extraWords || '').slice(0, 500));
  if (partial && d.title !== undefined && !o.title) delete o.title;
  return o;
}

function publicBoard_(b) {
  return {
    id: b.id, title: b.title, desc: b.desc, layout: b.layout, columns: b.columns, theme: b.theme,
    entry: b.entry, rosterId: b.rosterId, hideAnswers: b.hideAnswers, revealed: b.revealed,
    allowAnon: b.allowAnon, filterOn: b.filterOn, extraWords: b.extraWords, createdAt: b.createdAt,
    folderUrl: b.folderId ? 'https://drive.google.com/drive/folders/' + b.folderId : ''
  };
}

// ───────────────────────── 명단 ─────────────────────────

function rostersFull_() {
  const ms = readTable_(sheet_('members'), H.members);
  return rosters_().map(ro => Object.assign({}, ro, {
    members: ms.filter(m => m.rosterId === ro.id).sort((a, b) => a.order - b.order)
      .map(m => ({ id: m.id, nickname: m.nickname, emoji: m.emoji, realName: m.realName, hasPw: !!m.pwHash }))
  }));
}

function saveRoster(r) {
  needTeacher_(r);
  const d = r.roster || {};
  const name = String(d.name || '').trim().slice(0, 40);
  if (!name) throw new Error('명단 이름을 적어 주세요.');
  const pwType = ['none', 'pin', 'pic'].indexOf(d.pwType) >= 0 ? d.pwType : 'none';
  const list = (d.members || []).filter(m => String(m.nickname || '').trim());
  const names = list.map(m => String(m.nickname).trim());
  if (new Set(names).size !== names.length) throw new Error('같은 닉네임이 두 번 있어요.');
  return withLock_(() => {
    const rs = sheet_('rosters'), msh = sheet_('members');
    let id = d.id;
    if (id && rosters_().some(x => x.id === id)) updateRow_(rs, H.rosters, id, { name: name, showList: !!d.showList, pwType: pwType });
    else { id = uid_(); appendRow_(rs, H.rosters, { id: id, name: name, showList: !!d.showList, pwType: pwType, createdAt: new Date().toISOString() }); }
    const old = readTable_(msh, H.members).filter(m => m.rosterId === id);
    const rows = list.map((m, i) => {
      const prev = old.find(o => o.id === m.id);
      const row = { rosterId: id, id: prev ? prev.id : uid_(), nickname: String(m.nickname).trim().slice(0, 20), emoji: String(m.emoji || '🙂').slice(0, 8), realName: String(m.realName || '').slice(0, 30), pwHash: prev ? prev.pwHash : '', salt: prev ? prev.salt : '', order: i };
      if (m.password) { row.salt = uid_(); row.pwHash = hash_(String(m.password), row.salt); }
      if (m.clearPw) { row.salt = ''; row.pwHash = ''; }
      return row;
    });
    deleteRowsWhere_(msh, H.members, x => x.rosterId === id);
    rows.forEach(row => appendRow_(msh, H.members, row));
    return rostersFull_().find(x => x.id === id);
  });
}

function deleteRoster(r) {
  needTeacher_(r);
  if (boards_().some(b => !b.archived && b.rosterId === r.rosterId)) throw new Error('이 명단을 쓰는 보드가 있어요. 보드를 먼저 정리해 주세요.');
  withLock_(() => {
    deleteRowsWhere_(sheet_('members'), H.members, x => x.rosterId === r.rosterId);
    deleteRowsWhere_(sheet_('rosters'), H.rosters, x => x.id === r.rosterId);
  });
  return true;
}

// ───────────────────────── 모아보기·분석 ─────────────────────────

function portfolio(r) {
  needTeacher_(r);
  const ids = (r.memberIds || []).map(x => 'm:' + x);
  const bs = boards_().filter(b => b.rosterId === r.rosterId && b.entry === 'roster');
  const byMember = {};
  ids.forEach(id => byMember[id] = []);
  bs.forEach(b => {
    readTable_(postSheet_(b), H.posts).forEach(p => {
      if (p.status === 'deleted' || !byMember[p.authorId]) return;
      byMember[p.authorId].push({ boardId: b.id, boardTitle: b.title, col: b.layout === 'columns' ? (b.columns[p.col] || '') : '', text: p.text, attachments: parseJson_(p.attachments, []), createdAt: p.createdAt, hearts: parseJson_(p.hearts, []).length });
    });
  });
  return Object.keys(byMember).map(k => ({ memberId: k.slice(2), items: byMember[k].sort((a, b) => a.createdAt < b.createdAt ? -1 : 1) }));
}

function boardPostsForAnalysis(r) {
  needTeacher_(r);
  return (r.boardIds || []).map(id => {
    const b = board_(id);
    const posts = readTable_(postSheet_(b), H.posts).filter(p => p.status === 'visible')
      .map(p => ({ authorId: p.authorId, authorName: p.authorName, col: b.layout === 'columns' ? (b.columns[p.col] || '') : '', text: p.text, attachments: parseJson_(p.attachments, []).length, hearts: parseJson_(p.hearts, []).length }));
    return { board: publicBoard_(b), posts: posts };
  });
}

// ───────────────────────── AI 연결 ─────────────────────────

function aiGetSettings(r) {
  needTeacher_(r);
  const pr = props_();
  const out = { provider: pr.getProperty('AI_PROVIDER') || 'gemini', model: pr.getProperty('AI_MODEL') || '', hasKey: !!pr.getProperty('AI_KEY') };
  if (ADV_()) { out.direct = true; out.key = pr.getProperty('AI_KEY') || ''; }
  return out;
}

function aiSaveSettings(r) {
  needTeacher_(r);
  const pr = props_();
  if (['gemini', 'claude', 'openai'].indexOf(r.provider) < 0) throw new Error('AI 종류를 골라 주세요.');
  pr.setProperty('AI_PROVIDER', r.provider);
  pr.setProperty('AI_MODEL', String(r.model || '').trim());
  if (r.key) pr.setProperty('AI_KEY', String(r.key).trim());
  if (r.clearKey) pr.deleteProperty('AI_KEY');
  return aiGetSettings(r);
}

function aiRun(r) {
  needTeacher_(r);
  const pr = props_();
  const key = pr.getProperty('AI_KEY');
  if (!key) throw new Error('AI 키가 아직 연결되지 않았어요. [AI 설정]에서 먼저 연결해 주세요.');
  const provider = pr.getProperty('AI_PROVIDER') || 'gemini';
  const model = pr.getProperty('AI_MODEL') || ({ gemini: 'gemini-3.5-flash-lite', claude: 'claude-sonnet-5-5', openai: 'gpt-6-luna' })[provider];
  const prompt = String(r.prompt || '').slice(0, 120000);
  let res, body;
  if (provider === 'gemini') {
    res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': key },
      payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] })
    });
    body = JSON.parse(res.getContentText() || '{}');
    if (res.getResponseCode() >= 300) throw new Error('Gemini 오류: ' + ((body.error && body.error.message) || res.getResponseCode()));
    const parts = (((body.candidates || [])[0] || {}).content || {}).parts || [];
    return { text: parts.map(p => p.text || '').join('').trim(), model: model };
  }
  if (provider === 'claude') {
    res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: model, max_tokens: 3000, messages: [{ role: 'user', content: prompt }] })
    });
    body = JSON.parse(res.getContentText() || '{}');
    if (res.getResponseCode() >= 300) throw new Error('Claude 오류: ' + ((body.error && body.error.message) || res.getResponseCode()));
    return { text: (body.content || []).map(c => c.text || '').join('').trim(), model: model };
  }
  res = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + key },
    payload: JSON.stringify({ model: model, messages: [{ role: 'user', content: prompt }] })
  });
  body = JSON.parse(res.getContentText() || '{}');
  if (res.getResponseCode() >= 300) throw new Error('ChatGPT 오류: ' + ((body.error && body.error.message) || res.getResponseCode()));
  return { text: (((body.choices || [])[0] || {}).message || {}).content || '', model: model };
}

function saveDoc(r) {
  needTeacher_(r);
  const root = DRX().getFolderById(props_().getProperty('ROOT_ID'));
  const it = root.getFoldersByName('AI 분석 결과');
  const folder = it.hasNext() ? it.next() : root.createFolder('AI 분석 결과');
  if (ADV_()) return { url: advDoc_(String(r.title || 'AI 분석').slice(0, 100), r.text, folder) };
  const doc = DocumentApp.create(String(r.title || 'AI 분석').slice(0, 100));
  const body = doc.getBody();
  String(r.text || '').split('\n').forEach(line => {
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    if (m) body.appendParagraph(m[2]).setHeading([null, DocumentApp.ParagraphHeading.HEADING1, DocumentApp.ParagraphHeading.HEADING2, DocumentApp.ParagraphHeading.HEADING3][m[1].length]);
    else body.appendParagraph(line.replace(/\*\*/g, ''));
  });
  doc.saveAndClose();
  DRX().getFileById(doc.getId()).moveTo(folder);
  return { url: doc.getUrl() };
}

// ───────────────────────── 욕설 거르기 ─────────────────────────

const BAD_WORDS = ['씨발','시발','씨바','씨빨','ㅅㅂ','ㅆㅂ','ㅅ1ㅂ','병신','븅신','ㅂㅅ','개새','개색','개세','새끼','섀끼','ㅅㄲ','좆','존나','졸라','ㅈㄴ','지랄','ㅈㄹ','미친놈','미친년','ㅁㅊ','닥쳐','꺼져','엠창','느금','니애미','니미','애미','애비','썅','쌍놈','등신','찐따','틀딱','뒤져','뒈져','엿먹','fuck','shit','bitch'];

function hasBadWord_(text, extra) {
  const norm = s => String(s || '').toLowerCase().replace(/[\s\d.,!?~^*_\-+=/\\|'"`()[\]{}<>:;@#$%&]/g, '');
  const t = norm(text);
  const words = BAD_WORDS.concat(String(extra || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean));
  return words.some(w => { const n = norm(w); return n && t.indexOf(n) >= 0; });
}

// ───────────────────────── 시트 도우미 ─────────────────────────

function props_() { return PropertiesService.getScriptProperties(); }
function isReady_() { return !!props_().getProperty('MASTER_ID'); }
function master_() { return SSX().openById(props_().getProperty('MASTER_ID')); }
function sheet_(name) { return master_().getSheetByName(name); }
function postSheet_(b) { return SSX().openById(b.sheetId).getSheetByName('posts'); }

function readTable_(sh, headers) {
  const n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, headers.length).getValues().map((row, i) => {
    const o = { _row: i + 2 };
    headers.forEach((h, j) => {
      let v = row[j];
      if (v instanceof Date) v = v.toISOString();
      else if (typeof v === 'number' && NUMERIC_COLS.indexOf(h) < 0) v = String(v);
      o[h] = v;
    });
    return o;
  }).filter(o => o.id !== '');
}

const NUMERIC_COLS = ['col', 'order', 'color'];

// 수식처럼 보이는 글(=, +, -, @로 시작)은 글자로만 저장해서 시트에서 실행되지 않게 함
const safe_ = v => (!ADV_() && typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v;

function appendRow_(sh, headers, obj) {
  sh.appendRow(headers.map(h => obj[h] === undefined ? '' : safe_(obj[h])));
}

function updateRow_(sh, headers, id, patch) {
  const row = readTable_(sh, headers).find(o => o.id === id);
  if (!row) throw new Error('항목을 찾을 수 없어요.');
  Object.keys(patch).forEach(k => {
    const j = headers.indexOf(k);
    if (j >= 0) sh.getRange(row._row, j + 1).setValue(safe_(patch[k]));
  });
}

function deleteRowsWhere_(sh, headers, pred) {
  readTable_(sh, headers).filter(pred).map(o => o._row).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
}

const bool_ = v => v === true || v === 'TRUE' || v === 'true';

function boards_() {
  return readTable_(sheet_('boards'), H.boards).map(b => Object.assign(b, {
    columns: parseJson_(b.columns, []),
    hideAnswers: bool_(b.hideAnswers), revealed: bool_(b.revealed), allowAnon: bool_(b.allowAnon),
    filterOn: bool_(b.filterOn), archived: bool_(b.archived),
    createdAt: b.createdAt instanceof Date ? b.createdAt.toISOString() : String(b.createdAt)
  }));
}

function board_(id) {
  const b = boards_().find(x => x.id === id);
  if (!b || b.archived) throw new Error('보드를 찾을 수 없어요. 주소를 다시 확인해 주세요.');
  return b;
}

function rosters_() {
  return readTable_(sheet_('rosters'), H.rosters).map(r => Object.assign(r, { showList: bool_(r.showList) }));
}

function members_(rosterId) {
  return readTable_(sheet_('members'), H.members).filter(m => m.rosterId === rosterId).sort((a, b) => a.order - b.order);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// ───────────────────────── 세션·보안 ─────────────────────────

function newSession_(data) {
  const token = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  CacheService.getScriptCache().put('s:' + token, JSON.stringify(data), SESSION_SEC);
  return token;
}

function session_(token) {
  const raw = token && CacheService.getScriptCache().get('s:' + token);
  if (!raw) throw new Error('로그인 시간이 지났어요. 다시 들어와 주세요.');
  return JSON.parse(raw);
}

function needTeacher_(r) {
  const s = session_(r.token);
  if (s.role !== 'teacher') throw new Error('선생님만 할 수 있어요.');
  return s;
}

function failGuard_(key) {
  const n = Number(CacheService.getScriptCache().get('f:' + key) || 0);
  if (n >= LOCK_FAILS) throw new Error('비밀번호를 여러 번 틀렸어요. 5분 뒤에 다시 해 주세요.');
}
function failCount_(key) {
  const c = CacheService.getScriptCache();
  c.put('f:' + key, String(Number(c.get('f:' + key) || 0) + 1), LOCK_SEC);
}
function failReset_(key) { CacheService.getScriptCache().remove('f:' + key); }

function hash_(secret, salt) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(salt) + ':' + secret, Utilities.Charset.UTF_8);
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function setTeacherPassword_(pw) {
  if (pw.length < 4) throw new Error('비밀번호는 4글자 이상으로 정해 주세요.');
  const salt = uid_();
  props_().setProperties({ TEACHER_SALT: salt, TEACHER_HASH: hash_(pw, salt) });
}

const uid_ = () => 'd' + Utilities.getUuid().replace(/-/g, '').slice(0, 11);
const parseJson_ = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const EMOJIS = ['🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐧','🐤','🦉','🐢','🐳','🐬','🦄','🐝','🦋'];
function pickEmoji_(seed) { let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return EMOJIS[h % EMOJIS.length]; }

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#EEF0FA');
  sh.setFrozenRows(1);
  return sh;
}

/** 드라이브 "모담" 폴더에 선생님 전용 주소를 적은 문서를 만들어 둬요 (주소를 잃어버렸을 때 찾는 곳) */
function writeAddressDoc_() {
  if (!ADV_()) return;
  const pr = props_(), id = pr.getProperty('DEPLOY_ID') || deploymentId_(), key = pr.getProperty('TEACHER_KEY');
  if (!id || !key || !pr.getProperty('ROOT_ID')) return;
  const url = FRONTEND_URL + '?s=' + encodeURIComponent(id) + '#k=' + encodeURIComponent(key);
  const html = '<html><body><h1>내 ' + APP_NAME + ' 주소</h1>'
    + '<p>이 문서는 <b>선생님만</b> 보세요. 아래 주소로 들어가면 어느 기기에서든 비밀번호 없이 선생님 화면이 열려요.</p>'
    + '<p><a href="' + url + '">' + url + '</a></p>'
    + '<h2>학생에게는</h2><p>보드를 만든 뒤 나오는 QR이나 학생 링크를 나눠 주세요. 이 주소는 나눠 주지 마세요.</p>'
    + '<h2>주소가 남에게 알려졌다면</h2><p>선생님 화면 [설정 → 새 주소 만들기]를 누르면 예전 주소는 막히고, 이 문서도 새 주소로 바뀌어요.</p>'
    + '</body></html>';
  const blob = Utilities.newBlob(html, 'text/html', 'address.html');
  const old = pr.getProperty('ADDR_DOC_ID');
  if (old) { try { Drive.Files.update({}, old, blob); return; } catch (e) { /* 지워졌으면 새로 만들어요 */ } }
  const f = Drive.Files.create({ name: '내 ' + APP_NAME + ' 주소 (선생님만 보세요)', mimeType: 'application/vnd.google-apps.document', parents: [pr.getProperty('ROOT_ID')] }, blob);
  pr.setProperty('ADDR_DOC_ID', f.id);
}

function deploymentId_() {
  const saved = props_().getProperty('DEPLOY_ID');
  const url = ScriptApp.getService().getUrl() || '';
  const m = url.match(/\/s\/([^/]+)\/(exec|dev)/);
  return (m && m[2] === 'exec') ? m[1] : (saved || (m ? m[1] : ''));
}

// ───────────────────────── 저장소 연결 ─────────────────────────
/**
 * 저장소 연결
 *
 * 지금 설치 방식(appsscript.json에 drive.file 권한만)에서는 "모담이 만든 파일만" 다뤄요.
 * 이때는 구글 시트·드라이브 고급 서비스(Sheets, Drive API)로 저장하고,
 * 예전 방식(v1.4 이하, 시트 메뉴가 있던 사본)에서는 기본 서비스(SpreadsheetApp, DriveApp)를 그대로 써요.
 * Code.gs는 SSX(), DRX()만 부르면 되고, 어느 쪽인지 신경 쓰지 않아요.
 */

function ADV_() { return typeof Sheets !== 'undefined' && typeof Drive !== 'undefined' && !!Sheets && !!Drive && !!Drive.Files; }
function SSX() { return ADV_() ? AdvSS_ : SpreadsheetApp; }
function DRX() { return ADV_() ? AdvDrive_ : DriveApp; }

const FOLDER_MIME_ = 'application/vnd.google-apps.folder';
const ADV_BOOKS_ = {};
const ADV_SHEETS_ = {};

const AdvSS_ = {
  getActiveSpreadsheet: () => null,
  create(name, folder) {
    // 처음부터 폴더 안에 만들어요 (드라이브 첫 화면에 생기지 않게)
    const f = Drive.Files.create({ name: name, mimeType: 'application/vnd.google-apps.spreadsheet', parents: folder ? [folder.getId()] : [] });
    return advBook_(f.id);
  },
  openById(id) { return advBook_(id); }
};

function advBatch_(id, requests) { return Sheets.Spreadsheets.batchUpdate({ requests: requests }, id); }

function advBook_(id, meta) {
  if (ADV_BOOKS_[id]) return ADV_BOOKS_[id];
  let info = meta && meta.sheets ? meta : null;
  const load = () => info || (info = Sheets.Spreadsheets.get(id, { fields: 'spreadsheetId,sheets.properties' }));
  const book = {
    getId: () => id,
    getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id + '/edit',
    rename(n) { advBatch_(id, [{ updateSpreadsheetProperties: { properties: { title: n }, fields: 'title' } }]); },
    getSheets() { return (load().sheets || []).map(s => advSheet_(book, s.properties)); },
    getSheetByName(n) {
      const s = (load().sheets || []).find(x => x.properties.title === n);
      return s ? advSheet_(book, s.properties) : null;
    },
    insertSheet(n) {
      advBatch_(id, [{ addSheet: { properties: { title: n } } }]);
      info = null;
      return book.getSheetByName(n);
    },
    deleteSheet(sh) { advBatch_(id, [{ deleteSheet: { sheetId: sh._sid } }]); info = null; },
    _reset() { info = null; }
  };
  ADV_BOOKS_[id] = book;
  return book;
}

function advCol_(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function advCell_(v) { return v instanceof Date ? v.toISOString() : (v === undefined || v === null ? '' : v); }

function advSheet_(book, p) {
  const id = book.getId(), key = id + ':' + p.sheetId;
  if (ADV_SHEETS_[key]) { ADV_SHEETS_[key]._title = p.title; return ADV_SHEETS_[key]; }
  let vals = null;
  const sh = {
    _sid: p.sheetId, _title: p.title,
    _a1() { return "'" + sh._title.replace(/'/g, "''") + "'"; },
    _vals() {
      if (!vals) vals = Sheets.Spreadsheets.Values.get(id, sh._a1(), { valueRenderOption: 'UNFORMATTED_VALUE' }).values || [];
      return vals;
    },
    _dirty() { vals = null; },
    getName: () => sh._title,
    setName(n) {
      advBatch_(id, [{ updateSheetProperties: { properties: { sheetId: sh._sid, title: n }, fields: 'title' } }]);
      sh._title = n; book._reset(); return sh;
    },
    getLastRow() {
      const v = sh._vals();
      let n = v.length;
      while (n > 0 && (v[n - 1] || []).every(c => c === '' || c === null || c === undefined)) n--;
      return n;
    },
    getRange(r, c, nr, nc) { return advRange_(sh, id, r, c, nr || 1, nc || 1); },
    appendRow(row) {
      Sheets.Spreadsheets.Values.append({ values: [row.map(advCell_)] }, id, sh._a1() + '!A1', { valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS' });
      vals = null; return sh;
    },
    deleteRow(r) {
      advBatch_(id, [{ deleteDimension: { range: { sheetId: sh._sid, dimension: 'ROWS', startIndex: r - 1, endIndex: r } } }]);
      vals = null; return sh;
    },
    setFrozenRows(n) {
      advBatch_(id, [{ updateSheetProperties: { properties: { sheetId: sh._sid, gridProperties: { frozenRowCount: n } }, fields: 'gridProperties.frozenRowCount' } }]);
      return sh;
    }
  };
  ADV_SHEETS_[key] = sh;
  return sh;
}

function advRange_(sh, id, r, c, nr, nc) {
  const a1 = sh._a1() + '!' + advCol_(c) + r + ':' + advCol_(c + nc - 1) + (r + nr - 1);
  const rg = {
    getValues() {
      const v = sh._vals(), out = [];
      for (let i = 0; i < nr; i++) {
        const row = v[r - 1 + i] || [];
        const o = [];
        for (let j = 0; j < nc; j++) { const x = row[c - 1 + j]; o.push(x === undefined || x === null ? '' : x); }
        out.push(o);
      }
      return out;
    },
    setValues(m) {
      Sheets.Spreadsheets.Values.update({ values: m.map(row => row.map(advCell_)) }, id, a1, { valueInputOption: 'RAW' });
      sh._dirty(); return rg;
    },
    setValue(v) { return rg.setValues([[v]]); },
    setBackground(color) {
      const h = String(color).replace('#', ''), n = x => parseInt(h.substr(x, 2), 16) / 255;
      advBatch_(id, [{ repeatCell: {
        range: { sheetId: sh._sid, startRowIndex: r - 1, endRowIndex: r - 1 + nr, startColumnIndex: c - 1, endColumnIndex: c - 1 + nc },
        cell: { userEnteredFormat: { backgroundColor: { red: n(0), green: n(2), blue: n(4) } } }, fields: 'userEnteredFormat.backgroundColor' } }]);
      return rg;
    },
    setFontWeight(w) {
      advBatch_(id, [{ repeatCell: {
        range: { sheetId: sh._sid, startRowIndex: r - 1, endRowIndex: r - 1 + nr, startColumnIndex: c - 1, endColumnIndex: c - 1 + nc },
        cell: { userEnteredFormat: { textFormat: { bold: w === 'bold' } } }, fields: 'userEnteredFormat.textFormat.bold' } }]);
      return rg;
    }
  };
  return rg;
}

const AdvDrive_ = {
  Access: { ANYONE_WITH_LINK: 'anyone' },
  Permission: { VIEW: 'reader' },
  createFolder(name) { return advFolder_(Drive.Files.create({ name: name, mimeType: FOLDER_MIME_ }).id); },
  getFolderById(id) { return advFolder_(id); },
  getFileById(id) { return advFile_(id); }
};

function advIter_(arr) { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; }

function advFolder_(id) {
  return {
    getId: () => id,
    getUrl: () => 'https://drive.google.com/drive/folders/' + id,
    createFolder(n) { return advFolder_(Drive.Files.create({ name: n, mimeType: FOLDER_MIME_, parents: [id] }).id); },
    createFile(blob) {
      return advFile_(Drive.Files.create({ name: blob.getName(), mimeType: blob.getContentType(), parents: [id] }, blob).id);
    },
    getFoldersByName(n) {
      const q = "'" + id + "' in parents and name = '" + String(n).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "' and mimeType = '" + FOLDER_MIME_ + "' and trashed = false";
      const r = Drive.Files.list({ q: q, fields: 'files(id)' });
      return advIter_((r.files || []).map(f => advFolder_(f.id)));
    }
  };
}

function advFile_(id) {
  const meta = f => Drive.Files.get(id, { fields: f });
  return {
    getId: () => id,
    getUrl: () => 'https://drive.google.com/file/d/' + id + '/view',
    moveTo(folder) {
      const ps = meta('parents').parents || [];
      if (ps.indexOf(folder.getId()) >= 0) return;
      Drive.Files.update({}, id, null, { addParents: folder.getId(), removeParents: ps.join(',') });
    },
    setSharing() { Drive.Permissions.create({ role: 'reader', type: 'anyone' }, id); },
    getParents() { return advIter_((meta('parents').parents || []).map(advFolder_)); },
    getSize() { return Number(meta('size').size || 0); },
    getThumbnail() { return meta('thumbnailLink').thumbnailLink || ''; }
  };
}

/** AI 분석 결과를 구글 문서로 저장 (자동 설치용: HTML을 문서로 바꿔 올려요) */
function advDoc_(title, text, folder) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = '<html><body>' + String(text || '').split('\n').map(line => {
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    return m ? '<h' + m[1].length + '>' + esc(m[2]) + '</h' + m[1].length + '>' : '<p>' + esc(line.replace(/\*\*/g, '')) + '</p>';
  }).join('') + '</body></html>';
  const f = Drive.Files.create({ name: title, mimeType: 'application/vnd.google-apps.document', parents: [folder.getId()] },
    Utilities.newBlob(html, 'text/html', 'doc.html'));
  return 'https://docs.google.com/document/d/' + f.id + '/edit';
}
