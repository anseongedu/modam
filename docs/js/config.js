// 배포하는 개발자가 바꾸는 설정 (선생님은 건드리지 않아요)
window.DORAN_CONFIG = {
  version: '1.5.0',
  // 선생님 스크립트(Code.gs)의 최신 버전. 이것보다 낮은 선생님에게만 업데이트 안내가 떠요.
  latestBackend: '1.5.0',

  // 이름과 문구: 여기만 바꾸면 화면 전체에 반영돼요
  brand: {
    name: '모담',
    tagline: '함께 나누는 시간에 안성맞춤',
    sub: '생각을 모으고, 내 드라이브에 담다',
    credit: '경기도안성교육지원청의 한 장학사가 교육을 위해 만들었어요. 누구든 무료로 이용할 수 있어요.'
  },

  // GitHub 저장소 주소
  repoUrl: 'https://github.com/anseongedu/modam',

  // 템플릿 시트 "사본 만들기" 링크 (예: https://docs.google.com/spreadsheets/d/시트ID/copy)
  // 이 주소가 있어야 메인 페이지의 [1분 만에 시작하기] 버튼이 바로 사본 만들기로 연결돼요.
  // 자동 설치용 구글 로그인 키(OAuth 클라이언트 ID). 비어 있으면 예전 방식(시트 사본)으로 안내해요.
 googleClientId: '1066617935114-8b4k0t0racn7e9kt53gg4r184v36rlsf.apps.googleusercontent.com',
  templateCopyUrl: 'https://docs.google.com/spreadsheets/d/1peXHOYzt_IsZct2OiAA-ihsaMpuUTU4c1iHpriLPlZ8/copy',

  // 갤러리 자랑하기 신청서(구글 설문) 주소. 비워 두면 버튼을 숨겨요.
  galleryFormUrl: ''
};
