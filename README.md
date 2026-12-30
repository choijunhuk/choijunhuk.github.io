# 최준혁 소개·포트폴리오

빌드 과정이 없는 정적 사이트입니다. 정적 서버로 `index.html`을 열면 됩니다.

```sh
python3 -m http.server 8000   # http://localhost:8000
```

| 주소 | 내용 |
|---|---|
| `/` | 소개. 첫 화면에서 PhoneMote의 폭탄 돌리기를 바로 해 볼 수 있습니다 |
| `/#portfolio` | 작업 목록. `/#phonemote`처럼 작업 하나를 바로 열 수도 있습니다 |
| `/#play` | 브라우저에서 바로 하는 게임. 가장 잘 보이는 장면 하나만 움직입니다 |

작업 화면에서 인쇄(Ctrl+P)하면 모든 작업이 담긴 PDF로 저장할 수 있습니다.

| 파일 | 역할 |
|---|---|
| `index.html` | 글과 링크 전부. 작업마다 바탕색 `--bg`와 글자색 `--fg`를 하나씩 정합니다 |
| `style.css` | 배치. 색은 거의 모두 위 두 값에서 만듭니다 |
| `main.js` | 화면 전환, 스크롤에 따라 이어지는 바탕색(OKLab), 저장소 목록(`repos`) |
| `party/` | 첫 화면의 게임. [PhoneMote](https://github.com/choijunhuk/phonemote)의 폭탄 돌리기 규칙, 봇, 장면을 묶은 것 |
| `net/` | NetLab 화면. [NetLab](https://github.com/choijunhuk/netlab)의 시뮬레이션 엔진이 계산한 패킷을 3D 장비 위에 그립니다 |
| `dungeon/`, `island/`, `shadow/` | 한 박자, 어제의 나, 긴 그림자의 짧은 장면. 모델은 [KayKit](https://kaylousberg.com)(CC0) |
| `shared/` | 네 장면이 함께 쓰는 코드. three.js의 GLTFLoader와 meshoptimizer(모두 MIT)가 들어 있습니다 |
| `chip8/` | chip8-rs 화면. [저장소](https://github.com/choijunhuk/chip8-rs)의 `src/chip8.rs`를 고치지 않고 WebAssembly로 빌드했습니다. 인베이더 ROM은 David Winter의 작품입니다 |
| `video/` | 플레이 영상. 보일 때만 재생됩니다 |

움직임 줄이기를 켰거나, 데이터 절약 중이거나, WebGL2가 없으면 움직이는 장면은 모두 같은 구도의 정지 그림으로 남습니다.
