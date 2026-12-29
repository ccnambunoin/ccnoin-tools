/* 택배 뜯어라!: 화면과 상관없는 규칙. 상자에 적힌 방향키를 순서대로 눌러 뜯는다. 시간이 갈수록 상자가 빨리 지나간다 */
(root => {
  const TIME = 45, DT = 1 / 120, STAGE = [0, 11, 21, 32], STUN = .4, HALF = .35, FEVER = 5, FIRST = 4, POPS = 15, MORE = 5; /* MORE: 급한 배송이 벌어 주는 시간 */ /* STAGE: 빨라지는 때. STUN: 틀리면 손이 꼬여 못 누르는 시간. HALF: 같이 누르기에서 두 번째 손가락을 기다려 주는 시간. FEVER: 아무 글쇠나 눌러도 뜯기는 폭풍 뜯기의 길이 */
  /* 글쇠: L 왼쪽(디아) D 아래(코니) R 오른쪽(루) U 위(셋이 같이) S 쾅(스페이스바). 두 글자는 같이 누르기 */
  const OPP = { L: "R", R: "L", U: "D", D: "U" }, PAIR = ["LR", "UD", "LU", "DR"]; /* 휴대폰을 눕혀도 양손 엄지로 누를 수 있는 짝만 */
  /* n: 빨라질 때마다 상자의 글쇠 수(부터, 까지), slam: 마지막은 쾅, pair: 같이 누르기가 들어갈 확률, fine: 실수하면 줄어드는 시간(초)
     base + per * 글쇠 수: 상자가 기다려 주는 시간, speed: 빨라질 때마다 곱하는 수. big: 냉장고 상자의 글쇠 수, nest: 상자 속 상자의 글쇠 수
     heat: 틀리지 않고 뜯은 상자가 이만큼 모이면 폭풍 뜯기(한 판의 첫 폭풍은 FIRST 상자면 된다). plan: 별난 상자가 나오는 때. gold 황금, bubble 뽁뽁이, flip 거꾸로, rush 급한 배송, nest 상자 속 상자, big 냉장고 상자 */
  const LEVELS = {
    easy: { heat: 7, n: [[3, 3], [3, 3], [3, 4], [3, 4]], slam: false, pair: 0, fine: 1, base: 2.7, per: .95, speed: [1, .9, .8, .72], big: 8, nest: [3, 2, 1], plan: [[5, "gold"], [11, "bubble"], [18, "rush"], [24, "nest"], [31, "big"], [37, "rush"], [43, "gold"]] },
    normal: { heat: 5, n: [[3, 4], [4, 4], [4, 5], [5, 5]], slam: true, pair: 0, fine: 2, base: 2.3, per: .62, speed: [1, .88, .78, .7], big: 10, nest: [4, 3, 2], plan: [[4, "gold"], [10, "bubble"], [15, "flip"], [20, "rush"], [25, "nest"], [31, "big"], [37, "rush"], [43, "gold"]] },
    hard: { heat: 5, n: [[4, 5], [5, 5], [5, 6], [6, 6]], slam: true, pair: .6, fine: 3, base: 2, per: .56, speed: [1, .88, .78, .7], big: 12, nest: [5, 4, 3], plan: [[4, "flip"], [9, "gold"], [14, "bubble"], [19, "rush"], [24, "nest"], [30, "big"], [35, "rush"], [39, "flip"], [44, "gold"]] }
  };
  const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.seed = seed >>> 0; this.r = rng(this.seed); this.plains = 0; this.stars = 0; this.hotN = 0; this.n = 0; this.t = 0; this.acc = 0; this.score = 0; this.over = false; this.events = [];
      this.stage = 0; this.streak = 0; this.best = 0; this.opened = 0; this.lost = 0; this.wrong = 0; this.fevers = 0; this.popped = 0; this.heat = 0; this.hot = false; this.hotTo = 0; this.hotAt = -1; this.stun = 0; this.ease = 0; this.cut = 0; this.cutAt = -9; this.gain = 0; this.no = 0;
      this.down = {}; this.held = {}; this.plan = this.lv.plan.map(([t, k]) => [t + this.r() * 2.4 - 1.2, k]); this.queue = [this.make(), this.make(), this.make()]; this.enter(1.5);
    }
    /* 등불 수: 다 켜지면 폭풍 뜯기 */
    get full() { return this.fevers ? this.lv.heat : Math.min(FIRST, this.lv.heat); }
    get left() { return Math.max(0, TIME + this.gain - this.t - this.cut); }
    /* 실수하면 시간이 준다. 한 번에 몰아서 깎지 않고, 그 한 번으로 판이 끝나지는 않게 1초는 남긴다 */
    lose() { if (this.t - this.cutAt < 1) return 0; const f = Math.max(0, Math.min(this.lv.fine, this.left - 1)); if (f > 0) { this.cut += f; this.cutAt = this.t; } return f; }
    row(n, pair = 0) {
      const out = []; for (let i = 0; i < n; i++) { let d; do d = "LDUR"[Math.floor(this.r() * 4)]; while (i > 1 && out[i - 1] === d && out[i - 2] === d || i === 1 && n < 4 && out[0] === d && this.r() < .6); out.push(d); }
      if (pair && this.r() < pair) { const i = 1 + Math.floor(this.r() * (n - 1)); out[i] = PAIR[Math.floor(this.r() * PAIR.length)]; } return out;
    }
    make() {
      const lv = this.lv, [a, b] = lv.n[this.stage], type = this.plan.length && this.t >= this.plan[0][0] - 3 ? this.plan.shift()[1] : "plain"; /* 배틀에서 손 빠르기가 달라도 같은 차례의 상자는 같은 글쇠가 나오게, 상자마다 씨앗을 따로 만든다 */
      this.r = rng(this.seed + Math.imul(type === "plain" ? ++this.plains : 1000 + ++this.stars, 0x9e3779b1) | 0); const n = a + Math.floor(this.r() * (b - a + 1)), box = { id: ++this.no, type, i: 0, layer: 0, bad: false, tone: Math.floor(this.r() * 3), mark: Math.floor(this.r() * 4), pops: 0 };
      if (type === "bubble") box.rows = [[]]; else if (type === "nest") box.rows = lv.nest.map(k => this.row(k)); else if (type === "big") box.rows = [this.row(lv.big)]; else box.rows = [this.row(type === "flip" ? Math.min(n, a) : n, type === "flip" ? 0 : lv.pair)];
      if (lv.slam && type !== "bubble") box.rows[box.rows.length - 1].push("S"); box.keys = box.rows[0]; box.units = box.rows.flat().reduce((s, k) => s + (k.length > 1 ? 1.7 : 1), 0); return box;
    }
    get box() { return this.queue[0]; }
    enter(more = 0) { const b = this.box, lv = this.lv; b.max = b.type === "bubble" ? 5 : (lv.base + lv.per * b.units) * lv.speed[this.stage] * ({ gold: .9, rush: .8, flip: 1.35, nest: 1.15 }[b.type] || 1) + more; b.left = b.max; b.at = this.t; b.since = this.t; }
    next() { this.queue.shift(); this.queue.push(this.make()); this.enter(); }
    step() {
      if (this.over) return; this.t = ++this.n / 120; const s = STAGE.filter(x => this.t >= x).length - 1; if (s > this.stage) { this.stage = s; this.events.push({ k: "stage", n: s }); }
      if (this.hot && this.t >= this.hotTo) { this.hot = false; this.ease = this.t + .7; this.box.left = this.box.max; this.events.push({ k: "cool", n: this.hotN }); }
      const b = this.box; if (!this.hot || b.type === "bubble") b.left -= DT;
      if (b.left <= 0) { if (b.type === "bubble" && b.pops) { const r = this.open(b); this.events.push({ k: "burst", ...r }); this.ease = this.t + .6; } else { this.lost++; this.streak = 0; this.heat >>= 1; const fine = this.lose(); this.next(); this.ease = this.t + .4; this.events.push({ k: "pass", box: b, fine }); } }
      if (this.left <= 0) { this.over = true; this.events.push({ k: "go" }); }
    }
    run(sec) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(); this.acc -= DT; } }
    release(k) { this.held[k] = false; }
    press(k) {
      if (this.over) return null; const b = this.box, was = this.down[k]; this.down[k] = this.t; this.held[k] = true;
      if (b.type === "bubble") { if (was !== undefined && this.t - this.hotAt < .05) return { k: "fast" }; this.hotAt = this.t; b.pops++; this.popped++; this.score += 3; const r = { k: "pop", key: k, n: b.pops, box: b, got: 3 }; if (b.pops >= POPS) { r.open = this.open(b); this.ease = this.t + .6; } return r; }
      if (this.hot) { if (this.t - this.hotAt < .055) return { k: "fast" }; this.hotAt = this.t; return this.hit(b, k); }
      if (this.t < this.stun) return { k: "stun", key: k };
      const need = b.keys[b.i];
      if (need.length > 1) { if (!need.includes(k)) return this.miss(b, k); const o = need[0] === k ? need[1] : need[0], d = this.down[o]; if (d !== undefined && d > b.since && (this.held[o] || this.t - d <= HALF)) return this.hit(b, k); b.half = k; b.halfAt = this.t; return { k: "half", key: k, box: b }; }
      return k === this.want(b) ? this.hit(b, k) : this.miss(b, k);
    }
    /* 지금 눌러야 하는 글쇠. 거꾸로 상자는 반대쪽 */
    want(b = this.box) { const k = b.keys[b.i]; return b.type === "flip" && OPP[k] || k; }
    miss(b, k) { if (this.t < this.ease) return { k: "soft", key: k }; this.wrong++; this.streak = 0; this.heat >>= 1; b.bad = true; this.stun = this.t + STUN; return { k: "miss", key: k, box: b, fine: this.lose() }; }
    hit(b, k) {
      const hot = this.hot, got = hot ? 2 : 3, r = { k: "hit", key: k, box: b, step: b.i, need: b.keys[b.i], hot, got }; this.score += got; b.i++; b.since = this.t; b.half = null;
      if (b.i < b.keys.length) return r; if (b.layer < b.rows.length - 1) { b.layer++; b.keys = b.rows[b.layer]; b.i = 0; r.layer = b.layer; this.score += 5; return r; } r.open = this.open(b); return r;
    }
    open(b) {
      const hot = this.hot, fast = Math.max(0, b.left / b.max); this.opened++; this.streak++; this.best = Math.max(this.best, this.streak); if (hot) this.hotN++; else if (!b.bad) this.heat = Math.min(this.full, this.heat + 1);
      let got = b.type === "bubble" ? b.pops >= POPS ? 25 : 8 : hot ? 9 : Math.round(8 + 14 * fast) + 2 * Math.min(this.streak - 1, 10); if (b.type === "gold") got *= 2; if (b.type === "big") got += 45; if (b.type === "nest") got += 15; const o = { box: b, type: b.type, got, streak: this.streak, hot, plus: 0 };
      if (b.type === "rush") { this.gain += MORE; o.plus = MORE; } this.score += got; this.next();
      if (!hot && !b.bad && this.heat === this.full - 1) o.near = true;
      if (this.heat >= this.full && this.left > 3) { this.heat = 0; this.hotN = 0; this.hot = true; this.hotTo = this.t + FEVER; this.fevers++; o.fever = true; } return o;
    }
  }
  root.BOX = { MORE, TIME, STAGE, FEVER, POPS, HALF, OPP, LEVELS, Game };
})(typeof window !== "undefined" ? window : globalThis);
