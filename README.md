# 최준혁 소개·포트폴리오

빌드 과정이 없는 정적 사이트입니다. `index.html`을 정적 서버로 열면 됩니다.

```sh
python3 -m http.server 8000   # http://localhost:8000
```

| 주소 | 내용 |
|---|---|
| `/` | 소개. 이름 부수기를 누르면 CHIP-8 벽돌깨기가 시작된다 |
| `/#portfolio` | 작업 목록. `/#phonemote`처럼 작업 하나를 바로 열 수도 있습니다 |
| `/#play` | 게임 링크 모음. 게임은 각자 레포에 있다: `one-beat`, `all-liars`, `lighthouse-keeper`, `yesterday-me` |

작업 화면에서 인쇄(Ctrl+P)하면 모든 작업이 담긴 PDF로 저장할 수 있습니다.

| 파일 | 역할 |
|---|---|
| `index.html` | 글과 링크 전부 |
| `style.css` | 색과 배치 |
| `main.js` | 화면 전환, 저장소 목록(`repos`), 게임 화면과 조작 |
| `chip8.js` | CHIP-8 코어 (chip8-rs의 `modern` 프리셋을 옮김) |
| `video/` | 플레이 영상. 보일 때만 재생된다 |
| `rom/build.py` | 게임의 어셈블리 소스 겸 어셈블러. 고친 뒤 실행하면 `rom/name.ch8`과 `rom.js`가 새로 생깁니다 |

chip8-rs에서 같은 게임을 하려면 (Q/E 키로 조종, W를 같이 누르면 두 배로 빠르게):

```sh
cargo run --release -- name.ch8 --quirks modern --clock 18000
```

## 3D 무대

블록 약 13,000개는 `stage.js`가 three.js로 그립니다. 소개 화면은 스크롤을 따라, 작업 목록과 작업 화면은 고른 것에 따라 다른 모양으로 맞춰집니다. 위치와 회전은 정점 셰이더가 계산하고, 이름 판의 높이는 CHIP-8 화면 메모리에서 바로 읽습니다. WebGL2가 없거나 움직임 줄이기를 켠 기기에서는 평평한 화면이 나옵니다. 느린 기기에서는 해상도와 그림자를 자동으로 낮추고, 주소에 `?q=high`를 붙이면 낮추지 않습니다.
