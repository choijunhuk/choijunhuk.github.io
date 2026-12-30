# 최준혁 소개·포트폴리오

**https://choijunhuk.github.io**

사이트 전체가 접힌 긴 책상 하나입니다. 자리가 곧 시각이라 아침(PhoneMote)에서 해질 녘(BarMate)을 지나 밤(마지막 로그인)과 새벽(연락처)까지 놓여 있고, 화면이 바뀌는 대신 카메라가 책상을 따라갑니다. 작업을 고르면 물건이 제작 과정을 직접 보여 줍니다.

빌드 과정이 없는 정적 사이트입니다. `python3 -m http.server 8000`을 실행하고 http://localhost:8000 을 엽니다.

`/#coms`처럼 작업 하나를, `/#works`로 책상 전체를, `/#play`로 게임을 바로 열 수 있습니다.

| 파일 | 역할 |
|---|---|
| `index.html` | 글과 링크 전부 |
| `main.js` | 주소, 스크롤, 글 자리, 게임과 기계 조작 |
| `world.js` | 카메라 구도(`STOP`), 책상, 그림자, 후처리 |
| `light.js` | 자리마다 다른 햇빛과 하늘빛(`T`) |
| `acts.js`, `track.js`, `bar.js`, `things.js`, `tales.js` | 책상 위의 물건과 제작기 연기. `run(on, dt, t, k, c)` 에서 k 는 읽는 단락, c 는 그 단락에 들어온 뒤 흐른 초 |
| `kit.js`, `tools.js` | 물건을 만드는 도구 |
| `sound.js` | 직접 누를 때만 나는 짧은 소리 |
| `net/` | NetLab 저장소의 시뮬레이션 엔진 |
| `still/` | WebGL이 없거나 데이터 절약 중일 때 보이는 정지 그림 |
| `chip8/` | chip8-rs의 Rust 코어를 웹용으로 빌드한 것. 인베이더 ROM은 David Winter의 작품입니다 |
| `toys/` | PhoneMote의 캐릭터. [Tripo](https://www.tripo3d.ai)로 생성한 3D 모델입니다 |
| `img/pad-*.webp` | PhoneMote 저장소의 컨트롤러 페이지를 그대로 찍은 폰 화면. 영상 속 게임이 바뀌면 조작판과 손짓도 바뀝니다(`acts.js`의 `PLAY`) |

방향키로 물건 사이를 건너뜁니다. 글을 읽을 때는 좌우만 옆 물건으로 가고 위아래는 글을 내립니다. 휠과 끌기는 이어서 움직입니다.
화면(모니터, 폰)은 톤 매핑을 거치지 않습니다. `SCREEN` 재질이 알파 0으로 표시를 남기고 `world.js`의 마지막 단계가 그 자리를 그대로 둡니다.

three.js 0.188(MIT)과 글꼴 Pretendard(SIL OFL 1.1)는 jsDelivr에서 받습니다.
