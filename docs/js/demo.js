// 데모 모드: 실제 백엔드 코드(Code.gs)를 브라우저 안에서 그대로 돌려요.
// 구글 계정 없이 기능을 미리 써 볼 수 있고, 데이터는 이 브라우저에만 저장돼요.
(function () {
  const KEY = 'modam-demo-v2';
  let st = null;

  // ── 작은 SHA-256 (Utilities.computeDigest 흉내) ──
  function sha256(str) {
    const bytes = new TextEncoder().encode(str);
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const l = bytes.length, withPad = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    withPad.set(bytes); withPad[l] = 0x80;
    const dv = new DataView(withPad.buffer); dv.setUint32(withPad.length - 4, l * 8);
    const w = new Uint32Array(64), r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < withPad.length; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
      for (let t = 16; t < 64; t++) { const s0 = r(w[t-15],7)^r(w[t-15],18)^(w[t-15]>>>3), s1 = r(w[t-2],17)^r(w[t-2],19)^(w[t-2]>>>10); w[t] = (w[t-16]+s0+w[t-7]+s1)|0; }
      let [a,b,c,d,e,f,g,h] = H;
      for (let t = 0; t < 64; t++) { const t1 = (h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+K[t]+w[t])|0, t2 = ((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))|0; h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0; }
      H[0]=(H[0]+a)|0; H[1]=(H[1]+b)|0; H[2]=(H[2]+c)|0; H[3]=(H[3]+d)|0; H[4]=(H[4]+e)|0; H[5]=(H[5]+f)|0; H[6]=(H[6]+g)|0; H[7]=(H[7]+h)|0;
    }
    const out = []; H.forEach(x => { out.push((x>>>24)&255, (x>>>16)&255, (x>>>8)&255, x&255); });
    return out.map(b => b > 127 ? b - 256 : b);
  }
  const b64ToBytes = s => Array.from(atob(s), c => c.charCodeAt(0));
  const bytesToB64 = b => { let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i] & 255); return btoa(s); };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  // ── 상태 저장 ──
  function fresh() { return { n: 0, props: {}, cache: {}, ss: {}, folders: {}, files: {} }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 용량이 넘치면 메모리에만 */ } }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  const nid = p => p + (++st.n) + Math.random().toString(36).slice(2, 6);

  // ── 구글 서비스 흉내 ──
  function sheetObj(ssId, name) {
    const data = () => st.ss[ssId].sheets.find(s => s.name === name).data;
    const set = (r, c, x) => {
      if (typeof x === 'string' && x[0] === "'") x = x.slice(1);
      const d = data(); while (d.length < r) d.push([]); d[r - 1][c - 1] = x;
    };
    const sh = {
      getName: () => name, setName: n => { st.ss[ssId].sheets.find(s => s.name === name).name = n; name = n; },
      getLastRow: () => data().length, setFrozenRows() {},
      appendRow: row => { const r = data().length + 1; row.forEach((x, j) => set(r, j + 1, x)); },
      deleteRow: r => data().splice(r - 1, 1),
      getRange: (r, c, nr, nc) => ({
        getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = []; for (let j = 0; j < (nc || 1); j++) { const v = (data()[r - 1 + i] || [])[c - 1 + j]; row.push(v === undefined || v === null ? '' : v); } out.push(row); } return out; },
        setValues: v => { v.forEach((row, i) => row.forEach((x, j) => set(r + i, c + j, x))); return sh.getRange(r, c, nr, nc); },
        setValue: x => { set(r, c, x); }, setFontWeight() { return this; }, setBackground() { return this; }
      })
    };
    return sh;
  }
  function ssObj(id) {
    return {
      getId: () => id,
      getSheets: () => st.ss[id].sheets.map(s => sheetObj(id, s.name)),
      getSheetByName: n => st.ss[id].sheets.some(s => s.name === n) ? sheetObj(id, n) : null,
      insertSheet: n => { st.ss[id].sheets.push({ name: n, data: [] }); return sheetObj(id, n); }
    };
  }
  function fileObj(id) {
    const f = st.files[id];
    return {
      getId: () => id, moveTo: fo => { f.parents = [fo.getId()]; }, setSharing() {}, getSize: () => f.size,
      getUrl: () => '#', getBlob: () => ({ getContentType: () => f.mime, getBytes: () => b64ToBytes(f.b64 || '') }),
      getParents: () => { const ps = f.parents.slice(); let i = 0; return { hasNext: () => i < ps.length, next: () => folderObj(ps[i++]) }; }
    };
  }
  function folderObj(id) {
    return {
      getId: () => id,
      createFolder: n => { const nidv = nid('fo'); st.folders[nidv] = { name: n, parent: id }; return folderObj(nidv); },
      createFile: blob => { const fid = nid('fi'); st.files[fid] = { name: blob.name, mime: blob.mime, size: blob.bytes.length, b64: bytesToB64(blob.bytes), parents: [id] }; return fileObj(fid); },
      getFoldersByName: n => { const ids = Object.keys(st.folders).filter(k => st.folders[k].parent === id && st.folders[k].name === n); let i = 0; return { hasNext: () => i < ids.length, next: () => folderObj(ids[i++]) }; }
    };
  }
  const services = {
    Utilities: {
      getUuid: uuid, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
      computeDigest: (a, s) => sha256(s), base64Decode: b64ToBytes, base64Encode: bytesToB64,
      newBlob: (bytes, mime, name) => ({ bytes: bytes, mime: mime, name: name }),
      formatDate: d => d.toISOString().slice(0, 10)
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => st.props[k] == null ? null : st.props[k], setProperty: (k, v) => { st.props[k] = String(v); }, setProperties: o => Object.assign(st.props, o), deleteProperty: k => { delete st.props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => st.cache[k] == null ? null : st.cache[k], put: (k, v) => { st.cache[k] = v; }, remove: k => { delete st.cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: {
      openById: id => ssObj(id),
      create: n => { const id = nid('ss'); st.ss[id] = { name: n, sheets: [{ name: 'Sheet1', data: [] }] }; st.files[id] = { name: n, mime: 'sheet', size: 0, parents: [] }; return ssObj(id); }
    },
    DriveApp: { getFolderById: id => folderObj(id), getFileById: id => fileObj(id), Access: {}, Permission: {} },
    ContentService: { createTextOutput: s => ({ s: s, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
    HtmlService: { createHtmlOutput: s => ({ s: s, setTitle() { return this; }, setXFrameOptionsMode() { return this; } }), XFrameOptionsMode: {} },
    ScriptApp: { getService: () => ({ getUrl: () => '' }), getScriptId: () => 'demo-script' },
    UrlFetchApp: { fetch: (url, opt) => fakeAi(opt && opt.payload) },
    DocumentApp: { create: () => ({ getBody: () => ({ appendParagraph: () => ({ setHeading() {} }) }), saveAndClose() {}, getUrl: () => '#demo-doc', getId: () => { const id = nid('doc'); st.files[id] = { name: 'doc', parents: [] }; return id; } }), ParagraphHeading: {} }
  };

  function fakeAi(payload) {
    const p = String(payload || '');
    const isStudent = p.indexOf('학생별 분석') >= 0;
    const name = (p.match(/학생 '([^']+)'/) || [])[1] || '이 학생';
    const text = isStudent
      ? '## ' + name + '\n**1. 참여 모습 요약**\n여러 활동에 꾸준히 참여했고, 생활 속 문제를 구체적인 장소와 함께 적었어요 [#1].\n\n**2. 드러난 강점**\n- 관찰한 내용을 근거로 의견을 말해요 [#1]\n- 사진을 함께 올려 친구들이 이해하기 쉽게 했어요 [#2]\n\n**3. 성장을 위해 도와줄 점**\n- 해결 방법까지 한 문장 더 써 보도록 이끌어 주세요.\n\n**4. 교사 관찰 기록 초안**\n우리 동네의 안전 문제를 직접 관찰하고 사진 자료와 함께 개선 방안을 제안함.\n\n_(데모에서 보여 주는 예시 결과예요. 실제로는 연결한 AI가 학생 글을 읽고 써 줘요.)_'
      : '## 전체 요약\n학생들은 안전, 환경, 즐거움 세 가지 방향에서 동네에 필요한 것을 제안했어요. 특히 등하굣길 안전에 대한 의견이 많았어요 [#1][#3].\n\n## 주요 의견 묶음\n- **안전**: 신호등, 가로등, 놀이터 시설 보수 [#1][#2][#3]\n- **환경**: 분리수거함 확충, 개천 정화 활동 [#4][#5]\n- **즐거움**: 동네 장터, 이야기 나누는 책방 [#6]\n\n## 눈에 띄는 생각\n- 우리 반이 직접 줍기 활동을 하자는 실천 제안 [#5]\n\n## 도움이 필요해 보이는 글\n- 문제만 쓰고 이유가 없는 글은 "왜 필요할까?"를 더 물어 주세요.\n\n## 다음 수업 질문\n1. 우리가 직접 할 수 있는 일과 어른의 도움이 필요한 일은 무엇일까?\n2. 의견을 누구에게 어떻게 전하면 좋을까?\n\n_(데모에서 보여 주는 예시 결과예요. 실제로는 연결한 AI가 학생 글을 읽고 써 줘요.)_';
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: text }] } }] }) };
  }

  let api = null;
  function boot() {
    const names = Object.keys(services);
    api = new Function(names.join(','), window.DORAN_BACKEND_SRC + '\nreturn { doPost: doPost, H: H, setTeacherPassword_: setTeacherPassword_ };').apply(null, names.map(n => services[n]));
  }
  function raw(body) { return JSON.parse(api.doPost({ postData: { contents: JSON.stringify(body) } }).s); }
  function must(body) { const r = raw(body); if (!r.ok) throw new Error(r.error); return r.data; }

  // ── 예시 데이터 ──
  const svgB64 = s => btoa(unescape(encodeURIComponent(s)));
  const IMG = {
    playground: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#BFD8F2"/><circle cx="330" cy="56" r="26" fill="#FFF3C4"/><rect y="170" width="400" height="90" fill="#C9B79C"/><path d="M48 170 L92 70 L114 70 L70 170" fill="#E8607A"/><rect x="88" y="70" width="11" height="100" fill="#8C6A4E"/><rect x="110" y="70" width="11" height="100" fill="#8C6A4E"/><rect x="215" y="88" width="9" height="82" fill="#6C7A8C"/><rect x="306" y="88" width="9" height="82" fill="#6C7A8C"/><rect x="211" y="84" width="108" height="9" fill="#6C7A8C"/><path d="M243 93 V132 M288 93 V132" stroke="#6C7A8C" stroke-width="3"/><rect x="231" y="132" width="26" height="7" fill="#3A47B8"/><rect x="276" y="132" width="26" height="7" fill="#3A47B8"/><path d="M130 208 L165 192 L180 214 L218 196 L242 222" stroke="#5C4632" stroke-width="5" fill="none"/></svg>',
    crack: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="#C9B79C"/><path d="M20 90 L110 140 L95 200 L170 230 L190 300" stroke="#5C4632" stroke-width="9" fill="none"/><path d="M110 140 L220 115" stroke="#5C4632" stroke-width="6" fill="none"/><circle cx="235" cy="240" r="20" fill="#B3A285"/></svg>',
    market: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><rect width="400" height="240" fill="#FFE7B8"/><rect y="176" width="400" height="64" fill="#E9C98F"/><rect x="36" y="92" width="120" height="86" fill="#fff"/><path d="M28 92 h136 l-11 -32 h-114z" fill="#3A47B8"/><circle cx="70" cy="150" r="10" fill="#E8607A"/><circle cx="96" cy="150" r="10" fill="#F2B544"/><circle cx="122" cy="150" r="10" fill="#7CC7A5"/><rect x="236" y="92" width="124" height="86" fill="#fff"/><path d="M228 92 h140 l-11 -32 h-118z" fill="#E8607A"/><rect x="254" y="136" width="26" height="24" rx="4" fill="#CFE0FF"/><rect x="290" y="136" width="26" height="24" rx="4" fill="#FFC9CF"/><rect x="326" y="136" width="20" height="24" rx="4" fill="#C3EAD8"/><circle cx="196" cy="164" r="13" fill="#1E2350"/><rect x="186" y="176" width="20" height="34" rx="8" fill="#1E2350"/></svg>'
  };
  const PDF = 'JVBERi0xLjQKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqCjIgMCBvYmo8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PmVuZG9iagozIDAgb2JqPDwvVHlwZS9QYWdlL1BhcmVudCAyIDAgUi9NZWRpYUJveFswIDAgMjAwIDEwMF0vQ29udGVudHMgNCAwIFIvUmVzb3VyY2VzPDwvRm9udDw8L0YxIDUgMCBSPj4+Pj4+ZW5kb2JqCjQgMCBvYmo8PC9MZW5ndGggNDQ+PnN0cmVhbQpCVCAvRjEgMTggVGYgMjAgNDAgVGQgKERvcmFuIERlbW8pIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iajw8L1R5cGUvRm9udC9TdWJ0eXBlL1R5cGUxL0Jhc2VGb250L0hlbHZldGljYT4+ZW5kb2JqCnRyYWlsZXI8PC9Sb290IDEgMCBSPj4KJSVFT0YK';

  // 체험학습 사진용 간단한 그림들
  const scene = (sky, ground, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="' + sky + '"/><rect y="186" width="400" height="74" fill="' + ground + '"/>' + body + '</svg>';
  Object.assign(IMG, {
    bus: scene('#CFE6FF', '#9FCB8A', '<circle cx="340" cy="52" r="24" fill="#FFF1B0"/><rect x="70" y="104" width="250" height="92" rx="18" fill="#F2B544"/><rect x="88" y="118" width="44" height="34" rx="6" fill="#E8F4FF"/><rect x="142" y="118" width="44" height="34" rx="6" fill="#E8F4FF"/><rect x="196" y="118" width="44" height="34" rx="6" fill="#E8F4FF"/><rect x="250" y="118" width="54" height="56" rx="6" fill="#E8F4FF"/><circle cx="120" cy="198" r="17" fill="#333"/><circle cx="274" cy="198" r="17" fill="#333"/><rect x="70" y="160" width="250" height="8" fill="#D9961E"/>'),
    museum: scene('#F3EEE6', '#D8CBB6', '<path d="M90 96 L200 46 L310 96z" fill="#B9A98F"/><rect x="96" y="96" width="208" height="14" fill="#A89A80"/>' + [112, 152, 192, 232, 272].map(x => '<rect x="' + x + '" y="112" width="16" height="74" fill="#EDE5D6"/>').join('') + '<rect x="90" y="186" width="220" height="10" fill="#A89A80"/><circle cx="60" cy="210" r="9" fill="#1E2350"/><rect x="53" y="218" width="14" height="22" rx="6" fill="#3A47B8"/><circle cx="340" cy="212" r="9" fill="#1E2350"/><rect x="333" y="220" width="14" height="22" rx="6" fill="#E8607A"/>'),
    sea: scene('#BFE3FF', '#F3DDA5', '<rect y="150" width="400" height="40" fill="#5FA8E8"/><path d="M0 150 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="#7FBDF0"/><rect x="300" y="62" width="22" height="90" fill="#fff"/><rect x="300" y="82" width="22" height="12" fill="#E8607A"/><rect x="300" y="112" width="22" height="12" fill="#E8607A"/><path d="M296 62 h30 l-15 -18z" fill="#E8607A"/><circle cx="80" cy="60" r="24" fill="#FFE08A"/><path d="M150 206 l12 -18 l12 18z" fill="#E9A86A"/>'),
    forest: scene('#DFF3E4', '#8DBF7A', [40, 110, 180, 250, 320].map((x, i) => '<rect x="' + (x + 16) + '" y="' + (140 - i % 2 * 10) + '" width="10" height="50" fill="#8C6A4E"/><circle cx="' + (x + 21) + '" cy="' + (118 - i % 2 * 10) + '" r="34" fill="' + ['#4E9E62', '#5DB070', '#3F8C55'][i % 3] + '"/>').join('') + '<circle cx="200" cy="230" r="8" fill="#E8607A"/><circle cx="230" cy="236" r="6" fill="#FFE08A"/>'),
    picnic: scene('#D7ECFF', '#A9D68F', '<circle cx="330" cy="58" r="26" fill="#FFE08A"/><path d="M80 216 L320 216 L290 170 L110 170z" fill="#E8607A"/><path d="M120 170 L106 216 M160 170 L152 216 M200 170 L200 216 M240 170 L248 216 M280 170 L294 216" stroke="#fff" stroke-width="5"/><rect x="170" y="148" width="60" height="26" rx="8" fill="#C98B4F"/><circle cx="150" cy="160" r="9" fill="#F2B544"/><circle cx="250" cy="160" r="9" fill="#7CC7A5"/>'),
    aquarium: scene('#0F4C81', '#0C3A63', '<path d="M90 130 q30 -24 60 0 q-30 24 -60 0z M150 130 l18 -14 v28z" fill="#FF8A65"/><path d="M230 90 q24 -18 48 0 q-24 18 -48 0z M278 90 l14 -10 v20z" fill="#FFE08A"/><path d="M250 170 q20 -14 40 0 q-20 14 -40 0z M290 170 l12 -9 v18z" fill="#7FDBFF"/><circle cx="70" cy="70" r="6" fill="#CFE8FF"/><circle cx="84" cy="50" r="4" fill="#CFE8FF"/><path d="M30 260 q10 -60 0 -90 M50 260 q14 -50 4 -80 M350 260 q-10 -60 4 -96" stroke="#3FAE7A" stroke-width="7" fill="none"/>')
  });

  function seed() {
    const H = api.H;
    const mid = 'ssmaster';
    st.ss[mid] = { name: '모담 데이터', sheets: ['boards', 'rosters', 'members'].map(n => ({ name: n, data: [H[n].slice()] })) };
    st.folders.root = { name: '모담', parent: null };
    st.props.MASTER_ID = mid; st.props.ROOT_ID = 'root';
    api.setTeacherPassword_('1234');
    const T = must({ action: 'teacherLogin', password: '1234' }).token;
    const PICPW = '🍎,⭐,🌈';
    const nick3 = [['별빛토끼','🐰'],['구름여우','🦊'],['바다고래','🐳'],['꿀단지곰','🐻'],['느림보거북','🐢'],['얼음펭귄','🐧'],['낮잠고양이','🐱'],['책벌레부엉이','🦉'],['번개호랑이','🐯'],['햇살판다','🐼'],['용감한사자','🦁'],['무지개돌고래','🐬'],['콩콩병아리','🐤'],['초록개구리','🐸'],['솜사탕코알라','🐨'],['새벽다람쥐','🐿️'],['반짝나비','🦋'],['씩씩한꿀벌','🐝'],['달빛강아지','🐶'],['수줍은유니콘','🦄'],['별빛여우','🦊'],['구름판다','🐼'],['바다거북','🐢'],['햇살토끼','🐰']];
    const nick6 = [['코딩하는고래','🐳'],['책읽는사자','🦁'],['노래하는새','🐤'],['달리는치타','🐯'],['생각하는부엉이','🦉'],['웃는돌고래','🐬'],['조용한고양이','🐱'],['씩씩한곰','🐻'],['재빠른다람쥐','🐿️'],['반짝별','⭐'],['푸른나무','🌳'],['따뜻한해','🌞'],['새벽달','🌙'],['무지개다리','🌈'],['큰바위','🪨'],['작은씨앗','🌱'],['파란바다','🌊'],['하얀구름','☁️']];
    const r3 = must({ action: 'saveRoster', token: T, roster: { name: '3학년 2반', pwType: 'pic', showList: true, members: nick3.map(n => ({ nickname: n[0], emoji: n[1], password: PICPW })) } });
    const r6 = must({ action: 'saveRoster', token: T, roster: { name: '6학년 1반', pwType: 'pin', showList: true, members: nick6.map(n => ({ nickname: n[0], emoji: n[1], password: '1234' })) } });
    const tok = {};
    const as = (b, ro, i, pw) => { const k = b.id + ':' + i; return tok[k] || (tok[k] = must({ action: 'join', boardId: b.id, memberId: ro.members[i].id, password: pw }).token); };
    const img = (k, n) => ({ name: n, mime: 'image/svg+xml', data: svgB64(IMG[k]) });
    const hearts = (b, ro, pw, postId, n) => { for (let i = 0; i < n; i++) must({ action: 'heart', token: as(b, ro, (i * 7 + postId.length) % ro.members.length, pw), boardId: b.id, postId: postId }); };
    const roll = () => [0, 0, 1, 2, 3, 4, 5, 7, 9, 12][Math.floor(Math.random() * 10)];
    let fi = 0;
    const freeJoin = (b, name) => must({ action: 'join', boardId: b.id, name: name, deviceId: 'seed' + (++fi) + 'x' + Math.random().toString(36).slice(2, 6) }).token;

    // ⑤ 선생님 연수 소감 (자유 입장, 가을)
    const b5 = must({ action: 'createBoard', token: T, board: { title: '선생님 연수 소감 나누기', desc: '오늘 연수에서 가져갈 한 가지를 남겨 주세요', layout: 'wall', theme: 'autumn', entry: 'free' } });
    [['김 선생님', '패들렛처럼 쓰는데 결과가 내 드라이브에 남는다는 게 제일 좋네요. 학기말 정리가 쉬워질 것 같아요.'], ['박 선생님', '답 가리기 기능은 바로 다음 주 국어 시간에 써 보려고요. 베끼기 걱정이 줄 것 같아요.'], ['이 선생님', '그림 비밀번호 덕분에 1학년도 혼자 들어올 수 있겠어요!'], ['최 선생님', 'AI 분석 결과를 보니 학생 의견이 주제별로 묶여서 수업 마무리 질문 만들 때 도움이 되겠어요.'], ['정 선생님', '설치가 생각보다 간단했어요. 버튼 누르고 비밀번호 정하니 끝.'], ['강 선생님', '학년 협의회 때도 써 보면 좋겠어요. 익명으로 솔직한 의견 받기 좋을 듯.'], ['조 선생님', '학생별 모아보기 PDF는 상담 주간 자료로 쓰면 딱이겠네요.'], ['윤 선생님', '욕설 거르기가 체크 하나로 끝나는 게 마음에 들어요.'], ['장 선생님', '테마를 계절마다 바꿔 주면 아이들이 좋아하겠어요. 네온 테마 최고!'], ['한 선생님', '연수 내용 정리를 이 보드 PDF로 저장해서 공유하겠습니다.']]
      .forEach(x => must({ action: 'createPost', token: freeJoin(b5, x[0]), boardId: b5.id, text: x[1], color: Math.floor(Math.random() * 4) }));

    // ④ 오늘 배운 점 한 줄 (자유 입장, 봄)
    const b4 = must({ action: 'createBoard', token: T, board: { title: '오늘 배운 점 한 줄', desc: '수학 4단원: 분수의 덧셈과 뺄셈', layout: 'wall', theme: 'spring', entry: 'free' } });
    [['하늘', '분수의 덧셈은 분모를 먼저 같게 만들어야 한다는 걸 알았어요.'], ['도윤', '모둠 친구 설명을 들으니까 그림으로 그리면 더 쉬웠어요.'], ['서아', '처음엔 어려웠는데 마지막 문제를 혼자 풀어서 뿌듯해요!'], ['지호', '1/2 + 1/3은 2/5가 아니라 5/6이라는 게 신기했어요.'], ['예린', '피자 그림으로 나누니까 분수가 눈에 보였어요 🍕'], ['민준', '통분이라는 말을 처음 배웠어요. 분모를 맞추는 거래요.'], ['수아', '대분수를 가분수로 바꾸는 게 아직 헷갈려요. 다음 시간에 더 연습하고 싶어요.'], ['건우', '짝이랑 문제를 서로 내 주니까 재미있었어요.'], ['하린', '뺄셈은 덧셈이랑 방법이 거의 같아서 금방 이해됐어요.'], ['시우', '분모끼리 곱하면 공통분모가 된다! 근데 더 작은 수도 있대요.'], ['지안', '틀린 문제를 다시 보니까 실수한 곳이 보였어요.'], ['유준', '수직선에 분수를 표시하는 게 생각보다 쉬웠어요.'], ['소율', '선생님이 보여 준 초콜릿 예시가 제일 기억에 남아요 🍫'], ['은우', '오늘은 하나도 안 틀렸어요!!'], ['채원', '친구가 그린 그림 설명이 진짜 이해가 잘 됐어요. 고마워 도윤아'], ['준서', '분수도 더하기가 되는구나… 집에서 동생한테 알려 줄래요.'], ['다은', '약분이랑 통분이 반대라는 걸 알았어요.'], ['이안', '마지막에 낸 퀴즈가 어려웠지만 재밌었어요.']]
      .forEach(x => must({ action: 'createPost', token: freeJoin(b4, x[0]), boardId: b4.id, text: x[1], color: Math.floor(Math.random() * 4) }));

    // ③ 토론 (6학년 1반, 칸형, 파스텔)
    const b3 = must({ action: 'createBoard', token: T, board: { title: '토론: 초등학생 스마트폰, 어떻게 써야 할까?', desc: '내 입장을 정하고 근거를 한 가지 이상 써요', layout: 'columns', columns: ['자유롭게 써도 돼요', '규칙이 꼭 필요해요', '새로운 생각'], theme: 'pastel', entry: 'roster', rosterId: r6.id, allowAnon: true, filterOn: true } });
    const p3 = (i, col, text, anon) => { const p = must({ action: 'createPost', token: as(b3, r6, i, '1234'), boardId: b3.id, col: col, text: text, anon: !!anon }); hearts(b3, r6, '1234', p.id, roll()); };
    p3(0, 0, '스스로 시간을 조절하는 연습을 해야 중학생이 돼서도 잘 쓸 수 있다고 생각해요.');
    p3(1, 0, '모르는 걸 바로 찾아볼 수 있어서 공부에 도움이 돼요. 어제도 과학 숙제를 검색했어요.');
    p3(2, 0, '부모님과 연락하려면 꼭 필요해요. 학원 끝나는 시간이 매일 달라요.');
    p3(3, 0, '친구들과 단체 대화방에서 모둠 숙제를 정해요. 없으면 소외될 수 있어요.');
    p3(4, 0, '무조건 막으면 몰래 더 쓰게 돼요. 믿어 주면 책임감이 생겨요.', true);
    p3(5, 0, '사진을 찍고 영상을 편집하면서 꿈이 생겼어요. 저는 영상 편집자가 되고 싶어요.');
    p3(6, 1, '밤늦게까지 하면 다음 날 수업 시간에 졸려요. 저도 그런 적이 있어요 😅');
    p3(7, 1, '게임 시간이 정해져 있지 않으면 끝이 없어요. 하루 1시간 같은 규칙이 필요해요.');
    p3(8, 1, '모르는 사람한테 메시지가 올 수도 있어서 위험해요. 안전 규칙을 배워야 해요.');
    p3(9, 1, '단체 대화방에서 한 친구를 따돌리는 걸 본 적이 있어요. 말하는 규칙도 필요해요.', true);
    p3(10, 1, '눈이 나빠졌어요. 20분마다 먼 곳을 보는 규칙을 우리 반 약속으로 하면 좋겠어요.');
    p3(11, 1, '밥 먹을 때는 가족끼리 폰을 바구니에 넣어 두기로 했는데 대화가 많아졌어요.');
    p3(12, 1, '규칙은 어른이 정하는 것보다 우리가 같이 정하면 더 잘 지킬 것 같아요.');
    p3(13, 2, '학교에서는 수업용 태블릿만 쓰고, 개인 폰은 집에서만 쓰면 어떨까요?');
    p3(14, 2, '"스마트폰 쉬는 날"을 일주일에 하루 정해서 반 전체가 도전하면 재밌을 것 같아요.');
    p3(15, 2, '사용 시간을 스스로 기록하는 표를 만들어서 한 달 뒤에 비교해 봐요.');
    p3(16, 2, '나이에 따라 쓸 수 있는 기능을 다르게 하면 좋겠어요. 저학년은 전화만!');
    p3(17, 2, '찬성 반대보다 "어떻게 잘 쓸까"를 정하는 게 더 중요한 것 같아요.');

    // ② 현장체험학습 사진 (3학년 2반, 담벼락형, 여름)
    const b2 = must({ action: 'createBoard', token: T, board: { title: '현장체험학습 사진 나누기', desc: '가장 기억에 남는 장면을 사진과 함께 올려요', layout: 'wall', theme: 'summer', entry: 'roster', rosterId: r3.id, allowAnon: false, filterOn: true } });
    const p2 = (i, text, imgs) => { const p = must({ action: 'createPost', token: as(b2, r3, i, PICPW), boardId: b2.id, text: text, color: i % 4, attachments: imgs || [] }); hearts(b2, r3, PICPW, p.id, roll()); };
    p2(0, '버스에서 친구랑 끝말잇기 했어요. "기차"에서 끝났어요 ㅋㅋ', [img('bus', '버스.svg')]);
    p2(1, '박물관 기둥이 정말 컸어요! 옛날 사람들은 이걸 어떻게 세웠을까요?', [img('museum', '박물관.svg')]);
    p2(2, '등대가 빨간 줄무늬라서 예뻤어요. 바닷바람이 시원했어요.', [img('sea', '바다.svg')]);
    p2(3, '숲 해설 선생님이 나뭇잎 냄새 맡기를 알려 주셨어요. 솔잎에서 귤 냄새가 났어요!', [img('forest', '숲.svg')]);
    p2(4, '점심 도시락 먹은 자리예요. 엄마가 싸 준 김밥 최고 🍙', [img('picnic', '돗자리.svg')]);
    p2(5, '수족관 물고기가 우리를 따라왔어요. 노란 물고기 이름이 궁금해요.', [img('aquarium', '수족관.svg')]);
    p2(6, '사진은 없지만 돌아오는 버스에서 다 같이 노래 부른 게 제일 재밌었어요.');
    p2(7, '모래로 성을 쌓았는데 파도가 와서 무너졌어요 😭 그래도 또 쌓았어요.', [img('sea', '모래성.svg'), img('picnic', '쉬는시간.svg')]);
    p2(8, '박물관에서 본 옛날 그릇에 그림이 그려져 있었어요. 다음엔 가족이랑 다시 가고 싶어요.');
    p2(9, '숲에서 다람쥐를 봤어요!! 진짜 빨랐어요.', [img('forest', '다람쥐.svg')]);
    p2(10, '선생님이 찍어 주신 단체 사진이에요. 모두 웃고 있어요 😊', [img('picnic', '단체사진.svg')]);
    p2(11, '다음 체험학습은 과학관에 가고 싶어요. 로봇 만들기 체험이 있대요.');

    // ① 우리 동네 (3학년 2반, 칸형, 기본) — 메인 예시
    const b1 = must({ action: 'createBoard', token: T, board: { title: '우리 동네에 꼭 필요한 것은?', desc: '친구 글을 읽고 공감하면 하트를 눌러요', layout: 'columns', columns: ['더 안전하게', '더 깨끗하게', '더 즐겁게'], theme: 'doran', entry: 'roster', rosterId: r3.id, hideAnswers: true, allowAnon: true, filterOn: true } });
    const p1 = (i, col, text, atts, anon) => { const p = must({ action: 'createPost', token: as(b1, r3, i, PICPW), boardId: b1.id, col: col, text: text, attachments: atts || [], anon: !!anon }); hearts(b1, r3, PICPW, p.id, roll()); return p; };
    p1(0, 0, '학교 앞 횡단보도에 신호등이 생기면 좋겠어요. 아침마다 차들이 너무 빨리 지나가요.');
    p1(1, 0, '놀이터 바닥이 깨져서 넘어질 뻔했어요. 사진 찍어 왔어요.', [img('playground', '놀이터.svg'), img('crack', '바닥.svg')]);
    p1(2, 0, '어두운 골목길에 가로등을 더 달아 주세요.', null, true);
    p1(8, 0, '학원 가는 길에 인도가 좁아서 차가 바로 옆으로 지나가요. 인도를 넓혀 주세요.');
    p1(9, 0, '자전거 도로가 끊겨 있어서 갑자기 차도로 나가야 해요.');
    p1(10, 0, '공원 계단에 손잡이가 없어서 할머니들이 힘들어하세요.');
    p1(11, 0, '학교 뒷문 쪽에 CCTV가 있으면 마음이 놓일 것 같아요.', null, true);
    p1(12, 0, '비 오는 날 육교가 미끄러워요. 미끄럼 방지 매트가 필요해요.');
    p1(13, 0, '아파트 앞 과속방지턱이 낮아서 차들이 속도를 안 줄여요.');
    p1(3, 1, '공원에 분리수거함이 하나뿐이라 쓰레기가 넘쳐요. 두 개 더 있으면 좋겠어요.');
    p1(4, 1, '개천에 쓰레기가 많아요. 우리 반이 한 달에 한 번 줍기 활동을 하면 어떨까요?');
    p1(5, 1, '모둠에서 직접 다니며 쓰레기가 많은 곳을 표시했어요.', [{ name: '우리 동네 쓰레기 지도.pdf', mime: 'application/pdf', data: PDF }]);
    p1(14, 1, '강아지 산책하고 배변 봉투를 안 치우는 사람이 있어요. 안내판을 달면 좋겠어요.');
    p1(15, 1, '버스 정류장 의자에 껌이 붙어 있어요. 깨끗하게 닦아 주세요.');
    p1(16, 1, '전단지가 길에 너무 많이 떨어져 있어요. 붙이는 곳을 정해 주면 좋겠어요.');
    p1(17, 1, '우리 동네에도 장난감 재활용 가게가 있으면 좋겠어요. 버리기 아까운 장난감이 많아요.');
    p1(3, 1, '공원 화장실에 휴지가 자주 없어요.');
    p1(4, 1, '담배꽁초가 하수구에 버려져 있는 걸 봤어요. 비 오면 강으로 간대요.', null, true);
    p1(6, 2, '주말에 동네 사람들이 물건을 나누는 작은 장터가 열리면 좋겠어요!', [img('market', '장터.svg')]);
    p1(7, 2, '도서관에 친구들이랑 이야기하면서 책 읽는 방이 있으면 좋겠어요.');
    p1(6, 2, '놀이터에 그늘막이 있으면 여름에도 놀 수 있어요.');
    p1(7, 2, '동네 벽에 우리가 그린 그림을 붙이는 벽화 축제를 하고 싶어요 🎨');
    p1(8, 2, '공원에서 한 달에 한 번 영화 보는 날이 있으면 좋겠어요.');
    p1(9, 2, '강아지 놀이터가 생기면 강아지들도 신나고 사람들도 친해질 것 같아요 🐶');
    p1(17, 2, '어르신들께 스마트폰 쓰는 법 알려 드리는 날을 만들면 어떨까요?');
    p1(15, 2, '줄넘기 대회나 달리기 대회 같은 동네 운동회가 열리면 좋겠어요!');
    p1(5, 2, '분수대가 다시 나오면 좋겠어요. 작년 여름엔 고장 나 있었어요.');
    p1(12, 2, '놀이터에서 형들이 자꾸 꺼져라고 해요. 다 같이 놀 수 있는 규칙이 있으면 좋겠어요.');
    st.cache = {};
  }

  window.DoranDemo = {
    async call(body) {
      if (!api) boot();
      if (!st) { st = load() || fresh(); if (!st.props.MASTER_ID) seed(); save(); }
      await new Promise(r => setTimeout(r, 120));
      const res = raw(body);
      save();
      return res;
    },
    reset() { try { localStorage.removeItem(KEY); } catch (e) {} st = null; }
  };
})();
