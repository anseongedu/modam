// 선생님의 Apps Script(또는 데모)와 주고받는 부분
(function () {
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return store._m[k] || null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { store._m[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete store._m[k]; } },
    _m: {}
  };
  const API = {
    mode: null, sid: null, url: null,
    init(params) {
      if (params.has('demo') || window.DORAN_FORCE_DEMO) { this.mode = 'demo'; this.sid = 'demo'; return true; }
      const s = params.get('s');
      if (!s) return false;
      this.mode = 'gas'; this.sid = s;
      this.url = /^https?:/.test(s) ? s : 'https://script.google.com/macros/s/' + encodeURIComponent(s) + '/exec';
      return true;
    },
    async call(action, data) {
      const body = Object.assign({ action: action }, data || {});
      let res;
      if (this.mode === 'demo') {
        res = await window.DoranDemo.call(body);
      } else {
        let r;
        try {
          // text/plain으로 보내야 브라우저 사전 확인(preflight) 없이 Apps Script에 닿아요
          r = await fetch(this.url, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
        } catch (e) {
          throw new Error('선생님의 ' + window.DORAN_CONFIG.brand.name + '에 연결하지 못했어요. 인터넷 연결이나 주소를 확인해 주세요.');
        }
        const txt = await r.text();
        try { res = JSON.parse(txt); } catch (e) { throw new Error('서버 응답을 읽지 못했어요. 배포 설정(액세스: 모든 사용자)을 확인해 주세요.'); }
      }
      if (!res.ok) {
        const err = new Error(res.error || '알 수 없는 오류가 생겼어요.');
        if (/로그인 시간이 지났/.test(res.error || '')) err.expired = true;
        throw err;
      }
      return res.data;
    },
    key(name) { return 'doran:' + this.sid + ':' + name; },
    store: store
  };
  window.API = API;
})();
