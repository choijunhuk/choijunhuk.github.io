// CHIP-8 코어. choijunhuk/chip8-rs 의 modern 프리셋(VIP 의미론, vblank 제한 없음)을 옮긴 것.
// 화면이나 키보드는 모른다. 그쪽은 main.js 가 맡는다.
class Chip8 {
  static W = 64;
  static H = 32;
  static FONT = [
    0xF0,0x90,0x90,0x90,0xF0, 0x20,0x60,0x20,0x20,0x70, 0xF0,0x10,0xF0,0x80,0xF0, 0xF0,0x10,0xF0,0x10,0xF0,
    0x90,0x90,0xF0,0x10,0x10, 0xF0,0x80,0xF0,0x10,0xF0, 0xF0,0x80,0xF0,0x90,0xF0, 0xF0,0x10,0x20,0x40,0x40,
    0xF0,0x90,0xF0,0x90,0xF0, 0xF0,0x90,0xF0,0x10,0xF0, 0xF0,0x90,0xF0,0x90,0x90, 0xE0,0x90,0xE0,0x90,0xE0,
    0xF0,0x80,0x80,0x80,0xF0, 0xE0,0x90,0x90,0x90,0xE0, 0xF0,0x80,0xF0,0x80,0xF0, 0xF0,0x80,0xF0,0x80,0x80,
  ];

  constructor(rom) {
    this.mem = new Uint8Array(4096);
    this.mem.set(Chip8.FONT, 0x050);
    this.mem.set(rom, 0x200);
    this.v = new Uint8Array(16);
    this.i = 0;
    this.pc = 0x200;
    this.stack = [];
    this.dt = 0;
    this.st = 0;
    this.keys = new Array(16).fill(false);
    this.px = new Uint8Array(Chip8.W * Chip8.H);
    this.wait = -1; // FX0A: 눌린 키가 떼어질 때까지 기다린다
  }

  tick() { // 60Hz
    if (this.dt) this.dt--;
    if (this.st) this.st--;
  }

  opAt(addr) { return this.mem[addr & 4095] << 8 | this.mem[(addr + 1) & 4095]; }

  step() {
    const op = this.opAt(this.pc);
    this.pc = (this.pc + 2) & 4095;
    const { v } = this;
    const x = op >> 8 & 15, y = op >> 4 & 15, n = op & 15, nn = op & 255, nnn = op & 4095;
    const skip = (c) => { if (c) this.pc = (this.pc + 2) & 4095; };

    switch (op >> 12) {
      case 0x0:
        if (op === 0x00E0) this.px.fill(0);
        else if (op === 0x00EE) this.pc = this.stack.pop() ?? 0x200;
        break;
      case 0x1: this.pc = nnn; break;
      case 0x2: if (this.stack.length < 16) this.stack.push(this.pc); this.pc = nnn; break;
      case 0x3: skip(v[x] === nn); break;
      case 0x4: skip(v[x] !== nn); break;
      case 0x5: skip(v[x] === v[y]); break;
      case 0x6: v[x] = nn; break;
      case 0x7: v[x] += nn; break;
      case 0x8: this.alu(x, y, n); break;
      case 0x9: skip(v[x] !== v[y]); break;
      case 0xA: this.i = nnn; break;
      case 0xB: this.pc = (nnn + v[0]) & 4095; break;
      case 0xC: v[x] = Math.random() * 256 & nn; break;
      case 0xD: this.draw(v[x], v[y], n); break;
      case 0xE:
        if (nn === 0x9E) skip(this.keys[v[x] & 15]);
        else if (nn === 0xA1) skip(!this.keys[v[x] & 15]);
        break;
      case 0xF: this.misc(x, nn); break;
    }
  }

  alu(x, y, n) {
    const { v } = this;
    let f;
    switch (n) {
      case 0x0: v[x] = v[y]; return;
      case 0x1: v[x] |= v[y]; f = 0; break;
      case 0x2: v[x] &= v[y]; f = 0; break;
      case 0x3: v[x] ^= v[y]; f = 0; break;
      case 0x4: { const s = v[x] + v[y]; v[x] = s; f = +(s > 255); break; }
      case 0x5: f = +(v[x] >= v[y]); v[x] -= v[y]; break;
      case 0x6: f = v[y] & 1; v[x] = v[y] >> 1; break;
      case 0x7: f = +(v[y] >= v[x]); v[x] = v[y] - v[x]; break;
      case 0xE: f = v[y] >> 7; v[x] = v[y] << 1; break;
      default: return;
    }
    v[15] = f;
  }

  draw(vx, vy, n) {
    const x0 = vx & 63, y0 = vy & 31;
    let hit = 0;
    for (let r = 0; r < n && y0 + r < Chip8.H; r++) {
      const bits = this.mem[(this.i + r) & 4095];
      for (let c = 0; c < 8 && x0 + c < Chip8.W; c++) {
        if (!(bits & (0x80 >> c))) continue;
        const k = (y0 + r) * Chip8.W + x0 + c;
        hit |= this.px[k];
        this.px[k] ^= 1;
      }
    }
    this.v[15] = hit;
  }

  misc(x, nn) {
    const { v, mem } = this;
    switch (nn) {
      case 0x07: v[x] = this.dt; break;
      case 0x0A:
        if (this.wait >= 0 && !this.keys[this.wait]) { v[x] = this.wait; this.wait = -1; break; }
        if (this.wait < 0) this.wait = this.keys.indexOf(true);
        this.pc = (this.pc - 2) & 4095;
        break;
      case 0x15: this.dt = v[x]; break;
      case 0x18: this.st = v[x]; break;
      case 0x1E: this.i = (this.i + v[x]) & 0xFFFF; break;
      case 0x29: this.i = 0x050 + (v[x] & 15) * 5; break;
      case 0x33: mem[this.i & 4095] = v[x] / 100; mem[(this.i + 1) & 4095] = v[x] / 10 % 10; mem[(this.i + 2) & 4095] = v[x] % 10; break;
      case 0x55: for (let k = 0; k <= x; k++) mem[this.i++ & 4095] = v[k]; this.i &= 0xFFFF; break;
      case 0x65: for (let k = 0; k <= x; k++) v[k] = mem[this.i++ & 4095]; this.i &= 0xFFFF; break;
    }
  }

  // 사람이 읽을 수 있는 말로 바꾼 명령
  static explain(op) {
    const h = (k) => k.toString(16).toUpperCase();
    const x = "V" + h(op >> 8 & 15), y = "V" + h(op >> 4 & 15), n = op & 15, nn = op & 255, nnn = "0x" + h(op & 4095);
    if (op === 0x00E0) return "화면 지우기";
    if (op === 0x00EE) return "호출한 곳으로 돌아가기";
    switch (op >> 12) {
      case 0x1: return `${nnn}로 이동`;
      case 0x2: return `${nnn} 호출`;
      case 0x3: return `${x} = ${nn}이면 다음 줄 건너뛰기`;
      case 0x4: return `${x} ≠ ${nn}이면 다음 줄 건너뛰기`;
      case 0x5: return `${x} = ${y}이면 다음 줄 건너뛰기`;
      case 0x9: return `${x} ≠ ${y}이면 다음 줄 건너뛰기`;
      case 0x6: return `${x}에 ${nn} 넣기`;
      case 0x7: return nn > 127 ? `${x}에서 ${256 - nn} 빼기` : `${x}에 ${nn} 더하기`;
      case 0x8: return ({ 0: `${x}에 ${y} 복사`, 1: `${x} OR ${y}`, 2: `${x} AND ${y}`, 3: `${x} XOR ${y}`, 4: `${x}에 ${y} 더하기`, 5: `${x}에서 ${y} 빼기`, 6: `${x}에 ${y}의 절반`, 7: `${x}에 ${y} - ${x}`, 14: `${x}에 ${y}의 두 배` })[n] ?? "알 수 없는 명령";
      case 0xA: return `그림 주소를 ${nnn}로`;
      case 0xB: return `${nnn} + V0으로 이동`;
      case 0xC: return `${x}에 무작위 수`;
      case 0xD: return `(${x}, ${y})에 ${n}줄 그림 그리기`;
      case 0xE: return ({ 0x9E: `${x} 값의 키가 눌렸으면 다음 줄 건너뛰기`, 0xA1: `${x} 값의 키가 안 눌렸으면 다음 줄 건너뛰기` })[nn] ?? "알 수 없는 명령";
      case 0xF: return ({ 0x07: `${x}에 타이머 읽기`, 0x0A: `키 입력 기다리기`, 0x15: `타이머를 ${x}로`, 0x18: `소리 타이머를 ${x}로`, 0x1E: `그림 주소에 ${x} 더하기` })[nn] ?? "메모리 다루기";
    }
    return "데이터";
  }
}
window.Chip8 = Chip8;
