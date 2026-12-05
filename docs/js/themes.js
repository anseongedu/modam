// 보드 테마: 색 8개 + 포장지 무늬. 무늬는 코드로 그린 SVG라 저작권 걱정이 없어요.
(function () {
  const motif = {
    doran: '<g transform="translate(10 12)"><rect width="22" height="15" rx="6"/><path d="M4 14 l0 6 l6 -5z"/></g><g transform="translate(52 50)"><rect width="18" height="12" rx="5"/><path d="M13 11 l3 5 l-7 -4z"/></g><circle cx="60" cy="18" r="2"/><circle cx="22" cy="62" r="2.4"/>',
    spring: '<g transform="translate(22 22)"><circle cx="0" cy="-6" r="4.2"/><circle cx="5.7" cy="-1.9" r="4.2"/><circle cx="3.5" cy="4.9" r="4.2"/><circle cx="-3.5" cy="4.9" r="4.2"/><circle cx="-5.7" cy="-1.9" r="4.2"/></g><g transform="translate(60 60) rotate(30)"><ellipse rx="7" ry="3.2"/></g><circle cx="64" cy="20" r="2"/><circle cx="18" cy="64" r="1.8"/>',
    summer: '<path d="M6 22 q6 -6 12 0 t12 0 t12 0" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M40 62 q6 -6 12 0 t12 0 t12 0" fill="none" stroke-width="2.6" stroke-linecap="round"/><circle cx="62" cy="22" r="5"/><circle cx="18" cy="56" r="2"/>',
    autumn: '<g transform="translate(22 24) rotate(-30)"><path d="M0 -11 C8 -6 8 6 0 11 C-8 6 -8 -6 0 -11z"/><path d="M0 11 v5" stroke-width="2" fill="none"/></g><g transform="translate(60 58)"><circle cy="2" r="5.5"/><rect x="-6" y="-6" width="12" height="5" rx="2.5"/></g><circle cx="64" cy="18" r="2"/>',
    winter: '<g transform="translate(22 22)" stroke-width="2.2" stroke-linecap="round" fill="none">' + [0, 60, 120, 180, 240, 300].map(a => '<path d="M0 0 L0 -10 M0 -6 L-3 -9 M0 -6 L3 -9" transform="rotate(' + a + ')"/>').join('') + '</g><circle cx="60" cy="58" r="3.2"/><circle cx="66" cy="20" r="2"/><circle cx="20" cy="64" r="2.2"/>',
    resort: '<g transform="translate(22 24)"><path d="M-10 4 A10 10 0 0 1 10 4 L0 8z"/></g><g transform="translate(60 58)"><path d="M0 -9 L2.6 -3 L9 -3 L4 1.5 L5.8 8 L0 4.4 L-5.8 8 L-4 1.5 L-9 -3 L-2.6 -3z"/></g><circle cx="64" cy="20" r="2"/>',
    future: '<path d="M22 14 v16 M14 22 h16" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M60 52 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2z"/><circle cx="62" cy="20" r="1.8"/><circle cx="20" cy="62" r="1.8"/><circle cx="40" cy="40" r="1.2"/>',
    neon: '<path d="M24 10 l-8 14 h7 l-4 12 l11 -16 h-7 l5 -10z"/><path d="M60 50 l2.5 7.5 l7.5 2.5 l-7.5 2.5 l-2.5 7.5 l-2.5 -7.5 l-7.5 -2.5 l7.5 -2.5z"/><circle cx="64" cy="18" r="2"/><circle cx="20" cy="64" r="2"/>',
    mono: '<rect x="14" y="14" width="16" height="16" rx="3"/><circle cx="60" cy="60" r="7"/><path d="M56 16 h12 M62 10 v12" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="22" cy="62" r="2"/>',
    forest: '<g transform="translate(22 26)"><path d="M0 -14 L9 2 H-9z"/><path d="M0 -6 L11 10 H-11z"/><rect x="-1.6" y="10" width="3.2" height="5"/></g><g transform="translate(60 56) rotate(25)"><path d="M0 -10 C7 -5 7 5 0 10 C-7 5 -7 -5 0 -10z"/></g><circle cx="62" cy="18" r="2"/><circle cx="18" cy="62" r="2"/>',
    pastel: '<path d="M22 30 C10 22 12 12 18 12 C21 12 22 15 22 15 C22 15 23 12 26 12 C32 12 34 22 22 30z"/><g transform="translate(58 58)"><circle cx="-6" cy="2" r="5"/><circle cx="1" cy="-2" r="7"/><circle cx="8" cy="2" r="5"/><rect x="-11" y="2" width="24" height="5" rx="2.5"/></g><circle cx="64" cy="18" r="2"/>'
  };
  const T = [
    { key: 'doran', name: '기본', desc: '쪽빛과 전통색으로 단정하게', op: .08, v: { bg: '#F2F4FA', surface: '#FFFFFF', ink: '#1E2350', sub: '#5B6190', line: '#DDE1F0', accent: '#3A47B8', onAccent: '#FFFFFF', n1: '#FFE08A', n2: '#FFC9CF', n3: '#C3EAD8', n4: '#CFE0FF', noteInk: '#1E2350' } },
    { key: 'spring', name: '봄', desc: '벚꽃과 새싹처럼 산뜻하게', op: .09, v: { bg: '#FFF4F6', surface: '#FFFFFF', ink: '#4A2733', sub: '#8A5D6B', line: '#F6DDE3', accent: '#D9557A', onAccent: '#FFFFFF', n1: '#FFD6E0', n2: '#E2F4C6', n3: '#FFF0B5', n4: '#F6DDF2', noteInk: '#4A2733' } },
    { key: 'summer', name: '여름', desc: '바다와 구름처럼 시원하게', op: .08, v: { bg: '#E7F4FF', surface: '#FFFFFF', ink: '#0D2B45', sub: '#4B6782', line: '#CFE3F5', accent: '#0F72C2', onAccent: '#FFFFFF', n1: '#C9E8FF', n2: '#FFFFFF', n3: '#BDF0E8', n4: '#FFE7A3', noteInk: '#0D2B45' } },
    { key: 'autumn', name: '가을', desc: '단풍과 낙엽처럼 따뜻하게', op: .09, v: { bg: '#FAF0E4', surface: '#FFFBF6', ink: '#3B2414', sub: '#7A5A43', line: '#EBD9C4', accent: '#B84F1B', onAccent: '#FFFFFF', n1: '#FFD0A3', n2: '#F0C890', n3: '#E7DAB6', n4: '#F6B9A0', noteInk: '#3B2414' } },
    { key: 'winter', name: '겨울', desc: '눈 내린 하늘처럼 맑게', op: .09, v: { bg: '#EDF2F8', surface: '#FFFFFF', ink: '#1C2B3A', sub: '#566A7E', line: '#D7E1EC', accent: '#3F6E98', onAccent: '#FFFFFF', n1: '#FFFFFF', n2: '#DCE9F6', n3: '#E5E0F4', n4: '#D3ECEC', noteInk: '#1C2B3A' } },
    { key: 'resort', name: '휴양지', desc: '산호와 민트로 선명하고 활기차게', op: .09, v: { bg: '#E6FAF5', surface: '#FFFFFF', ink: '#113B3A', sub: '#4D7472', line: '#C9EDE4', accent: '#E8553F', onAccent: '#FFFFFF', n1: '#FFD2C5', n2: '#B6EFDF', n3: '#FFEFAF', n4: '#CBE9FF', noteInk: '#113B3A' } },
    { key: 'future', name: '미래', desc: '밤하늘에 빛나는 도시처럼', op: .10, dark: true, v: { bg: '#0F1630', surface: '#18214A', ink: '#E7ECFF', sub: '#9AA6D6', line: '#2A3566', accent: '#3FD6E8', onAccent: '#0F1630', n1: '#22336B', n2: '#1D4560', n3: '#2E2B66', n4: '#1A3D4D', noteInk: '#E7ECFF' } },
    { key: 'neon', name: '네온', desc: '어두운 바탕에 빛나는 색', op: .13, dark: true, v: { bg: '#101018', surface: '#1A1A25', ink: '#F4F4FA', sub: '#A3A3BD', line: '#2C2C3E', accent: '#FF3DB8', onAccent: '#101018', n1: '#C8FF45', n2: '#45F2FF', n3: '#FF86DE', n4: '#FFE545', noteInk: '#14141C' } },
    { key: 'pastel', name: '파스텔', desc: '연하고 부드러운 느낌', op: .09, v: { bg: '#F6F3FF', surface: '#FFFFFF', ink: '#3A3550', sub: '#77708F', line: '#E4DEF5', accent: '#7D6AD8', onAccent: '#FFFFFF', n1: '#E2D9FF', n2: '#D2F2E5', n3: '#FFE0D4', n4: '#FFF3C4', noteInk: '#3A3550' } },
    { key: 'mono', name: '모노톤', desc: '한 가지 색 계열로 차분하게', op: .07, v: { bg: '#F4F4F5', surface: '#FFFFFF', ink: '#18181B', sub: '#5E5E66', line: '#E2E2E6', accent: '#27272A', onAccent: '#FFFFFF', n1: '#FFFFFF', n2: '#E9E9EC', n3: '#D9D9DE', n4: '#F4F4F5', noteInk: '#18181B' } },
    { key: 'forest', name: '숲', desc: '숲·하늘·흙을 떠올리는 색', op: .09, v: { bg: '#F1F6EC', surface: '#FFFFFF', ink: '#1F3320', sub: '#5A6E52', line: '#DCE7D2', accent: '#2F6B36', onAccent: '#FFFFFF', n1: '#D8EDC4', n2: '#CFE6F7', n3: '#EBD9C1', n4: '#FFF1B8', noteInk: '#1F3320' } }
  ];
  const cssName = k => '--' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
  function pattern(t) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><g fill="' + t.v.accent + '" stroke="' + t.v.accent + '" stroke-width="0" opacity="' + t.op + '">' + motif[t.key] + '</g></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  window.THEMES = T;
  window.themeByKey = k => T.find(t => t.key === k) || T[0];
  window.themeStyle = function (key) {
    const t = window.themeByKey(key);
    return Object.keys(t.v).map(k => cssName(k) + ':' + t.v[k]).join(';') + ';--pattern:' + pattern(t).replace(/"/g, "'");
  };

  // ── 머리 그림: 테마마다 코드로 그린 풍경(언덕·도시·풍차·나무). 직접 그린 그림이라 저작권 걱정이 없어요.
  const SC = {
    doran:  { sky: ['#D9E1FF', '#F2F4FA'], sun: '#FFE08A', far: '#BCC8F2', near: '#8DA0E4', city: '#AEBBEA', win: '#E8EDFF', water: '#C9D5FA', tree: 'round', tc: ['#6E84D8', '#8FA3E6'] },
    spring: { sky: ['#FFDCE7', '#FFF5F7'], sun: '#FFF0B5', far: '#CFE9B8', near: '#A6D98A', city: '#F2C8D6', win: '#FFF0F4', water: '#CDE7FF', tree: 'blossom', tc: ['#FFB3C8', '#FFD0DD'] },
    summer: { sky: ['#93D3FF', '#E8F5FF'], sun: '#FFE066', far: '#7CC5E6', near: '#5DBA88', city: '#A9CBE6', win: '#E9F5FF', water: '#3DA5DF', tree: 'palm', tc: ['#2F9A5B', '#46B86F'], cloud: 1 },
    autumn: { sky: ['#FFD6AA', '#FBF1E5'], sun: '#FFB347', far: '#E8B27E', near: '#C97A42', city: '#DDBB9E', win: '#FFF3E6', water: '#EBCBA9', tree: 'round', tc: ['#D9542B', '#F08A24'] },
    winter: { sky: ['#CADCF0', '#EEF3F9'], sun: '#FFFFFF', far: '#DDE7F2', near: '#FFFFFF', city: '#B9C9DB', win: '#EEF4FB', water: '#C8DCEE', tree: 'pine', tc: ['#5D7E9A', '#7C9AB4'], snow: 1 },
    resort: { sky: ['#86E0DC', '#E7FAF5'], sun: '#FFD166', far: '#79D2C0', near: '#F3D7A2', city: '#BDE6DE', win: '#F2FFFC', water: '#25BFB1', tree: 'palm', tc: ['#1E9C6E', '#36B887'], cloud: 1 },
    future: { sky: ['#0B1230', '#22306B'], sun: '#DDE6FF', far: '#1B2654', near: '#141D45', city: '#26366F', win: '#3FD6E8', water: '#18245A', tree: 'pine', tc: ['#22407E', '#2B4E94'], night: 1, glow: '#3FD6E8' },
    neon:   { sky: ['#120A2A', '#2E0F52'], sun: '#FFF6B0', far: '#24124A', near: '#0E3B2E', city: '#1E1145', win: '#C8FF45', water: '#1A0E3A', tree: 'round', tc: ['#145C3D', '#1C7A50'], night: 1, glow: '#FF3DB8', multi: ['#C8FF45', '#45F2FF', '#FF3DB8'] },
    pastel: { sky: ['#E7DEFF', '#F7F4FF'], sun: '#FFE0D4', far: '#D2F2E5', near: '#C8B6FF', city: '#E3DAFF', win: '#FFFFFF', water: '#D7E8FF', tree: 'round', tc: ['#FFC6DC', '#FFDCE9'], cloud: 1 },
    mono:   { sky: ['#E4E4E7', '#F7F7F8'], sun: '#FFFFFF', far: '#C9C9CE', near: '#9A9AA2', city: '#B3B3BA', win: '#EDEDF0', water: '#D8D8DC', tree: 'round', tc: ['#6E6E76', '#85858D'] },
    forest: { sky: ['#C8E8FF', '#F1F8EC'], sun: '#FFF3B0', far: '#8DC287', near: '#3E7E45', city: '#C3DAC2', win: '#F1F8EC', water: '#6FB6DF', tree: 'mix', tc: ['#2F6B36', '#4C8C47'], cloud: 1 }
  };
  function rnd(seed) { let x = seed; return () => (x = (x * 9301 + 49297) % 233280) / 233280; }
  function tree(kind, x, y, s, c, r) {
    if (kind === 'pine') return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-1.5" y="-4" width="3" height="8" fill="#6B5444"/><path d="M0 -34 L12 -14 H-12z M0 -24 L15 -2 H-15z" fill="' + c + '"/><path d="M0 -34 L5 -26 H-5z M0 -24 L6 -16 H-6z" fill="#FFFFFF" opacity=".85"/></g>';
    if (kind === 'palm') return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0 C2 -14 4 -26 2 -40" stroke="#8A6A45" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
      + [-150, -110, -70, -30, 10].map(a => '<path d="M2 -40 q' + (Math.cos(a * Math.PI / 180) * 12).toFixed(1) + ' ' + (Math.sin(a * Math.PI / 180) * 12 - 4).toFixed(1) + ' ' + (Math.cos(a * Math.PI / 180) * 22).toFixed(1) + ' ' + (Math.sin(a * Math.PI / 180) * 16 + 6).toFixed(1) + '" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/>').join('') + '</g>';
    const k = kind === 'mix' ? (r() < .5 ? 'pine' : 'round') : kind;
    if (k === 'pine') return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-1.5" y="-4" width="3" height="8" fill="#6B5444"/><path d="M0 -34 L12 -14 H-12z M0 -24 L15 -2 H-15z" fill="' + c + '"/></g>';
    const blob = kind === 'blossom' ? '<circle cx="-7" cy="-16" r="9" fill="' + c + '"/><circle cx="6" cy="-19" r="10" fill="' + c + '"/><circle cx="0" cy="-27" r="9" fill="' + c + '"/><circle cx="3" cy="-21" r="2" fill="#FFFFFF" opacity=".8"/><circle cx="-5" cy="-24" r="1.6" fill="#FFFFFF" opacity=".8"/>'
      : '<circle cx="-6" cy="-15" r="9" fill="' + c + '"/><circle cx="6" cy="-17" r="9.5" fill="' + c + '"/><circle cx="0" cy="-25" r="9" fill="' + c + '"/>';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-1.6" y="-10" width="3.2" height="12" fill="#7A5A44"/>' + blob + '</g>';
  }
  function turbine(x, y, s, c, ang) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-1 0 L-0.4 -46 H0.4 L1 0z" fill="' + c + '"/><g transform="translate(0 -46) rotate(' + ang + ')">'
      + [0, 120, 240].map(a => '<path d="M0 0 L-1.4 -2 L0 -22 L1.4 -2z" fill="' + c + '" transform="rotate(' + a + ')"/>').join('') + '<circle r="1.8" fill="' + c + '"/></g></g>';
  }
  window.themeScene = function (key, opt) {
    const t = window.themeByKey(key), c = SC[t.key] || SC.doran, r = rnd(t.key.length * 977 + 13);
    const W = Math.max(600, Math.round(opt && opt.w || 600)), k = W / 600, R0 = W - 600;
    const id = 'g' + t.key + (opt && opt.id || '') + W;
    let g = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.sky[0] + '"/><stop offset="1" stop-color="' + c.sky[1] + '"/></linearGradient></defs>'
      + '<rect width="' + W + '" height="150" fill="url(#' + id + ')"/>';
    if (c.night) {
      for (let i = 0; i < 38 * k; i++) g += '<circle cx="' + (r() * W).toFixed(0) + '" cy="' + (r() * 70).toFixed(0) + '" r="' + (r() * 1.3 + .4).toFixed(1) + '" fill="#FFFFFF" opacity="' + (r() * .6 + .3).toFixed(2) + '"/>';
      g += '<circle cx="' + (R0 + 470) + '" cy="34" r="15" fill="' + c.sun + '"/><circle cx="' + (R0 + 477) + '" cy="29" r="13" fill="' + c.sky[0] + '"/>';
    } else {
      g += '<circle cx="' + (R0 + 470) + '" cy="38" r="20" fill="' + c.sun + '" opacity=".95"/>' + (t.key === 'winter' ? '' : '<circle cx="' + (R0 + 470) + '" cy="38" r="30" fill="' + c.sun + '" opacity=".25"/>');
    }
    if (c.cloud) [[90, 30, 1], [300 * k, 22, .8], [R0 + 545, 60, .7]].concat(k > 1.6 ? [[W * .42, 40, .9]] : []).forEach(q => { g += '<g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[2] + ')" fill="#FFFFFF" opacity=".9"><ellipse rx="26" ry="8"/><ellipse cx="-10" cy="-6" rx="12" ry="9"/><ellipse cx="8" cy="-8" rx="14" ry="11"/></g>'; });
    g += '<g transform="scale(' + k.toFixed(3) + ' 1)"><path d="M0 98 C70 70 140 74 210 88 C280 102 330 72 410 70 C480 68 540 84 600 76 V150 H0z" fill="' + c.far + '"/></g>';
    // 도시
    let x = R0 + 318;
    while (x < R0 + 520) {
      const w = 14 + Math.round(r() * 14), h = 30 + Math.round(r() * 46);
      g += '<rect x="' + x + '" y="' + (108 - h) + '" width="' + w + '" height="' + h + '" rx="1.5" fill="' + c.city + '"/>';
      for (let yy = 112 - h; yy < 102; yy += 8) for (let xx = x + 3; xx < x + w - 3; xx += 6) {
        const on = c.night ? r() < .6 : r() < .5;
        if (on) g += '<rect x="' + xx + '" y="' + yy + '" width="3" height="3.5" fill="' + (c.multi ? c.multi[Math.floor(r() * 3)] : c.win) + '" opacity="' + (c.night ? .95 : .8) + '"/>';
      }
      x += w + 3;
    }
    g += turbine(R0 + 545, 104, 1, c.night ? c.glow : '#FFFFFF', 18) + turbine(R0 + 578, 100, .78, c.night ? c.glow : '#FFFFFF', 52);
    g += '<g transform="scale(' + k.toFixed(3) + ' 1)"><path d="M0 118 C90 100 170 104 250 114 C330 124 420 106 600 112 V150 H0z" fill="' + c.near + '"/></g>';
    g += '<path d="M' + (R0 + 180) + ' 150 C' + (R0 + 230) + ' 128 ' + (R0 + 380) + ' 124 ' + (R0 + 470) + ' 132 C' + (R0 + 520) + ' 136 ' + (R0 + 560) + ' 140 ' + W + ' 138 V150z" fill="' + c.water + '" opacity=".95"/>'
      + '<path d="M' + (R0 + 260) + ' 140 h40 M' + (R0 + 340) + ' 136 h30 M' + (R0 + 420) + ' 141 h46" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>';
    if (c.tree !== 'none') {
      const tl = [[26, 124, 1.15], [58, 128, .9], [92, 122, 1.25], [132, 130, .8], [212, 128, .7], [252, 124, .6]];
      for (let tx = 300; tx < R0 + 200; tx += 70 + Math.round(r() * 60)) tl.push([tx, 122 + Math.round(r() * 8), .6 + r() * .5]);
      tl.forEach((q, i) => { g += tree(c.tree, q[0], q[1], q[2], c.tc[i % 2], r); });
    } else {
      g += '';
    }
    if (c.snow) for (let i = 0; i < 40 * k; i++) g += '<circle cx="' + (r() * W).toFixed(0) + '" cy="' + (r() * 140).toFixed(0) + '" r="' + (r() * 1.6 + .6).toFixed(1) + '" fill="#FFFFFF" opacity=".9"/>';
    if (c.glow && c.night) g += '<rect x="0" y="146" width="' + W + '" height="4" fill="' + c.glow + '" opacity=".5"/>';
    return g + '</svg>';
  };
  window.themeSceneUrl = function (key, w) { return 'url("data:image/svg+xml,' + encodeURIComponent(window.themeScene(key, { w: w })) + '")'; };
  window.themeDots = function (key) { const v = window.themeByKey(key).v; return [v.accent, v.n1, v.n2, v.n3]; };
  window.applyTheme = function (el, key) {
    const t = window.themeByKey(key);
    Object.keys(t.v).forEach(k => el.style.setProperty(cssName(k), t.v[k]));
    el.style.setProperty('--pattern', pattern(t));
    el.dataset.theme = t.key;
    return t;
  };
})();
