# 김종연 포트폴리오

빌드 없이 그대로 열리는 정적 페이지입니다. GitHub Pages에 이 폴더의 파일을 올리면 됩니다.

- `index.html` 첫 화면, 작업 목록, 소개, 연락
- `pimm.html` WE-Meet 프로젝트
- `hoguk.html` 군학연계 프로젝트
- `thu.html` AICOSS-THU 캡스톤
- `notice.html` 취미 폴더의 공지 알리미 (서비스 주소와 저장소는 로그인이 없어 링크하지 않습니다)
- `wemeet.html` 취미 폴더의 WeMeet (서비스 주소는 링크하지 않고 캡처만 씁니다)
- `weno.html` 취미 폴더의 WENO (녹음 정리기. 지시문은 앱의 `app/prompts.py`에서 가져왔습니다)
- `courses.html` 학기별 전공 수강 과목 (성적은 넣지 않습니다)
- `assets/hero.js` 메인 첫 화면. 이름(`index.html`의 `#draw` 글자)의 윤곽선이 그려지고 다 그려지면 다시 그립니다. 이름이나 글자 크기를 바꾸면 선 길이는 자동으로 다시 잽니다.
- `assets/folders.js` 메인의 유리 폴더. 폴더 안의 서류와 아래 목록은 `index.html`에 있습니다.
- `assets/barcode.js` PIMM 페이지의 구겨지는 바코드. TPS로 편 뒤 픽셀을 읽어 확인합니다.
- `assets/thu.js` THU 페이지의 설명 영상(장면 9개)과 질문 노선도. 숫자와 답은 당시 저장된 파일에서 뽑은 값입니다.

프로젝트를 추가할 때는 상세 페이지 하나를 복사해 고치고 `index.html`의 `#list-projects`와 프로젝트 폴더에 항목을 하나씩 넣습니다. 대회와 자격증은 각각 `#list-contests`, `#list-certs`와 폴더에 넣으면 됩니다. 대표색은 `assets/style.css` 위쪽에서 정합니다.

`assets`의 css나 js를 고치면 모든 페이지에 적힌 `?v=` 뒤의 숫자를 올려 주세요. 방문자 브라우저에 옛 파일이 남는 것을 막습니다.
