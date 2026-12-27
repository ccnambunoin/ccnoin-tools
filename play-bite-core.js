/* 몰래 한 입: 화면과 상관없는 규칙. 누르고 있으면 먹고, 동료가 고개를 들기 전에 손을 뗀다. 브라우저와 node 시험에서 같이 씁니다. */
(root => {
  const TIME = 60, DT = 1 / 120, GRACE = .12, BUST = .6, KID = ["koni", "ru"]; /* GRACE: 돌아본 순간(또는 잘못 누른 순간)에서 이만큼은 봐준다. BUST: 들킨 뒤 이만큼 지나면 다시 먹을 수 있다(그동안 눌러 두면 바로 이어진다) */
  /* loud: 씹는 소리(1 조용, 2 보통, 3 큼). n: 몇 입, t: 한 입에 걸리는 시간(초), p: 한 입 점수 */
  const SNACK = {
    tteok: { name: "찹쌀떡", loud: 1, n: 7, t: .4, p: 4 }, choco: { name: "초콜릿", loud: 1, n: 8, t: .34, p: 3.4 },
    donut: { name: "도넛", loud: 2, n: 9, t: .3, p: 3.6 }, gyul: { name: "귤", loud: 2, n: 8, t: .27, p: 3.2 },
    cookie: { name: "쿠키", loud: 3, n: 9, t: .25, p: 4.6 }, puff: { name: "뻥튀기", loud: 3, n: 12, t: .22, p: 4.1 },
    cake: { name: "케이크", loud: 1, n: 10, t: .28, p: 6, gold: true } /* 가끔 잠깐 나온다 */
  };
  const NOISE = { 1: .72, 2: 1.12, 3: 1.75 }, RAMP = 4; /* NOISE: 동료가 고개를 들기까지 남은 시간이 이 배로 줄어든다. RAMP: 네 입마다 배수가 0.5씩 오른다(4배까지) */
  /* 두 값은 처음 → 끝(50초). idle: 고개를 들기까지(초, 최소·최대), warn: 움찔하고 고개를 들 때까지, look: 보고 있는 시간, fake: 움찔만 하고 마는 비율, again: 금방 또 보는 비율, two: 루가 자리에 오는 때(초), near: 아슬아슬로 치는 시간, gain: 점수 배수, same: 속임수가 진짜와 똑같이 생겼는지 */
  const LEVELS = {
    easy: { fine: 1, idle: [[2.8, 4.8], [2.2, 3.8]], warn: [1.15, .92], look: [.8, 1.2], fake: 0, again: 0, two: 99, near: .3, gain: .92, same: false },
    normal: { fine: 2, idle: [[2.3, 4.4], [1.6, 3.2]], warn: [.82, .64], look: [.8, 1.5], fake: .2, again: .12, two: 22, near: .2, gain: 1, same: false },
    hard: { fine: 3, idle: [[1.9, 4], [1.2, 2.8]], warn: [.57, .44], look: [.7, 1.7], fake: .28, again: .25, two: 0, near: .17, gain: 1.15, same: true }
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const mix = (a, b, q) => a + (b - a) * q;
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.n = 0; this.t = 0; this.acc = 0; this.events = []; this.over = false;
      this.score = 0; this.cut = 0; this.life = 3; this.bank = 0; this.bites = 0; this.chain = 0; this.best = 0; this.near = 0; this.row = 0; this.caught = 0; this.done = 0; this.top = 0; /* bank: 아직 못 삼킨 점수. bites: 이어서 몇 입째. chain: 연속으로 안 들킨 횟수. row: 연속 아슬아슬. top: 한 번에 가장 많이 삼킨 점수 */
      this.hold = false; this.sel = 0; this.chew = 0; this.eatT = 0; this.last = -9; this.pause = 0; /* chew: 이번 입까지 남은 시간. last: 마지막으로 먹고 있던 때 */
      this.tray = []; for (let i = 0; i < 3; i++) this.tray.push(this.deal(i)); if (!this.tray.some(s => SNACK[s.k].loud < 3)) this.tray[0] = this.deal(0);
      this.st = "work"; this.who = "koni"; this.from = 0; this.until = 0; this.fake = false; this.meter = 0; this.need = 2.2 + this.rnd() * 1.2; this.seen = false; this.hints = 0; /* 처음에는 마음 놓고 먹게 */
      this.call = null; this.calls = [15 + this.rnd() * 9, 36 + this.rnd() * 9]; this.cakes = [11 + this.rnd() * 12, 38 + this.rnd() * 9]; this.ru = this.lv.two <= 0;
    }
    get rest0() { return Math.max(0, TIME - this.t - this.cut); } /* 남은 시간 */
    lose() { const f = Math.max(0, Math.min(this.lv.fine, this.rest0 - 1)); this.cut += f; return f; } /* 들키면 시간이 준다. 그 한 번으로 판이 끝나지는 않게 1초는 남긴다 */
    get pace() { return Math.min(1, this.t / 50); }
    get clear() { return this.over && this.life > 0; }
    get eating() { return this.hold && !this.over && this.st !== "bust"; }
    get times() { return 1 + .5 * Math.min(6, Math.floor(this.bites / RAMP)); }
    get now() { return this.tray[this.sel]; }
    get left() { return this.until - this.t; }
    /* 새 간식: 서랍에 없는 것으로 */
    deal(i, k) { const has = this.tray.map((s, j) => j === i ? "" : s.k), was = this.tray[i] && this.tray[i].k, L = Object.keys(SNACK).filter(s => !SNACK[s].gold && !has.includes(s) && s !== was); return { k: k || L[Math.floor(this.rnd() * L.length)], ate: 0, at: this.t, until: 0 }; }
    set(st, sec) { this.st = st; this.from = this.t; this.until = this.t + sec; }
    rest(quick) { const [a, b] = this.lv.idle, q = this.pace; this.st = "work"; this.from = this.t; this.meter = 0; this.need = quick ? .45 + this.rnd() * .35 : mix(mix(a[0], b[0], q), mix(a[1], b[1], q), this.rnd()); }
    /* 누르기·떼기. i 를 주면 그 자리 간식으로 */
    press(i) { if (this.over) return false; const was = this.hold; if (i !== undefined && i !== this.sel) { this.sel = i; this.chew = SNACK[this.now.k].t * .7; } if (!was) { this.hold = true; this.bites = 0; this.eatT = this.t; this.chew = SNACK[this.now.k].t * .7; } return !was; }
    pick(i) { if (this.over || i === this.sel) return; this.sel = i; this.chew = SNACK[this.now.k].t * .7; }
    release() { if (!this.hold) return null; const eat = this.eating; this.hold = false; if (!eat) return null; const got = this.swallow(); return { got, bites: this.bites, held: this.t - this.eatT }; }
    swallow() { const got = this.bank; this.score += got; this.top = Math.max(this.top, got); this.bank = 0; return got; }
    say(k, o) { this.events.push({ k, ...o }); }
    step() {
      if (this.over) return; const g = this, v = g.lv; g.t = ++g.n * DT;
      /* 먹기 */
      if (g.eating) {
        g.last = g.t; g.chew -= DT; if (g.chew <= 0) {
          const s = g.now, S = SNACK[s.k], up = g.times; s.ate++; g.bites++; const got = Math.round(S.p * up * v.gain); g.bank += got; g.chew += S.t * (1 - .09 * (g.times - 1)); g.say("bite", { got, i: g.sel, kind: s.k, bites: g.bites, up: g.times > up ? g.times : 0 });
          if (s.ate >= S.n) { const more = Math.round(S.p * 2.5 * v.gain); g.bank += more; g.done++; g.say("done", { got: more, i: g.sel, kind: s.k }); g.tray[g.sel] = g.deal(g.sel); g.chew = SNACK[g.now.k].t * .7 + .22; }
        }
      }
      /* 케이크: 안 먹고 있는 자리에 잠깐 */
      if (g.cakes.length && g.t >= g.cakes[0]) { const L = [0, 1, 2].filter(i => i !== g.sel), i = L[Math.floor(g.rnd() * 2)]; g.cakes.shift(); g.tray[i] = g.deal(i, "cake"); g.tray[i].until = g.t + 8; g.say("cake", { i }); }
      g.tray.forEach((s, i) => { if (s.until && g.t > s.until && !(g.eating && g.sel === i)) { g.tray[i] = g.deal(i); g.say("gone", { i }); } });
      if (!g.ru && g.t >= v.two && g.st === "work") { g.ru = true; g.say("ru"); }
      /* 전화: 받는 동안 그 동료는 안 돌아본다. 어려움은 다른 동료가 본다 */
      if (g.call && g.t >= g.call.until) { g.say("hang", { who: g.call.who }); const all = !g.call.other; g.call = null; if (all) { g.rest(); g.need = Math.min(g.need, 1.1 + g.rnd() * .5); } }
      if (!g.call && g.calls.length && g.t >= g.calls[0] && g.st === "work" && g.meter < g.need - .3) { g.calls.shift(); const who = g.ru && g.rnd() < .5 ? "ru" : "koni"; g.call = { who, from: g.t, until: g.t + 4, other: v.two === 0 }; g.say("call", { who }); }
      /* 동료 */
      if (g.st === "work") { if (!g.call || g.call.other) g.meter += DT * (g.eating ? NOISE[SNACK[g.now.k].loud] : 1); if (g.meter >= g.need && g.rest0 > .3) { const L = KID.filter(k => (k !== "ru" || g.ru) && !(g.call && g.call.who === k)); g.who = L.length > 1 ? g.rnd() < .62 ? L.find(k => k !== g.who) : g.who : L[0]; g.fake = g.t > 8 && g.rnd() < v.fake; g.set("hint", mix(v.warn[0], v.warn[1], g.pace) * (.94 + g.rnd() * .12) * (g.hints++ < 2 && v.two > 0 ? 1.3 : 1)); /* 쉬움과 보통의 처음 두 번은 신호를 길게 */ g.heldAll = g.eating; g.say("hint", { who: g.who, fake: g.fake }); } }
      else if (g.st === "hint") { if (!g.eating) g.heldAll = false; if (g.t >= g.until) { if (g.fake) { let got = 0; if (g.heldAll) { got = Math.round(20 * v.gain); g.score += got; } g.say("fake", { who: g.who, got }); g.rest(); } else { const at = g.until; g.set("look", v.look[0] + g.rnd() * (v.look[1] - v.look[0])); g.hintAt = at; g.seen = false; g.say("look", { who: g.who }); } } }
      else if (g.st === "look") {
        const on = g.t - g.from; if (g.eating && on > GRACE && (g.eatT < g.from || g.t - g.eatT > GRACE)) { g.caughtBy(); return; }
        if (!g.seen && on > GRACE) { g.seen = true; const d = g.from - g.last; if (d < v.warn[0] * 1.06) { const near = d < v.near; g.chain++; g.best = Math.max(g.best, g.chain); if (near) { g.near++; g.row++; } else g.row = 0; const got = Math.round((3 * Math.min(g.chain, 8) + (near ? 12 + 9 * Math.min(g.row, 9) : 0)) * v.gain); g.score += got; g.say("dodge", { who: g.who, near, got, chain: g.chain, row: g.row }); } }
        if (g.t >= g.until) { g.say("down", { who: g.who }); g.rest(g.rnd() < v.again); }
      } else if (g.st === "bust" && g.t >= g.until) { g.say("back", { who: g.who }); g.rest(); g.need += .5; if (g.hold) { g.bites = 0; g.eatT = g.t; g.chew = SNACK[g.now.k].t * .7; } }
      if (g.rest0 <= 0) { if (g.eating) g.swallow(); g.over = true; g.extra = g.top ? g.life * 40 : 0; /* 한 입도 안 먹었으면 덤도 없다 */ g.score += g.extra; g.say("end"); }
    }
    caughtBy() { const g = this, s = g.now, lost = g.bank; g.bank = 0; g.bites = 0; g.hold = false; g.chain = g.row = 0; g.caught++; g.life--; g.set("bust", BUST); g.tray[g.sel] = g.deal(g.sel); g.say("bust", { who: g.who, lost, i: g.sel, kind: s.k, ate: s.ate, fine: g.life > 0 ? g.lose() : 0 }); if (g.life <= 0) { g.over = true; g.say("end"); } }
    run(sec) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(); this.acc -= DT; } }
  }
  root.BITE = { TIME, DT, GRACE, SNACK, NOISE, LEVELS, KID, Game };
})(typeof window !== "undefined" ? window : globalThis);
