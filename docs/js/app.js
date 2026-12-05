/* 모담 — 화면 (이름과 문구는 config.js의 brand에서 바꿔요) */
(function () {
  'use strict';
  const CFG = window.DORAN_CONFIG;
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const PIC = ['🍎', '🐶', '⭐', '🌈', '🚗', '🍦', '🌻', '🐟', '🎈', '🍩'];
  const ANIMALS = [['토끼', '🐰'], ['여우', '🦊'], ['고래', '🐳'], ['곰', '🐻'], ['거북', '🐢'], ['펭귄', '🐧'], ['고양이', '🐱'], ['부엉이', '🦉'], ['호랑이', '🐯'], ['판다', '🐼'], ['사자', '🦁'], ['돌고래', '🐬'], ['병아리', '🐤'], ['개구리', '🐸'], ['코알라', '🐨'], ['다람쥐', '🐿️'], ['나비', '🦋'], ['꿀벌', '🐝'], ['강아지', '🐶'], ['유니콘', '🦄']];
  const ADJ = ['별빛', '구름', '바다', '꿀단지', '느림보', '얼음', '낮잠', '책벌레', '번개', '햇살', '무지개', '솜사탕', '콩콩', '반짝', '새벽', '달빛', '초록', '용감한', '수줍은', '씩씩한'];
  const EMOJIS = ANIMALS.map(a => a[1]);
  const S = { teacher: null, student: null, mode: null, boardId: null, board: null, posts: [], hiddenCount: 0, me: null, poll: null, sig: '', boardSig: '', modal: null, media: new Map(), rosters: null };

  // ───────── 작은 도구들 ─────────
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>',
    pdf: '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 14h6M10 17h4"/></svg>',
    ai: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 7.5v6M7.5 10.5h6"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    image: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M21 16l-5-5-8 8"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>'
  };
  const BN = CFG.brand.name;
  const logo = tag => '<div class="logo"><div class="logo-mark"><i></i><i></i></div><div><div class="logo-word">' + esc(BN) + '</div>' + (tag ? '<div class="logo-tag">' + esc(CFG.brand.tagline) + '</div>' : '') + '</div></div>';
  const spinner = () => '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const fmtDate = s => { const d = new Date(s); return isNaN(d) ? '' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
  const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const studentLink = id => API.mode === 'demo'
    ? location.origin + location.pathname + location.search + '#b=' + encodeURIComponent(id)
    : location.origin + location.pathname + '?s=' + encodeURIComponent(API.sid) + '&b=' + encodeURIComponent(id);
  const boardParam = () => params.get('b') || decodeURIComponent((location.hash.match(/^#b=([^&]+)/) || [])[1] || '') || null;
  const rnd = a => a[Math.floor(Math.random() * a.length)];

  function toast(msg, ms) {
    const t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2600);
  }
  function openModal(html, opt) {
    opt = opt || {};
    closeModal();
    const bg = document.createElement('div');
    bg.className = 'modal-bg' + (opt.sheet ? ' sheet-bg' : '');
    bg.innerHTML = '<div class="modal' + (opt.wide ? ' wide' : '') + '" role="dialog" aria-modal="true"><button class="close" data-act="close-modal" aria-label="닫기">×</button>' + html + '</div>';
    bg.addEventListener('mousedown', e => { if (e.target === bg) closeModal(); });
    document.body.appendChild(bg);
    S.modal = bg;
    const f = bg.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 30);
    return bg.querySelector('.modal');
  }
  function closeModal() { if (S.modal) { S.modal.remove(); S.modal = null; } if (S.rec) { try { S.rec.stop(); } catch (e) {} S.rec = null; } }
  function confirmBox(msg, okText) {
    return new Promise(res => {
      const m = openModal('<h2>' + esc(msg) + '</h2><div class="foot"><button class="btn" data-x="no">취소</button><button class="btn primary" data-x="yes">' + esc(okText || '확인') + '</button></div>');
      m.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { closeModal(); res(b.dataset.x === 'yes'); } });
    });
  }
  async function call(action, data) {
    try { return await API.call(action, data); }
    catch (e) {
      if (e.expired && S.mode !== 'student' && S.teacher && S.teacher.key && !(data && data._retried)) {
        try {
          const r = await API.call('teacherLogin', { key: S.teacher.key });
          S.teacher.token = r.token; S.teacher.version = r.version; API.store.set(API.key('teacher'), S.teacher);
          return await API.call(action, Object.assign({}, data, { token: r.token, _retried: true }));
        } catch (e2) { e = e2; }
      }
      if (e.expired) {
        if (S.mode === 'student') { API.store.del(API.key('b:' + S.boardId)); toast('다시 들어와 주세요.'); setTimeout(route, 600); }
        else { API.store.del(API.key('teacher')); toast('다시 로그인해 주세요.'); setTimeout(route, 600); }
      }
      throw e;
    }
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg || '복사했어요.'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(msg || '복사했어요.'); } catch (e2) { toast('복사하지 못했어요. 직접 선택해서 복사해 주세요.'); }
      ta.remove();
    }
  }
  const tToken = () => S.teacher && S.teacher.token;

  // ───────── 길 찾기 ─────────
  async function route() {
    stopPoll(); closeModal();
    window.scrollTo(0, 0);
    applyTheme(document.body, 'doran');
    if (window.DORAN_FORCE_DEMO && !location.hash) return renderLanding();
    if (params.has('install') && window.ModamGuide) return ModamGuide.renderInstall(app, logo(true));
    if (!API.init(params)) return renderLanding();
    const b = boardParam();
    if (b) return studentFlow(b);
    S.mode = 'teacher';
    S.teacher = API.store.get(API.key('teacher'));
    const km = location.hash.match(/^#k=([^&]+)(&new=1)?/);
    if (km) {
      const key = decodeURIComponent(km[1]);
      history.replaceState(null, '', location.pathname + location.search + '#home');
      app.innerHTML = '<div class="center"><div class="panel">' + logo(true) + spinner() + '<p class="muted" style="text-align:center">선생님 화면을 여는 중이에요…</p></div></div>';
      try {
        const r = await API.call('teacherLogin', { key: key });
        S.teacher = { token: r.token, version: r.version, key: key, hasPassword: r.hasPassword };
        API.store.set(API.key('teacher'), S.teacher);
        if (API.mode === 'gas') API.store.set('doran:lastS', API.sid);
        if (km[2]) { S.welcome = true; try { localStorage.setItem('modam:installed', String(Date.now())); } catch (e2) { /* 무시 */ } }
      } catch (e) { API.store.del(API.key('teacher')); S.teacher = null; S.loginMsg = e.message; return renderTeacherLogin(); }
    }
    if (!S.teacher) return renderTeacherLogin();
    const h = (location.hash.slice(1) || 'home').split('/');
    try {
      if (h[0] === 'board' && h[1]) return await teacherBoard(h[1]);
      if (h[0] === 'rosters') return await renderRosters();
      if (h[0] === 'roster') return await renderRosterEdit(h[1]);
      if (h[0] === 'portfolio') return await renderPortfolio();
      if (h[0] === 'ai') return await renderAi(h[1]);
      if (h[0] === 'settings') return await renderSettings();
      return await renderHome();
    } catch (e) {
      if (!e.expired) app.innerHTML = teacherTop('') + '<div class="page"><div class="banner warn">' + esc(e.message) + '</div><a class="btn" href="#home">처음으로</a></div>';
    }
  }

  // ───────── 첫 화면 ─────────
  function renderLanding() {
    const B = CFG.brand;
    document.title = B.name + ', ' + B.tagline;
    const demoHref = window.DORAN_FORCE_DEMO ? '#demo' : '?demo=1';
    const lastS = API.store.get('doran:lastS');
    const installHref = window.DORAN_FORCE_DEMO ? '#install' : '?install';
    const bub = (n, t, who, d) => '<div class="lp-b" style="--c:var(--n' + n + ');--d:' + d + 's"><p>' + t + '</p><span>' + who + '</span></div>';
    const cols = [
      ['더 안전하게', 1, [['학교 앞 횡단보도에 신호등이 생기면 좋겠어요.', '🐰 별빛토끼'], ['어두운 골목길에 가로등을 더 달아 주세요.', '🙈 익명'], ['놀이터 바닥이 깨져 있어요. 사진 찍어 왔어요!', '🦊 구름여우']]],
      ['더 깨끗하게', 3, [['공원에 분리수거함이 두 개 더 있으면 좋겠어요.', '🐻 꿀단지곰'], ['우리 반이 한 달에 한 번 개천 줍기를 하면 어떨까요?', '🐢 느림보거북']]],
      ['더 즐겁게', 2, [['주말에 물건을 나누는 작은 장터가 열리면 좋겠어요!', '🐱 낮잠고양이'], ['친구랑 이야기하며 책 읽는 방이 있으면 좋겠어요.', '🦉 책벌레부엉이']]]
    ];
    let d = 0.15;
    const board = '<div class="lp-win" aria-hidden="true"><div class="lp-bar"><i></i><i></i><i></i><b>우리 동네에 꼭 필요한 것은?</b><span>3학년 2반, 글 27개</span></div><div class="lp-cols">'
      + cols.map(c => '<div><h4><em style="background:var(--n' + c[1] + ')"></em>' + c[0] + '</h4>' + c[2].map(x => { d += 0.18; return bub(c[1], x[0], x[1], d.toFixed(2)); }).join('') + '</div>').join('')
      + '</div><div class="lp-qr"><div class="lp-qrbox">' + qrSvg('https://example.com/modam-demo-board') + '</div><b>QR로 쏙</b><span>계정 없이 닉네임으로 입장</span></div></div>';
    const feat = [
      ['답 가리기', '내 글을 올려야 친구 글이 열려요. 베끼기 없이 저마다의 생각이 모여요.', '<div class="fx-blur"><i></i><i></i><i></i><b>🙈 내 글을 올리면 보여요</b></div>'],
      ['닉네임과 그림 비밀번호', '학생 구글 계정이 필요 없어요. 저학년도 그림 세 개만 누르면 들어와요.', '<div class="fx-pic"><span>🍎</span><span>⭐</span><span>🌈</span></div>'],
      ['선생님만 아는 익명', '친구들에게는 익명, 선생님 화면에는 누가 썼는지 보여요.', '<div class="fx-anon"><span>🙈 익명</span><span class="t">🔒 선생님만 보기: 바다고래</span></div>'],
      ['욕설 거르기', '체크 한 번으로 켜요. 걸린 글은 선생님이 확인한 뒤에만 보여요.', '<div class="fx-flag"><b>검토 대기</b><span>승인</span><span>지우기</span></div>'],
      ['AI로 한눈에', '보드 전체 의견을 묶고, 학생마다 활동을 정리해요. 실명은 보내지 않아요.', '<div class="fx-ai"><i style="width:92%"></i><i style="width:74%"></i><i style="width:84%"></i><i style="width:56%"></i></div>'],
      ['학생별 모아보기 PDF', '여러 보드에 흩어진 한 학생의 글을 학기말에 한 권으로 묶어요.', '<div class="fx-pdf"><i></i><i></i><i></i></div>']
    ];
    const faq = [
      ['정말 무료예요?', '네. ' + B.name + '은 선생님 구글 계정 안에서 돌아가서 운영 서버도, 요금도 없어요. AI 분석만 고른 AI 회사의 API 요금이 들 수 있어요(Gemini는 무료 사용량이 있어요).'],
      ['학생도 구글 계정이 있어야 하나요?', '아니요. QR이나 링크로 들어와 이름이나 닉네임만 넣으면 돼요.'],
      ['보드는 몇 개까지 만들 수 있어요?', '제한이 없어요. 선생님 구글 드라이브 용량만큼 만들 수 있고, 사진은 올리기 전에 자동으로 줄여서 용량을 아껴요.'],
      ['설치하다 "확인하지 않은 앱" 경고가 떠요.', '새 버전은 가장 좁은 권한만 써서 보통은 뜨지 않아요. 예전 방식으로 설치했거나 학교 계정 정책 때문에 뜬다면 [고급] → [이동]을 누르면 돼요. 스크립트는 선생님 계정 안에서만 돌아가요.'],
      ['동시에 몇 명까지 쓸 수 있어요?', '한 반(30명 안팎)이 함께 쓰는 데 맞춰 만들었어요. 새 글은 몇 초 간격으로 자동으로 나타나요.'],
      ['학교 계정에서도 되나요?', '대부분 돼요. 학교 관리자가 Apps Script나 외부 공유를 막아 둔 경우에는 개인 구글 계정으로 설치해 주세요.']
    ];
    app.innerHTML = '<div class="lp">'
      + '<header class="lp-nav"><a class="logo" href="#" data-act="lp-top"><div class="logo-mark"><i></i><i></i></div><div class="logo-word">' + esc(B.name) + '</div></a>'
      + '<nav><a href="#feat" data-act="lp-go">기능</a><a href="#install" data-act="lp-go">1분 설치</a><a href="#safe" data-act="lp-go">안심 안내</a><a href="#faq" data-act="lp-go">자주 묻는 질문</a></nav>'
      + (lastS && API.store.get('doran:' + lastS + ':teacher') ? '<a class="btn primary" href="?s=' + encodeURIComponent(lastS) + '#home">내 ' + esc(B.name) + '으로</a>'
        : lastS ? '<button class="btn primary" data-act="lp-mine">내 ' + esc(B.name) + '으로</button>' : '<a class="btn" href="' + demoHref + '">체험 보드 열기</a>') + '</header>'
      + '<section class="lp-hero"><div class="lp-copy">'
      + '<p class="lp-tag">' + esc(B.tagline) + '</p>'
      + '<h1 class="lp-name">' + esc(B.name) + '</h1>'
      + '<p class="lp-sub">' + esc(B.sub) + '</p>'
      + '<p class="lp-desc">학생은 QR로 들어와 말풍선에 생각을 붙이고, 모든 글과 사진은 선생님 구글 드라이브에 차곡차곡 쌓여요. 보드 개수 제한도, 운영 서버도, 비용도 없어요.</p>'
      + '<div class="lp-cta"><a class="btn lp-main" href="' + esc(installHref) + '"' + (window.DORAN_FORCE_DEMO ? ' data-act="lp-go"' : ' data-install') + '>1분 만에 내 ' + esc(B.name) + ' 만들기</a>'
      + '<a class="btn lp-sec" href="' + demoHref + '">체험 보드 열기</a></div>'
      + '<p class="lp-mini">이미 설치했나요? <button class="lnk" data-act="lp-mine">내 ' + esc(B.name) + ' 주소로 가기</button></p>'
      + '</div><div class="lp-pic">' + board + '</div></section>'
      + '<section class="lp-facts"><div><b>무제한</b><span>보드 개수</span></div><div><b>0원</b><span>서버·이용료</span></div><div><b>1분</b><span>설치 시간</span></div><div><b>내 드라이브</b><span>글·사진 저장 위치</span></div></section>'
      + '<section class="lp-sec-wrap" id="feat"><h2 class="lp-h2">수업에서 바로 쓰는 기능</h2><p class="lp-lead">패들렛에서 자주 쓰던 기능은 그대로, 교실에 꼭 필요한 기능은 더했어요.</p>'
      + '<div class="lp-feat">' + feat.map(f => '<article><div class="fx">' + f[2] + '</div><h3>' + f[0] + '</h3><p>' + f[1] + '</p></article>').join('') + '</div>'
      + '<p class="lp-more">그 밖에 칸형·담벼락형 보드, 색상 테마 11가지와 활동 틀 8가지, 사진·영상·PDF 미리보기, 말로 쓰기, 보드 PDF 저장, 입장 카드 인쇄, 갤러리 자랑하기까지 들어 있어요.</p></section>'
      + '<section class="lp-install" id="install"><div class="lp-in"><h2 class="lp-h2">설치는 1분이면 끝나요</h2><p class="lp-lead">프로그램을 깔 필요도, 서버도 없어요. 구글 계정 하나면 돼요.</p>'
      + '<ol class="lp-steps">'
      + '<li><b>사본 만들기</b><p>설치 안내를 열고 [사본 만들기]를 누르면 내 구글 계정에 ' + esc(B.name) + ' 프로그램이 생겨요.</p></li>'
      + '<li><b>[배포] 몇 번 누르기</b><p>[배포 → 새 배포 → 배포]. 누를 곳을 움직이는 그림으로 하나씩 짚어 드려요.</p></li>'
      + '<li><b>승인하고 주소 클릭</b><p>"' + esc(B.name) + '이 만든 파일만" 다루도록 허락하고 주소를 누르면, 드라이브에 폴더와 샘플 보드가 생기고 선생님 화면이 열려요.</p></li></ol>'
      + '<a class="btn lp-main inv" href="' + installHref + '"' + (window.DORAN_FORCE_DEMO ? ' data-act="lp-nocopy"' : ' data-install') + '>설치 안내 따라 하기</a>'
      + '<div class="lp-note"><b>마음 놓고 설치하세요</b><ul><li><b>무서운 경고창 없이</b>: ' + esc(B.name) + '은 구글이 권장하는 가장 좁은 권한("이 앱이 만든 파일만")만 써요.</li><li><b>보면서 따라 하기</b>: 크롬·엣지에서는 작은 안내창을 구글 화면 위에 띄워 두고 따라 할 수 있어요.</li><li><b>주소를 잃어버려도</b>: 드라이브 "' + esc(B.name) + '" 폴더의 "내 ' + esc(B.name) + ' 주소" 문서에 적혀 있어요.</li></ul></div></div></section>'
      + '<section class="lp-sec-wrap" id="safe"><h2 class="lp-h2">학생 정보는 선생님 드라이브에만</h2><p class="lp-lead">' + esc(B.name) + '을 만든 사람도, 교육청도 학생 글을 볼 수 없어요.</p><div class="lp-safe">'
      + '<div><h3>어디에 저장되나요</h3><p>보드마다 선생님 드라이브 "' + esc(B.name) + '" 폴더 안에 폴더가 생기고, 글은 구글 시트에, 사진·파일은 "첨부파일" 폴더에 저장돼요.</p></div>'
      + '<div><h3>사진은 누가 보나요</h3><p>첨부파일은 "링크가 있는 사람만 보기"로 저장돼서 보드 안에서만 보여요. 학교 정책으로 막히면 ' + esc(B.name) + '이 직접 전달하는 방식으로 바뀌어요.</p></div>'
      + '<div><h3>지우고 싶을 때</h3><p>보드는 [보관하기]로 목록에서 내리고, 완전히 지우려면 드라이브에서 그 보드 폴더를 삭제하면 끝이에요.</p></div>'
      + '<div><h3>AI로 보낼 때</h3><p>분석 직전에 한 번 더 확인해요. 닉네임(가명)만 보내고 실명은 보내지 않으며, 키가 없으면 아무것도 보내지 않아요.</p></div>'
      + '<div><h3>비밀번호</h3><p>선생님·학생 비밀번호는 암호화해서 저장해요. 5번 틀리면 5분 동안 잠겨요.</p></div>'
      + '<div><h3>나쁜 말 막기</h3><p>욕설 거르기에 걸린 글은 선생님이 승인하기 전까지 친구들에게 보이지 않아요.</p></div>'
      + '</div></section>'
      + '<section class="lp-sec-wrap" id="faq"><h2 class="lp-h2">자주 묻는 질문</h2><div class="lp-faq">' + faq.map(q => '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>').join('') + '</div></section>'
      + '<footer class="lp-foot"><div class="lp-fb"><div class="logo"><div class="logo-mark"><i></i><i></i></div><div class="logo-word">' + esc(B.name) + '</div></div><p>' + esc(B.tagline) + '</p></div>'
      + '<p class="lp-credit">' + esc(B.credit) + '</p>'
      + '<p class="lp-links"><a href="' + demoHref + '">체험 보드</a><a href="gallery.html">' + esc(B.name) + ' 갤러리</a>' + (CFG.repoUrl ? '<a href="' + esc(CFG.repoUrl) + '" target="_blank" rel="noopener">GitHub 소스</a>' : '') + '<span>MIT 라이선스 오픈소스</span></p></footer>'
      + '</div>';
    const jump = location.hash.slice(1);
    if (['feat', 'install', 'safe', 'faq'].indexOf(jump) >= 0) setTimeout(() => { const t = $('#' + jump); if (t) t.scrollIntoView(); }, 60);
  }

  // 붙여 넣은 주소에서 모담 주소(s)와 선생님 열쇠(k)를 꺼내요
  function parseMine(v) {
    v = String(v || '').trim();
    const s = (v.match(/[?&]s=([^&#\s]+)/) || v.match(/\/s\/([^/\s]+)\/exec/) || [])[1];
    const k = (v.match(/#k=([^&\s]+)/) || [])[1];
    return s ? { s: s, k: k || '' } : null;
  }
  function goMine(m) { location.href = location.pathname + '?s=' + m.s + (m.k ? '#k=' + m.k : ''); if (m.s === API.sid && m.k) location.reload(); }

  // ───────── 선생님 로그인 ─────────
  function renderTeacherLogin() {
    document.title = '' + BN + ' 선생님';
    const demo = API.mode === 'demo';
    app.innerHTML = '<div class="center"><form class="panel" id="tl">' + logo(true)
      + '<h1>선생님 화면</h1>'
      + (S.loginMsg ? '<div class="banner warn" style="margin-top:12px">' + esc(S.loginMsg) + '</div>' : '')
      + (demo ? '<label class="field" style="margin-top:20px"><span>선생님 비밀번호</span><input class="input" type="password" name="pw" value="1234" autofocus></label>'
        + '<button class="btn primary big" type="submit">들어가기</button>'
        : '<p class="muted" style="margin-top:8px;font-size:14.5px;line-height:1.75">이 기기에서는 처음이에요. <b>선생님 전용 주소</b>를 붙여 넣으면 바로 열려요.<br>주소는 구글 드라이브 <b>"' + esc(BN) + '" 폴더 → "내 ' + esc(BN) + ' 주소"</b> 문서에 있어요.</p>'
        + '<label class="field" style="margin-top:16px"><span>선생님 전용 주소</span><input class="input" name="addr" placeholder="https://…?s=…#k=…" autocomplete="off"></label>'
        + '<button class="btn primary big" type="submit">들어가기</button>'
        + '<details class="pw-more"><summary>비밀번호로 들어가기 (설정에서 정한 경우)</summary><input class="input" type="password" name="pw" autocomplete="current-password" placeholder="비밀번호"></details>')
      + '<div class="err" id="err"></div>'
      + (demo ? '<div class="banner" style="margin-top:14px;line-height:1.7;display:block">체험용 선생님 비밀번호는 <b>1234</b>예요.<br>학생으로 들어가면 3학년 2반은 그림 <b>🍎 ⭐ 🌈</b>, 6학년 1반은 <b>1234</b>를 눌러요.<br>목록 끝쪽의 <b>달빛강아지</b>처럼 아직 글을 안 쓴 친구로 들어가면 답 가리기를 볼 수 있어요.<br><span class="muted" style="font-size:13px">체험 데이터는 이 브라우저에만 저장돼요.</span><div style="margin-top:10px"><button class="btn" type="button" data-act="demo-student">학생으로 들어가 보기</button></div></div>' : '')
      + '</form></div>';
    S.loginMsg = '';
    $('#tl').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('#tl button[type=submit]'); btn.disabled = true;
      const addr = e.target.addr ? e.target.addr.value.trim() : '';
      if (addr) {
        const m = parseMine(addr);
        if (!m || !m.k) { $('#err').textContent = '선생님 전용 주소가 아니에요. "내 ' + BN + ' 주소" 문서의 주소를 통째로 붙여 넣어 주세요.'; btn.disabled = false; return; }
        return goMine(m);
      }
      if (!e.target.pw.value) { $('#err').textContent = '선생님 전용 주소를 붙여 넣어 주세요.'; btn.disabled = false; return; }
      try {
        const r = await API.call('teacherLogin', { password: e.target.pw.value });
        S.teacher = { token: r.token, version: r.version, hasPassword: true };
        API.store.set(API.key('teacher'), S.teacher);
        if (API.mode === 'gas') API.store.set('doran:lastS', API.sid);
        route();
      } catch (err) { $('#err').textContent = err.message; btn.disabled = false; }
    });
  }

  function teacherTop(active) {
    const tabs = [['home', '내 보드'], ['rosters', '학생 명단'], ['portfolio', '모아보기'], ['ai', 'AI 분석'], ['settings', '설정']];
    return '<header class="topbar">' + logo(true) + '<nav class="tabs" aria-label="선생님 메뉴">'
      + tabs.map(t => '<a class="tab' + (active === t[0] ? ' on' : '') + '" href="#' + t[0] + '">' + t[1] + '</a>').join('')
      + '</nav><div class="tools"><button class="btn ghost" data-act="logout">나가기</button></div></header>';
  }

  // ───────── 내 보드 ─────────
  async function renderHome() {
    document.title = '내 보드 - ' + BN + '';
    app.innerHTML = teacherTop('home') + '<div class="page">' + spinner() + '</div>';
    const [boards, rosters, ping] = await Promise.all([call('listBoards', { token: tToken() }), call('listRosters', { token: tToken() }), call('ping', {}).catch(() => null)]);
    S.rosters = rosters;
    if (ping && ping.version) { S.teacher.version = ping.version; API.store.set(API.key('teacher'), S.teacher); }
    S.ping = ping;
    const older = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; };
    const rname = id => (rosters.find(r => r.id === id) || {}).name || '명단';
    const ver = S.teacher.version && older(S.teacher.version, CFG.latestBackend || CFG.version)
      ? '<div class="banner" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;line-height:1.6"><span style="flex:1;min-width:200px">새 버전(' + esc(CFG.latestBackend || CFG.version) + ')이 나왔어요. 지금은 ' + esc(S.teacher.version) + '예요. 시간 날 때 3분이면 바꿀 수 있고, 주소와 학생 QR은 그대로예요.</span><button class="btn primary" data-act="upd-open">업데이트 도우미</button></div>'
      : '';
    app.innerHTML = teacherTop('home') + '<div class="page">' + ver
      + '<h2>내 보드</h2><p class="lead">보드를 만들고 QR로 학생들을 초대해요. 모든 글과 사진은 선생님 구글 드라이브에 저장돼요.</p>'
      + '<div class="grid"><button class="bcard new" data-act="new-board">' + ICON.plus.replace('<svg', '<svg width="28" height="28" stroke="currentColor" fill="none" stroke-width="2"') + '새 보드 만들기</button>'
      + boards.slice().reverse().map(b => '<button class="bcard" data-act="open-board" data-id="' + esc(b.id) + '" style="' + themeStyle(b.theme) + '"><div class="prev"><i style="background:var(--n1)"></i><i style="background:var(--n3)"></i><i style="background:var(--n2)"></i></div>'
        + '<div class="meta"><b>' + esc(b.title) + '</b><span>' + (b.layout === 'wall' ? '담벼락형' : '칸형') + ', ' + (b.entry === 'roster' ? esc(rname(b.rosterId)) + ' 입장' : '자유 입장') + ', ' + fmtDate(b.createdAt) + '</span></div></button>').join('')
      + '</div></div>';
    if (S.welcome) { S.welcome = false; showWelcome(); }
  }

  function teacherLink() { return S.teacher && S.teacher.key ? location.origin + location.pathname + '?s=' + encodeURIComponent(API.sid) + '#k=' + encodeURIComponent(S.teacher.key) : ''; }
  function showWelcome() {
    const link = teacherLink();
    openModal('<h2>설치가 끝났어요! 🎉</h2><p style="line-height:1.75">이 컴퓨터에서는 다음부터 바로 열려요. 다른 컴퓨터나 휴대폰에서는 아래 <b>선생님 전용 주소</b>로 들어오면 돼요. 먼저 <b>"샘플 보드"</b>를 열어 둘러보세요. 글과 사진은 모두 드라이브 <b>"' + esc(BN) + '" 폴더</b> 안에만 저장돼요.</p>'
      + '<div class="banner" style="margin-top:14px;word-break:break-all;font-size:13px">' + esc(link) + '</div>'
      + '<p class="muted" style="font-size:13px;line-height:1.6">⚠ 이 주소는 선생님 열쇠예요. 학생에게는 보드를 만든 뒤 나오는 QR을 나눠 주세요. 주소를 잃어버려도 드라이브 "' + esc(BN) + '" 폴더의 "내 ' + esc(BN) + ' 주소" 문서에 적어 두었어요.</p>'
      + '<div class="foot"><button class="btn" data-act="copy-teacher-link">주소 복사</button><button class="btn primary" data-act="welcome-new-board">첫 보드 만들기</button></div>');
  }

  // 새 보드 틀: 고르면 칸·옵션·테마가 알맞게 채워져요
  const BOARD_TPL = [
    { k: 'blank', ic: '📌', name: '빈 담벼락', sub: '자유롭게 붙이는 보드', d: { layout: 'wall', columns: [], theme: 'doran' }, ph: '예: 오늘의 생각 나누기' },
    { k: 'idea', ic: '💡', name: '생각 모으기', sub: '주제별 칸에 나눠 써요', d: { layout: 'columns', columns: ['좋은 점', '아쉬운 점', '바라는 점'], theme: 'spring' }, ph: '예: 우리 동네에 꼭 필요한 것은?' },
    { k: 'debate', ic: '⚖️', name: '찬반 토론', sub: '찬성·반대·질문 칸', d: { layout: 'columns', columns: ['찬성', '반대', '궁금한 점'], theme: 'future', allowAnon: true }, ph: '예: 초등학생 스마트폰, 어떻게 써야 할까?' },
    { k: 'photo', ic: '📷', name: '사진 나누기', sub: '활동 사진을 모아요', d: { layout: 'wall', columns: [], theme: 'summer' }, ph: '예: 현장체험학습 사진 나누기' },
    { k: 'exit', ic: '✍️', name: '배운 점 한 줄', sub: '자기 글을 써야 친구 글이 보여요', d: { layout: 'wall', columns: [], theme: 'pastel', hideAnswers: true }, ph: '예: 오늘 배운 점 한 줄' },
    { k: 'qna', ic: '🙋', name: '질문 받기', sub: '이름 숨기고 편하게 물어요', d: { layout: 'wall', columns: [], theme: 'forest', allowAnon: true }, ph: '예: 궁금한 것을 마음껏 물어보세요' },
    { k: 'kwl', ic: '🧭', name: 'KWL 배움 지도', sub: '아는 것·알고 싶은 것·배운 것', d: { layout: 'columns', columns: ['알고 있는 것', '알고 싶은 것', '배운 것'], theme: 'autumn' }, ph: '예: 기후 위기, 어디까지 알고 있나요?' },
    { k: 'vote', ic: '🗳️', name: '아이디어 뽑기', sub: '하트로 마음에 드는 글 고르기', d: { layout: 'wall', columns: [], theme: 'neon' }, ph: '예: 학급 행사 이름 정하기' }
  ];
  function themeCards(cur, title) {
    return '<div class="tcards">' + THEMES.map(t => '<label class="tcard"><input type="radio" name="theme" value="' + t.key + '"' + (cur === t.key ? ' checked' : '') + '>'
      + '<div class="tc-prev" style="' + themeStyle(t.key) + '"><div class="tc-bar"><i></i><i></i><i></i><span>보드</span><span>자료</span></div>'
      + '<div class="tc-scene">' + themeScene(t.key, { id: 'c' }) + '</div><div class="tc-over"><b class="tc-title">' + esc(title || '보드 제목') + '</b><span class="tc-pill">글 쓰기 ›</span></div></div>'
      + '<div class="tc-meta"><div><b>' + esc(t.name) + '</b><small>' + esc(t.desc) + '</small></div><span class="dots">' + themeDots(t.key).map(c => '<i style="background:' + c + '"></i>').join('') + '</span></div></label>').join('') + '</div>';
  }
  function boardForm(b, opt) {
    const isNew = !b; const wiz = !!(opt && opt.wizard);
    b = b || { layout: 'columns', columns: ['좋은 점', '아쉬운 점', '바라는 점'], theme: 'spring', entry: (S.rosters && S.rosters.length) ? 'roster' : 'free', hideAnswers: false, allowAnon: true, filterOn: true };
    const rosters = S.rosters || [];
    const radio = (name, val, cur, title, sub) => '<label><input type="radio" name="' + name + '" value="' + val + '"' + (cur === val ? ' checked' : '') + '><b>' + title + '</b><small>' + sub + '</small></label>';
    const sw = (name, on, title, sub) => '<label class="switch"><input type="checkbox" name="' + name + '"' + (on ? ' checked' : '') + '><i></i><span>' + title + '<small>' + sub + '</small></span></label>';
    const pg = (n, html) => '<section class="wz-page" data-p="' + n + '">' + html + '</section>';
    let h = '<form id="bf"' + (wiz ? ' class="wizard" data-step="' + (isNew ? 0 : 1) + '"' : '') + '>';
    if (wiz) h += '<ol class="wz-steps"><li data-s="0">무엇을 할까요</li><li data-s="1">제목과 꾸미기</li><li data-s="2">입장과 안전</li></ol>';
    if (wiz) h += pg(0, '<p class="wz-lead">어떤 활동을 할지 고르면 칸과 옵션을 알맞게 채워 드려요. 나중에 언제든 바꿀 수 있어요.</p><div class="tpls">'
      + BOARD_TPL.map((t, i) => '<label class="tpl"><input type="radio" name="tpl" value="' + t.k + '"' + (i === 1 ? ' checked' : '') + '><span class="ic" aria-hidden="true">' + t.ic + '</span><b>' + t.name + '</b><small>' + t.sub + '</small></label>').join('') + '</div>');
    h += pg(1, '<label class="field"><span>보드 제목</span><input class="input" name="title" maxlength="60" required value="' + esc(b.title) + '" placeholder="예: 우리 동네에 꼭 필요한 것은?"></label>'
      + '<label class="field"><span>설명 (선택)</span><input class="input" name="desc" maxlength="200" value="' + esc(b.desc) + '" placeholder="학생들에게 보여 줄 안내 한 줄"></label>'
      + '<div class="field"><span>보드 모양</span><div class="seg">' + radio('layout', 'columns', b.layout, '칸형', '주제별 칸에 나눠 써요') + radio('layout', 'wall', b.layout, '담벼락형', '한 곳에 자유롭게 붙여요') + '</div></div>'
      + '<label class="field" id="colsField"><span>칸 이름</span><input class="input" name="columns" value="' + esc((b.columns || []).join(', ')) + '"><small>쉼표로 나눠 적어요. 최대 8칸.</small></label>'
      + '<div class="field"><span>색상 테마 <small class="muted">어떤 색으로 꾸밀까요?</small></span>' + themeCards(b.theme, b.title) + '</div>');
    h += pg(2, '<div class="field"><span>입장 방식</span><div class="seg">' + radio('entry', 'free', b.entry, '자유 입장', '이름만 적고 들어와요') + radio('entry', 'roster', b.entry, '명단 입장', '닉네임과 비밀번호로 들어와요') + '</div>'
      + '<div id="rosterPick" style="margin-top:10px">' + (rosters.length
        ? '<select class="input" name="rosterId">' + rosters.map(r => '<option value="' + esc(r.id) + '"' + (b.rosterId === r.id ? ' selected' : '') + '>' + esc(r.name) + ' (' + r.members.length + '명)</option>').join('') + '</select>'
        : '<div class="banner">아직 학생 명단이 없어요. 자유 입장으로 시작하고, 나중에 <a href="#roster/new" data-act="close-modal-go">명단을 만들어</a> 바꿔도 돼요.</div>') + '</div></div>'
      + '<div class="field"><span>옵션</span><div class="opts">'
      + sw('hideAnswers', b.hideAnswers, '답 가리기', '자기 글을 올린 학생만 친구 글을 볼 수 있어요')
      + sw('allowAnon', b.allowAnon, '이름 숨기기 허용', '학생 화면에서는 익명, 선생님은 누가 썼는지 볼 수 있어요')
      + sw('filterOn', b.filterOn, '욕설 거르기', '걸린 글은 선생님이 확인한 뒤에 보여요')
      + '</div><input class="input" name="extraWords" style="margin-top:10px" value="' + esc(b.extraWords) + '" placeholder="더 거를 단어 (쉼표로 나눠요, 선택)"></div>');
    return h + '<div class="err" id="err"></div></form>';
  }
  function readBoardForm() {
    const f = $('#bf'); const fd = new FormData(f);
    return {
      title: fd.get('title'), desc: fd.get('desc'), layout: fd.get('layout'),
      columns: String(fd.get('columns') || '').split(',').map(s => s.trim()).filter(Boolean),
      theme: fd.get('theme') || 'doran', entry: fd.get('entry'), rosterId: fd.get('rosterId') || '',
      hideAnswers: !!fd.get('hideAnswers'), allowAnon: !!fd.get('allowAnon'), filterOn: !!fd.get('filterOn'), extraWords: fd.get('extraWords') || ''
    };
  }
  function wireBoardForm() {
    const f = $('#bf');
    const sync = () => {
      $('#colsField').classList.toggle('hidden', f.layout.value !== 'columns');
      $('#rosterPick').classList.toggle('hidden', f.entry.value !== 'roster');
    };
    f.addEventListener('change', e => {
      if (e.target.name === 'tpl') applyTpl(e.target.value);
      sync();
    });
    f.title.addEventListener('input', () => { const v = f.title.value.trim() || '보드 제목'; $$('.tc-title', f).forEach(el => { el.textContent = v; }); });
    sync();
    if (f.classList.contains('wizard')) wizGo(Number(f.dataset.step));
  }
  function applyTpl(k) {
    const f = $('#bf'), t = BOARD_TPL.find(x => x.k === k); if (!f || !t) return;
    f.layout.value = t.d.layout;
    f.columns.value = (t.d.columns || []).join(', ');
    const th = f.querySelector('input[name=theme][value="' + t.d.theme + '"]'); if (th) th.checked = true;
    f.hideAnswers.checked = !!t.d.hideAnswers; f.allowAnon.checked = t.d.allowAnon !== false;
    f.title.placeholder = t.ph;
  }
  function wizGo(n) {
    const f = $('#bf'); if (!f) return;
    f.dataset.step = n;
    $$('.wz-page', f).forEach(p => { p.hidden = Number(p.dataset.p) !== n; });
    $$('.wz-steps li', f).forEach(li => { const s2 = Number(li.dataset.s); li.className = s2 === n ? 'now' : s2 < n ? 'done' : ''; });
    const foot = $('#wzFoot'); if (!foot) return;
    const first = n === Number($('.wz-page', f).dataset.p);
    foot.innerHTML = '<button class="btn" data-act="' + (first ? 'close-modal' : 'wz-back') + '">' + (first ? '취소' : '이전') + '</button>'
      + (n < 2 ? '<button class="btn primary" data-act="wz-next">다음</button>' : '<button class="btn primary" data-act="create-board">보드 만들기</button>');
    const sc = $('.modal .body') || $('.modal'); if (sc) sc.scrollTop = 0;
    if (n === 1) setTimeout(() => f.title.focus(), 50);
  }
  async function newBoard() {
    if (!S.rosters) S.rosters = await call('listRosters', { token: tToken() });
    openModal('<h2>새 보드 만들기</h2>' + boardForm(null, { wizard: true }) + '<div class="foot" id="wzFoot"></div>', { wide: true });
    wireBoardForm();
    applyTpl('idea');
  }

  // ───────── 보드 (선생님·학생 공통) ─────────
  async function teacherBoard(id) {
    S.mode = 'teacher'; S.boardId = id; S.sig = ''; S.boardSig = '';
    app.innerHTML = spinner();
    if (!S.rosters) S.rosters = await call('listRosters', { token: tToken() });
    await loadPosts();
    renderBoard();
    startPoll();
  }
  async function loadPosts() {
    const token = S.mode === 'teacher' ? tToken() : S.student.token;
    const d = await call('listPosts', { token: token, boardId: S.boardId });
    S.board = d.board; S.posts = d.posts; S.hiddenCount = d.hiddenCount; S.me = d.me;
  }
  function renderBoard() {
    const b = S.board, isT = S.mode === 'teacher';
    document.title = b.title + ' - ' + BN + '';
    applyTheme(document.body, b.theme);
    S.boardSig = JSON.stringify([b.title, b.desc, b.theme, b.layout, b.columns, b.hideAnswers, b.revealed, b.allowAnon]);
    const roster = isT && b.entry === 'roster' ? (S.rosters || []).find(r => r.id === b.rosterId) : null;
    const sub = isT ? (b.layout === 'wall' ? '담벼락형' : '칸형') + ', ' + (b.entry === 'roster' ? (roster ? esc(roster.name) + ' 명단으로 입장' : '명단 입장') : '누구나 이름 적고 입장')
      : '';
    let top = '<header class="topbar">';
    if (isT) top += '<a class="btn icon-btn" href="#home" aria-label="내 보드로">' + ICON.back + '</a>';
    top += '<div class="logo-mark" aria-hidden="true"><i></i><i></i></div><div class="title"><h1>' + esc(b.title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="tools">';
    if (isT) {
      if (b.hideAnswers) top += '<label class="switch" title="답 가리기"><input type="checkbox" data-change="toggle-reveal"' + (!b.revealed ? ' checked' : '') + '><i></i><span class="lbl">답 가리기</span></label>';
      top += '<button class="btn" data-act="qr">' + ICON.qr + '<span class="lbl">QR 띄우기</span></button>'
        + '<button class="btn" data-act="print-board">' + ICON.pdf + '<span class="lbl">PDF로 저장</span></button>'
        + '<button class="btn dark" data-act="ai-board">' + ICON.ai + '<span class="lbl">AI로 분석</span></button>'
        + '<button class="btn icon-btn" data-act="share" aria-label="갤러리에 자랑하기" title="갤러리에 자랑하기">' + ICON.star + '</button>'
        + '<button class="btn icon-btn" data-act="board-settings" aria-label="보드 설정" title="보드 설정">' + ICON.gear + '</button>';
    } else {
      top += '<span class="chip">' + esc(S.student.me.emoji) + ' ' + esc(S.student.me.name) + '</span><button class="btn ghost" data-act="leave">나가기</button>'
        + (API.mode === 'demo' && !params.get('b') ? '<a class="btn" href="#home">선생님 화면</a>' : '');
    }
    top += '</div></header>';
    const heroH = innerWidth <= 720 ? 104 : 150;
    const hero = '<section class="board-hero" style="background-image:' + themeSceneUrl(b.theme, innerWidth / heroH * 150).replace(/"/g, "'") + '"><div class="bh-in"><h2>' + esc(b.title) + '</h2>' + (b.desc ? '<p>' + esc(b.desc) + '</p>' : '') + '</div></section>';
    app.innerHTML = top + hero + '<div id="notice"></div>'
      + '<main class="board-wrap" id="posts" aria-live="polite"></main>'
      + '<button class="fab" data-act="compose">' + ICON.plus + '글 쓰기</button>';
    S.sig = '';
    renderPosts();
  }
  function renderNotice() {
    const b = S.board, el = $('#notice'); if (!el) return;
    let h = '';
    if (S.mode === 'teacher') {
      if (b.hideAnswers && !b.revealed) h += '<div class="notice">답 가리기가 켜져 있어요. <span>학생은 자기 글을 올린 뒤에 친구 글을 볼 수 있어요. 선생님 화면에는 모두 보여요.</span><button class="btn primary" data-act="reveal">모두에게 공개하기</button></div>';
      const pend = S.posts.filter(p => p.status === 'pending').length;
      if (pend) h += '<div class="notice" style="border-color:#E8553F">욕설 거르기에 걸린 글이 ' + pend + '개 있어요. <span>승인해야 학생들에게 보여요.</span></div>';
    }
    el.innerHTML = h;
  }
  function renderPosts() {
    const wrap = $('#posts'); if (!wrap) return;
    const sig = JSON.stringify([S.posts, S.hiddenCount, S.board.revealed]);
    if (sig === S.sig) return;
    S.sig = sig;
    renderNotice();
    const b = S.board;
    if (S.mode === 'student' && S.hiddenCount > 0) {
      wrap.innerHTML = '<div class="lockbox"><div class="blur">' + [1, 3, 2, 4, 1, 3].map(n => '<div style="background:var(--n' + n + ')"></div>').join('') + '</div>'
        + '<div class="msg"><div class="ic">🙈</div><b>내 글을 올리면 친구 글이 보여요</b><p>지금은 친구 글 ' + S.hiddenCount + '개가 가려져 있어요</p><button class="btn primary" style="margin-top:14px" data-act="compose">내 생각 쓰기</button></div></div>';
      return;
    }
    if (b.layout === 'columns') {
      const cols = b.columns.length ? b.columns : ['칸'];
      wrap.innerHTML = '<div class="cols">' + cols.map((c, i) => {
        const ps = S.posts.filter(p => p.col === i);
        return '<section class="col" style="--c:var(--n' + (i % 4 + 1) + ')"><h2><span class="dot" style="background:var(--c)"></span>' + esc(c) + ' <em>' + ps.length + '</em></h2>' + ps.map(postHtml).join('') + '</section>';
      }).join('') + '</div>';
    } else {
      const ps = S.posts.slice().reverse();
      wrap.innerHTML = ps.length ? '<div class="wall">' + ps.map(p => postHtml(p).replace('<article class="post', '<article style="--c:var(--n' + (p.color % 4 + 1) + ')" class="post')).join('') + '</div>' : '';
    }
    if (!S.posts.length) wrap.insertAdjacentHTML('beforeend', '<div class="empty">아직 글이 없어요.<br>' + (S.mode === 'teacher' ? 'QR을 띄워 학생들을 초대하거나 첫 글을 써 보세요.' : '첫 번째 글을 써 볼까요?') + '</div>');
    hydrateMedia(wrap);
  }
  function postHtml(p) {
    const isT = S.mode === 'teacher';
    let flag = '';
    if (p.status === 'pending') flag = isT
      ? '<div class="flag">욕설 거르기에 걸린 글이에요 <button class="btn" data-act="approve" data-id="' + p.id + '">승인</button><button class="btn danger" data-act="del" data-id="' + p.id + '">지우기</button></div>'
      : '<div class="flag">선생님이 확인한 뒤에 친구들에게 보여요</div>';
    const atts = p.attachments || [];
    const media = mediaHtml(atts, p.id);
    const bubble = media
      ? '<div class="bubble media' + (p.text ? '' : ' only') + '">' + media + '<div class="txt">' + esc(p.text) + '</div></div>'
      : '<div class="bubble">' + esc(p.text) + '</div>';
    let who = '<div class="who"><span class="face">' + esc(p.authorEmoji || '🙂') + '</span>';
    if (isT && p.anon) who += '<b>' + esc(p.authorName) + '</b><span class="anon-badge">🔒 이름 숨김</span>';
    else who += '<b>' + esc(p.authorName) + '</b>' + (p.mine && p.anon ? '<span class="anon-badge">🔒 친구들에게는 익명</span>' : '');
    who += '<button class="heart' + (p.hearted ? ' on' : '') + '" data-act="heart" data-id="' + p.id + '" aria-label="공감 ' + p.hearts + '개">' + ICON.heart + (p.hearts || '') + '</button>';
    if ((isT || p.mine) && p.status !== 'pending') who += '<button class="del" data-act="del" data-id="' + p.id + '">지우기</button>';
    who += '</div>';
    return '<article class="post' + (p.status === 'pending' ? ' pending' : '') + '">' + flag + bubble + who + '</article>';
  }
  function mediaHtml(atts, pid) {
    const imgs = atts.filter(a => a.kind === 'image'), vids = atts.filter(a => a.kind === 'video'), files = atts.filter(a => a.kind !== 'image' && a.kind !== 'video');
    let h = '';
    const img = a => '<img data-fid="' + esc(a.id) + '" alt="' + esc(a.name) + '">';
    if (imgs.length === 1) h += '<button class="pv" data-act="view-img" data-fid="' + esc(imgs[0].id) + '" aria-label="사진 크게 보기">' + img(imgs[0]) + '</button>';
    else if (imgs.length > 1) h += '<div class="pv-grid"><button class="pv" data-act="view-img" data-fid="' + esc(imgs[0].id) + '">' + img(imgs[0]) + '</button><div class="side"><button class="pv" data-act="view-img" data-fid="' + esc(imgs[1].id) + '">' + img(imgs[1]) + (imgs.length > 2 ? '<div class="more">+' + (imgs.length - 2) + '</div>' : '') + '</button></div></div>';
    vids.forEach(v => { h += '<button class="pv" data-act="view-video" data-fid="' + esc(v.id) + '" aria-label="영상 보기">' + (API.mode === 'demo' ? '<div class="vph">영상</div>' : '<img data-fid="' + esc(v.id) + '" data-thumb="1" alt="' + esc(v.name) + '">') + '<div class="play"><i></i></div></button>'; });
    files.forEach(f => { h += '<button class="file" data-act="open-file" data-fid="' + esc(f.id) + '" data-name="' + esc(f.name) + '" data-mime="' + esc(f.mime) + '"><span class="fi"><span class="page"><i style="width:70%"></i><i></i><i style="width:80%"></i><i style="width:55%"></i>' + (f.kind === 'pdf' ? '<span class="tag">PDF</span>' : '') + '</span><span><b>' + esc(f.name) + '</b><small>' + fmtSize(f.size || 0) + '</small></span></span></button>'; });
    return h;
  }
  const driveThumb = id => 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1200';
  async function aiCall(prompt) {
    const s = S.aiCfg || (S.aiCfg = await call('aiGetSettings', { token: tToken() }));
    if (s.direct && window.ModamGuide) {
      if (!s.key) throw new Error('AI 키가 아직 연결되지 않았어요. [AI 설정]에서 먼저 연결해 주세요.');
      return ModamGuide.ai(s, prompt);
    }
    return call('aiRun', { token: tToken(), prompt: prompt });
  }
  async function fileData(fid) {
    if (S.media.has(fid)) return S.media.get(fid);
    const token = S.mode === 'teacher' ? tToken() : S.student.token;
    const r = await call('getFile', { token: token, boardId: S.boardId, fileId: fid });
    const url = r.url || ('data:' + r.mime + ';base64,' + r.data);
    S.media.set(fid, url);
    return url;
  }
  function hydrateMedia(root) {
    $$('img[data-fid]', root).forEach(im => {
      const fid = im.dataset.fid;
      if (S.media.has(fid)) { im.src = S.media.get(fid); return; }
      if (API.mode === 'demo') { fileData(fid).then(u => { im.src = u; }).catch(() => {}); return; }
      im.onerror = () => { im.onerror = null; if (im.dataset.thumb) return; fileData(fid).then(u => { im.src = u; }).catch(() => { im.alt = '사진을 불러오지 못했어요'; }); };
      im.src = driveThumb(fid);
    });
  }
  function startPoll() {
    stopPoll();
    S.poll = setInterval(async () => {
      if (document.hidden || S.modal) return;
      try {
        await loadPosts();
        const bsig = JSON.stringify([S.board.title, S.board.desc, S.board.theme, S.board.layout, S.board.columns, S.board.hideAnswers, S.board.revealed, S.board.allowAnon]);
        if (bsig !== S.boardSig) renderBoard(); else renderPosts();
      } catch (e) { /* 잠깐 끊겨도 다음에 다시 시도 */ }
    }, 7000);
  }
  function stopPoll() { if (S.poll) clearInterval(S.poll); S.poll = null; }

  // ───────── 글쓰기 ─────────
  function openCompose() {
    const b = S.board, isT = S.mode === 'teacher';
    const draft = { col: 0, color: Math.floor(Math.random() * 4), files: [] };
    S.draft = draft;
    const canVoice = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    let h = '<h2>' + (isT ? '선생님 글 쓰기' : '내 생각 쓰기') + '</h2><div class="compose">';
    if (b.layout === 'columns') h += '<div class="chips" style="margin-bottom:12px" id="cpCols">' + b.columns.map((c, i) => '<button class="chip' + (i === 0 ? ' on' : '') + '" data-act="cp-col" data-i="' + i + '"><span class="dot" style="background:var(--n' + (i % 4 + 1) + ')"></span>' + esc(c) + '</button>').join('') + '</div>';
    else h += '<div class="chips" style="margin-bottom:12px" id="cpColors">' + [1, 2, 3, 4].map(n => '<button class="chip' + (n - 1 === draft.color ? ' on' : '') + '" data-act="cp-color" data-i="' + (n - 1) + '" aria-label="' + n + '번 색"><span class="dot" style="width:18px;height:18px;background:var(--n' + n + ')"></span></button>').join('') + '</div>';
    h += '<textarea class="text" id="cpText" maxlength="1000" placeholder="여기에 생각을 적어요" style="--c:var(--n' + ((b.layout === 'columns' ? 0 : draft.color) % 4 + 1) + ')" autofocus></textarea>'
      + '<div class="atts" id="cpAtts"></div>'
      + '<div class="tools"><label class="compose-tool tool">' + ICON.image + '사진·영상<input type="file" class="sr" accept="image/*,video/*" multiple data-change="cp-files"></label>'
      + '<label class="tool">' + ICON.file + '파일<input type="file" class="sr" accept=".pdf,.hwp,.hwpx,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" multiple data-change="cp-files"></label>'
      + (canVoice ? '<button class="tool" data-act="cp-voice" id="cpVoice">' + ICON.mic + '말로 쓰기</button>' : '') + '</div>';
    if (!isT && b.allowAnon) h += '<label class="switch" style="margin-top:16px"><input type="checkbox" id="cpAnon"><i></i><span>이름 숨기기<small style="display:block;color:var(--sub);font-size:12.5px">켜면 선생님만 내 이름을 볼 수 있어요</small></span></label>';
    h += '<div class="err" id="err"></div><button class="btn primary big" data-act="cp-send" id="cpSend" style="margin-top:8px">올리기</button></div>';
    openModal(h, { sheet: true });
  }
  async function addFiles(input) {
    const list = Array.from(input.files || []);
    input.value = '';
    for (const f of list) {
      if (S.draft.files.length >= 4) { toast('파일은 4개까지 붙일 수 있어요.'); break; }
      try {
        let data, mime = f.type || 'application/octet-stream', name = f.name, preview = null;
        if (/^image\/(jpeg|png|webp|heic|heif)/.test(mime) || (/^image\//.test(mime) && mime !== 'image/gif' && mime !== 'image/svg+xml')) {
          const r = await shrinkImage(f); data = r.data; mime = 'image/jpeg'; name = name.replace(/\.[^.]+$/, '') + '.jpg'; preview = r.url;
        } else {
          if (f.size > 10 * 1024 * 1024) { toast(name + ': 10MB까지 올릴 수 있어요.'); continue; }
          const url = await readAsDataUrl(f); data = url.split(',')[1]; if (/^image\//.test(mime)) preview = url;
        }
        S.draft.files.push({ name: name, mime: mime, data: data, preview: preview, size: Math.round(data.length * 0.75) });
      } catch (e) { toast(f.name + ': 읽지 못했어요.'); }
    }
    renderDraftAtts();
  }
  function renderDraftAtts() {
    const el = $('#cpAtts'); if (!el) return;
    el.innerHTML = S.draft.files.map((f, i) => '<div class="att">' + (f.preview ? '<img src="' + f.preview + '" alt="">' : (/^video\//.test(f.mime) ? '🎬<br>' : '📄<br>') + esc(f.name.slice(0, 14))) + '<button data-act="cp-unatt" data-i="' + i + '" aria-label="빼기">×</button></div>').join('');
  }
  const readAsDataUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  function shrinkImage(f) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => {
        const max = 1600, k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        const out = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url);
        res({ url: out, data: out.split(',')[1] });
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('이미지')); };
      im.src = url;
    });
  }
  function toggleVoice() {
    const btn = $('#cpVoice'), ta = $('#cpText');
    if (S.rec) { S.rec.stop(); return; }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new R(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.continuous = true;
    rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) ta.value += (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + e.results[i][0].transcript; };
    rec.onend = () => { S.rec = null; if (btn) { btn.classList.remove('rec'); btn.lastChild.textContent = '말로 쓰기'; } };
    rec.onerror = () => toast('말을 알아듣지 못했어요. 마이크 권한을 확인해 주세요.');
    S.rec = rec; rec.start(); btn.classList.add('rec'); btn.lastChild.textContent = '듣는 중… 누르면 멈춰요';
  }
  async function sendPost() {
    const btn = $('#cpSend'), text = $('#cpText').value.trim();
    if (!text && !S.draft.files.length) { $('#err').textContent = '글이나 사진을 넣어 주세요.'; return; }
    btn.disabled = true; btn.textContent = S.draft.files.length ? '올리는 중… (사진은 조금 걸려요)' : '올리는 중…';
    try {
      const token = S.mode === 'teacher' ? tToken() : S.student.token;
      const p = await call('createPost', { token: token, boardId: S.boardId, col: S.draft.col, color: S.draft.color, text: text, anon: !!($('#cpAnon') && $('#cpAnon').checked), attachments: S.draft.files.map(f => ({ name: f.name, mime: f.mime, data: f.data })) });
      S.draft.files.forEach((f, i) => { if (f.preview && p.attachments[i]) S.media.set(p.attachments[i].id, f.preview); });
      closeModal();
      if (p.status === 'pending') toast('선생님이 확인한 뒤에 친구들에게 보여요.', 3500);
      await loadPosts(); renderPosts();
    } catch (e) { $('#err').textContent = e.message; btn.disabled = false; btn.textContent = '올리기'; }
  }

  // ───────── QR·인쇄·자랑하기 ─────────
  function qrSvg(text) { const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }
  function showQr() {
    const url = studentLink(S.boardId);
    openModal('<h2>휴대폰으로 들어오기</h2><div class="qr-box"><div class="qr">' + qrSvg(url) + '</div><p class="link">' + esc(url) + '</p></div>'
      + '<div class="foot"><button class="btn" data-act="copy-link">링크 복사</button><a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener">학생 화면 열기</a><button class="btn primary" data-act="qr-full">크게 띄우기</button></div>');
  }
  function qrFull() {
    closeModal();
    const d = document.createElement('div'); d.className = 'qr-full';
    d.innerHTML = '<h1>' + esc(S.board.title) + '</h1><div class="qr">' + qrSvg(studentLink(S.boardId)) + '</div><p style="font-size:clamp(16px,2vw,24px)">휴대폰 카메라로 찍어서 들어와요</p><button class="btn" style="position:absolute;right:20px;top:20px">닫기</button>';
    d.addEventListener('click', () => d.remove());
    document.body.appendChild(d);
  }
  async function printHtml(html) {
    let pr = $('#print'); if (!pr) { pr = document.createElement('div'); pr.id = 'print'; document.body.appendChild(pr); }
    pr.innerHTML = html;
    await Promise.all($$('img', pr).map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 5000); })));
    window.print();
  }
  async function imgSrcFor(a) {
    if (S.media.has(a.id)) return S.media.get(a.id);
    if (API.mode === 'demo') return fileData(a.id).catch(() => '');
    return driveThumb(a.id);
  }
  async function printBoard(opt) {
    opt = opt || {};
    const b = S.board;
    const posts = S.posts.filter(p => p.status === 'visible');
    const groups = b.layout === 'columns' ? b.columns.map((c, i) => ({ name: c, posts: posts.filter(p => p.col === i) })) : [{ name: '', posts: posts }];
    let h = '<div class="pr-page"><div class="pr-h"><h1>' + esc(b.title) + '</h1><p>' + (b.desc ? esc(b.desc) + ' / ' : '') + '' + BN + ', ' + new Date().toLocaleDateString('ko-KR') + ', 글 ' + posts.length + '개</p></div>';
    for (const g of groups) {
      h += '<div class="pr-sec">' + (g.name ? '<h2>' + esc(g.name) + ' (' + g.posts.length + ')</h2>' : '') + '<div class="pr-grid">';
      for (const p of g.posts) {
        let imgs = '';
        if (opt.images !== false) for (const a of (p.attachments || []).filter(a => a.kind === 'image').slice(0, 2)) { const s = await imgSrcFor(a); if (s) imgs += '<img src="' + s + '" alt="">'; }
        const files = (p.attachments || []).filter(a => a.kind !== 'image').map(a => '📎 ' + esc(a.name)).join(' ');
        h += '<div class="pr-post">' + imgs + '<p>' + esc(p.text) + '</p>' + (files ? '<p class="pr-who">' + files + '</p>' : '') + (opt.hideNames ? '' : '<div class="pr-who">' + esc(p.authorName) + (p.hearts ? ', 공감 ' + p.hearts : '') + '</div>') + '</div>';
      }
      h += '</div></div>';
    }
    await printHtml(h + '</div>');
  }
  function showShare() {
    openModal('<h2>갤러리에 자랑하기</h2><p class="muted" style="line-height:1.7">다른 선생님들께 보드를 소개해요. 학생 이름은 모두 가리고, 실시간 보드가 아니라 <b>한 장짜리 PDF</b>만 공유해요.</p>'
      + '<ol style="margin:16px 0 0 20px;line-height:1.9;font-size:14.5px"><li>이름을 가린 PDF를 만들어 저장해요.</li><li>갤러리 신청서에 보드 소개와 PDF를 올려요.</li><li>확인을 거쳐 ' + BN + ' 갤러리에 실려요.</li></ol>'
      + '<label class="switch" style="margin-top:16px"><input type="checkbox" id="shImg"><i></i><span>사진도 함께 넣기<small style="display:block;color:var(--sub);font-size:12.5px">학생 얼굴이 나온 사진이 없을 때만 켜 주세요</small></span></label>'
      + '<div class="foot"><a class="btn" href="gallery.html" target="_blank" rel="noopener">갤러리 구경하기</a><button class="btn" data-act="share-form">신청서 열기</button><button class="btn primary" data-act="share-pdf">이름 가린 PDF 만들기</button></div>');
  }
  async function boardSettings() {
    if (!S.rosters) S.rosters = await call('listRosters', { token: tToken() });
    openModal('<h2>보드 설정</h2>' + boardForm(S.board)
      + '<div class="row" style="margin-top:4px">' + (S.board.folderUrl && API.mode !== 'demo' ? '<a class="btn" href="' + esc(S.board.folderUrl) + '" target="_blank" rel="noopener">드라이브 폴더 열기</a>' : '') + '<button class="btn danger" data-act="archive">보드 보관하기</button></div>'
      + '<div class="foot"><button class="btn" data-act="close-modal">취소</button><button class="btn primary" data-act="save-board">저장</button></div>', { wide: true });
    wireBoardForm();
  }

  // ───────── 학생 입장 ─────────
  async function studentFlow(boardId) {
    S.mode = 'student'; S.boardId = boardId; S.sig = '';
    app.innerHTML = spinner();
    const saved = API.store.get(API.key('b:' + boardId));
    if (saved && saved.token) {
      S.student = saved;
      try { await loadPosts(); renderBoard(); startPoll(); return; }
      catch (e) { API.store.del(API.key('b:' + boardId)); }
    }
    let info;
    try { info = await API.call('boardInfo', { boardId: boardId }); }
    catch (e) { app.innerHTML = '<div class="center"><div class="panel">' + logo() + '<h1>들어갈 수 없어요</h1><p class="muted" style="margin-top:8px;line-height:1.6">' + esc(e.message) + '</p></div></div>'; return; }
    applyTheme(document.body, info.theme);
    renderJoin(info);
  }
  function renderJoin(info) {
    document.title = info.title + ' - ' + BN + '';
    const ro = info.roster;
    const st = { memberId: null, pic: [] };
    let h = '<div class="center"><form class="panel" id="jf">' + logo() + '<h1>' + esc(info.title) + '</h1><span class="cls">' + esc(ro ? ro.name : '누구나 참여') + '</span>';
    if (info.entry === 'free') h += '<h3>내 이름을 적어요</h3><input class="input" name="name" maxlength="12" autocomplete="nickname" placeholder="이름 또는 별명" autofocus>';
    else if (ro && ro.showList) h += '<h3>내 닉네임을 골라요</h3><div class="chips" id="jfList">' + ro.members.map(m => '<button type="button" class="chip" data-mid="' + esc(m.id) + '">' + esc(m.emoji) + ' ' + esc(m.nickname) + '</button>').join('') + '</div>';
    else h += '<h3>내 닉네임을 적어요</h3><input class="input" name="nickname" maxlength="20" autofocus>';
    if (ro && ro.pwType === 'pin') h += '<h3>비밀번호 4자리</h3><input class="input pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off">';
    if (ro && ro.pwType === 'pic') h += '<h3>그림 비밀번호 3개를 눌러요</h3><div class="slots" id="jfSlots"></div><div class="keys" id="jfKeys">' + PIC.map(p => '<button type="button" class="key" data-pic="' + p + '" aria-label="' + p + '">' + p + '</button>').join('') + '</div><button type="button" class="btn ghost" id="jfBack" style="margin-top:6px">지우기</button>';
    h += '<div class="err" id="err"></div><button class="btn primary big" type="submit" style="margin-top:10px">들어가기</button></form></div>';
    app.innerHTML = h;
    const drawSlots = () => { const s = $('#jfSlots'); if (s) s.innerHTML = [0, 1, 2].map(i => '<div class="slot' + (i === st.pic.length ? ' now' : '') + '">' + (st.pic[i] || '') + '</div>').join(''); };
    drawSlots();
    const f = $('#jf');
    f.addEventListener('click', e => {
      const c = e.target.closest('[data-mid]'); if (c) { $$('#jfList .chip').forEach(x => x.classList.remove('on')); c.classList.add('on'); st.memberId = c.dataset.mid; }
      const k = e.target.closest('[data-pic]'); if (k && st.pic.length < 3) { st.pic.push(k.dataset.pic); drawSlots(); }
      if (e.target.closest('#jfBack')) { st.pic.pop(); drawSlots(); }
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#err'); err.textContent = '';
      const body = { boardId: info.id };
      if (info.entry === 'free') {
        body.name = f.name.value.trim();
        let did = API.store.get('doran:device'); if (!did) { did = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); API.store.set('doran:device', did); }
        body.deviceId = did;
      } else if (ro && ro.showList) { if (!st.memberId) { err.textContent = '내 닉네임을 골라 주세요.'; return; } body.memberId = st.memberId; }
      else body.nickname = f.nickname.value.trim();
      if (ro && ro.pwType === 'pin') body.password = f.pin.value;
      if (ro && ro.pwType === 'pic') { if (st.pic.length < 3) { err.textContent = '그림을 3개 눌러 주세요.'; return; } body.password = st.pic.join(','); }
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      try {
        const r = await API.call('join', body);
        S.student = { token: r.token, me: r.me };
        API.store.set(API.key('b:' + info.id), S.student);
        await loadPosts(); renderBoard(); startPoll();
      } catch (ex) { err.textContent = ex.message; btn.disabled = false; st.pic = []; drawSlots(); }
    });
  }

  // ───────── 학생 명단 ─────────
  async function renderRosters() {
    document.title = '학생 명단 - ' + BN + '';
    app.innerHTML = teacherTop('rosters') + '<div class="page">' + spinner() + '</div>';
    const rs = S.rosters = await call('listRosters', { token: tToken() });
    const pwName = { none: '비밀번호 없음', pin: '숫자 4자리', pic: '그림 3개' };
    app.innerHTML = teacherTop('rosters') + '<div class="page"><div class="row"><div><h2>학생 명단</h2><p class="lead">명단을 한 번 만들어 두면 여러 보드에서 같은 닉네임으로 들어와요. 그래서 학생별 모아보기와 AI 분석이 정확해져요.</p></div><span class="spacer"></span><a class="btn primary" href="#roster/new">' + ICON.plus + '새 명단</a></div>'
      + '<div class="card" style="margin-top:20px">' + (rs.length ? rs.map(r => '<div class="list-row"><b>' + esc(r.name) + '</b><span class="muted">' + r.members.length + '명, ' + pwName[r.pwType] + (r.showList ? ', 목록 보여주기' : '') + '</span><span class="spacer"></span><a class="btn" href="#roster/' + esc(r.id) + '">고치기</a><button class="btn danger" data-act="del-roster" data-id="' + esc(r.id) + '">지우기</button></div>').join('')
        : '<div class="empty">아직 명단이 없어요. [새 명단]을 눌러 반 학생들의 닉네임을 만들어 보세요.</div>') + '</div></div>';
  }
  async function renderRosterEdit(id) {
    document.title = '명단 고치기 - ' + BN + '';
    app.innerHTML = teacherTop('rosters') + '<div class="page">' + spinner() + '</div>';
    if (!S.rosters || id !== 'new') S.rosters = await call('listRosters', { token: tToken() });
    const ro = id === 'new' ? { name: '', pwType: 'pic', showList: true, members: [] } : JSON.parse(JSON.stringify(S.rosters.find(r => r.id === id) || {}));
    if (!ro.members) { location.hash = '#rosters'; return; }
    if (id === 'new') for (let i = 0; i < 5; i++) ro.members.push({ nickname: '', emoji: EMOJIS[i], realName: '' });
    S.editRoster = ro;
    const radio = (val, title, sub) => '<label><input type="radio" name="pwType" value="' + val + '"' + (ro.pwType === val ? ' checked' : '') + '><b>' + title + '</b><small>' + sub + '</small></label>';
    app.innerHTML = teacherTop('rosters') + '<div class="page"><a class="btn ghost" href="#rosters">' + ICON.back + '명단 목록</a>'
      + '<div class="card" style="margin-top:12px"><label class="field"><span>명단 이름</span><input class="input" id="roName" maxlength="40" value="' + esc(ro.name) + '" placeholder="예: 3학년 2반"></label>'
      + '<div class="field"><span>비밀번호 방식</span><div class="seg" style="grid-template-columns:repeat(3,1fr)" id="roPw">' + radio('none', '없음', '가벼운 활동용') + radio('pin', '숫자 4자리', '고학년 추천') + radio('pic', '그림 3개', '저학년 추천') + '</div></div>'
      + '<label class="switch"><input type="checkbox" id="roShow"' + (ro.showList ? ' checked' : '') + '><i></i><span>입장 화면에 닉네임 목록 보여주기<small style="display:block;color:var(--sub);font-size:12.5px">끄면 학생이 닉네임을 직접 적어야 해요. 링크를 가진 외부인에게 목록이 보이지 않아요.</small></span></label></div>'
      + '<div class="card"><div class="row" style="margin-bottom:12px"><h3 style="margin:0">학생 (' + '<span id="roCount"></span>명)</h3><span class="spacer"></span>'
      + '<button class="btn" data-act="ro-auto">닉네임 자동 만들기</button><button class="btn" data-act="ro-paste">한꺼번에 넣기</button><button class="btn" data-act="ro-genpw">비밀번호 새로 만들기</button></div>'
      + '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>얼굴</th><th>닉네임 (학생에게 보임)</th><th>실명 (선생님만 보임, 선택)</th><th>비밀번호</th><th></th></tr></thead><tbody id="roRows"></tbody></table></div>'
      + '<div class="row" style="margin-top:12px"><button class="btn" data-act="ro-add">' + ICON.plus + '줄 추가</button><span class="spacer"></span><button class="btn" data-act="ro-cards">입장 카드 인쇄</button><button class="btn primary" data-act="ro-save">저장</button></div>'
      + '<p class="muted" style="font-size:12.5px;margin-top:12px;line-height:1.6">비밀번호는 암호처럼 바꿔서 저장되기 때문에 저장 후에는 다시 볼 수 없어요. 새로 만든 직후에 [입장 카드 인쇄]로 나눠 주세요. 잊어버리면 다시 만들면 돼요.</p></div></div>';
    drawRosterRows();
  }
  function drawRosterRows() {
    const ro = S.editRoster;
    $('#roCount').textContent = ro.members.filter(m => m.nickname).length;
    $('#roRows').innerHTML = ro.members.map((m, i) => '<tr><td><button class="emo" data-act="ro-emoji" data-i="' + i + '" aria-label="얼굴 바꾸기">' + esc(m.emoji || '🙂') + '</button></td>'
      + '<td><input class="input" data-ro="nickname" data-i="' + i + '" maxlength="20" value="' + esc(m.nickname) + '"></td>'
      + '<td><input class="input" data-ro="realName" data-i="' + i + '" maxlength="30" value="' + esc(m.realName) + '"></td>'
      + '<td>' + (m.password ? '<span class="pwshow">' + esc(m.password.split(',').join('')) + '</span>' : (m.hasPw ? '<span class="muted">설정됨</span>' : '<span class="muted">없음</span>')) + '</td>'
      + '<td><button class="btn ghost icon-btn" data-act="ro-del" data-i="' + i + '" aria-label="줄 지우기">×</button></td></tr>').join('');
  }
  function syncRosterInputs() { $$('[data-ro]').forEach(inp => { S.editRoster.members[inp.dataset.i][inp.dataset.ro] = inp.value.trim(); }); }
  function genPassword(type) {
    if (type === 'pin') return String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    const a = PIC.slice(), out = [];
    for (let i = 0; i < 3; i++) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
    return out.join(',');
  }
  async function saveRoster() {
    syncRosterInputs();
    const ro = S.editRoster;
    ro.name = $('#roName').value.trim(); ro.pwType = ($('#roPw input:checked') || {}).value || 'none'; ro.showList = $('#roShow').checked;
    const members = ro.members.filter(m => m.nickname);
    if (ro.pwType !== 'none' && members.some(m => !m.hasPw && !m.password)) {
      if (!await confirmBox('비밀번호가 없는 학생이 있어요. 없는 학생만 새로 만들까요?', '새로 만들기')) return;
      members.forEach(m => { if (!m.hasPw && !m.password) m.password = genPassword(ro.pwType); });
      drawRosterRows();
    }
    try {
      const saved = await call('saveRoster', { token: tToken(), roster: { id: ro.id, name: ro.name, pwType: ro.pwType, showList: ro.showList, members: members } });
      const shown = {}; members.forEach(m => { if (m.password) shown[m.nickname] = m.password; });
      saved.members.forEach(m => { if (shown[m.nickname]) m.password = shown[m.nickname]; });
      S.editRoster = saved; S.rosters = null;
      if (location.hash !== '#roster/' + saved.id) history.replaceState(null, '', '#roster/' + saved.id);
      drawRosterRows();
      toast(Object.keys(shown).length ? '저장했어요. 지금 [입장 카드 인쇄]로 비밀번호를 나눠 주세요.' : '저장했어요.', 4000);
    } catch (e) { toast(e.message, 4000); }
  }
  function printCards() {
    syncRosterInputs();
    const ro = S.editRoster;
    const ms = ro.members.filter(m => m.nickname);
    if (ro.pwType !== 'none' && !ms.some(m => m.password)) { toast('방금 만든 비밀번호만 인쇄할 수 있어요. [비밀번호 새로 만들기]를 먼저 눌러 주세요.', 4000); return; }
    printHtml('<div class="pr-page">' + ms.map(m => '<div class="pr-card"><div class="n">' + esc(m.emoji) + ' ' + esc(m.nickname) + '</div>'
      + (ro.pwType === 'none' ? '<div class="s">비밀번호 없이 들어가요</div>' : '<div class="p">' + (m.password ? esc(m.password.split(',').join(' ')) : '(다시 만들기 필요)') + '</div><div class="s">' + (ro.pwType === 'pic' ? '그림 비밀번호 (순서대로 눌러요)' : '비밀번호 4자리') + '</div>')
      + '<div class="s">' + esc(ro.name) + ', ' + BN + ' 입장 카드</div></div>').join('') + '</div>');
  }

  // ───────── 모아보기 (포트폴리오) ─────────
  async function renderPortfolio() {
    document.title = '모아보기 - ' + BN + '';
    app.innerHTML = teacherTop('portfolio') + '<div class="page">' + spinner() + '</div>';
    const rs = S.rosters = await call('listRosters', { token: tToken() });
    app.innerHTML = teacherTop('portfolio') + '<div class="page"><h2>학생별 모아보기</h2><p class="lead">명단으로 입장한 보드의 글을 학생별로 모아 한 권의 PDF로 만들어요.</p>'
      + (rs.length ? '<div class="card" style="margin-top:20px"><label class="field"><span>명단</span><select class="input" id="pfRoster">' + rs.map(r => '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>').join('') + '</select></label>'
        + '<div class="field"><span>학생</span><div class="checklist" id="pfMembers"></div><div class="row" style="margin-top:8px"><button class="btn ghost" data-act="check-all" data-target="#pfMembers">모두 선택</button></div></div>'
        + '<label class="switch"><input type="checkbox" id="pfReal"><i></i><span>실명도 함께 적기 (선생님 보관용)</span></label>'
        + '<div class="row" style="margin-top:16px"><span class="spacer"></span><button class="btn primary" data-act="pf-build">모아보기 만들기</button></div></div><div id="pfOut"></div>'
        : '<div class="card" style="margin-top:20px"><div class="empty">명단이 있어야 학생별로 모을 수 있어요. <a href="#roster/new">명단 만들기</a></div></div>') + '</div>';
    const draw = () => { const r = rs.find(x => x.id === $('#pfRoster').value); $('#pfMembers').innerHTML = r.members.map(m => '<label><input type="checkbox" value="' + esc(m.id) + '" checked>' + esc(m.emoji) + ' ' + esc(m.nickname) + '</label>').join(''); };
    if (rs.length) { $('#pfRoster').addEventListener('change', draw); draw(); }
  }
  async function buildPortfolio() {
    const rid = $('#pfRoster').value, ro = S.rosters.find(r => r.id === rid);
    const ids = $$('#pfMembers input:checked').map(i => i.value);
    if (!ids.length) { toast('학생을 골라 주세요.'); return; }
    $('#pfOut').innerHTML = spinner();
    const data = await call('portfolio', { token: tToken(), rosterId: rid, memberIds: ids });
    const real = $('#pfReal').checked;
    S.pf = { ro: ro, data: data, real: real };
    $('#pfOut').innerHTML = '<div class="card"><div class="row"><h3 style="margin:0">미리보기</h3><span class="spacer"></span><button class="btn primary" data-act="pf-print">' + ICON.pdf + 'PDF로 저장</button></div>'
      + data.map(d => { const m = ro.members.find(x => x.id === d.memberId) || {}; return '<div class="list-row"><b>' + esc(m.emoji) + ' ' + esc(m.nickname) + (real && m.realName ? ' (' + esc(m.realName) + ')' : '') + '</b><span class="muted">글 ' + d.items.length + '개' + (d.items.length ? ', ' + [...new Set(d.items.map(i => i.boardTitle))].map(esc).join(', ') : '') + '</span></div>'; }).join('') + '</div>';
  }
  async function printPortfolio() {
    const { ro, data, real } = S.pf;
    let h = '';
    for (const d of data) {
      const m = ro.members.find(x => x.id === d.memberId) || {};
      h += '<div class="pr-page"><div class="pr-h"><h1>' + esc(m.emoji) + ' ' + esc(m.nickname) + (real && m.realName ? ' (' + esc(m.realName) + ')' : '') + '</h1><p>' + esc(ro.name) + ', ' + BN + ' 활동 모아보기, 글 ' + d.items.length + '개</p></div>';
      if (!d.items.length) h += '<p>아직 쓴 글이 없어요.</p>';
      for (const it of d.items) {
        let imgs = '';
        for (const a of it.attachments.filter(a => a.kind === 'image').slice(0, 2)) {
          let s = S.media.get(a.id);
          if (!s) s = API.mode === 'demo' ? await call('getFile', { token: tToken(), boardId: it.boardId, fileId: a.id }).then(r => 'data:' + r.mime + ';base64,' + r.data).catch(() => '') : driveThumb(a.id);
          if (s) imgs += '<img src="' + s + '" alt="">';
        }
        h += '<div class="pr-post"><div class="pr-who" style="margin:0 0 4px">' + esc(it.boardTitle) + (it.col ? ' / ' + esc(it.col) : '') + ', ' + fmtDate(it.createdAt) + (it.hearts ? ', 공감 ' + it.hearts : '') + '</div>' + imgs + '<p>' + esc(it.text) + '</p></div>';
      }
      h += '</div>';
    }
    printHtml(h);
  }

  // ───────── AI 분석 ─────────
  function boardPrompt(e) {
    const names = {}; let n = 0;
    const nm = p => e.board.entry === 'free' ? (names[p.authorId] || (names[p.authorId] = '학생' + (++n))) : (p.authorId === 'teacher' ? '선생님' : p.authorName);
    const lines = e.posts.map((p, i) => '#' + (i + 1) + ' (' + nm(p) + (p.col ? ', 칸: ' + p.col : '') + (p.attachments ? ', 첨부 ' + p.attachments + '개' : '') + (p.hearts ? ', 공감 ' + p.hearts : '') + ') ' + String(p.text || '').replace(/\s+/g, ' '));
    return '[보드 분석]\n당신은 학교 수업을 돕는 교육 전문가입니다. 아래는 \'' + e.board.title + '\' 활동에서 학생들이 쓴 글입니다. 작성자 이름은 모두 가명입니다.\n'
      + (e.board.desc ? '활동 설명: ' + e.board.desc + '\n' : '') + '\n' + (lines.join('\n') || '(아직 글이 없어요)')
      + '\n\n다음 형식으로 한국어로 정리해 주세요. 각 내용 뒤에는 근거가 된 글 번호를 [#번호]로 붙이고, 글에 없는 내용은 지어내지 마세요.\n## 전체 요약 (3~4문장)\n## 주요 의견 묶음 (주제별)\n## 눈에 띄는 생각\n## 도움이 필요해 보이는 글\n## 다음 수업에서 다룰 질문 (2~3개)';
  }
  function studentPrompt(nick, items) {
    return '[학생별 분석]\n당신은 학교 수업을 돕는 교육 전문가입니다. 아래는 학생 \'' + nick + '\'(가명)이 여러 활동에서 쓴 글입니다.\n\n'
      + (items.map((it, i) => '#' + (i + 1) + ' [' + it.boardTitle + (it.col ? ' / ' + it.col : '') + '] ' + String(it.text || '').replace(/\s+/g, ' ')).join('\n') || '(아직 글이 없어요)')
      + '\n\n다음 형식으로 한국어로 정리해 주세요. 근거가 된 글 번호를 [#번호]로 붙이고, 글에 없는 내용은 지어내지 마세요. 단정하거나 낙인찍는 표현은 피하세요.\n## ' + nick + '\n**1. 참여 모습 요약** (2~3문장)\n**2. 드러난 강점**\n**3. 성장을 위해 도와줄 점**\n**4. 교사 관찰 기록 초안** (3문장 이내, 사실 중심)';
  }
  function md(t) {
    const out = []; let inList = false;
    String(t || '').split('\n').forEach(line => {
      let l = esc(line).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)_(.+?)_(?=\s|$)/g, '$1<i>$2</i>');
      const li = /^\s*[-*•]\s+/.test(line);
      if (li && !inList) { out.push('<ul>'); inList = true; }
      if (!li && inList) { out.push('</ul>'); inList = false; }
      if (/^#{1,4}\s/.test(line)) out.push('<h4>' + l.replace(/^#{1,4}\s/, '') + '</h4>');
      else if (li) out.push('<li>' + l.replace(/^\s*[-*•]\s+/, '') + '</li>');
      else if (line.trim()) out.push('<p>' + l + '</p>');
    });
    if (inList) out.push('</ul>');
    return out.join('');
  }
  async function renderAi(preBoard) {
    document.title = 'AI 분석 - ' + BN + '';
    app.innerHTML = teacherTop('ai') + '<div class="page">' + spinner() + '</div>';
    const [boards, rosters, ai] = await Promise.all([call('listBoards', { token: tToken() }), call('listRosters', { token: tToken() }), call('aiGetSettings', { token: tToken() })]);
    S.rosters = rosters; S.aiBoards = boards; S.ai = ai;
    const pname = { gemini: 'Gemini', claude: 'Claude', openai: 'ChatGPT' }[ai.provider];
    app.innerHTML = teacherTop('ai') + '<div class="page"><h2>AI 분석</h2><p class="lead">보드 전체 흐름이나 학생 한 명 한 명의 활동을 AI로 정리해요. AI에는 닉네임(가명)만 보내고 실명은 보내지 않아요. 결과는 초안이니 꼭 검토해 주세요.</p>'
      + (ai.hasKey ? '<div class="banner" style="margin-top:16px">연결된 AI: <b>' + pname + '</b> <a href="#settings">바꾸기</a></div>' : '<div class="banner warn" style="margin-top:16px">아직 AI 키가 연결되지 않았어요. <a href="#settings">설정에서 연결하기</a> 또는 [프롬프트 복사]로 쓰고 있는 ChatGPT·Claude·Gemini 채팅에 붙여 넣어도 돼요.</div>')
      + '<div class="card"><div class="seg" id="aiMode"><label><input type="radio" name="aim" value="board" checked><b>보드 분석</b><small>보드 전체 의견을 묶고 요약해요</small></label><label><input type="radio" name="aim" value="student"><b>학생별 분석</b><small>명단 학생마다 활동을 정리해요</small></label></div>'
      + '<div id="aiPick" style="margin-top:16px"></div>'
      + '<div class="row" style="margin-top:16px"><span class="spacer"></span><button class="btn" data-act="ai-copy">프롬프트 복사</button><button class="btn primary" data-act="ai-run"' + (ai.hasKey ? '' : ' disabled') + '>' + ICON.ai + 'AI로 분석하기</button></div><div id="aiProg"></div></div>'
      + '<div id="aiOut"></div></div>';
    const drawPick = () => {
      const mode = $('#aiMode input:checked').value;
      if (mode === 'board') {
        $('#aiPick').innerHTML = boards.length ? '<div class="field"><span>분석할 보드</span><div class="checklist" id="aiBoards">' + boards.slice().reverse().map(b => '<label><input type="checkbox" value="' + esc(b.id) + '"' + (b.id === preBoard ? ' checked' : '') + '>' + esc(b.title) + '</label>').join('') + '</div></div>' : '<div class="empty">보드가 아직 없어요.</div>';
      } else {
        const rr = rosters.filter(r => boards.some(b => b.rosterId === r.id && b.entry === 'roster'));
        $('#aiPick').innerHTML = rr.length ? '<label class="field"><span>명단</span><select class="input" id="aiRoster">' + rr.map(r => '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>').join('') + '</select></label><div id="aiRosterPick"></div>'
          : '<div class="empty">명단으로 입장한 보드가 있어야 학생별로 분석할 수 있어요.</div>';
        const sub = () => {
          const rid = $('#aiRoster').value, r = rosters.find(x => x.id === rid);
          $('#aiRosterPick').innerHTML = '<div class="field"><span>포함할 보드</span><div class="checklist" id="aiBoards">' + boards.filter(b => b.rosterId === rid && b.entry === 'roster').map(b => '<label><input type="checkbox" value="' + esc(b.id) + '" checked>' + esc(b.title) + '</label>').join('') + '</div></div>'
            + '<div class="field"><span>학생</span><div class="checklist" id="aiMembers">' + r.members.map(m => '<label><input type="checkbox" value="' + esc(m.id) + '" checked>' + esc(m.emoji) + ' ' + esc(m.nickname) + '</label>').join('') + '</div></div>';
        };
        if (rr.length) { $('#aiRoster').addEventListener('change', sub); sub(); }
      }
    };
    $('#aiMode').addEventListener('change', drawPick); drawPick();
  }
  async function collectPrompts() {
    const mode = $('#aiMode input:checked').value;
    const bids = $$('#aiBoards input:checked').map(i => i.value);
    if (!bids.length) throw new Error('보드를 하나 이상 골라 주세요.');
    if (mode === 'board') {
      const data = await call('boardPostsForAnalysis', { token: tToken(), boardIds: bids });
      return data.map(e => ({ title: e.board.title + ' 분석', prompt: boardPrompt(e) }));
    }
    const rid = $('#aiRoster').value, r = S.rosters.find(x => x.id === rid);
    const mids = $$('#aiMembers input:checked').map(i => i.value);
    if (!mids.length) throw new Error('학생을 골라 주세요.');
    const pf = await call('portfolio', { token: tToken(), rosterId: rid, memberIds: mids });
    return pf.map(d => { const m = r.members.find(x => x.id === d.memberId) || {}; return { title: m.nickname + ' 활동 분석', prompt: studentPrompt(m.nickname, d.items.filter(i => bids.indexOf(i.boardId) >= 0)) }; });
  }
  async function runAi() {
    const btn = $('[data-act="ai-run"]'); btn.disabled = true;
    try {
      const jobs = await collectPrompts();
      const pn = { gemini: 'Gemini', claude: 'Claude', openai: 'ChatGPT' }[(S.ai || {}).provider] || 'AI';
      if (!await confirmBox(jobs.length + '건의 학생 글을 ' + pn + '(으)로 보내 분석할까요? 닉네임(가명)만 보내고 실명은 보내지 않아요.', '보내고 분석하기')) { btn.disabled = false; return; }
      const out = $('#aiOut'), prog = $('#aiProg');
      out.innerHTML = '';
      S.aiResults = [];
      for (let i = 0; i < jobs.length; i++) {
        prog.innerHTML = '<p class="muted" style="margin-top:12px;font-size:13.5px">분석 중 ' + (i + 1) + '/' + jobs.length + ': ' + esc(jobs[i].title) + '</p><div class="progress"><i style="width:' + Math.round(i / jobs.length * 100) + '%"></i></div>';
        try {
          const r = await aiCall(jobs[i].prompt);
          S.aiResults.push({ title: jobs[i].title, text: r.text });
          out.insertAdjacentHTML('beforeend', '<div class="card"><div class="row"><h3 style="margin:0">' + esc(jobs[i].title) + '</h3><span class="spacer"></span><button class="btn" data-act="ai-copy-one" data-i="' + (S.aiResults.length - 1) + '">복사</button></div><div class="result">' + md(r.text) + '</div></div>');
        } catch (e) { out.insertAdjacentHTML('beforeend', '<div class="banner warn">' + esc(jobs[i].title) + ': ' + esc(e.message) + '</div>'); if (/키|key|401|403/i.test(e.message)) break; }
      }
      prog.innerHTML = S.aiResults.length ? '<div class="row" style="margin-top:14px"><span class="muted" style="font-size:13.5px">분석이 끝났어요. AI 결과는 초안이라 사실과 다른 내용이 있을 수 있어요.</span><span class="spacer"></span><button class="btn primary" data-act="ai-save">드라이브에 문서로 저장</button></div>' : '';
    } catch (e) { toast(e.message, 3500); }
    btn.disabled = false;
  }

  // ───────── 설정 ─────────
  async function renderSettings() {
    document.title = '설정 - ' + BN + '';
    app.innerHTML = teacherTop('settings') + '<div class="page">' + spinner() + '</div>';
    const ai = await call('aiGetSettings', { token: tToken() });
    const P = {
      gemini: { name: 'Gemini', sub: '구글 계정으로 키 발급, 무료 사용량 있음 (추천)', url: 'https://aistudio.google.com/apikey', model: 'gemini-3.5-flash-lite' },
      claude: { name: 'Claude', sub: 'Anthropic 콘솔에서 키 발급, 유료', url: 'https://console.anthropic.com/settings/keys', model: 'claude-sonnet-5-5' },
      openai: { name: 'ChatGPT', sub: 'OpenAI 플랫폼에서 키 발급, 유료', url: 'https://platform.openai.com/api-keys', model: 'gpt-6-luna' }
    };
    S.aiP = P;
    app.innerHTML = teacherTop('settings') + '<div class="page"><h2>설정</h2>'
      + '<div class="card" style="margin-top:20px"><h3>AI 연결</h3><div class="seg" style="grid-template-columns:repeat(3,1fr)" id="aiProv">'
      + Object.keys(P).map(k => '<label><input type="radio" name="prov" value="' + k + '"' + (ai.provider === k ? ' checked' : '') + '><b>' + P[k].name + '</b><small>' + P[k].sub + '</small></label>').join('') + '</div>'
      + '<p style="margin:14px 0;font-size:14px"><a id="aiKeyLink" target="_blank" rel="noopener">API 키 발급 페이지 열기</a></p>'
      + '<label class="field"><span>API 키</span><input class="input" type="password" id="aiKey" autocomplete="off" placeholder="' + (ai.hasKey ? '저장되어 있어요 (바꾸려면 새로 붙여 넣기)' : '발급받은 키를 붙여 넣어요') + '"><small>키는 선생님 구글 계정의 스크립트 안에만 저장되고, 화면이나 학생에게는 보이지 않아요.</small></label>'
      + '<label class="field"><span>모델 (비워 두면 기본값)</span><input class="input" id="aiModel" value="' + esc(ai.model) + '"><small>AI 회사가 모델 이름을 자주 바꿔요. 연결 테스트에서 모델 오류가 나면 발급 페이지에서 최신 모델 이름을 확인해 적어 주세요.</small></label>'
      + '<div class="banner">ChatGPT Plus, Claude Pro 같은 <b>월 구독에는 API 사용이 들어 있지 않아요.</b> API는 따로 결제해요. 키 없이 쓰려면 AI 분석 화면의 [프롬프트 복사]를 이용하세요.</div>'
      + '<div class="banner">AI 분석을 하면 학생 글이 고른 AI 회사로 보내져요. 무료 사용량은 입력한 내용이 AI 개선에 쓰일 수 있으니 회사 약관을 확인해 주세요.</div>'
      + '<div class="row"><button class="btn danger" data-act="ai-clear">키 지우기</button><span class="spacer"></span><button class="btn" data-act="ai-test">연결 테스트</button><button class="btn primary" data-act="ai-save-set">저장</button></div></div>'
      + (API.mode === 'gas' ? '<div class="card"><h3>선생님 전용 주소</h3><p class="muted" style="font-size:14px;line-height:1.7">이 주소로 들어오면 어느 기기에서든 비밀번호 없이 선생님 화면이 열려요. 다른 사람에게 알려지면 [새 주소 만들기]로 바꿔 주세요.</p>'
        + (teacherLink() ? '<div class="banner" style="margin-top:10px;word-break:break-all;font-size:13px">' + esc(teacherLink()) + '</div><div class="row"><button class="btn" data-act="copy-teacher-link">주소 복사</button><button class="btn danger" data-act="reset-key">새 주소 만들기</button></div>'
          : '<p class="muted" style="font-size:13px;margin-top:8px">이 기기는 비밀번호로 들어왔어요. 전용 주소는 드라이브 "' + esc(BN) + '" 폴더의 "내 ' + esc(BN) + ' 주소" 문서에 있어요.</p>') + '</div>' : '')
      + '<div class="card"><h3>' + (S.teacher.hasPassword === false ? '비밀번호 정하기 (선택)' : '선생님 비밀번호 바꾸기') + '</h3><p class="muted" style="font-size:13.5px;margin-bottom:10px">전용 주소 대신 비밀번호로도 들어가고 싶을 때 정해요.</p><div class="row">'
      + (S.teacher.hasPassword === false ? '' : '<input class="input" type="password" id="pwOld" placeholder="지금 비밀번호" style="flex:1;min-width:160px">')
      + '<input class="input" type="password" id="pwNew" placeholder="새 비밀번호 (4글자 이상)" style="flex:1;min-width:160px"><button class="btn primary" data-act="pw-change">' + (S.teacher.hasPassword === false ? '정하기' : '바꾸기') + '</button></div></div>'
      + '<div class="card"><h3>정보</h3><p style="font-size:14px;line-height:1.8">화면 버전 ' + esc(CFG.version) + ', 데이터 처리 버전 ' + esc(S.teacher.version || '-') + '<br>모든 데이터는 선생님 구글 드라이브의 "' + BN + '" 폴더에 있어요.</p>'
      + (API.mode === 'demo' ? '<button class="btn danger" style="margin-top:12px" data-act="demo-reset">데모 데이터 처음으로 되돌리기</button>' : '') + '</div></div>';
    const sync = () => { const k = $('#aiProv input:checked').value; $('#aiKeyLink').href = P[k].url; $('#aiKeyLink').textContent = P[k].name + ' API 키 발급 페이지 열기'; $('#aiModel').placeholder = '기본값: ' + P[k].model; };
    $('#aiProv').addEventListener('change', sync); sync();
  }

  // ───────── 버튼 동작 ─────────
  const ACT = {
    'close-modal': () => closeModal(),
    'lp-go': el => { const t = $(el.getAttribute('href')); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); },
    'lp-top': () => window.scrollTo({ top: 0, behavior: 'smooth' }),
    'lp-nocopy': () => toast('배포자가 템플릿 사본 링크를 연결하면 이 버튼이 바로 사본 만들기로 이어져요.', 4000),
    'lp-mine': () => {
      openModal('<h2>내 ' + esc(BN) + ' 열기</h2><p class="muted" style="font-size:14px;line-height:1.7;margin-bottom:12px"><b>선생님 전용 주소</b>를 붙여 넣어 주세요. 주소는 구글 드라이브 <b>"' + esc(BN) + '" 폴더 → "내 ' + esc(BN) + ' 주소"</b> 문서에 있어요.</p>'
        + '<input class="input" id="mineUrl" placeholder="https://…?s=…#k=…" autocomplete="off"><div class="err" id="err"></div>'
        + '<div class="foot"><button class="btn" data-act="close-modal">취소</button><button class="btn primary" data-act="lp-mine-go">열기</button></div>');
      setTimeout(() => { const el = $('#mineUrl'); if (el) el.focus(); }, 50);
    },
    'lp-mine-go': () => {
      const m = parseMine($('#mineUrl').value);
      if (!m) { $('#err').textContent = '주소 모양이 달라요. "내 ' + BN + ' 주소" 문서의 주소를 통째로 붙여 넣어 주세요.'; return; }
      goMine(m);
    },
    'close-modal-go': el => { closeModal(); location.hash = el.getAttribute('href'); },
    logout: () => { API.store.del(API.key('teacher')); S.teacher = null; location.hash = ''; route(); },
    'demo-student': async () => {
      try {
        const t = (await API.call('teacherLogin', { password: '1234' })).token;
        const bs = await API.call('listBoards', { token: t });
        const b = bs.filter(x => x.entry === 'roster').pop() || bs[0];
        location.hash = '#b=' + encodeURIComponent(b.id);
      } catch (e) { toast(e.message); }
    },
    'new-board': () => newBoard(),
    'open-board': el => { location.hash = '#board/' + el.dataset.id; },
    'wz-next': () => {
      const f = $('#bf'), n = Number(f.dataset.step);
      if (n === 1 && !f.title.value.trim()) { $('#err').textContent = '보드 제목을 적어 주세요.'; f.title.focus(); return; }
      $('#err').textContent = ''; wizGo(n + 1);
    },
    'wz-back': () => { const f = $('#bf'); $('#err').textContent = ''; wizGo(Number(f.dataset.step) - 1); },
    'create-board': async el => {
      const d = readBoardForm();
      if (!d.title) { $('#err').textContent = '보드 제목을 적어 주세요.'; if ($('#bf').classList.contains('wizard')) wizGo(1); return; }
      if (d.entry === 'roster' && !d.rosterId) { $('#err').textContent = '명단을 먼저 만들어 주세요.'; return; }
      el.disabled = true;
      try { const b = await call('createBoard', { token: tToken(), board: d }); closeModal(); location.hash = '#board/' + b.id; setTimeout(showQr, 400); }
      catch (e) { $('#err').textContent = e.message; el.disabled = false; }
    },
    'save-board': async el => {
      const d = readBoardForm();
      if (!d.title) { $('#err').textContent = '보드 제목을 적어 주세요.'; return; }
      el.disabled = true;
      try { S.board = await call('updateBoard', { token: tToken(), boardId: S.boardId, patch: d }); closeModal(); renderBoard(); toast('저장했어요.'); }
      catch (e) { $('#err').textContent = e.message; el.disabled = false; }
    },
    archive: async () => {
      if (!await confirmBox('이 보드를 보관할까요? 목록에서 사라지지만 드라이브의 글과 사진은 그대로 남아요.', '보관하기')) return;
      await call('archiveBoard', { token: tToken(), boardId: S.boardId }); location.hash = '#home';
    },
    reveal: async () => { S.board = await call('updateBoard', { token: tToken(), boardId: S.boardId, patch: { revealed: true } }); renderBoard(); toast('모두에게 공개했어요.'); },
    compose: () => openCompose(),
    'cp-col': el => { S.draft.col = Number(el.dataset.i); $$('#cpCols .chip').forEach(c => c.classList.toggle('on', c === el)); $('#cpText').style.setProperty('--c', 'var(--n' + (S.draft.col % 4 + 1) + ')'); },
    'cp-color': el => { S.draft.color = Number(el.dataset.i); $$('#cpColors .chip').forEach(c => c.classList.toggle('on', c === el)); $('#cpText').style.setProperty('--c', 'var(--n' + (S.draft.color + 1) + ')'); },
    'cp-unatt': el => { S.draft.files.splice(Number(el.dataset.i), 1); renderDraftAtts(); },
    'cp-voice': () => toggleVoice(),
    'cp-send': () => sendPost(),
    heart: async el => {
      const p = S.posts.find(x => x.id === el.dataset.id); if (!p) return;
      const token = S.mode === 'teacher' ? tToken() : S.student.token;
      try { const r = await call('heart', { token: token, boardId: S.boardId, postId: p.id }); p.hearts = r.count; p.hearted = r.mine; S.sig = ''; renderPosts(); } catch (e) { toast(e.message); }
    },
    del: async el => {
      if (!await confirmBox('이 글을 지울까요?', '지우기')) return;
      const token = S.mode === 'teacher' ? tToken() : S.student.token;
      try { await call('deletePost', { token: token, boardId: S.boardId, postId: el.dataset.id }); await loadPosts(); S.sig = ''; renderPosts(); } catch (e) { toast(e.message); }
    },
    approve: async el => { await call('approvePost', { token: tToken(), boardId: S.boardId, postId: el.dataset.id }); await loadPosts(); S.sig = ''; renderPosts(); toast('승인했어요.'); },
    'view-img': async el => {
      const fid = el.dataset.fid;
      const src = S.media.get(fid) || (API.mode === 'demo' ? await fileData(fid) : 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(fid) + '&sz=w2000');
      const d = document.createElement('div'); d.className = 'lightbox';
      d.innerHTML = '<button class="close" aria-label="닫기">×</button><img alt="">';
      const im = d.querySelector('img'); im.src = src; im.onerror = () => fileData(fid).then(u => { im.src = u; }).catch(() => {});
      d.addEventListener('click', () => d.remove()); document.body.appendChild(d);
    },
    'view-video': async el => {
      const fid = el.dataset.fid;
      const d = document.createElement('div'); d.className = 'lightbox';
      if (API.mode === 'demo') { try { d.innerHTML = '<button class="close">×</button><video controls autoplay src="' + await fileData(fid) + '"></video>'; } catch (e) { toast(e.message); return; } }
      else d.innerHTML = '<button class="close">×</button><iframe src="https://drive.google.com/file/d/' + encodeURIComponent(fid) + '/preview" allow="autoplay"></iframe>';
      d.addEventListener('click', e => { if (e.target === d || e.target.classList.contains('close')) d.remove(); }); document.body.appendChild(d);
    },
    'open-file': async el => {
      const fid = el.dataset.fid;
      if (API.mode !== 'demo') { window.open('https://drive.google.com/file/d/' + encodeURIComponent(fid) + '/view', '_blank', 'noopener'); return; }
      try { const u = await fileData(fid); const blob = await (await fetch(u)).blob(); window.open(URL.createObjectURL(blob), '_blank'); } catch (e) { toast(e.message); }
    },
    qr: () => showQr(),
    'qr-full': () => qrFull(),
    'copy-link': () => copy(studentLink(S.boardId), '학생 링크를 복사했어요.'),
    'print-board': () => printBoard({ images: true }),
    'ai-board': () => { location.hash = '#ai/' + S.boardId; },
    share: () => showShare(),
    'share-pdf': () => { const img = $('#shImg').checked; closeModal(); printBoard({ hideNames: true, images: img }); },
    'share-form': () => { if (CFG.galleryFormUrl) window.open(CFG.galleryFormUrl, '_blank', 'noopener'); else toast('갤러리 신청서가 아직 연결되지 않았어요.', 3000); },
    'board-settings': () => boardSettings(),
    leave: () => { API.store.del(API.key('b:' + S.boardId)); stopPoll(); studentFlow(S.boardId); },
    'del-roster': async el => {
      if (!await confirmBox('이 명단을 지울까요?', '지우기')) return;
      try { await call('deleteRoster', { token: tToken(), rosterId: el.dataset.id }); renderRosters(); } catch (e) { toast(e.message, 4000); }
    },
    'ro-add': () => { syncRosterInputs(); S.editRoster.members.push({ nickname: '', emoji: EMOJIS[S.editRoster.members.length % EMOJIS.length], realName: '' }); drawRosterRows(); },
    'ro-del': el => { syncRosterInputs(); S.editRoster.members.splice(Number(el.dataset.i), 1); drawRosterRows(); },
    'ro-emoji': el => { syncRosterInputs(); const m = S.editRoster.members[el.dataset.i]; m.emoji = EMOJIS[(EMOJIS.indexOf(m.emoji) + 1) % EMOJIS.length]; drawRosterRows(); },
    'ro-auto': () => {
      syncRosterInputs();
      const used = new Set(S.editRoster.members.map(m => m.nickname).filter(Boolean));
      S.editRoster.members.forEach(m => {
        if (m.nickname) return;
        for (let t = 0; t < 50; t++) { const a = rnd(ANIMALS), nn = rnd(ADJ) + a[0]; if (!used.has(nn)) { used.add(nn); m.nickname = nn; m.emoji = a[1]; break; } }
      });
      drawRosterRows();
    },
    'ro-paste': () => {
      openModal('<h2>한꺼번에 넣기</h2><p class="muted" style="font-size:14px;line-height:1.6;margin-bottom:12px">한 줄에 한 명씩 적어요. 실명도 넣으려면 쉼표 뒤에 적어요.<br>예) 별빛토끼, 김하늘</p><textarea class="input" id="roBulk" style="min-height:200px" autofocus></textarea><div class="foot"><button class="btn" data-act="close-modal">취소</button><button class="btn primary" data-act="ro-bulk-ok">넣기</button></div>');
    },
    'ro-bulk-ok': () => {
      syncRosterInputs();
      const lines = $('#roBulk').value.split('\n').map(l => l.trim()).filter(Boolean);
      const ms = S.editRoster.members.filter(m => m.nickname);
      lines.forEach(l => { const [n, r] = l.split(',').map(s => (s || '').trim()); ms.push({ nickname: n.slice(0, 20), realName: (r || '').slice(0, 30), emoji: EMOJIS[ms.length % EMOJIS.length] }); });
      S.editRoster.members = ms; closeModal(); drawRosterRows();
    },
    'ro-genpw': async () => {
      syncRosterInputs();
      const type = ($('#roPw input:checked') || {}).value;
      if (type === 'none') { toast('비밀번호 방식을 먼저 골라 주세요.'); return; }
      const has = S.editRoster.members.some(m => m.hasPw);
      if (has && !await confirmBox('모든 학생의 비밀번호를 새로 만들까요? 예전 비밀번호로는 들어올 수 없게 돼요.', '새로 만들기')) return;
      S.editRoster.members.forEach(m => { if (m.nickname) m.password = genPassword(type); });
      drawRosterRows(); toast('[저장]을 눌러야 적용돼요.');
    },
    'ro-save': () => saveRoster(),
    'ro-cards': () => printCards(),
    'check-all': el => { const box = $(el.dataset.target); const all = $$('input', box); const on = all.some(i => !i.checked); all.forEach(i => { i.checked = on; }); },
    'pf-build': () => buildPortfolio().catch(e => toast(e.message)),
    'pf-print': () => printPortfolio(),
    'ai-run': () => runAi(),
    'ai-copy': async () => {
      try { const jobs = await collectPrompts(); copy(jobs.map(j => j.prompt).join('\n\n----------\n\n'), '프롬프트를 복사했어요. 쓰고 있는 AI 채팅에 붙여 넣어 주세요.'); }
      catch (e) { toast(e.message); }
    },
    'ai-copy-one': el => copy(S.aiResults[el.dataset.i].text),
    'ai-save': async el => {
      el.disabled = true;
      try {
        const text = S.aiResults.map(r => '# ' + r.title + '\n' + r.text).join('\n\n');
        const r = await call('saveDoc', { token: tToken(), title: 'AI 분석 ' + new Date().toLocaleDateString('ko-KR'), text: text });
        if (API.mode === 'demo') toast('데모에서는 실제 문서가 만들어지지 않아요.');
        else { toast('드라이브 "AI 분석 결과" 폴더에 저장했어요.'); window.open(r.url, '_blank', 'noopener'); }
      } catch (e) { toast(e.message); }
      el.disabled = false;
    },
    'ai-save-set': async () => {
      try {
        S.aiCfg = null; const r = await call('aiSaveSettings', { token: tToken(), provider: $('#aiProv input:checked').value, model: $('#aiModel').value, key: $('#aiKey').value });
        $('#aiKey').value = ''; $('#aiKey').placeholder = r.hasKey ? '저장되어 있어요 (바꾸려면 새로 붙여 넣기)' : '발급받은 키를 붙여 넣어요';
        toast('저장했어요.');
      } catch (e) { toast(e.message); }
    },
    'ai-test': async el => {
      el.disabled = true;
      try {
        S.aiCfg = null; await call('aiSaveSettings', { token: tToken(), provider: $('#aiProv input:checked').value, model: $('#aiModel').value, key: $('#aiKey').value });
        $('#aiKey').value = '';
        S.aiCfg = null;
        const r = await aiCall('연결 테스트입니다. "연결 성공"이라고만 답해 주세요.');
        toast('연결됐어요! (' + r.model + ')', 3500);
      } catch (e) { toast(e.message, 5000); }
      el.disabled = false;
    },
    'ai-clear': async () => { S.aiCfg = null; await call('aiSaveSettings', { token: tToken(), provider: $('#aiProv input:checked').value, model: $('#aiModel').value, clearKey: true }); toast('키를 지웠어요.'); renderSettings(); },
    'pw-change': async () => {
      try {
        await call('changeTeacherPassword', { token: tToken(), oldPassword: $('#pwOld') ? $('#pwOld').value : '', newPassword: $('#pwNew').value });
        S.teacher.hasPassword = true; API.store.set(API.key('teacher'), S.teacher);
        toast('비밀번호를 정했어요.'); renderSettings();
      } catch (e) { toast(e.message); }
    },
    'upd-open': () => {
      const ctx = { from: S.teacher.version, to: CFG.latestBackend || CFG.version, scriptId: (S.ping || {}).scriptId || '' };
      openModal(ModamGuide.updateHtml(ctx), { wide: true });
      clearInterval(S.updTimer);
      S.updTimer = setInterval(async () => {
        if (!S.modal) { clearInterval(S.updTimer); return; }
        try {
          const p = await API.call('ping', {});
          const x = String(p.version).split('.').map(Number), y = String(ctx.to).split('.').map(Number);
          if (x[0] > y[0] || (x[0] === y[0] && (x[1] > y[1] || (x[1] === y[1] && x[2] >= y[2])))) {
            clearInterval(S.updTimer);
            S.teacher.version = p.version; API.store.set(API.key('teacher'), S.teacher);
            const w = $('#updWait'); if (w) w.innerHTML = '🎉 <b>' + esc(p.version) + '</b> 버전으로 바뀌었어요! 창을 닫아도 돼요.';
          }
        } catch (e) { /* 다음에 다시 확인 */ }
      }, 5000);
    },
    'upd-copy': () => copy(window.DORAN_BACKEND_SRC || '', '새 코드를 복사했어요. 편집기의 Code.gs에 붙여 넣어 주세요.'),
    'copy-teacher-link': () => copy(teacherLink(), '선생님 전용 주소를 복사했어요.'),
    'welcome-new-board': () => { closeModal(); newBoard(); },
    'reset-key': async () => {
      if (!await confirmBox('새 주소를 만들까요? 예전 선생님 주소로는 더 이상 들어올 수 없어요. 학생 QR은 그대로예요.', '새로 만들기')) return;
      try { const r = await call('resetTeacherKey', { token: tToken() }); S.teacher.key = r.key; API.store.set(API.key('teacher'), S.teacher); renderSettings(); toast('새 주소를 만들었어요. 즐겨찾기를 바꿔 주세요.', 4000); }
      catch (e) { toast(e.message); }
    },
    'demo-reset': async () => {
      if (!await confirmBox('데모 데이터를 처음 상태로 되돌릴까요?', '되돌리기')) return;
      window.DoranDemo.reset(); API.store.del(API.key('teacher')); location.href = '?demo=1';
    }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = ACT[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    Promise.resolve(fn(el, e)).catch(err => { if (err && !err.expired) toast(err.message || String(err), 3500); });
  });
  document.addEventListener('change', async e => {
    const el = e.target.closest('[data-change]'); if (!el) return;
    if (el.dataset.change === 'cp-files') addFiles(el);
    if (el.dataset.change === 'toggle-reveal') {
      try { S.board = await call('updateBoard', { token: tToken(), boardId: S.boardId, patch: { revealed: !el.checked } }); renderBoard(); toast(el.checked ? '다시 가렸어요.' : '모두에게 공개했어요.'); }
      catch (err) { toast(err.message); }
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $$('.lightbox,.qr-full').forEach(d => d.remove()); } });
  window.addEventListener('hashchange', () => { if (!params.get('b')) route(); });
  // 메인 페이지의 설치 버튼: 같은 클릭으로 설치 안내를 열면서 안내창(구글 화면 위에 뜨는 작은 창)도 함께 띄워요
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-install]');
    if (!a || !window.ModamGuide || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, '', '?install');
    window.scrollTo(0, 0);
    ModamGuide.renderInstall(app, logo(true), { pip: true });
  }, true);
  window.addEventListener('popstate', () => location.reload());
  route();
})();
