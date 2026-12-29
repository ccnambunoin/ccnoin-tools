/* 붕어빵 나왔습니다!: 화면과 상관없는 규칙. 틀 여섯 개(보통부터 아홉 개)에 반죽 붓기 → 속 넣기 → 뒤집기 → 꺼내기. 알맞게 익었을 때 뒤집고 꺼내야 높은 점수 */
(root => {
  const TIME = 50, DT = 1 / 120, SOFT = .3, NEXT = 1.15, FIRE = [0, 13, 26, 37], CLOCK = [11, 27], MORE = 5; /* CLOCK: 시계 든 손님이 오는 때. 주문을 채우면 MORE 초를 번다 */ /* SOFT: 이보다 덜 익으면 물컹해서 뒤집히지 않는다(빠른 두 번 누르기를 막아 준다). FIRE: 불이 세지는 때. NEXT: 손님이 가고 다음 손님이 오기까지 */
  /* cook: 한 면이 다 익는 시간(불 1단부터 4단). zone: 노릇노릇한 때(1이 딱 알맞음). early: 이만큼 일러도 먹을 만하다. burn: 여기부터 새까맣다. heat: 틀마다 다른 불 세기(보통부터 아홉 칸이 다 다르다. 판마다 자리를 섞는다)
     pay: [노릇노릇, 그럭저럭, 덜 익음], combo: 연속마다 더하기(다섯 번까지), gold: 5연속마다 나오는 황금 붕어빵 덤, tip: 주문을 다 채우면 하나마다 덤(빨리 줄수록 반까지 더), wait: 손님이 기다려 주는 시간
     n: 틀 수, fills: 속 종류, fine: 태우거나 덜 익은 채 꺼내면 줄어드는 시간(초) */
  const LEVELS = {
    easy: { n: 6, fills: ["bean"], fine: 1, cook: [5.2, 4.6, 4.1, 3.7], zone: [.82, 1.34], early: .2, burn: 2.15, heat: [1], wait: [24, 4], pay: [22, 17, 0], combo: 2, gold: 20, tip: 11 },
    normal: { n: 9, fills: ["bean"], fine: 2, cook: [5.4, 4.6, 3.9, 3.4], zone: [.88, 1.28], early: .17, burn: 1.8, heat: [.8, .86, .91, .96, 1.01, 1.06, 1.12, 1.18, 1.25], wait: [18, 3.5], pay: [23, 20, 0], combo: 2, gold: 20, tip: 11 },
    hard: { n: 9, fills: ["bean", "cream", "yam"], fine: 3, cook: [5.3, 4.6, 4, 3.5], zone: [.9, 1.23], early: .15, burn: 1.62, heat: [.76, .84, .91, .97, 1.03, 1.11, 1.2, 1.32, 1.46], wait: [18, 3.5], pay: [28, 23, 0], combo: 2, gold: 20, tip: 15 }
  };
  const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.r = rng(seed >>> 0); this.n = 0; this.t = 0; this.acc = 0; this.score = 0; this.over = false; this.events = [];
      this.streak = 0; this.best = 0; this.baked = 0; this.perfect = 0; this.burnt = 0; this.raw = 0; this.served = 0; this.lost = 0; this.golden = 0; this.sold = 0; this.fire = 0; this.fill = "bean"; this.cut = 0; this.gain = 0; this.clocks = [...CLOCK]; this.cutAt = -9; const N = this.lv.n;
      const h = Array.from({ length: N }, (_, i) => this.lv.heat[i % this.lv.heat.length]); for (let i = N - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [h[i], h[j]] = [h[j], h[i]]; }
      /* st: empty 빈 틀, batter 반죽, a 첫 면 굽는 중, b 뒤집은 뒤, burnt 탔다. d: 지금 면이 익은 정도, q: 첫 면의 점수(0 덜 익음, 1 그럭저럭, 2 노릇노릇) */
      this.molds = h.map(heat => ({ st: "empty", d: 0, q: 0, k: "bean", heat })); this.no = 0; this.group = 16 + this.r() * 10; this.sizes = []; this.kinds = []; this.slots = [0, 1, 2].map(i => ({ o: null, at: i * .8 }));
      this.step0();
    }
    get cook() { return this.lv.cook[this.fire]; }
    get left() { return Math.max(0, TIME + this.gain - this.t - this.cut); }
    /* 실수하면 시간이 준다. 여러 개가 한꺼번에 타도 한 번만, 그 한 번으로 판이 끝나지는 않게 1초는 남긴다 */
    lose() { if (this.t - this.cutAt < 1) return 0; const f = Math.max(0, Math.min(this.lv.fine, this.left - 1)); if (f > 0) { this.cut += f; this.cutAt = this.t; } return f; }
    step0() { this.slots[0].o = this.order(); }
    /* 손님: 두세 개씩, 한 판에 한 번은 단체 손님. 같은 수만 몰리지 않게 주머니에서 하나씩 꺼낸다 */
    bag(list, make) { if (!list.length) { list.push(...make); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } } return list.pop(); }
    order() {
      const big = this.t >= this.group && this.left > 22; if (big) this.group = 1e9; let n = big ? 6 : this.bag(this.sizes, [1, 2, 2, 3, 3, 4]); const clock = !big && this.t >= this.clocks[0]; if (clock) { this.clocks.shift(); n = Math.min(n, 2); }
      /* 어려움: 세 가지가 한쪽으로 몰리지 않게 */ const F = this.lv.fills, k = F[1] ? this.bag(this.kinds, [...F, ...F]) : F[0], max = this.lv.wait[0] + this.lv.wait[1] * n * (big ? .8 : 1); return { id: ++this.no, k, n, got: 0, big, clock, max, left: max };
    }
    state(m) { const { zone: [a, b], early, burn } = this.lv; return m.d >= burn ? "burnt" : m.d > b ? "late" : m.d >= a ? "gold" : m.d >= a - early ? "near" : m.d >= SOFT ? "raw" : "soft"; }
    grade(m) { const s = this.state(m); return s === "gold" ? 2 : s === "near" || s === "late" ? 1 : 0; }
    step() {
      if (this.over) return; this.t = ++this.n / 120; const f = FIRE.filter(x => this.t >= x).length - 1; if (f > this.fire) { this.fire = f; this.events.push({ k: "fire", n: f }); }
      const v = DT / this.cook; this.molds.forEach((m, i) => { if (m.st !== "a" && m.st !== "b") return; m.d += v * m.heat; if (m.d >= this.lv.burn) { m.st = "burnt"; this.burnt++; this.streak = 0; this.events.push({ k: "burn", i, fine: this.lose() }); } });
      this.slots.forEach((s, j) => { if (s.o) { s.o.left -= DT; if (s.o.left <= 0) { this.lost++; this.events.push({ k: "leave", j, o: s.o }); s.o = null; s.at = this.t + NEXT; } } else if (this.t >= s.at) { s.o = this.order(); this.events.push({ k: "come", j, o: s.o }); } });
      if (this.left <= 0) { this.over = true; /* 문 닫을 때 다 익어 가던 것은 떨이로 판다 */ const last = []; this.molds.forEach((m, i) => { if (m.st === "b" && this.grade(m) && m.q) { last.push(i); this.score += 10; this.baked++; } }); this.events.push({ k: "go", last }); }
    }
    run(sec) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(); this.acc -= DT; } }
    pick(k) { const F = this.lv.fills; if (!F[1]) return false; this.fill = F.includes(k) ? k : F[(F.indexOf(this.fill) + 1) % F.length]; return true; }
    tap(i) {
      const m = this.molds[i]; if (this.over || !m) return null;
      if (m.st === "empty") { m.st = "batter"; m.d = 0; return { k: "pour" }; }
      if (m.st === "batter") { m.st = "a"; m.d = 0; m.k = this.fill; return { k: "fill", fill: m.k }; }
      if (m.st === "burnt") { m.st = "empty"; m.d = 0; return { k: "clear" }; }
      if (m.d < SOFT) return { k: "soft" };
      if (m.st === "a") { m.q = this.grade(m); const s = this.state(m); m.st = "b"; m.d = 0; return { k: "flip", q: m.q, s }; }
      const q = this.grade(m), s = this.state(m), A = m.q, lv = this.lv, kind = m.k; m.st = "empty"; m.d = 0;
      if (!q || !A) { this.raw++; this.streak = 0; this.score += lv.pay[2]; return { k: "take", g: 0, got: lv.pay[2], fill: kind, s, fine: this.lose() }; }
      this.baked++; let got = lv.pay[1], g = 1, gold = false;
      if (q + A === 4) { g = 2; this.perfect++; this.streak++; this.best = Math.max(this.best, this.streak); got = lv.pay[0] + lv.combo * Math.min(this.streak - 1, 5); if (this.streak % 5 === 0) { gold = true; this.golden++; got += lv.gold; } } else this.streak = 0;
      this.score += got; const r = { k: "take", g, got, gold, streak: this.streak, fill: kind, s, j: -1 };
      /* 가장 급한 손님부터 */
      let to = null; this.slots.forEach((x, j) => { if (x.o && x.o.k === kind && (!to || x.o.left < to.o.left)) { to = x; r.j = j; } });
      if (to) { const o = to.o; r.o = o; r.at = o.got++; if (o.got >= o.n) { r.tip = Math.round(o.n * lv.tip * (1 + o.left / o.max * .5)); this.score += r.tip; this.served++; if (o.clock) { this.gain += MORE; r.plus = MORE; } to.o = null; to.at = this.t + NEXT; } }
      return r;
    }
  }
  root.BUNG = { TIME, CLOCK, MORE, SOFT, FIRE, LEVELS, Game };
})(typeof window !== "undefined" ? window : globalThis);
