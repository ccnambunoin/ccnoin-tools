/* 도시락 탑 쌓기: 화면과 상관없는 규칙. 좌우로 오가는 도시락을 눌러 떨어뜨리고, 밖으로 나온 만큼 잘려 나간다 */
(root => {
  const W = 360, TIME = 60, HIGH = 28, SPAN = 215, DT = 1 / 120, MIN = 9; /* HIGH: 도시락 하나의 높이. SPAN: 가운데에서 좌우로 움직이는 폭(멀리서 다가와서 볼 시간이 넉넉하다). MIN: 이보다 좁게 걸치면 떨어진다 */
  /* w: 처음 너비. v: 빠르기(처음, 한 층마다 더하기, 끝). tol: 이만큼 어긋나도 딱 맞음. life: 떨어뜨려도 봐주는 횟수. sway: 탑이 흔들리는 폭(끝) */
  const LEVELS = { easy: { w: 170, v: [125, 1.6, 200], tol: 12, life: 2, sway: 0 }, normal: { w: 155, v: [150, 2.6, 270], tol: 8, life: 1, sway: 0 }, hard: { w: 150, v: [180, 3.4, 340], tol: 6, life: 0, sway: 8 } };
  class Game {
    constructor(seed, level = "normal") { this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.n = 0; this.t = 0; this.acc = 0; this.score = 0; this.floor = 0; this.streak = 0; this.best = 0; this.exact = 0; this.life = this.lv.life; this.over = false; this.fell = false; this.boxes = [{ x: W / 2, w: this.lv.w, k: 0 }]; this.events = []; this.side = seed % 2 ? 1 : -1; this.deal(); }
    get top() { return this.boxes[this.boxes.length - 1]; }
    get speed() { const [a, b, c] = this.lv.v; return Math.min(c, a + b * this.floor); }
    /* 탑이 흔들리는 만큼(어려움): 여섯 층부터 조금씩 */
    get sway() { return this.lv.sway ? this.lv.sway * Math.min(1, Math.max(0, this.floor - 5) / 14) * Math.sin(this.t * 2.1) : 0; }
    get clear() { return this.over && !this.fell; }
    deal() { this.side = -this.side; this.cur = { x: W / 2 + SPAN * this.side, w: this.top.w, dir: -this.side, k: this.boxes.length }; }
    step() {
      if (this.over) return; this.t = ++this.n / 120; const c = this.cur; c.x += c.dir * this.speed * DT; if (c.x > W / 2 + SPAN) { c.x = 2 * (W / 2 + SPAN) - c.x; c.dir = -1; } else if (c.x < W / 2 - SPAN) { c.x = 2 * (W / 2 - SPAN) - c.x; c.dir = 1; }
      if (this.t >= TIME) { this.over = true; this.score += 5 * this.floor; /* 끝까지 버틴 덤은 쌓은 층만큼 */ this.events.push({ k: "go" }); }
    }
    run(sec) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(); this.acc -= DT; } }
    drop() {
      if (this.over) return null; const c = this.cur, top = this.top, d = c.x - (top.x + this.sway), a = Math.abs(d), left = c.w - a;
      if (a <= this.lv.tol) { this.streak++; this.exact++; this.best = Math.max(this.best, this.streak); this.floor++; const got = 10 + 5 * Math.min(this.streak, 3); this.score += got; const w = this.streak % 3 === 0 ? Math.min(this.lv.w, c.w + 12) : c.w; this.boxes.push({ x: top.x, w, k: c.k }); this.deal(); return { k: "exact", got, streak: this.streak, wide: w > c.w }; }
      this.streak = 0; if (left < MIN) { if (this.life > 0) { this.life--; this.deal(); return { k: "save", d }; } this.over = this.fell = true; return { k: "fall", d }; }
      this.floor++; this.score += 10; const cut = { x: top.x + d + Math.sign(d) * left / 2, w: a, side: Math.sign(d) }; this.boxes.push({ x: top.x + d / 2, w: left, k: c.k }); this.deal(); return { k: "cut", got: 10, cut, left };
    }
  }
  root.LUNCH = { W, TIME, HIGH, SPAN, MIN, LEVELS, Game };
})(typeof window !== "undefined" ? window : globalThis);
