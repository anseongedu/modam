/**
 * 모담 (함께 나누는 시간에 안성맞춤) — 데이터 처리(백엔드)
 *
 * 이 스크립트는 선생님 본인의 구글 계정에서 실행됩니다.
 * 모든 글·사진·명단은 선생님 구글 드라이브의 "모담" 폴더에만 저장됩니다.
 * 화면(프런트엔드)은 GitHub Pages에 있고, 이 스크립트와 주고받기만 합니다.
 */

const APP_VERSION = '1.3.0';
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
  if (p.api === 'ping') return json_({ ok: true, version: APP_VERSION, ready: isReady_() });
  const page = (msg) => HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font-family:sans-serif;padding:40px;line-height:1.7;max-width:520px;margin:auto">' + msg + '</div>').setTitle(APP_NAME);
  const live = (ScriptApp.getService().getUrl() || '').match(/\/s\/([^/]+)\/(exec|dev)/);
  if (live && live[2] === 'dev') return page('<h2>테스트 주소예요</h2><p>지금 연 주소는 선생님만 볼 수 있는 <b>테스트 주소</b>라서 학생은 들어올 수 없어요.</p><p>편집기에서 <b>[배포 → 새 배포]</b>로 만든 뒤, 마지막 창의 <b>웹 앱 주소</b>를 눌러 주세요.</p>');
  if (live && live[2] === 'exec' && !props_().getProperty('DEPLOY_ID')) {
    // 선생님이 직접 배포한 뒤 웹 앱 주소를 처음 열면, 그 주소를 자동으로 기억해요 (복사·붙여넣기 필요 없음)
    props_().setProperty('DEPLOY_ID', live[1]);
    try { writeStartSheet_(); } catch (err) { /* 시작하기 시트가 없어도 괜찮아요 */ }
  }
  const id = deploymentId_();
  let url = FRONTEND_URL + '?s=' + encodeURIComponent(id);
  if (p.b) url += '&b=' + encodeURIComponent(p.b);
  const html = '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<div style="font-family:sans-serif;padding:40px;text-align:center">'
    + '<p>' + APP_NAME + '(으)로 이동하고 있어요…</p><p><a target="_top" href="' + url + '">이동하지 않으면 여기를 누르세요</a></p></div>'
    + '<script>window.top.location.href=' + JSON.stringify(url) + ';</script>';
  return HtmlService.createHtmlOutput(html).setTitle(APP_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('알 수 없는 요청이에요: ' + req.action);
    if (!isReady_() && req.action !== 'ping') throw new Error('아직 처음 설정이 끝나지 않았어요. 시트의 [▶ 1분 만에 시작하기] 버튼을 먼저 눌러 주세요.');
    return json_({ ok: true, data: fn(req) });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

const ACTIONS = {
  ping: () => ({ version: APP_VERSION, ready: isReady_() }),
  teacherLogin, boardInfo, join, listPosts, createPost, heart, deletePost,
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
  if (hash_(String(r.password || ''), pr.getProperty('TEACHER_SALT')) !== pr.getProperty('TEACHER_HASH')) {
    failCount_('teacher');
    throw new Error('선생님 비밀번호가 맞지 않아요.');
  }
  failReset_('teacher');
  return { token: newSession_({ role: 'teacher' }), version: APP_VERSION };
}

function changeTeacherPassword(r) {
  needTeacher_(r);
  const pr = props_();
  if (hash_(String(r.oldPassword || ''), pr.getProperty('TEACHER_SALT')) !== pr.getProperty('TEACHER_HASH')) throw new Error('지금 비밀번호가 맞지 않아요.');
  setTeacherPassword_(String(r.newPassword || ''));
  return true;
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
  const folder = DriveApp.getFolderById(b.filesFolderId);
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
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* 학교 계정 정책으로 막히면 getFile로 대신 보여줌 */ }
  const kind = mime.indexOf('image/') === 0 ? 'image' : mime.indexOf('video/') === 0 ? 'video' : mime === 'application/pdf' ? 'pdf' : 'file';
  return { id: file.getId(), name: name, mime: mime, size: bytes.length, kind: kind };
}

// 링크 공유가 막힌 계정을 위한 대체 경로: 이미지를 직접 내려줌
function getFile(r) {
  const s = session_(r.token);
  const b = board_(r.boardId);
  if (s.role !== 'teacher' && s.boardId !== b.id) throw new Error('권한이 없어요.');
  const file = DriveApp.getFileById(r.fileId);
  const parents = file.getParents();
  let ok = false;
  while (parents.hasNext()) if (parents.next().getId() === b.filesFolderId) ok = true;
  if (!ok) throw new Error('이 보드의 파일이 아니에요.');
  if (file.getSize() > 5 * 1024 * 1024) throw new Error('파일이 커서 미리보기를 할 수 없어요.');
  const blob = file.getBlob();
  return { mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// ───────────────────────── 보드 관리 ─────────────────────────

function createBoard(r) {
  needTeacher_(r);
  const d = r.board || {};
  const title = String(d.title || '').trim().slice(0, 60);
  if (!title) throw new Error('보드 제목을 적어 주세요.');
  const root = DriveApp.getFolderById(props_().getProperty('ROOT_ID'));
  const stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  const folder = root.createFolder('보드 - ' + title + ' (' + stamp + ')');
  const files = folder.createFolder('첨부파일');
  const ss = SpreadsheetApp.create(title + ' 게시물');
  DriveApp.getFileById(ss.getId()).moveTo(folder);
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
  return { provider: pr.getProperty('AI_PROVIDER') || 'gemini', model: pr.getProperty('AI_MODEL') || '', hasKey: !!pr.getProperty('AI_KEY') };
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
  const root = DriveApp.getFolderById(props_().getProperty('ROOT_ID'));
  const it = root.getFoldersByName('AI 분석 결과');
  const folder = it.hasNext() ? it.next() : root.createFolder('AI 분석 결과');
  const doc = DocumentApp.create(String(r.title || 'AI 분석').slice(0, 100));
  const body = doc.getBody();
  String(r.text || '').split('\n').forEach(line => {
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    if (m) body.appendParagraph(m[2]).setHeading([null, DocumentApp.ParagraphHeading.HEADING1, DocumentApp.ParagraphHeading.HEADING2, DocumentApp.ParagraphHeading.HEADING3][m[1].length]);
    else body.appendParagraph(line.replace(/\*\*/g, ''));
  });
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(folder);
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
function master_() { return SpreadsheetApp.openById(props_().getProperty('MASTER_ID')); }
function sheet_(name) { return master_().getSheetByName(name); }
function postSheet_(b) { return SpreadsheetApp.openById(b.sheetId).getSheetByName('posts'); }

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
const safe_ = v => (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v;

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

function deploymentId_() {
  const saved = props_().getProperty('DEPLOY_ID');
  const url = ScriptApp.getService().getUrl() || '';
  const m = url.match(/\/s\/([^/]+)\/(exec|dev)/);
  return (m && m[2] === 'exec') ? m[1] : (saved || (m ? m[1] : ''));
}
