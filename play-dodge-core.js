/* 퇴근길을 사수하라!(일감 피하며 오래 버티기): 화면과 상관없는 규칙. 1초를 120번으로 나눠 계산해서 기기 속도가 달라도 똑같이 움직입니다.
   난이도는 없습니다. 처음에는 천천히, 버틸수록 빨라집니다. 기록은 버틴 시간 하나뿐입니다. */
(root => {
  const H = 520, DT = 1 / 120, MAX = 900, SPEED = 560, GROUND = H - 22, TOP = 46, EDGE = 18, SAFE = 1.3, WALK = 46; /* TOP: 물건이 나오는 선반의 아래쪽. WALK: 배경이 1초에 지나가는 거리 */
  const KIND = { paper: { r: 15 }, stack: { r: 16 }, phone: { r: 13 }, clock: { r: 14 }, wait: { w: 80, h: 25 }, coffee: { r: 17 } };
  /* 방향키: 짧게 누르면 조금, 길게 누르면 점점 빨라진다(처음 빠르기, 1초에 붙는 빠르기, 끝) */
  const KEY = [105, 900, 440];
  /* 지나는 곳: 언제부터, 이름, 자주 나오는 것 */
  const STAGE = [
    { t: 0, id: "office", name: "2층 사무실", bad: ["paper", "paper", "stack", "phone", "wait"] },
    { t: 18, id: "cafe", name: "2층 카페 방송길86", bad: ["paper", "phone", "wait", "wait", "stack"] },
    { t: 32, id: "stairs", name: "1층으로 내려가는 계단", bad: ["stack", "paper", "paper", "clock"] },
    { t: 44, id: "lobby", name: "1층 로비", bad: ["phone", "wait", "paper", "clock", "stack"] },
    { t: 60, id: "front", name: "복지관 앞", bad: ["paper", "stack", "clock", "wait", "paper"] },
    { t: 76, id: "street", name: "상가거리", bad: ["paper", "phone", "clock", "wait", "stack"] },
    { t: 120, id: "night", name: "밤이 된 거리", bad: ["paper", "phone", "clock", "wait", "stack"] },
    { t: 180, id: "far", name: "우리 동네", bad: ["paper", "phone", "clock", "wait", "stack"] }
  ];
  /* 야근 경보: 27초부터 30초마다 6초 동안 우르르 쏟아진다 */
  const alarm = t => t >= 27 && (t - 27) % 30 < 6;
  /* 버틴 시간에 따라: 떨어지는 빠르기, 나오는 사이(폭 360에 하나), 서 있는 쪽으로 오는 정도, 흔들리는 폭 */
  const fall = t => t < 60 ? 140 + 2.7 * t : Math.min(640, 302 + 1.9 * (t - 60)), gapOf = t => .3 + 1.3 * Math.exp(-t / 65), aim = t => Math.min(.34, .03 + t * .0026), swing = t => t < 40 ? 0 : Math.min(64, (t - 40) * .9);
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* 부딪히는 몸: 그림보다 조금 작은 동그라미 둘(머리, 몸통) */
  const BODY = [{ dy: -43, r: 11.5 }, { dy: -18, r: 8.5 }];
  const gapTo = (it, px, b) => {
    const cy = GROUND + b.dy; if (it.r) return Math.hypot(it.x - px, it.y - cy) - it.r - b.r;
    return Math.hypot(Math.max(0, Math.abs(it.x - px) - it.w / 2), Math.max(0, Math.abs(it.y - cy) - it.h / 2)) - b.r;
  };
  class Game {
    /* W: 달릴 수 있는 폭. 넓은 화면은 넓게, 대신 그만큼 더 많이 떨어진다(빽빽한 정도는 같다) */
    constructor(seed, W = 400) { this.W = W; this.cup = 1; /* 방송길86 커피: 한 잔이 한 번 막아 준다. 두 잔까지 */ this.safe = 0; this.rnd = rng(seed); this.n = 0; this.t = 0; this.px = W / 2; this.vx = 0; this.speed = 0; this.items = []; this.over = false; this.near = 0; this.coffee = 0; this.next = .9; this.brew = 8; this.acc = 0; this.id = 0; this.hit = null; this.events = []; this.at = 0; this.wail = false; }
    get tenths() { return Math.floor(this.n / 12); } /* 버틴 시간(0.1초 단위, 버림) */
    get score() { return this.tenths; }
    get stage() { return STAGE[this.at]; }
    get done() { return this.over && !this.hit; }
    spawn(kind) {
      const k = KIND[kind], W = this.W, half = k.r || k.w / 2, r = this.rnd, good = kind === "coffee", t = this.t; let x = half + 4 + r() * (W - 2 * half - 8); if (!good && r() < aim(t) * 400 / W) x = Math.max(half + 4, Math.min(W - half - 4, this.px + (r() - .5) * 50)); /* 가만히 있으면 맞는다 */
      const it = { id: ++this.id, kind, good, x, y: TOP - 26, v: good ? Math.min(250, 150 + t * .8) : fall(t) * (.86 + r() * .28), r: k.r || 0, w: k.w || 0, h: k.h || 0, best: 99, done: false, rot: (r() - .5) * .5, spin: (r() - .5) * 1.4, say: Math.floor(r() * 1000) }, s = swing(t);
      if (s && !good && (kind === "paper" || t > 90 && kind === "stack") && r() < .75) { it.sway = s * (.7 + r() * .3); it.mid = Math.max(half + 4 + it.sway, Math.min(W - half - 4 - it.sway, x)); it.at = r() * Math.PI * 2; it.x = it.mid + it.sway * Math.sin(it.at); }
      this.items.push(it);
    }
    /* want: 가고 싶은 자리(마우스, 손가락). dir: 방향키(-1, 0, 1). 방향키를 누르고 있으면 그쪽이 먼저다 */
    step(want, dir = 0) {
      if (this.over) return; const g = this; g.t = ++g.n / 120;
      let mv = 0; if (dir) { g.speed = g.dir === dir ? Math.min(KEY[2], g.speed + KEY[1] * DT) : KEY[0]; mv = dir * g.speed * DT; } else if (Number.isFinite(want)) { const m = SPEED * DT; mv = Math.max(-m, Math.min(m, want - g.px)); } g.dir = dir;
      const to = Math.max(EDGE, Math.min(g.W - EDGE, g.px + mv)); g.vx = (to - g.px) / DT; g.px = to;
      if (g.at + 1 < STAGE.length && g.t >= STAGE[g.at + 1].t) { g.at++; g.events.push({ k: "stage", at: g.at }); }
      const w = alarm(g.t); if (w !== g.wail) { g.wail = w; g.events.push({ k: w ? "alarm" : "calm" }); }
      if (g.t >= g.next) { const L = g.stage.bad; g.spawn(L[Math.floor(g.rnd() * L.length)]); g.next = g.t + gapOf(g.t) * (360 / g.W) * (.8 + g.rnd() * .4) * (w ? .62 : 1); }
      if (g.t >= g.brew) { g.spawn("coffee"); g.brew = g.t + 13 + g.rnd() * 6; }
      for (const it of g.items) {
        it.y += it.v * DT; if (it.sway) { it.at += 3.2 * DT; it.x = it.mid + it.sway * Math.sin(it.at); it.rot = .45 * Math.cos(it.at); } else it.rot += it.spin * DT; if (it.done) continue;
        const gap = Math.min(gapTo(it, g.px, BODY[0]), gapTo(it, g.px, BODY[1])); it.best = Math.min(it.best, gap);
        if (it.good) { if (gap < 9) { it.done = it.gone = true; g.coffee++; const full = g.cup >= 2; g.cup = Math.min(2, g.cup + 1); g.events.push({ k: "coffee", x: it.x, y: it.y, full }); } }
        else if (gap < 0) {
          if (g.t < g.safe) { it.done = it.gone = true; continue; }
          if (g.cup > 0) { g.cup--; g.safe = g.t + SAFE; it.done = it.gone = true; g.events.push({ k: "save", x: g.px, y: GROUND - 72, left: g.cup }); continue; }
          g.over = true; g.hit = it; return;
        }
        if (it.y > GROUND - 14) { it.done = true; if (!it.good && it.best < 15) { g.near++; g.events.push({ k: "near", x: g.px, y: GROUND - 72 }); } }
      }
      g.items = g.items.filter(it => !it.gone && it.y < H + 50);
      if (g.t >= MAX) g.over = true;
    }
    /* 실제로 흐른 시간(초)만큼. 화면이 잠깐 멎어도 한꺼번에 0.1초까지만 */
    run(sec, want, dir) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(want, dir); this.acc -= DT; } }
  }
  /* 화면에 맞는 폭: 휴대폰은 400, 넓은 화면은 640까지 */
  const wide = (w, h) => Math.round(Math.max(400, Math.min(640, w / h * H * (w > h * 1.2 ? .8 : 1))));
  root.DODGE = { H, DT, MAX, SPEED, GROUND, EDGE, BODY, KIND, KEY, STAGE, SAFE, TOP, WALK, alarm, fall, gapOf, wide, gapTo, Game };
})(typeof window !== "undefined" ? window : globalThis);
