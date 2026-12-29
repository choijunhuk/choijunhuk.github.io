"""name.ch8 — '최준혁' 글자를 부수는 CHIP-8 벽돌깨기. 이 파일이 어셈블러이자 소스다.
실행: python3 build.py  →  name.ch8 (chip8-rs --quirks modern --clock 18000)"""
import pathlib, json
W, CELLS = 64, 32
CHOI = """
...##....#
.#######.#
...##....#
..#..#...#
.#....#..#
...##....#
...##....#
########.#
.........#
"""
JUN = """
.#######..
....#.....
...#.#....
.##...##..
..........
#########.
....#.....
.#..#.....
.########.
"""
HYEOK = """
..###....#
#######..#
..###..###
.#...#...#
.#...#.###
..###....#
..........
..#######.
........#.
"""
AN = """
..###...#.
.#...#..#.
.#...#..##
.#...#..#.
..###...#.
..........
.#........
.#........
.########.
"""
NYEONG = """
.#.....#..
.#...###..
.#.....#..
.#...###..
.#####.#..
..........
...####...
..#....#..
...####...
"""
def bitmap(glyphs, x0, step):
    g = [[0]*CELLS for _ in range(9)]
    for i, s in enumerate(glyphs):
        for y, row in enumerate(s.strip("\n").split("\n")):
            for x, c in enumerate(row):
                if c == "#": g[y][x0+i*step+x] = 1
    n = sum(map(sum, g)); out = []
    for half in (0, 9):                     # 18px 높이를 9px 두 줄로
        for col in range(8):                # 8px 폭 스프라이트 8개
            for yy in range(9):
                r = g[(half+yy)//2]; b = 0
                for bit in range(8): b = b << 1 | r[(col*8+bit)//2]
                out.append(b)
    return out, n
# 글자 한 칸은 2x2 픽셀
name, N = bitmap([CHOI, JUN, HYEOK], 0, 11)
hello, _ = bitmap([AN, NYEONG], 6, 11)

# V2 패들x  V3 공x  V4 공y  V5 dx  V6 dy  V7 남은 블록  V8 데모  V9 데모 타격수
# 옆에서 맞은 블록은 뚫고 지나가고(movex), 위아래로 맞으면 튕긴다(movey). 다섯 개 이하로 남으면 끝난다  VB 데모 겨냥
# VA 1이면 눕는 각도(막대 끝 두 칸에 맞았을 때, 옆으로 두 칸씩)  VD 한 걸음에 쉬는 프레임 수(절반을 깨면 2와 1을 번갈아 1.3배로 빨라진다)
# VE 놓친 뒤 쉬는 걸음 수. 그동안 공은 막대 위에 얹혀 같이 움직인다
# 키 4 왼쪽, 6 오른쪽, 5를 같이 누르면 막대가 두 배로 움직인다
SRC = f"""
start:  V8 = 1
        VB = 4
        V2 = 28
        V3 = 32
        V4 = 27
        V5 = 1
        V6 = 255
        VA = 0
        VD = 2
        VE = 0
        call build
loop:   V0 = DT
        skip V0 == 0
        jmp loop
        V0 = 54
        V0 -= V7
        skip VF == 0
        call fast
        skip VF == 1
        VD = 2
        DT = VD
        call input
        skip VE == 0
        jmp rest
        call movex
        skip VA == 0
        call movex
        call movey
        V0 = 5
        V0 -= V7
        skip VF == 0
        jmp win
        V0 = V9
        VC = 14
        V0 -= VC
        skip VF == 0
        call again
        jmp loop

build:  cls
        V9 = 0
        V7 = {N}
        I = name
        call blit
        call pad
        I = dot
        draw V3 V4 1
        ret
blit:   V1 = 2
row:    V0 = 0
col:    draw V0 V1 9
        VC = 9
        I += VC
        V0 += 8
        skip V0 == 64
        jmp col
        V1 += 9
        skip V1 == 20
        jmp row
        ret
pad:    I = bar
        VC = 30
        draw V2 VC 1
        ret

input:  call pad
        call move
        VC = 5
        skip !key VC
        call move
        skip V8 == 0
        call auto
        jmp pad
move:   VC = 4
        skip !key VC
        call left
        VC = 6
        skip !key VC
        call right
        ret
left:   skip V8 == 0
        call take
        VC = 254
        V2 &= VC
        skip V2 == 0
        V2 += 254
        ret
right:  skip V8 == 0
        call take
        VC = 254
        V2 &= VC
        skip V2 == 56
        V2 += 2
        ret
take:   V8 = 0
        call again
        jmp pad
again:  V3 = V2
        V3 += 4
        V4 = 27
        V6 = 255
        VA = 0
        VE = 0
        jmp build
auto:   call aim
        call aim
aim:    V0 = V3
        V0 -= VB
        skip VF != 0
        V0 = 0
        V1 = V0
        VC = 56
        V1 -= VC
        skip VF == 0
        V0 = 56
        skip V2 != V0
        ret
        V1 = V2
        V1 -= V0
        skip VF == 0
        V2 += 254
        V2 += 1
        ret

movex:  I = dot
        draw V3 V4 1
        V3 += V5
        skip V3 != 255
        call wallL
        skip V3 != 64
        call wallR
        I = dot
        draw V3 V4 1
        skip VF == 0
        jmp hit
        ret
wallL:  V3 = 1
        V5 = 1
        ret
wallR:  V3 = 62
        V5 = 255
        ret
movey:  I = dot
        draw V3 V4 1
        V4 += V6
        skip V4 != 255
        call roof
        skip V4 != 30
        call floor
        I = dot
        draw V3 V4 1
        skip VF != 0
        ret
        call hit
        V0 = 0
        V0 -= V6
        V6 = V0
        ret
roof:   V4 = 1
        V6 = 1
        ret
floor:  V6 = 255
        V4 = 28
        V0 = V3
        V0 -= V2
        skip VF != 0
        jmp miss
        V1 = 7
        V1 -= V0
        skip VF != 0
        jmp miss
        VA = 0
        skip V0 != 0
        VA = 1
        skip V0 != 1
        VA = 1
        skip V0 != 6
        VA = 1
        skip V0 != 7
        VA = 1
        V1 = 2
        V1 -= V0
        skip VF == 0
        V5 = 255
        V1 = V0
        V0 = 5
        V1 -= V0
        skip VF == 0
        V5 = 1
        VB = rnd 3
        VB += 2
        V0 = 2
        ST = V0
        ret
miss:   VA = 0
        V0 = 12
        ST = V0
        V3 = V2
        V3 += 4
        VE = 22
        ret
rest:   VE += 255
        I = dot
        draw V3 V4 1
        V3 = V2
        V3 += 4
        draw V3 V4 1
        jmp loop
hit:    draw V3 V4 1
        VC = 254
        V0 = V3
        V0 &= VC
        V1 = V4
        V1 &= VC
        I = block
        draw V0 V1 2
        I = dot
        draw V3 V4 1
        V7 += 255
        skip V8 == 0
        V9 += 1
        V0 = 3
        ST = V0
        ret
win:    cls
        V7 = 0
        I = hello
        call blit
        V0 = 240
        DT = V0
hold:   V0 = DT
        skip V0 == 0
        jmp hold
        jmp start
fast:   V0 = 3
        V0 -= VD
        VD = V0
        VF = 1
        ret
dot:    db 128
bar:    db 255
block:  db 192 192
name:   db {' '.join(map(str,name))}
hello:  db {' '.join(map(str,hello))}
"""
def reg(t): return int(t[1], 16)
def isreg(t): return len(t) == 2 and t[0] == "V"
def assemble(src):
    items, labels, pc = [], {}, 0x200
    for ln in src.splitlines():
        t = ln.split()
        if not t: continue
        if t[0].endswith(":"): labels[t[0][:-1]] = pc; t = t[1:]
        if not t: continue
        items.append((pc, t)); pc += len(t)-1 if t[0] == "db" else 2
    out = bytearray()
    for pc, t in items:
        if t[0] == "db": out += bytes(map(int, t[1:])); continue
        s = " ".join(t); L = lambda k: labels[k]
        if s == "cls": o = 0x00E0
        elif s == "ret": o = 0x00EE
        elif t[0] == "jmp": o = 0x1000 | L(t[1])
        elif t[0] == "call": o = 0x2000 | L(t[1])
        elif t[0] == "draw": o = 0xD000 | reg(t[1])<<8 | reg(t[2])<<4 | int(t[3])
        elif t[0] == "skip" and t[1] == "!key": o = 0xE0A1 | reg(t[2])<<8
        elif t[0] == "skip":
            a, op, b = t[1:]
            if isreg(b): o = (0x5000 if op == "==" else 0x9000) | reg(a)<<8 | reg(b)<<4
            else: o = (0x3000 if op == "==" else 0x4000) | reg(a)<<8 | int(b)
        elif t[0] == "I": o = 0xA000 | L(t[2]) if t[1] == "=" else 0xF01E | reg(t[2])<<8
        elif t[0] == "DT": o = 0xF015 | reg(t[2])<<8
        elif t[0] == "ST": o = 0xF018 | reg(t[2])<<8
        elif t[2] == "DT": o = 0xF007 | reg(t[0])<<8
        elif t[2] == "rnd": o = 0xC000 | reg(t[0])<<8 | int(t[3])
        elif isreg(t[2]): o = 0x8000 | reg(t[0])<<8 | reg(t[2])<<4 | {"=":0,"&=":2,"+=":4,"-=":5}[t[1]]
        else: o = {"=":0x6000,"+=":0x7000}[t[1]] | reg(t[0])<<8 | int(t[2])
        out += o.to_bytes(2, "big")
    return bytes(out), labels
rom, labels = assemble(SRC)
here = pathlib.Path(__file__).parent
(here/"name.ch8").write_bytes(rom)
import base64
(here.parent/'rom.js').write_text('// rom/build.py 가 만든 파일. 직접 고치지 말 것.\nwindow.NAME_ROM = "'+base64.b64encode(rom).decode()+'";\n')
print(len(rom), "bytes,", N, "blocks")
