# TODAY'S POKEMON

[게임 열기](https://p0emkite.github.io/todaypokemon/)

레버를 누르거나 스페이스바를 눌러 관동도감 151종을 수집합니다. 첫 뽑기는 108번 내루미입니다. 이후 모든 종의 등장 확률은 같습니다.

## v0.2

- 도감 상단의 카드를 눌러 전체 목록, 수집한 이로치, 포획 횟수순으로 전환합니다.
- 매회 5% 확률로 색상 효과를 적용합니다. 공식 이로치 이미지와 색상이 다를 수 있습니다.
- 브라우저에 수집 기록을 저장합니다. 이전 시제품에서 내루미 기록과 음소거 설정을 가져옵니다. 기존 저장 키는 유지합니다.

## 개발

루트에서 `python -m http.server 8000` 실행 후 브라우저에서 `http://localhost:8000`을 엽니다. 별도 빌드는 없습니다.

- index.html, style.css, scene.js에서 화면과 장식을 관리합니다.
- game.js에서 추첨, 포획, 필터, 효과음, 저장을 관리합니다.
- roster.js는 [PokéAPI 데이터](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv)의 한국어 이름, 분류, 키(m), 몸무게(kg)를 사용합니다.
- assets 폴더의 001~151 WebP는 개별 일러스트입니다. thumbs.webp는 번호순 12열 13행 축소 이미지이며 각 칸은 120px입니다.
