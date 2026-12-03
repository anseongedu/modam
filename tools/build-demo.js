// apps-script/Code.gs를 데모 모드용 파일(docs/js/demo-backend.js)로 복사합니다.
// Code.gs를 고친 뒤에는 꼭 다시 실행하세요: node tools/build-demo.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
const out = '// 자동 생성 파일입니다. 직접 고치지 말고 apps-script/Code.gs를 고친 뒤 node tools/build-demo.js 를 실행하세요.\n'
  + 'window.DORAN_BACKEND_SRC = ' + JSON.stringify(src) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'js', 'demo-backend.js'), out);
console.log('docs/js/demo-backend.js 생성 완료 (' + out.length + ' bytes)');
