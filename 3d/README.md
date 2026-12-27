# 서라벌여중 3D 안내도

중앙현관 플립2용 3D 학교 안내도입니다. 주소: https://pse915.github.io/srbschoolex/3d/

- 실 배치와 길은 `components/explore/data/places.json`을 읽습니다. 탐방 지도의 [관리자]에서 고치면 여기에도 반영됩니다.
- 파일을 읽지 못하면 `index.html` 안에 들어 있는 배치(`src/data.js`)를 보여 줍니다.
- 바깥 시설(정문, 목련관, 양궁장 등)과 "자주 찾는 곳"은 `src/app.js`의 `OUT`, `FAST`에서 고칩니다.
- `index.html`은 직접 고치지 않습니다. `src/`를 고친 뒤 `python 3d/src/build.py`로 다시 만듭니다.
- 내장 배치 갱신: `python 3d/src/data.py components/explore/data/places.json > 3d/src/data.js` 후 다시 빌드
- 플립2의 구형 브라우저(Chromium 63급)에서 돌아가야 하므로 `app.js`는 ES5 문법만, three.js는 0.137.5(MIT)를 씁니다.
