// 배포하는 개발자가 바꾸는 설정 (선생님은 건드리지 않아요)
window.DORAN_CONFIG = {
  version: '1.6.1',
  // 선생님 스크립트(Code.gs)의 최신 버전. 이것보다 낮은 선생님에게만 업데이트 안내가 떠요.
  latestBackend: '1.6.1',

  // 이름과 문구: 여기만 바꾸면 화면 전체에 반영돼요
  brand: {
    name: '모담',
    tagline: '함께 나누는 시간에 안성맞춤',
    sub: '생각을 모으고, 내 드라이브에 담다',
    credit: '경기도안성교육지원청의 한 장학사가 교육을 위해 만들었어요. 누구든 무료로 이용할 수 있어요.'
  },

  // GitHub 저장소 주소
  repoUrl: 'https://github.com/anseongedu/modam',

  // 설치용 사본 주소. 스크립트 공유 주소(…/d/스크립트ID/edit) 또는 시트 사본 주소(…/copy)
  copyUrl: 'https://script.google.com/d/1t7YUuXZ5Y9oH-ZY5xgIogaTwqfJYMOkqv6Rxq9Mw9w-GWqw_njRZs78J/edit?usp=sharing',
  copyKind: 'script',          // 'script'(스크립트 파일 공유) 또는 'sheet'(시트 사본)
  // 실제 화면 녹화 GIF가 있으면 단계별로 적어요. 예: { copyScript: 'img/guide/1.gif', deploy: 'img/guide/2.gif' }
  guideMedia: {},

  // 갤러리 자랑하기 신청서(구글 설문) 주소. 비워 두면 버튼을 숨겨요.
  galleryFormUrl: ''
};
