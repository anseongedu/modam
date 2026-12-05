/* 모담 자동 설치·업데이트
 * 선생님 구글 계정에 모담 프로그램(Apps Script)을 만들고, 코드를 넣고, 웹 앱으로 배포해요.
 * 선생님이 하는 일: [구글로 설치] → (처음 한 번) Apps Script API 켜기 → 마지막 [허용].
 * 모든 요청은 선생님 브라우저에서 구글로 바로 가요. 중간 서버는 없어요.
 */
(function () {
  const CFG = window.DORAN_CONFIG || {};
  const API_BASE = 'https://script.googleapis.com/v1/projects';
  const SCOPES = ['https://www.googleapis.com/auth/script.projects', 'https://www.googleapis.com/auth/script.deployments'];
  const SETTINGS_URL = 'https://script.google.com/home/usersettings';
  const PROG_KEY = 'modam:install';
  const MANIFEST = {
    timeZone: 'Asia/Seoul',
    runtimeVersion: 'V8',
    exceptionLogging: 'STACKDRIVER',
    dependencies: { enabledAdvancedServices: [
      { userSymbol: 'Sheets', serviceId: 'sheets', version: 'v4' },
      { userSymbol: 'Drive', serviceId: 'drive', version: 'v3' }
    ] },
    webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' },
    oauthScopes: ['https://www.googleapis.com/auth/drive.file']
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const store = {
    get: () => { try { return JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); } catch (e) { return null; } },
    set: v => { try { localStorage.setItem(PROG_KEY, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 브라우저 */ } },
    del: () => { try { localStorage.removeItem(PROG_KEY); } catch (e) { /* 무시 */ } }
  };
  const version = () => {
    const m = String(window.DORAN_BACKEND_SRC || '').match(/const APP_VERSION = '([^']+)'/);
    return m ? m[1] : CFG.latestBackend || '';
  };

  let gisPromise = null;
  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gisPromise = null; rej(new Error('구글 로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  function getToken() {
    return loadGis().then(() => new Promise((res, rej) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: CFG.googleClientId,
        scope: SCOPES.join(' '),
        callback: t => {
          if (t.error) return rej(new Error('구글 로그인이 끝나지 않았어요. 다시 눌러 주세요.'));
          if (!google.accounts.oauth2.hasGrantedAllScopes(t, SCOPES[0], SCOPES[1])) {
            return rej(new Error('권한 창에서 체크 칸이 비어 있었어요. 다시 눌러서 모든 칸에 체크해 주세요.'));
          }
          res(t.access_token);
        },
        error_callback: e => rej(new Error(e && e.type === 'popup_closed'
          ? '로그인 창이 닫혔어요. 다시 눌러 주세요.'
          : '로그인 창이 열리지 않았어요. 브라우저의 팝업 차단을 꺼 주세요.'))
      });
      client.requestAccessToken();
    }));
  }

  async function gapi(token, method, path, body) {
    const r = await fetch(API_BASE + path, {
      method: method,
      headers: Object.assign({ Authorization: 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (j.error && j.error.message) || ('HTTP ' + r.status);
      const err = new Error(msg);
      err.apiOff = /usersettings|has not enabled|not been used|is disabled/i.test(msg);
      err.status = r.status;
      throw err;
    }
    return j;
  }

  function files() {
    return { files: [
      { name: 'Code', type: 'SERVER_JS', source: String(window.DORAN_BACKEND_SRC || '') },
      { name: 'appsscript', type: 'JSON', source: JSON.stringify(MANIFEST, null, 2) }
    ] };
  }

  /* 설치: 이어서 할 수 있게 단계마다 기록해 둬요 */
  async function install(token, onStep) {
    const st = store.get() || {};
    if (!st.scriptId) {
      onStep('make');
      const p = await gapi(token, 'POST', '', { title: (CFG.brand && CFG.brand.name || '모담') + ' 프로그램 (지우지 마세요)' });
      st.scriptId = p.scriptId; st.deployId = ''; st.url = ''; store.set(st);
    }
    if (!st.url) {
      onStep('code');
      await gapi(token, 'PUT', '/' + st.scriptId + '/content', files());
      onStep('deploy');
      const v = await gapi(token, 'POST', '/' + st.scriptId + '/versions', { description: '모담 ' + version() });
      const d = await gapi(token, 'POST', '/' + st.scriptId + '/deployments', { versionNumber: v.versionNumber, manifestFileName: 'appsscript', description: '모담' });
      const ep = (d.entryPoints || []).find(e => e.entryPointType === 'WEB_APP');
      st.deployId = d.deploymentId;
      st.url = ep && ep.webApp && ep.webApp.url || ('https://script.google.com/macros/s/' + d.deploymentId + '/exec');
      store.set(st);
    }
    return st;
  }

  /* 업데이트: 코드 바꾸기 → 새 버전 → 같은 배포에 연결 (주소·QR 그대로) */
  async function update(info) {
    const token = await getToken();
    await gapi(token, 'PUT', '/' + info.scriptId + '/content', files());
    const v = await gapi(token, 'POST', '/' + info.scriptId + '/versions', { description: '모담 ' + version() });
    await gapi(token, 'PUT', '/' + info.scriptId + '/deployments/' + info.deployId, {
      deploymentConfig: { scriptId: info.scriptId, versionNumber: v.versionNumber, manifestFileName: 'appsscript', description: '모담' }
    });
    return version();
  }

  /* 선생님 브라우저에서 AI를 바로 불러요 (자동 설치 프로그램은 외부 연결 권한이 없어서) */
  async function ai(s, prompt) {
    const model = s.model || ({ gemini: 'gemini-3.5-flash-lite', claude: 'claude-sonnet-5-5', openai: 'gpt-6-luna' })[s.provider];
    let r, b;
    if (s.provider === 'claude') {
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': s.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: model, max_tokens: 3000, messages: [{ role: 'user', content: prompt }] }) });
      b = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('Claude 오류: ' + ((b.error && b.error.message) || r.status));
      return { text: (b.content || []).map(c => c.text || '').join('').trim(), model: model };
    }
    if (s.provider === 'openai') {
      r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.key },
        body: JSON.stringify({ model: model, messages: [{ role: 'user', content: prompt }] }) });
      b = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('ChatGPT 오류: ' + ((b.error && b.error.message) || r.status));
      return { text: (((b.choices || [])[0] || {}).message || {}).content || '', model: model };
    }
    r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }) });
    b = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('Gemini 오류: ' + ((b.error && b.error.message) || r.status));
    const parts = (((b.candidates || [])[0] || {}).content || {}).parts || [];
    return { text: parts.map(p => p.text || '').join('').trim(), model: model };
  }

  /* 설치 화면 */
  function render(app, logo) {
    document.title = '설치하기 - ' + (CFG.brand && CFG.brand.name || '모담');
    const BN = esc(CFG.brand && CFG.brand.name || '모담');
    const prog = store.get();
    app.innerHTML = '<div class="center"><div class="panel inst">' + logo
      + '<h1>내 ' + BN + ' 만들기</h1>'
      + '<p class="muted" style="line-height:1.7;margin-top:6px">선생님 구글 계정에 ' + BN + ' 프로그램을 만들어요. 글과 사진은 모두 선생님 드라이브에만 저장돼요.</p>'
      + '<ol class="inst-steps">'
      + '<li id="st1"><b>구글로 설치하기</b><span>계정을 고르고 [허용]을 눌러요.</span></li>'
      + '<li id="st2"><b>자동으로 만드는 중</b><span>프로그램 만들기 → 코드 넣기 → 배포</span></li>'
      + '<li id="st3"><b>마지막으로 [허용] 한 번</b><span>' + BN + '이 드라이브에 폴더를 만들 수 있게 허락해요.</span></li>'
      + '</ol>'
      + '<div id="instBox">'
      + (CFG.googleClientId
        ? '<button class="btn primary big" id="instGo">' + (prog && prog.url ? '이어서 설치하기' : '구글로 설치하기') + '</button>'
        : '<div class="banner warn">아직 자동 설치를 준비하고 있어요. 배포자가 config.js에 googleClientId를 적으면 열려요.</div>')
      + '</div><div class="err" id="instErr"></div>'
      + (CFG.templateCopyUrl ? '<p class="muted" style="font-size:13px;margin-top:18px">자동 설치가 안 되면 <a href="' + esc(CFG.templateCopyUrl) + '" target="_blank" rel="noopener">시트 사본으로 설치하는 방법</a>도 있어요.</p>' : '')
      + '</div></div>';
    const box = app.querySelector('#instBox'), errEl = app.querySelector('#instErr');
    const mark = (n, state) => { const li = app.querySelector('#st' + n); if (li) li.className = state; };
    const finish = st => {
      mark(1, 'done'); mark(2, 'done'); mark(3, 'now');
      box.innerHTML = '<a class="btn primary big" id="instLast" href="' + esc(st.url) + '">마지막: [허용] 누르러 가기</a>'
        + '<p class="muted" style="font-size:13px;line-height:1.7;margin-top:10px">구글 화면에서 <b>계정 선택 → [허용]</b>을 누르면 ' + BN + '이 열려요. 열린 주소를 즐겨찾기 해 두세요.</p>'
        + '<p style="font-size:13px;margin-top:6px"><button class="lnk" id="instReset">처음부터 다시 설치하기</button></p>';
      app.querySelector('#instLast').addEventListener('click', () => { const s = store.get() || {}; s.opened = true; store.set(s); });
      app.querySelector('#instReset').addEventListener('click', () => { store.del(); render(app, logo); });
    };
    if (prog && prog.url) { finish(prog); return; }
    const go = async () => {
      errEl.textContent = '';
      const btn = box.querySelector('button'); if (btn) btn.disabled = true;
      try {
        mark(1, 'now');
        const token = await getToken();
        mark(1, 'done'); mark(2, 'now');
        const label = { make: '프로그램 만드는 중…', code: '코드 넣는 중…', deploy: '배포하는 중…' };
        const st = await install(token, k => { box.innerHTML = '<div class="inst-wait"><span class="spin"></span>' + label[k] + '</div>'; });
        finish(st);
      } catch (e) {
        if (e.apiOff) {
          mark(1, 'done'); mark(2, 'now');
          box.innerHTML = '<div class="banner" style="display:block;line-height:1.75"><b>처음 한 번만:</b> 구글 설정에서 스위치 하나를 켜야 해요.<br>'
            + '① 아래 [설정 열기] → ② <b>"Google Apps Script API"</b> 오른쪽 스위치를 <b>사용</b>으로 → ③ 이 화면으로 돌아와 [계속하기]</div>'
            + '<div class="row" style="margin-top:12px"><a class="btn" href="' + SETTINGS_URL + '" target="_blank" rel="noopener">설정 열기</a><button class="btn primary" id="instGo">계속하기</button></div>';
          box.querySelector('#instGo').addEventListener('click', go);
          errEl.textContent = '';
          return;
        }
        box.innerHTML = '<button class="btn primary big" id="instGo">다시 시도하기</button>';
        box.querySelector('#instGo').addEventListener('click', go);
        errEl.textContent = e.message || String(e);
      }
    };
    const b0 = box.querySelector('#instGo'); if (b0) b0.addEventListener('click', go);
  }

  window.ModamInstall = { render: render, update: update, ai: ai, reset: store.del, MANIFEST: MANIFEST, SCOPES: SCOPES };
})();
