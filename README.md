# TODAY'S POKEMON

[게임 열기](https://p0emkite.github.io/todaypokemon/)

레버를 누르거나 스페이스바를 눌러 관동도감 151종을 수집합니다. 첫 추첨부터 001~149번은 각각 1/150, 뮤츠와 뮤는 각각 1/300의 확률로 등장합니다.

## v0.3

관동도감의 파란 키는 한 페이지에 10종을 표시합니다. 십자키와 방향키로 이동하고 흰색 버튼이나 Page Up, Page Down으로 페이지를 변경합니다. 두 색을 모두 수집하면 왼쪽 화면의 일반 또는 이로치 표시으로 색상을 바꿀 수 있습니다. 화면 디자인은 dex.css에서 관리합니다.

## v0.2

- 도감 상단의 카드를 눌러 전체 목록, 수집한 이로치, 포획 횟수순으로 전환합니다.
- 매회 이로치 출현 확률은 1/512입니다.
- 브라우저에 수집 기록을 저장합니다. 이전 시제품에서 내루미 기록과 음소거 설정을 가져옵니다. 기존 저장 키는 유지합니다.

## 개발

루트에서 `python -m http.server 8000` 실행 후 브라우저에서 `http://localhost:8000`을 엽니다. 별도 빌드는 없습니다.

- index.html, style.css, scene.js에서 화면과 장식을 관리합니다.
- game.js에서 추첨, 포획, 필터, 효과음, 저장을 관리합니다.
- roster.js는 [PokéAPI 데이터](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv)의 한국어 이름, 분류, 키(m), 몸무게(kg)를 사용합니다.
- assets 폴더의 001~151 WebP는 개별 일러스트입니다. thumbs.webp는 번호순 12열 13행 축소 이미지이며 각 칸은 120px입니다.

## v0.4

기본 배경은 연구소입니다. 상단에서 초원으로 전환할 수 있습니다. 배경 설정은 수집 기록과 함께 저장됩니다. 포획 후 확인 버튼을 누르면 결과 창만 닫힙니다.

한국어 기본 모습 151종의 분류·키·몸무게는 [포켓몬코리아 도감](https://www.pokemonkorea.co.kr/pokedex)과 대조했습니다. 기존 데이터와 분류가 달랐던 질퍽이, 질뻐기, 뮤츠는 공식 한국어 표기를 적용했습니다. 게임에서는 저장된 자료를 사용합니다.

## v0.6

수집 기록은 내 도감에서 확인합니다. 입장 시 Route 1을 반복 재생합니다. 브라우저에서 자동재생을 차단하면 첫 조작에서 시작됩니다. 스피커 버튼으로 배경음악과 효과음을 함께 켜거나 끌 수 있습니다. 탭을 벗어나면 오디오가 일시 정지됩니다.

sound.js에서 음량과 재생을 관리합니다. 배경음악은 반복 음원의 1주기를 추출했습니다. 레버와 수납기 소리는 합성했고, 흔들림과 포획 성공음은 제공된 파일에서 사용 구간을 잘라냈습니다.

## v0.8

BGM은 브라우저의 오디오 플레이어로 반복 재생합니다. 자동재생이 차단되면 음악 켜기를 누르거나 화면을 한 번 조작합니다. 사용자가 설정한 음소거는 계속 유지됩니다.

이로치는 업로드한 관동 일러스트에 [PokéAPI 색상 참고 자료](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/other/official-artwork/shiny)에서 추출한 종별·부위별 색상표를 적용합니다. 원화의 명암과 경계에 따라 일부 색상에 차이가 있을 수 있습니다. palette.js와 assets/colors.bin은 결과 창과 도감 큰 그림에 쓰이며 도감의 작은 그림은 assets/rare.webp에 미리 렌더링했습니다.

## v0.9

상단 스피커에서 배경음악과 효과음을 개별 조정합니다. 기본값은 모두 75%입니다. Route 1의 통합 음량은 −23 LUFS입니다. 울음소리와 포획 성공음이 재생되는 동안 배경음악을 줄입니다.

## v0.10

첨부된 1~151번 OGG 울음소리를 모바일 호환용 MP3로 변환했습니다. calls.js는 audio/cry0.bin부터 cry5.bin까지의 묶음에서 해당 도감 번호를 찾아 재생합니다. 종 추첨과 이로치 추첨은 독립입니다. 기존 기본 음량 35%는 75%로 한 번 변경합니다. 다른 저장 음량과 음소거 설정은 유지합니다.

## 관동도감과 메타몽

- 151종의 기본 모습 타입을 [공식 도감](https://zukan.pokemon.co.jp/)과 대조했습니다. 타입은 roster.js의 각 행 마지막 배열에 있습니다.
- 132번이 뽑히면 132, 138~142, 144~146, 150~151을 뺀 140종 중 하나로 위장합니다. 위장 대상은 포획 기록에 남지 않습니다.
- [메타몽 미리보기](https://p0emkite.github.io/todaypokemon/?preview=ditto)와 [이로치 미리보기](https://p0emkite.github.io/todaypokemon/?preview=shiny)는 저장을 건너뜁니다.

## 계정 연동 설정

Firebase의 Google 로그인 제공자와 승인된 도메인 p0emkite.github.io를 설정합니다. Realtime Database에 database.rules.json을 배포한 뒤 cloud.js의 initializeApp에 웹 앱 공개 설정과 databaseURL을 넣습니다. 서버용 서비스 계정 키는 사용하지 않습니다.

게스트 기록은 todayKantoV2에 남습니다. 계정 패널에서 게스트 기록을 가져오면 해당 기기에서 새로 늘어난 일반 및 이로치 횟수만 더합니다. 데이터베이스의 players/{uid} 아래에 기기별로 일반(n) 및 이로치(s) 횟수를 보관합니다. 소리와 배경은 기기마다 설정합니다.

## iOS Google 로그인

계정 패널의 기본 Google 버튼은 Google Identity Services에서 받은 ID 토큰을 Firebase signInWithCredential에 전달합니다. OAuth 웹 클라이언트의 승인된 JavaScript 원본에는 https://p0emkite.github.io 를 등록합니다. 로그인은 이 버튼으로만 진행합니다.

## 트레이너 프로필과 친구

Realtime Database 규칙 탭에 database.rules.json 전체를 게시해야 합니다. 기존 players 경로는 그대로 사용합니다. 한글 2~12자 닉네임은 names와 handles에 동시에 등록합니다. avatars에는 기기에서 자른 192×192 JPEG만 전송합니다. 받은 요청은 inbox에 저장하고 승인 시 요청 삭제와 양쪽 friends 등록을 한 번에 처리합니다.

## v0.23 포획 판정

- 일반 95%, 스타팅 90%, 중간 진화 85%, 최종 진화 75%, 희귀 70%, 화석 65%, 망나뇽 60%, 전설의 새 50%, 뮤츠와 뮤 40%. 관동도감 기준이며 개별 번호는 game.js의 catchRates에 있습니다.
- 이로치는 100%입니다. 메타몽은 위장한 모습으로 판정하고 성공해야 정체가 드러납니다.
- 실패한 경우 1회, 2회, 3회 흔들릴 비율은 각각 20%, 30%, 50%입니다. 스킵은 판정에 영향을 주지 않습니다.
- 실패 횟수는 게스트의 misses와 계정의 기기별 n0에 누적합니다. 총 뽑기에만 포함합니다.
- [저장 없이 세 번 흔들고 탈출하는 모습 보기](https://p0emkite.github.io/todaypokemon/?preview=escape)
