/**
 * 모담 — 설치·설정 (구글 시트 안에서 실행)
 *
 * 선생님: 템플릿 시트 사본의 [▶ 1분 만에 시작하기] 버튼(또는 메뉴 [모담 → 1분 만에 시작하기])을 누르면
 *        한 화면에서 비밀번호 정하기 → 폴더 만들기 → 배포 → 내 주소 받기까지 끝나요.
 * 개발자: 빈 구글 시트에 이 코드를 붙여 넣은 뒤, 편집기에서 prepareTemplate 함수를 한 번 실행하면
 *        시작 버튼이 있는 템플릿 시트가 만들어져요. (템플릿에서는 시작 버튼을 누르지 마세요)
 */

function onOpen() {
  SpreadsheetApp.getUi().createMenu(APP_NAME)
    .addItem('▶ 1분 만에 시작하기', 'startModam')
    .addItem('내 ' + APP_NAME + ' 열기', 'startModam')
    .addSeparator()
    .addItem('업데이트하기 (주소 그대로)', 'showUpdateGuide')
    .addItem('선생님 비밀번호 바꾸기', 'resetTeacherPassword')
    .addItem('도움말', 'showHelp')
    .addToUi();
}

// ───────── 시작 화면 ─────────
function startModam() {
  const html = HtmlService.createHtmlOutput(START_HTML.replace(/__APP__/g, APP_NAME))
    .setWidth(560).setHeight(690);
  SpreadsheetApp.getUi().showModalDialog(html, APP_NAME + ' 시작하기');
}

function st_status() {
  const pr = props_();
  const id = pr.getProperty('DEPLOY_ID');
  return {
    ready: isReady_(), hasPw: !!pr.getProperty('TEACHER_HASH'), deployed: !!id,
    url: id ? FRONTEND_URL + '?s=' + encodeURIComponent(id) : '',
    frontendOk: FRONTEND_URL.indexOf('YOUR-GITHUB-ID') < 0, version: APP_VERSION
  };
}

function st_setup(pw) {
  const pr = props_();
  if (!pr.getProperty('TEACHER_HASH')) setTeacherPassword_(String(pw || ''));
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, 'boards', H.boards);
  ensureSheet_(ss, 'rosters', H.rosters);
  ensureSheet_(ss, 'members', H.members);
  ['시트1', 'Sheet1'].forEach(n => { const s = ss.getSheetByName(n); if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
  let root = null;
  try { root = pr.getProperty('ROOT_ID') ? DriveApp.getFolderById(pr.getProperty('ROOT_ID')) : null; } catch (e) { root = null; }
  if (!root) root = DriveApp.createFolder(APP_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(root);
  ss.rename(APP_NAME + ' 데이터 (지우지 마세요)');
  pr.setProperties({ MASTER_ID: ss.getId(), ROOT_ID: root.getId() });
  return st_status();
}

/** 편집기 주소 (배포 안내에서 [편집기 열기] 버튼으로 씀) */
function st_editorUrl() {
  return 'https://script.google.com/d/' + ScriptApp.getScriptId() + '/edit';
}

/** 자동 배포가 안 될 때: 직접 배포한 웹 앱 주소를 등록 */
function st_register(url) {
  // 웹 앱 주소를 직접 붙여 넣는 예비 방법
  const m = String(url || '').match(/\/s\/([^/]+)\/exec/);
  if (!m) throw new Error('주소 모양이 달라요. /exec 로 끝나는 웹 앱 주소를 붙여 넣어 주세요.');
  props_().setProperty('DEPLOY_ID', m[1]);
  writeStartSheet_();
  return Object.assign({ ok: true }, st_status());
}

const SETUP_VERSION = '1.3.0';

function showUpdateGuide() {
  const html = HtmlService.createHtmlOutput(UPDATE_HTML.replace(/__APP__/g, APP_NAME))
    .setWidth(560).setHeight(640);
  SpreadsheetApp.getUi().showModalDialog(html, APP_NAME + ' 업데이트하기');
}

/** GitHub에서 최신 코드를 가져와 비교 (실행하지 않고, 선생님이 붙여 넣도록 보여 주기만 해요) */
function st_updateInfo() {
  const get = name => {
    const res = UrlFetchApp.fetch(UPDATE_SOURCE + name + '?t=' + Date.now(), { muteHttpExceptions: true });
    if (res.getResponseCode() >= 300) throw new Error('최신 코드를 가져오지 못했어요. (' + res.getResponseCode() + ')');
    return res.getContentText();
  };
  const code = get('Code.gs'), setup = get('Setup.gs');
  const pick = (src, name) => ((src.match(new RegExp('const ' + name + " = '([^']+)'")) || [])[1] || '');
  const remoteApp = pick(code, 'APP_VERSION'), remoteSetup = pick(setup, 'SETUP_VERSION');
  return {
    localApp: APP_VERSION, remoteApp: remoteApp, localSetup: SETUP_VERSION, remoteSetup: remoteSetup,
    needCode: remoteApp !== APP_VERSION, needSetup: remoteSetup !== SETUP_VERSION,
    code: code, setup: setup, editorUrl: st_editorUrl()
  };
}

/** 배포된 주소가 지금 몇 버전으로 돌고 있는지 확인 (업데이트 완료 확인용) */
function st_liveVersion() {
  const id = props_().getProperty('DEPLOY_ID');
  if (!id) return '';
  try {
    const res = UrlFetchApp.fetch('https://script.google.com/macros/s/' + id + '/exec?api=ping', { muteHttpExceptions: true, followRedirects: true });
    return (JSON.parse(res.getContentText() || '{}').version) || '';
  } catch (e) { return ''; }
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#EEF0FA');
  sh.setFrozenRows(1);
  return sh;
}

// ───────── 시작하기 시트 (템플릿의 첫 화면) ─────────
function writeStartSheet_() {
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss && isReady_()) ss = master_();
  const sh = ss && ss.getSheetByName('시작하기');
  const st = st_status();
  if (!sh || !st.url) return;
  sh.getRange('B15').setValue('✅ 설치가 끝났어요! 아래 주소가 선생님의 ' + APP_NAME + '예요. 즐겨찾기해 두세요.').setFontWeight('bold').setFontColor('#1E7F4F');
  sh.getRange('B16').setFormula('=HYPERLINK("' + st.url + '", "' + st.url + '")').setFontSize(11);
}

/** 개발자용: 빈 시트에서 한 번 실행하면 시작 버튼이 있는 템플릿 화면을 만들어요. */
function prepareTemplate() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('시작하기') || ss.insertSheet('시작하기', 0);
  sh.clear(); sh.getImages().forEach(i => i.remove());
  ss.getSheets().forEach(s => { if (s.getName() !== '시작하기' && s.getLastRow() === 0) ss.deleteSheet(s); });
  sh.setHiddenGridlines(true);
  sh.setColumnWidth(1, 40); sh.setColumnWidth(2, 640);
  sh.setRowHeight(2, 70);
  sh.getRange('B2').setValue(APP_NAME).setFontSize(40).setFontWeight('bold').setFontColor('#1E2350');
  sh.getRange('B3').setValue('함께 나누는 시간에 안성맞춤. 생각을 모으고, 내 드라이브에 담다.').setFontSize(13).setFontColor('#5B6190');
  sh.setRowHeight(5, 150);
  const img = sh.insertImage(Utilities.newBlob(Utilities.base64Decode(BUTTON_PNG), 'image/png', 'start.png'), 2, 5, 0, 10);
  img.setWidth(560).setHeight(132);
  img.assignScript('startModam');
  img.setAltTextTitle('1분 만에 시작하기');
  const tips = [
    '위 파란 버튼을 누르면 시작해요. (처음 한 번은 구글 권한 확인 창이 떠요)',
    '"Google에서 확인하지 않은 앱" 화면이 나오면 [고급] → [이동]을 눌러요. 선생님이 복사한 내 스크립트라서 뜨는 안내예요.',
    '권한을 허락한 뒤 버튼을 한 번 더 누르면 설치 화면이 열려요. 화면 안내대로 [배포] 버튼 몇 번만 누르면 끝나요.',
    '버튼이 반응하지 않으면 위쪽 메뉴 [' + APP_NAME + '] → [▶ 1분 만에 시작하기]를 눌러도 돼요.',
    '이 시트는 ' + APP_NAME + '의 데이터 창고가 돼요. 지우지 말아 주세요.'
  ];
  tips.forEach((t, i) => sh.getRange(7 + i, 2).setValue((i + 1) + '. ' + t).setFontSize(12).setFontColor('#1E2350').setWrap(true));
  ss.setActiveSheet(sh);
  ss.rename(APP_NAME + ' 시작하기');
  SpreadsheetApp.getUi().alert('템플릿 화면을 만들었어요.\n\n이 시트를 "링크가 있는 모든 사용자: 뷰어"로 공유하고, 주소의 /edit… 부분을 /copy 로 바꾼 링크를 config.js의 templateCopyUrl에 적어 주세요.\n\n⚠ 템플릿에서는 시작 버튼을 누르지 마세요.');
}

function resetTeacherPassword() {
  const ui = SpreadsheetApp.getUi();
  const a = ui.prompt('선생님 비밀번호 바꾸기', '새 비밀번호를 적어 주세요. (4글자 이상)', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  try { setTeacherPassword_(a.getResponseText()); ui.alert('바꿨어요. 다음부터 새 비밀번호로 들어가 주세요.'); }
  catch (e) { ui.alert(e.message); }
}

function showHelp() {
  SpreadsheetApp.getUi().alert(APP_NAME + ' 도움말',
    '• 이 시트는 ' + APP_NAME + '의 데이터 창고예요. 지우거나 이름을 바꾸지 마세요.\n'
    + '• 보드마다 드라이브 "' + APP_NAME + '" 폴더 안에 폴더가 생기고, 글은 그 안의 시트에, 사진은 "첨부파일" 폴더에 저장돼요.\n'
    + '• 새 버전이 나오면 GitHub의 Code.gs, Setup.gs를 붙여 넣고 메뉴 [업데이트 반영하기] 안내대로 하면 주소는 그대로예요.\n'
    + '• 버전: ' + APP_VERSION,
    SpreadsheetApp.getUi().ButtonSet.OK);
}

const escHtml_ = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ───────── 시작 화면 HTML ─────────
const START_HTML = String.raw`<!DOCTYPE html>
<html><head><meta charset="utf-8"><base target="_top">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; color: #1E2350; background: #fff; padding: 6px 4px 4px; font-size: 14.5px; line-height: 1.6; word-break: keep-all; }
  h1 { font-size: 22px; font-weight: 900; letter-spacing: -0.6px; }
  .lead { color: #5B6190; margin-top: 4px; }
  .steps { list-style: none; margin: 14px 0; display: grid; gap: 8px; }
  .steps li { display: flex; align-items: center; gap: 12px; padding: 8px 14px; border-radius: 14px; background: #F2F4FA; color: #8A90B5; font-weight: 500; }
  .steps li i { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 13px; font-weight: 700; background: #DDE1F0; color: #5B6190; flex: none; }
  .steps li.now { background: #E8EBFF; color: #1E2350; }
  .steps li.now i { background: #3A47B8; color: #fff; animation: pulse 1s ease-in-out infinite alternate; }
  .steps li.done { color: #1E2350; }
  .steps li.done i { background: #2E9E6A; color: #fff; }
  @keyframes pulse { to { transform: scale(1.12); } }
  .card { border: 1.5px solid #DDE1F0; border-radius: 16px; padding: 16px; margin-top: 12px; }
  .card.warn { border-color: #F2B544; background: #FFF8E6; }
  .card.ok { border-color: #2E9E6A; background: #EEFAF3; }
  label { display: block; font-weight: 700; font-size: 13.5px; margin: 10px 0 6px; }
  input { width: 100%; height: 46px; border-radius: 12px; border: 1.5px solid #DDE1F0; padding: 0 14px; font-size: 16px; font-family: inherit; }
  input:focus { outline: none; border-color: #3A47B8; }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 48px; padding: 0 20px; border-radius: 13px; border: 1.5px solid #DDE1F0; background: #fff; color: #1E2350; font-size: 15px; font-weight: 700; cursor: pointer; font-family: inherit; text-decoration: none; }
  .btn.primary { background: #3A47B8; border-color: #3A47B8; color: #fff; }
  .btn.big { width: 100%; height: 54px; font-size: 17px; margin-top: 14px; }
  .btn[disabled] { opacity: .5; cursor: default; }
  .row { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
  .err { color: #C0392B; margin-top: 8px; min-height: 20px; font-size: 13.5px; }
  .url { font-size: 12.5px; color: #3A47B8; word-break: break-all; background: #fff; border-radius: 10px; padding: 10px; margin-top: 8px; border: 1px solid #DDE1F0; }
  ol { margin: 8px 0 0 20px; }
  ol li { margin-bottom: 4px; }
  .muted { color: #5B6190; font-size: 13px; }
  details { margin-top: 12px; }
  .g { margin-top: 12px; display: grid; gap: 10px; }
  .gs { display: grid; grid-template-columns: 30px 1fr; gap: 10px; align-items: start; background: #F2F4FA; border-radius: 14px; padding: 12px; }
  .gs > i { width: 30px; height: 30px; border-radius: 10px 10px 10px 3px; background: #3A47B8; color: #fff; display: grid; place-items: center; font-style: normal; font-weight: 900; }
  .gs b { display: block; font-size: 14.5px; }
  .gs p { font-size: 13px; color: #5B6190; margin-top: 2px; }
  .mock { display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; flex-wrap: wrap; font-family: Arial, sans-serif; }
  .gb { background: #1a73e8; color: #fff; border-radius: 4px; padding: 5px 12px; font-size: 13px; font-weight: 700; }
  .gm { background: #fff; border: 1px solid #ddd; border-radius: 4px; box-shadow: 0 2px 6px rgba(0,0,0,.15); font-size: 12.5px; }
  .gm span { display: block; padding: 4px 12px; color: #555; }
  .gm span.on { background: #E8F0FE; color: #1a73e8; font-weight: 700; }
  .gf { font-size: 12px; background: #fff; border: 1px solid #ddd; border-radius: 4px; padding: 4px 8px; }
  .mock b { display: inline; }
  .gl { color: #1a73e8; text-decoration: underline; font-size: 12.5px; word-break: break-all; }
  .wait { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 13.5px; color: #3A47B8; font-weight: 700; }
  .wait i { width: 10px; height: 10px; border-radius: 50%; background: #3A47B8; animation: pulse 0.8s ease-in-out infinite alternate; }
  summary { cursor: pointer; color: #5B6190; font-size: 13.5px; }
</style></head>
<body>
  <h1 id="title">__APP__ 시작하기</h1>
  <p class="lead" id="lead">한 화면에서 차례대로 따라 하면 끝나요.</p>
  <ul class="steps">
    <li id="s1"><i>1</i>선생님 비밀번호 정하기</li>
    <li id="s2"><i>2</i>내 드라이브에 '__APP__' 폴더 만들기</li>
    <li id="s3"><i>3</i>나만의 __APP__ 주소 만들기 (클릭 4번)</li>
    <li id="s4"><i>4</i>완료! 주소 받기</li>
  </ul>
  <div id="box"></div>
<script>
  var box = document.getElementById('box');
  var STATE = null;
  function step(n, cls) { for (var i = 1; i <= 4; i++) { var li = document.getElementById('s' + i); li.className = i < n ? 'done' : (i === n ? cls || 'now' : ''); if (i < n) li.querySelector('i').textContent = '✓'; } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function run(fn, arg, ok, bad) {
    var r = google.script.run.withSuccessHandler(ok).withFailureHandler(bad || function (e) { showError(e.message || String(e)); });
    arg === undefined ? r[fn]() : r[fn](arg);
  }
  function showError(msg) { box.innerHTML = '<div class="card warn"><b>잠깐 문제가 생겼어요</b><p class="muted" style="margin-top:6px">' + esc(msg) + '</p><button class="btn big" onclick="start()">다시 해 보기</button></div>'; }

  function start() {
    box.innerHTML = '<p class="muted">상태를 확인하고 있어요…</p>';
    run('st_status', undefined, function (st) {
      STATE = st;
      if (!st.frontendOk) { box.innerHTML = '<div class="card warn"><b>배포자 설정이 아직 안 됐어요</b><p class="muted" style="margin-top:6px">Code.gs의 FRONTEND_URL에 GitHub Pages 주소를 적어야 해요. 이 프로그램을 나눠 준 분께 알려 주세요.</p></div>'; return; }
      if (st.deployed) return done(st, false);
      if (!st.hasPw) return askPw();
      setup('');
    });
  }
  function askPw() {
    step(1);
    box.innerHTML = '<form id="f" class="card"><label for="pw">선생님 비밀번호 (4글자 이상)</label><input id="pw" type="password" autocomplete="new-password" autofocus>'
      + '<label for="pw2">한 번 더</label><input id="pw2" type="password" autocomplete="new-password">'
      + '<p class="muted" style="margin-top:8px">선생님 화면에 들어갈 때 써요. 구글 비밀번호와 다르게 정해 주세요.</p>'
      + '<div class="err" id="err"></div><button class="btn primary big" type="submit">시작하기</button></form>';
    document.getElementById('f').onsubmit = function (e) {
      e.preventDefault();
      var a = document.getElementById('pw').value, b = document.getElementById('pw2').value, err = document.getElementById('err');
      if (a.length < 4) { err.textContent = '4글자 이상으로 정해 주세요.'; return; }
      if (a !== b) { err.textContent = '두 비밀번호가 달라요.'; return; }
      setup(a);
    };
  }
  function setup(pw) {
    step(2);
    box.innerHTML = '<p class="muted">폴더와 데이터 시트를 만들고 있어요…</p>';
    run('st_setup', pw, function () { deploy(); });
  }
  var POLL = null;
  function deploy() {
    step(3);
    document.querySelector('.steps').style.display = 'none';
    document.getElementById('lead').textContent = '마지막 단계예요. 아래 4번만 차례대로 눌러 주세요.';
    box.innerHTML = '<p class="muted">구글 정책상 웹 주소는 편집기에서 직접 만들어야 해요. 복사하거나 붙여 넣을 필요는 없어요.</p>'
      + '<div class="g">'
      + '<div class="gs"><i>1</i><div><b>편집기 열기</b><p>버튼을 누르면 새 탭에 편집기가 열려요.</p><button class="btn primary" style="height:40px;margin-top:8px" onclick="openEditor()">편집기 열기</button></div></div>'
      + '<div class="gs"><i>2</i><div><b>오른쪽 위 파란 [배포] → [새 배포]</b><div class="mock"><span class="gb">배포 ▾</span><span class="gm"><span class="on">새 배포</span><span>배포 관리</span><span>테스트 배포</span></span></div></div></div>'
      + '<div class="gs"><i>3</i><div><b>톱니바퀴 → [웹 앱] 고르고 [배포]</b><p>아래 두 칸이 이렇게 되어 있는지만 보고 [배포]를 눌러요. 권한 창이 뜨면 [액세스 승인] → 허용.</p><div class="mock"><span class="gf">실행: <b>나</b></span><span class="gf">액세스: <b>모든 사용자</b></span><span class="gb">배포</span></div></div></div>'
      + '<div class="gs"><i>4</i><div><b>파란 [웹 앱] 주소를 한 번 누르기</b><p>완료 창에 보이는 주소를 누르면 ' + '__APP__' + '이 열리고, 이 창도 자동으로 완료돼요. 복사할 필요 없어요.</p><div class="mock"><span class="gl">https://script.google.com/macros/s/AKfy…/exec</span></div></div></div>'
      + '</div><div class="wait"><i></i>주소가 만들어지길 기다리는 중이에요…</div>'
      + '<details><summary>주소를 눌렀는데 이 창이 그대로예요</summary><p class="muted" style="margin-top:6px">완료 창의 웹 앱 주소 옆 [복사]를 눌러 아래에 붙여 넣어 주세요.</p>'
      + '<input id="mu" placeholder="https://script.google.com/macros/s/…/exec" style="margin-top:8px"><div class="err" id="merr"></div>'
      + '<button class="btn primary big" onclick="reg()">주소 등록하기</button></details>';
    if (POLL) clearInterval(POLL);
    POLL = setInterval(function () {
      run('st_status', undefined, function (st) { if (st.deployed) { clearInterval(POLL); POLL = null; done(st, true); } }, function () {});
    }, 3000);
  }
  function openEditor() {
    run('st_editorUrl', undefined, function (u) { window.open(u, '_blank'); });
  }
  function reg() {
    var v = document.getElementById('mu').value;
    run('st_register', v, function (r) { if (POLL) { clearInterval(POLL); POLL = null; } done(r, true); }, function (e) { document.getElementById('merr').textContent = e.message; });
  }
  function done(st, fresh) {
    STATE = st;
    document.querySelector('.steps').style.display = '';
    step(5);
    document.getElementById('title').textContent = fresh ? '설치가 끝났어요! 🎉' : '내 __APP__';
    document.getElementById('lead').textContent = '아래 주소가 선생님의 __APP__예요. 꼭 즐겨찾기해 두세요.';
    box.innerHTML = '<div class="card ok"><a class="btn primary big" style="margin-top:0" href="' + esc(st.url) + '" target="_blank" rel="noopener">__APP__ 열기</a>'
      + '<div class="url" id="u">' + esc(st.url) + '</div><div class="row"><button class="btn" onclick="cp()">주소 복사</button>'
      + '</div>'
      + '<p class="muted" style="margin-top:10px">처음 열면 방금 정한 선생님 비밀번호를 넣어요. 보드를 만들면 학생용 QR이 바로 나와요.</p></div>';
  }
  function cp() {
    var t = document.createElement('textarea'); t.value = STATE.url; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) {}
    t.remove();
    var b = event.target; b.textContent = '복사했어요'; setTimeout(function () { b.textContent = '주소 복사'; }, 1500);
  }
  start();
</script>
</body></html>
`;

const UPDATE_HTML = String.raw`<!DOCTYPE html>
<html><head><meta charset="utf-8"><base target="_top">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Noto Sans KR", "Malgun Gothic", sans-serif; color: #1E2350; padding: 6px 4px; font-size: 14.5px; line-height: 1.6; word-break: keep-all; }
  h1 { font-size: 21px; font-weight: 900; }
  .lead { color: #5B6190; margin-top: 4px; }
  .g { margin-top: 14px; display: grid; gap: 10px; }
  .gs { display: grid; grid-template-columns: 30px 1fr; gap: 10px; background: #F2F4FA; border-radius: 14px; padding: 12px; }
  .gs.done { background: #EEFAF3; }
  .gs > i { width: 30px; height: 30px; border-radius: 10px 10px 10px 3px; background: #3A47B8; color: #fff; display: grid; place-items: center; font-style: normal; font-weight: 900; }
  .gs.done > i { background: #2E9E6A; }
  .gs b { display: block; }
  .gs p { font-size: 13px; color: #5B6190; margin-top: 2px; }
  .gs p b { display: inline; color: #1E2350; }
  .mock { display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; flex-wrap: wrap; font-family: Arial, sans-serif; }
  .mock b { display: inline; }
  .gb { background: #1a73e8; color: #fff; border-radius: 4px; padding: 5px 12px; font-size: 13px; font-weight: 700; }
  .gm { background: #fff; border: 1px solid #ddd; border-radius: 4px; font-size: 12.5px; }
  .gm span { display: block; padding: 4px 12px; color: #555; }
  .gm span.on { background: #E8F0FE; color: #1a73e8; font-weight: 700; }
  .gf { font-size: 12px; background: #fff; border: 1px solid #ddd; border-radius: 4px; padding: 4px 8px; }
  .btn { display: inline-flex; align-items: center; height: 40px; padding: 0 16px; border-radius: 12px; background: #3A47B8; color: #fff; font-weight: 700; text-decoration: none; border: 0; cursor: pointer; font-family: inherit; font-size: 14px; margin: 8px 6px 0 0; }
  .btn.sub { background: #fff; color: #1E2350; border: 1.5px solid #DDE1F0; }
  .warn { margin-top: 12px; background: #FFF8E6; border: 1.5px solid #F2B544; border-radius: 12px; padding: 10px 12px; font-size: 13px; }
  .ok { margin-top: 14px; background: #EEFAF3; border: 1.5px solid #2E9E6A; border-radius: 14px; padding: 14px; font-weight: 700; }
  .muted { color: #5B6190; font-size: 13px; }
  .wait { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 13.5px; color: #3A47B8; font-weight: 700; }
  .wait i { width: 10px; height: 10px; border-radius: 50%; background: #3A47B8; animation: p .8s ease-in-out infinite alternate; }
  @keyframes p { to { transform: scale(1.4); } }
</style></head><body>
  <h1>__APP__ 업데이트하기</h1>
  <p class="lead" id="lead">최신 버전을 확인하고 있어요…</p>
  <div id="box"></div>
<script>
  var INFO = null, POLL = null, box = document.getElementById('box');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function copyText(t, btn) {
    var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    var old = btn.textContent; btn.textContent = ok ? '복사했어요 ✓' : '복사 실패: 다시 눌러 주세요'; setTimeout(function () { btn.textContent = old; }, 1800);
  }
  google.script.run.withSuccessHandler(show).withFailureHandler(function (e) {
    box.innerHTML = '<p class="warn">' + esc(e.message || e) + '<br>인터넷 연결을 확인하고 다시 열어 주세요.</p>';
  }).st_updateInfo();
  function show(info) {
    INFO = info;
    if (!info.needCode && !info.needSetup) {
      document.getElementById('lead').textContent = '이미 최신 버전(' + info.localApp + ')이에요. 할 일이 없어요. 🎉';
      return;
    }
    document.getElementById('lead').innerHTML = '지금 <b>' + esc(info.localApp) + '</b> → 새 버전 <b>' + esc(info.remoteApp) + '</b>. 주소와 학생 QR은 그대로예요. 3분이면 끝나요.';
    var n = 0, h = '<div class="g">';
    h += '<div class="gs"><i>' + (++n) + '</i><div><b>편집기 열기</b><a class="btn" href="' + esc(info.editorUrl) + '" target="_blank" rel="noopener">편집기 열기</a></div></div>';
    if (info.needCode) h += '<div class="gs"><i>' + (++n) + '</i><div><b>Code.gs 바꾸기</b><p>아래 버튼으로 복사 → 편집기 왼쪽 <b>Code.gs</b> 클릭 → 코드 칸 클릭 → Ctrl+A → Ctrl+V → Ctrl+S</p><button class="btn" onclick="copyText(INFO.code, this)">새 Code.gs 복사</button></div></div>';
    if (info.needSetup) h += '<div class="gs"><i>' + (++n) + '</i><div><b>Setup.gs 바꾸기</b><p>복사 → 편집기 왼쪽 <b>Setup.gs</b> 클릭 → Ctrl+A → Ctrl+V → Ctrl+S</p><button class="btn" onclick="copyText(INFO.setup, this)">새 Setup.gs 복사</button></div></div>';
    h += '<div class="gs"><i>' + (++n) + '</i><div><b>[배포] → [배포 관리] → 연필 → 새 버전 → [배포]</b><div class="mock"><span class="gb">배포 ▾</span><span class="gm"><span>새 배포</span><span class="on">배포 관리</span></span><span class="gf">✏️</span><span class="gf">버전: <b>새 버전</b></span><span class="gb">배포</span></div></div></div>';
    h += '</div><p class="warn">⚠ [새 배포]가 아니라 <b>[배포 관리]</b>예요. [새 배포]를 누르면 주소가 바뀌어 학생 QR이 안 맞게 돼요.</p>';
    h += '<div class="wait" id="wait"><i></i>새 버전이 돌아가기 시작하면 여기에 바로 알려 드릴게요…</div>';
    box.innerHTML = h;
    POLL = setInterval(check, 5000);
  }
  function check() {
    google.script.run.withSuccessHandler(function (v) {
      if (v && v === INFO.remoteApp) {
        clearInterval(POLL);
        document.getElementById('wait').outerHTML = '<div class="ok">업데이트가 끝났어요! 🎉 지금 주소에서 새 버전(' + esc(v) + ')이 돌아가고 있어요. 이 창은 닫아도 돼요.</div>';
      }
    }).st_liveVersion();
  }
</script>
</body></html>`;

// 시작 버튼 그림 (PNG)
const BUTTON_PNG = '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';
