/* 모담 설치·업데이트 안내
 * 선생님이 구글 화면을 따라 누를 수 있게, 단계마다 그림(움직이는 안내)과 짧은 설명을 보여 줘요.
 * - 설치 안내 페이지(?install): 왼쪽 단계 목록 + 오른쪽 그림 안내
 * - 떠 있는 안내창: 크롬·엣지에서는 구글 화면 위에 작은 안내창을 띄워 함께 볼 수 있어요
 * - 설치가 끝나면(웹 앱 주소를 누르면) 이 안내 화면도 저절로 "완료"로 바뀌어요
 * - 업데이트 도우미: 새 코드 복사 → 붙여 넣기 → 배포 관리에서 새 버전
 */
(function () {
  const CFG = window.DORAN_CONFIG || {};
  const BN = (CFG.brand && CFG.brand.name) || '모담';
  const DONE_KEY = 'modam:installed';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // 스크립트 공유 주소(…/d/ID/edit)는 바로 "개요" 화면(…/home/projects/ID)으로 열어요. 거기서 오른쪽 위 [사본 만들기]만 누르면 돼요.
  const copyUrl = () => {
    const u = CFG.copyUrl || CFG.templateCopyUrl || '';
    const m = u.match(/script\.google\.com\/(?:d|home\/projects)\/([A-Za-z0-9_-]{20,})/);
    return m ? 'https://script.google.com/home/projects/' + m[1] : u;
  };
  const kind = () => CFG.copyKind === 'sheet' ? 'sheet' : 'script';
  const media = n => (CFG.guideMedia || {})[n] || '';

  // ── 단계별 움직이는 안내 그림 (실제 화면 녹화 GIF가 있으면 그걸 보여 줘요: config.guideMedia)
  const ring = '<i class="gm-ring" aria-hidden="true"></i><i class="gm-hand" aria-hidden="true">👆</i>';
  const win = (title, body) => '<div class="gm"><div class="gm-top"><i></i><i></i><i></i><span>' + title + '</span></div><div class="gm-body">' + body + '</div></div>';
  const MOCK = {
    copyScript: () => win('script.google.com', '<div class="gm-ed"><div class="gm-rail"><span class="gm-ico on">ⓘ</span><span class="gm-ico">‹›</span><span class="gm-ico">⏱</span></div>'
      + '<div class="gm-main"><div class="gm-bar"><b>개요</b><span class="gm-ro">' + BN + ' 프로그램</span><span class="gm-sp"></span><span class="gm-icobtn tg"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"/></svg>' + ring + '<em class="gm-tip">사본 만들기</em></span><span class="gm-ico">☆</span></div>'
      + '<div class="gm-code"><i></i><i style="width:70%"></i><i style="width:85%"></i><i style="width:50%"></i></div></div></div>'),
    copySheet: () => win('docs.google.com', '<div class="gm-dlg"><b>문서를 복사하시겠어요?</b><p>' + BN + ' 시작하기 사본</p><span class="gm-btn tg">사본 만들기' + ring + '</span></div>'),
    openScript: () => win('docs.google.com', '<div class="gm-menu"><span>파일</span><span>수정</span><span>보기</span><span class="tg">확장 프로그램' + ring + '</span></div><div class="gm-drop"><span>부가기능</span><span>매크로</span><span class="tg2"><b>Apps Script</b>' + ring.replace('gm-ring', 'gm-ring d2').replace('gm-hand', 'gm-hand d2') + '</span></div>'),
    deploy: () => win('script.google.com', '<div class="gm-bar"><b>' + BN + ' 프로그램 사본</b><span class="gm-sp"></span><span class="gm-run">▷ 실행</span><span class="gm-blue tg">배포 ▾' + ring + '</span></div>'
      + '<div class="gm-drop right"><span class="tg2"><b>새 배포</b>' + ring.replace('gm-ring', 'gm-ring d2').replace('gm-hand', 'gm-hand d2') + '</span><span>배포 관리</span><span>배포 테스트</span></div>'),
    webapp: () => win('script.google.com', '<div class="gm-dlg left"><b>새 배포</b><div class="gm-row"><span>유형 선택</span><b>웹 앱 ✓</b></div>'
      + '<div class="gm-row sm"><span>다음 사용자 인증 정보로 실행</span><b>나</b></div><div class="gm-row sm"><span>액세스 권한이 있는 사용자</span><b>모든 사용자</b></div>'
      + '<div class="gm-two"><span class="gm-btn ghost">취소</span><span class="gm-btn tg">배포' + ring + '</span></div></div>'),
    auth: () => win('accounts.google.com', '<div class="gm-pair"><div class="gm-dlg left"><b>새 배포</b><p>웹 앱에서 내 데이터에 대한 액세스 권한 부여를 나에게 요청합니다.</p><span class="gm-btn tg">액세스 승인' + ring + '</span></div>'
      + '<div class="gm-dlg left"><b>When you allow this access, Copy of ' + BN + ' 프로그램 will be able to</b><p>See, edit, create, and delete only the specific Google Drive files you use with this app.</p>'
      + '<div class="gm-two"><span class="gm-btn ghost">Cancel</span><span class="gm-btn tg2">Continue' + ring.replace('gm-ring', 'gm-ring d2').replace('gm-hand', 'gm-hand d2') + '</span></div></div></div>'),
    url: () => win('script.google.com', '<div class="gm-dlg left"><b>새 배포</b><div class="gm-row sm"><span>배포 ID</span><b>AKfy…</b></div>'
      + '<div class="gm-row sm col"><span>웹 앱</span><a class="gm-link tg">https://script.google.com/macros/s/…/exec' + ring + '</a></div><span class="gm-wait20">⏳ 누르고 20초쯤 기다리기</span>'
      + '<span class="gm-btn tg2">여기를 누르면 ' + BN + '으로 이동합니다' + ring.replace('gm-ring', 'gm-ring d2').replace('gm-hand', 'gm-hand d2') + '</span></div>'),
    paste: () => win('script.google.com', '<div class="gm-ed"><div class="gm-main"><div class="gm-bar"><b>Code.gs</b><span class="gm-sp"></span><span class="gm-key tg">Ctrl + A → Ctrl + V → Ctrl + S' + ring + '</span></div><div class="gm-code"><i></i><i style="width:70%"></i><i style="width:85%"></i><i style="width:50%"></i></div></div></div>'),
    manage: () => win('script.google.com', '<div class="gm-bar"><span class="gm-sp"></span><span class="gm-blue tg">배포 ▾' + ring + '</span></div><div class="gm-drop right"><span>새 배포</span><span class="tg2"><b>배포 관리</b>' + ring.replace('gm-ring', 'gm-ring d2').replace('gm-hand', 'gm-hand d2') + '</span></div>'),
    version: () => win('script.google.com', '<div class="gm-dlg left"><b>배포 관리</b><div class="gm-row"><span>웹 앱</span><span class="gm-gear tg">✏️' + ring + '</span></div><div class="gm-row"><span>버전</span><b class="tg2">새 버전 ▾' + ring.replace('gm-ring', 'gm-ring d2').replace('gm-hand', 'gm-hand d2') + '</b></div><span class="gm-btn tg3">배포' + ring.replace('gm-ring', 'gm-ring d3').replace('gm-hand', 'gm-hand d3') + '</span></div>')
  };

  function steps() {
    const url = copyUrl();
    const open = url ? '<a class="btn primary big gs-go" href="' + esc(url) + '" target="_blank" rel="noopener">구글에서 사본 만들기 열기 ↗</a>' : '<div class="banner warn">배포자가 config.js에 copyUrl(사본 주소)을 적으면 이 버튼이 열려요.</div>';
    const list = kind() === 'script' ? [
      { m: 'copyScript', t: '사본 만들기', d: '아래 버튼을 누르면 구글 화면이 열려요. <b>오른쪽 위 겹친 종이 모양 아이콘</b>(마우스를 올리면 "사본 만들기")만 누르면 돼요. 내 계정에 ' + esc(BN) + ' 프로그램이 생기고 편집기가 열려요.', act: open },
      { m: 'deploy', t: '[배포] → [새 배포]', d: '편집기 오른쪽 위 파란 <b>[배포]</b>를 누르고 <b>[새 배포]</b>를 골라요. 편집기 첫 화면에도 같은 안내가 적혀 있어요.' }
    ] : [
      { m: 'copySheet', t: '사본 만들기', d: '아래 버튼으로 구글 화면을 열고 파란 <b>[사본 만들기]</b>를 눌러요.', act: open },
      { m: 'openScript', t: 'Apps Script 열기', d: '열린 시트 위쪽 메뉴 <b>[확장 프로그램] → [Apps Script]</b>를 눌러요.' },
      { m: 'deploy', t: '[배포] → [새 배포]', d: '편집기 오른쪽 위 파란 <b>[배포]</b>를 누르고 <b>[새 배포]</b>를 골라요.' }
    ];
    return list.concat([
      { m: 'webapp', t: '[배포] 누르기', d: '웹 앱과 "모든 사용자"는 이미 맞춰져 있어요. 아래 파란 <b>[배포]</b>만 누르면 돼요.' },
      { m: 'auth', t: '[액세스 승인] → [Continue]', d: '<b>[액세스 승인]</b> → 내 계정 고르기 → <b>[Continue(계속)]</b>. 영어 화면이 나와도 괜찮아요. "이 앱에서 쓰는 드라이브 파일만" 다룬다는 뜻이에요.' },
      { m: 'url', t: '웹 앱 주소 누르고 기다리기', d: '마지막 창의 <b>웹 앱</b> 주소(…/exec)를 눌러요. 처음 한 번은 폴더와 샘플 보드를 만드느라 <b>20초쯤</b> 걸려요. 그다음 <b>[여기를 누르면 ' + esc(BN) + '으로 이동합니다]</b>를 누르면 끝!' }
    ]);
  }
  const UPD = [
    { m: 'paste', t: '새 코드 붙여 넣기', d: '[편집기 열기]로 내 ' + esc(BN) + ' 프로그램을 열고, <b>Code.gs</b>에서 <b>Ctrl+A</b>(전체 선택) → <b>Ctrl+V</b>(붙여 넣기) → <b>Ctrl+S</b>(저장).' },
    { m: 'manage', t: '[배포] → [배포 관리]', d: '오른쪽 위 <b>[배포]</b> → <b>[배포 관리]</b>. ⚠ [새 배포]를 누르면 주소가 바뀌니 꼭 [배포 관리]예요.' },
    { m: 'version', t: '✏️ → [새 버전] → [배포]', d: '연필(✏️) → 버전에서 <b>[새 버전]</b> → <b>[배포]</b>. 주소와 학생 QR은 그대로예요.' }
  ];
  const mockOf = (s, n) => media(s.m) ? '<img class="gm-gif" src="' + esc(media(s.m)) + '" alt="' + esc(s.t) + ' 화면 녹화">' : MOCK[s.m]();

  // ── 단계 화면 하나 (설치 페이지·떠 있는 안내창 공통)
  function stepView(list, i, compact) {
    const s = list[i];
    return '<div class="gs-cur' + (compact ? ' compact' : '') + '"><div class="gs-num">' + (i + 1) + ' / ' + list.length + '</div><h3>' + s.t + '</h3>'
      + '<div class="gs-mock">' + mockOf(s, i) + '</div><p class="gs-d">' + s.d + '</p>' + (s.act || '')
      + '<div class="gs-nav"><button class="btn" data-g="prev"' + (i === 0 ? ' disabled' : '') + '>이전</button>'
      + (i < list.length - 1 ? '<button class="btn primary" data-g="next">다 했어요, 다음 ›</button>' : '<span class="gs-wait"><span class="spin"></span>주소를 누르면 여기도 "완료"로 바뀌어요</span>') + '</div></div>';
  }
  function doneView(compact) {
    return '<div class="gs-cur done' + (compact ? ' compact' : '') + '"><div class="gs-party" aria-hidden="true">🎉</div><h3>설치가 끝났어요!</h3>'
      + '<p class="gs-d">새로 열린 ' + esc(BN) + ' 화면을 <b>즐겨찾기</b> 해 두세요. "샘플 보드"에서 먼저 둘러볼 수 있어요. 주소를 잃어버려도 드라이브 <b>"' + esc(BN) + '" 폴더 → "내 ' + esc(BN) + ' 주소" 문서</b>에 적혀 있어요.</p></div>';
  }

  // ── 떠 있는 안내창 (Document Picture-in-Picture: 크롬·엣지)
  let pip = null;
  const canPip = () => 'documentPictureInPicture' in window;
  async function openPip(list, getI, setI) {
    if (!canPip()) return false;
    if (pip && !pip.closed) { pip.focus(); return true; }
    pip = await window.documentPictureInPicture.requestWindow({ width: 380, height: 600 });
    const d = pip.document;
    d.title = BN + ' 설치 안내';
    const link = d.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('css/style.css', location.href).href; d.head.appendChild(link);
    const font = d.createElement('link'); font.rel = 'stylesheet'; font.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;900&display=swap'; d.head.appendChild(font);
    d.body.className = 'gs-pip';
    const draw = () => { d.body.innerHTML = '<div class="gs-pip-in">' + (localStorage.getItem(DONE_KEY + ':now') ? doneView(true) : stepView(list, getI(), true)) + '</div>'; };
    d.body.addEventListener('click', e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      setI(getI() + (b.dataset.g === 'next' ? 1 : -1));
    });
    pip.addEventListener('pagehide', () => { pip = null; });
    pip.__draw = draw; draw();
    return true;
  }

  // ── 설치 안내 페이지 (?install)
  function renderInstall(app, logo, opt) {
    document.title = BN + ' 설치 안내';
    try { localStorage.removeItem(DONE_KEY + ':now'); } catch (e) { /* 무시 */ }
    const list = steps(); let i = 0;
    const startedAt = Date.now();
    app.innerHTML = '<div class="gs-page"><header class="gs-head">' + logo + '<a class="btn ghost" href="./">처음으로</a></header>'
      + '<div class="gs-hero"><h1>1분이면 내 ' + esc(BN) + '이 생겨요</h1><p>구글 화면에서 <b>' + list.length + '번</b>만 따라 누르면 돼요. 프로그램을 깔 필요가 없어요.</p>'
      + (canPip() ? '<small>🪟 이 안내가 작은 창으로 구글 화면 위에 함께 떠 있어요. 보면서 따라 하세요. ' + (opt && opt.pip ? '' : '<button class="lnk" data-g="pip">안내창 띄우기</button>') + '</small>'
        : '<small>💡 화면 나누기: <b>윈도우 키 + ←</b>로 이 창을 왼쪽에, 구글 창은 <b>윈도우 키 + →</b>로 오른쪽에 두면 보면서 따라 하기 편해요.</small>')
      + '</div><div class="gs-grid"><ol class="gs-list" id="gsList"></ol><div id="gsCur"></div></div>'
      + '<p class="gs-foot">⚠ 휴대폰에서는 설치할 수 없어요. PC(크롬·엣지·웨일)에서 열어 주세요. 설치가 끝나면 휴대폰·태블릿 어디서든 쓸 수 있어요.</p></div>';
    const draw = () => {
      const done = !!localStorage.getItem(DONE_KEY + ':now');
      $('#gsList').innerHTML = list.map((s, n) => '<li class="' + (done || n < i ? 'done' : n === i ? 'now' : '') + '"><button data-go="' + n + '"><b>' + s.t + '</b></button></li>').join('');
      $('#gsCur').innerHTML = done ? doneView(false) : stepView(list, i, false);
      if (pip && pip.__draw) pip.__draw();
    };
    const setI = n => { i = Math.max(0, Math.min(list.length - 1, n)); draw(); };
    function $(s) { return app.querySelector(s); }
    app.addEventListener('click', async e => {
      const g = e.target.closest('[data-g]'), go = e.target.closest('[data-go]');
      if (go) return setI(Number(go.dataset.go));
      if (!g) return;
      if (g.dataset.g === 'pip') { openPip(list, () => i, setI).catch(() => { /* 안 되면 이 페이지로 안내 */ }); return; }
      setI(i + (g.dataset.g === 'next' ? 1 : -1));
    });
    // 메인 페이지에서 설치 안내로 들어왔다면, 그 클릭으로 안내창을 바로 띄워요 (크롬·엣지)
    if (opt && opt.pip && canPip() && !pip) openPip(list, () => i, setI).catch(() => { /* 안 되면 이 페이지로 안내 */ });
    window.addEventListener('storage', e => {
      if (e.key === DONE_KEY && Number(e.newValue) > startedAt) {
        try { localStorage.setItem(DONE_KEY + ':now', '1'); } catch (err) { /* 무시 */ }
        draw();
        if (pip) setTimeout(() => { try { pip.close(); } catch (err) { /* 무시 */ } }, 8000);
      }
    });
    draw();
  }

  // ── 업데이트 도우미 (모달 안)
  function updateHtml(ctx) {
    const edit = ctx.scriptId ? 'https://script.google.com/d/' + encodeURIComponent(ctx.scriptId) + '/edit' : 'https://script.google.com/home';
    return '<h2>업데이트 도우미</h2><p class="muted" style="line-height:1.7;margin-bottom:14px">지금 ' + esc(ctx.from) + ' → 새 버전 ' + esc(ctx.to) + '. 3분이면 끝나고, 주소와 학생 QR은 그대로예요.</p>'
      + '<div class="row" style="margin-bottom:16px"><button class="btn primary" data-act="upd-copy">① 새 코드 복사</button><a class="btn" href="' + esc(edit) + '" target="_blank" rel="noopener">② 편집기 열기 ↗</a></div>'
      + '<div class="gs-upd">' + UPD.map((s, n) => '<div class="gs-ucard"><div class="gs-mock sm">' + mockOf(s, n) + '</div><div><b>' + (n + 2) + '. ' + s.t + '</b><p>' + s.d + '</p></div></div>').join('') + '</div>'
      + '<div class="gs-wait" id="updWait" style="margin-top:14px"><span class="spin"></span>배포가 끝나면 여기서 저절로 확인해요…</div>';
  }

  // ── 선생님 브라우저에서 AI를 바로 불러요 (프로그램에 외부 연결 권한이 없어서)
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

  window.ModamGuide = { renderInstall: renderInstall, updateHtml: updateHtml, ai: ai, DONE_KEY: DONE_KEY, steps: steps };
})();
