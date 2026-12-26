/* 금요일 5시 59분(일감 피하기): 화면과 상관없는 규칙. 1초를 120번으로 나눠 계산해서 기기 속도가 달라도 똑같이 움직입니다. */
(root => {
  const W = 360, H = 520, DT = 1 / 120, GOAL = 60, MAX = 120, SPEED = 560, GROUND = H - 22;
  const KIND = { paper: { r: 15 }, stack: { r: 16 }, phone: { r: 13 }, clock: { r: 14 }, wait: { w: 74, h: 24 }, just: { w: 74, h: 24 }, coffee: { r: 17 } }, BAD = ["paper", "stack", "phone", "clock", "paper", "wait", "just"];
  /* fall: 떨어지는 빠르기. gap: 나오는 사이. aim: 서 있는 쪽으로 오는 정도. cup: 커피 사이(초). life: 맞아도 봐주는 횟수. sway: 좌우로 흔들리는 폭. swing: 흔들리는 것들 */
  const LEVELS = { easy: { fall: .97, gap: .95, aim: 1, cup: 7, life: 1, sway: 0, swing: [] }, normal: { fall: 1.15, gap: .74, aim: 1.15, cup: 7, life: 0, sway: 56, swing: ["paper"] }, hard: { fall: 1.4, gap: .56, aim: 1.4, cup: 8, life: 0, sway: 70, swing: ["paper", "stack"] } }, SAFE = 1.2;
  /* 6시 직전 15초는 재촉하는 때라 더 몰아친다. TOP: 물건을 던지는 건물 턱의 아래쪽 */
  const RUSH = 45, HURRY = .82, TOP = 46;
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* 부딪히는 몸: 그림보다 조금 작은 동그라미 둘(머리, 몸통) */
  const BODY = [{ dy: -43, r: 11.5 }, { dy: -18, r: 8.5 }], EDGE = 18;
  const gapTo = (it, px, b) => {
    const cy = GROUND + b.dy; if (it.r) return Math.hypot(it.x - px, it.y - cy) - it.r - b.r;
    return Math.hypot(Math.max(0, Math.abs(it.x - px) - it.w / 2), Math.max(0, Math.abs(it.y - cy) - it.h / 2)) - b.r;
  };
  class Game {
    constructor(seed, level = "normal") { this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.life = this.lv.life; this.safe = 0; /* 봐준 뒤 이때까지는 안 맞는다 */ this.rnd = rng(seed); this.n = 0; /* 지난 칸 수(1초에 120칸). 시간은 여기서만 나온다 */ this.t = 0; this.px = W / 2; this.vx = 0; this.items = []; this.over = false; this.won = false; this.near = 0; this.coffee = 0; this.bonus = 0; this.next = .7; this.cup = 7; this.acc = 0; this.id = 0; this.hit = null; this.events = []; }
    get tenths() { return Math.floor(this.n / 12); } /* 버틴 시간(0.1초 단위, 버림). 점수와 화면이 같은 값을 쓴다 */
    get score() { return this.tenths + this.near * 5 + this.coffee * 30 + this.bonus; }
    get rush() { return this.t >= RUSH && this.t < GOAL; }
    get pace() { return Math.min(1, this.t / 75); }
    spawn(kind) {
      const k = KIND[kind], half = k.r || k.w / 2, r = this.rnd, good = kind === "coffee"; let x = half + 4 + r() * (W - 2 * half - 8); if (!good && r() < (.12 + .2 * this.pace) * this.lv.aim) x = Math.max(half + 4, Math.min(W - half - 4, this.px + (r() - .5) * 50)); /* 가만히 있으면 맞는다 */
      const v = good ? 165 + 60 * this.pace : (190 + 210 * this.pace + Math.max(0, this.t - 75) * 1.6) * (.86 + r() * .3) * this.lv.fall;
      const it = { id: ++this.id, kind, good, x, y: TOP - 26, v, r: k.r || 0, w: k.w || 0, h: k.h || 0, best: 99, done: false, rot: (r() - .5) * .5, spin: (r() - .5) * 1.4 };
      /* 흔들리는 서류: 양쪽 벽을 넘지 않게 가운데를 안쪽으로 잡는다. at: 흔들림의 지금 자리(각도) */
      if (this.lv.swing.includes(kind)) { it.sway = this.lv.sway * (.7 + r() * .3); it.mid = Math.max(half + 4 + it.sway, Math.min(W - half - 4 - it.sway, x)); it.at = r() * Math.PI * 2; it.x = it.mid + it.sway * Math.sin(it.at); }
      this.items.push(it);
    }
    /* want: 가고 싶은 자리. 정해진 빠르기까지만 움직인다 */
    step(want) {
      if (this.over) return; const g = this; g.t = ++g.n / 120;
      const to = Math.max(EDGE, Math.min(W - EDGE, Number.isFinite(want) ? want : g.px)), d = to - g.px, m = SPEED * DT, mv = Math.max(-m, Math.min(m, d)); g.px += mv; g.vx = mv / DT;
      if (g.t >= g.next) { g.spawn(BAD[Math.floor(g.rnd() * BAD.length)]); g.next = g.t + (1.1 - .68 * g.pace - Math.min(.06, Math.max(0, g.t - 75) * .002)) * (.8 + g.rnd() * .4) * g.lv.gap * (g.t >= RUSH && g.t < GOAL ? HURRY : 1); }
      if (g.t >= g.cup) { g.spawn("coffee"); g.cup = g.t + g.lv.cup + g.rnd() * 4; }
      for (const it of g.items) {
        it.y += it.v * DT; if (it.sway) { it.at += 3.4 * DT; it.x = it.mid + it.sway * Math.sin(it.at); it.rot = .45 * Math.cos(it.at); } else it.rot += it.spin * DT; if (it.done) continue;
        const gap = Math.min(gapTo(it, g.px, BODY[0]), gapTo(it, g.px, BODY[1])); it.best = Math.min(it.best, gap);
        if (it.good) { if (gap < 8) { it.done = it.gone = true; g.coffee++; g.events.push({ k: "coffee", x: it.x, y: it.y }); } }
        else if (gap < 0) {
          if (g.t < g.safe) { it.done = it.gone = true; continue; }
          if (g.life > 0) { g.life--; g.safe = g.t + SAFE; it.done = it.gone = true; g.events.push({ k: "save", x: g.px, y: GROUND - 72 }); continue; }
          g.over = true; g.hit = it; return;
        }
        if (it.y > GROUND - 14) { it.done = true; if (!it.good && it.best < 15) { g.near++; g.events.push({ k: "near", x: g.px, y: GROUND - 72 }); } }
      }
      g.items = g.items.filter(it => !it.gone && it.y < H + 50);
      if (!g.won && g.t >= GOAL) { g.won = true; g.bonus += 200; g.events.push({ k: "six" }); }
      if (g.t >= MAX) { g.over = true; g.bonus += 300; }
    }
    /* 실제로 흐른 시간(초)만큼. 화면이 잠깐 멎어도 한꺼번에 0.1초까지만 */
    run(sec, want) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(want); this.acc -= DT; } }
  }
  root.DODGE = { W, H, DT, GOAL, MAX, SPEED, GROUND, EDGE, BODY, KIND, LEVELS, SAFE, RUSH, TOP, gapTo, Game };
})(typeof window !== "undefined" ? window : globalThis);
