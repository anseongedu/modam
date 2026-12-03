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
    pastel: '<path d="M22 30 C10 22 12 12 18 12 C21 12 22 15 22 15 C22 15 23 12 26 12 C32 12 34 22 22 30z"/><g transform="translate(58 58)"><circle cx="-6" cy="2" r="5"/><circle cx="1" cy="-2" r="7"/><circle cx="8" cy="2" r="5"/><rect x="-11" y="2" width="24" height="5" rx="2.5"/></g><circle cx="64" cy="18" r="2"/>'
  };
  const T = [
    { key: 'doran', name: '기본', desc: '쪽빛과 전통색', op: .08, v: { bg: '#F2F4FA', surface: '#FFFFFF', ink: '#1E2350', sub: '#5B6190', line: '#DDE1F0', accent: '#3A47B8', onAccent: '#FFFFFF', n1: '#FFE08A', n2: '#FFC9CF', n3: '#C3EAD8', n4: '#CFE0FF', noteInk: '#1E2350' } },
    { key: 'spring', name: '봄', desc: '벚꽃과 새싹', op: .09, v: { bg: '#FFF4F6', surface: '#FFFFFF', ink: '#4A2733', sub: '#8A5D6B', line: '#F6DDE3', accent: '#D9557A', onAccent: '#FFFFFF', n1: '#FFD6E0', n2: '#E2F4C6', n3: '#FFF0B5', n4: '#F6DDF2', noteInk: '#4A2733' } },
    { key: 'summer', name: '여름', desc: '바다와 구름', op: .08, v: { bg: '#E7F4FF', surface: '#FFFFFF', ink: '#0D2B45', sub: '#4B6782', line: '#CFE3F5', accent: '#0F72C2', onAccent: '#FFFFFF', n1: '#C9E8FF', n2: '#FFFFFF', n3: '#BDF0E8', n4: '#FFE7A3', noteInk: '#0D2B45' } },
    { key: 'autumn', name: '가을', desc: '단풍과 낙엽', op: .09, v: { bg: '#FAF0E4', surface: '#FFFBF6', ink: '#3B2414', sub: '#7A5A43', line: '#EBD9C4', accent: '#B84F1B', onAccent: '#FFFFFF', n1: '#FFD0A3', n2: '#F0C890', n3: '#E7DAB6', n4: '#F6B9A0', noteInk: '#3B2414' } },
    { key: 'winter', name: '겨울', desc: '눈과 하늘', op: .09, v: { bg: '#EDF2F8', surface: '#FFFFFF', ink: '#1C2B3A', sub: '#566A7E', line: '#D7E1EC', accent: '#3F6E98', onAccent: '#FFFFFF', n1: '#FFFFFF', n2: '#DCE9F6', n3: '#E5E0F4', n4: '#D3ECEC', noteInk: '#1C2B3A' } },
    { key: 'resort', name: '휴양지', desc: '산호와 민트', op: .09, v: { bg: '#E6FAF5', surface: '#FFFFFF', ink: '#113B3A', sub: '#4D7472', line: '#C9EDE4', accent: '#E8553F', onAccent: '#FFFFFF', n1: '#FFD2C5', n2: '#B6EFDF', n3: '#FFEFAF', n4: '#CBE9FF', noteInk: '#113B3A' } },
    { key: 'future', name: '미래', desc: '밤하늘과 시안', op: .10, dark: true, v: { bg: '#0F1630', surface: '#18214A', ink: '#E7ECFF', sub: '#9AA6D6', line: '#2A3566', accent: '#3FD6E8', onAccent: '#0F1630', n1: '#22336B', n2: '#1D4560', n3: '#2E2B66', n4: '#1A3D4D', noteInk: '#E7ECFF' } },
    { key: 'neon', name: '네온', desc: '형광 메모', op: .13, dark: true, v: { bg: '#101018', surface: '#1A1A25', ink: '#F4F4FA', sub: '#A3A3BD', line: '#2C2C3E', accent: '#FF3DB8', onAccent: '#101018', n1: '#C8FF45', n2: '#45F2FF', n3: '#FF86DE', n4: '#FFE545', noteInk: '#14141C' } },
    { key: 'pastel', name: '파스텔', desc: '라벤더와 복숭아', op: .09, v: { bg: '#F6F3FF', surface: '#FFFFFF', ink: '#3A3550', sub: '#77708F', line: '#E4DEF5', accent: '#7D6AD8', onAccent: '#FFFFFF', n1: '#E2D9FF', n2: '#D2F2E5', n3: '#FFE0D4', n4: '#FFF3C4', noteInk: '#3A3550' } }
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
  window.applyTheme = function (el, key) {
    const t = window.themeByKey(key);
    Object.keys(t.v).forEach(k => el.style.setProperty(cssName(k), t.v[k]));
    el.style.setProperty('--pattern', pattern(t));
    el.dataset.theme = t.key;
    return t;
  };
})();
