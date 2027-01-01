/* 도시락 탑 쌓기: 화면과 상관없는 규칙. 좌우로 오가는 도시락을 눌러 떨어뜨리고, 밖으로 나온 만큼 잘려 나간다.
   시간 제한은 없다. 쌓을수록 점점 빨라지고, 하나라도 떨어뜨리면 그 자리에서 끝난다. 연달아 딱 맞추면 찰떡 타임(대충 놓아도 착 붙는다). 가끔 반가운 도시락(황금, 왕, 1+1)과 까다로운 일(바람, 국물)이 하나씩 온다 */
(root => {
  const W = 360, HIGH = 36, SPAN = 215, NEAR = 145, DT = 1 / 120, MIN = 9, FEVER = 6, RUSH = 30, CLOCK = [18, 24], EASE = 6, CALM = .68, WIDER = 40, HOLD = 9; /* HOLD: 이만큼(초) 안 떨어뜨리면 밧줄이 끊어져 저절로 떨어진다 */ /* CLOCK: 시계 도시락이 처음 오는 때와 그다음까지의 사이(초). 얹기만 하면 EASE 초 동안 CALM 배로 천천히 움직이고 WIDER 만큼 넓어진다 */ /* HIGH: 도시락 하나의 높이. SPAN: 가운데에서 좌우로 움직이는 폭(멀리서 다가와서 볼 시간이 넉넉하다). NEAR: 찰떡 타임에는 가까이에서 바로바로 온다. MIN: 이보다 좁게 걸치면 떨어진다. RUSH: 이만큼 쌓을 때마다 열 층 동안 점수 두 배 */
  /* w: 처음 너비. v: 빠르기(처음, 한 층마다 더하기, 20층부터는 한 층마다 더 더하기). 끝이 없다. tol: 이만큼 어긋나도 딱 맞음. soft: 처음 세 층은 이만큼 더 봐준다. sway: 탑이 흔들리는 폭(끝).
     grow: 딱 맞출 때마다 넓어지는 만큼, 세 번째마다 더. need: 찰떡 타임까지 연달아 몇 번(할 때마다 늘어난다). pt: 그냥 놓기, 딱 맞추기(연속 1, 2, 3번째부터). king: 왕 도시락이 더해 주는 너비와 적어도 이만큼(처음 너비의 몇 배), gold: 황금 도시락이 더해 주는 너비, trick: 까다로운 일이 오는지, help: 너무 좁아지면 왕 도시락이 온다 */
  const LEVELS = {
    easy: { w: 172, v: [122, 3, 2.4], tol: 12, soft: 1.5, sway: 0, grow: [6, 10], king: [52, .62], gold: 48, need: [3, 4, 5, 6], pt: [8, 10, 11, 12], trick: false, help: true },
    normal: { w: 160, v: [150, 2.8, .8], tol: 8, soft: 1.6, sway: 0, grow: [2, 8], king: [32, .3], gold: 42, need: [3, 5, 6, 7], pt: [11, 12, 13, 14], trick: true, help: true },
    hard: { w: 150, v: [172, 2.8, .5], tol: 7, soft: 1.3, sway: 8, grow: [0, 8], king: [24, .2], gold: 16, need: [4, 7, 9, 9], pt: [6, 7, 9, 12], trick: true, help: true }
  };
  /* 몇 층부터 어디인지. name: 지나갈 때, shop: 끝 화면의 식당 이름 */
  const PLACES = [[0, "구내식당", "구내식당 1호점"], [3, "사무실 창문", "창가 자리 식당"], [7, "옥상", "옥상 비둘기 식당"], [11, "구름", "구름 위 식당"], [16, "비행기 길", "비행기 옆 식당"], [20, "로켓 길", "로켓 옆 식당"], [25, "달", "달 전망 식당"], [30, "우주정거장", "우주정거장 구내식당"], [35, "외계인 동네", "외계인 단골 식당"], [41, "천사 동네", "천사 날개 식당"], [48, "하늘 끝", "하늘 끝 식당"]].map(([f, name, shop]) => ({ f, name, shop })), BONUS = 14;
  const placeOf = n => { let i = PLACES.length - 1; while (i && n < PLACES[i].f) i--; return i; };
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; let s = seed >>> 0 || 1; this.rnd = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      this.n = 0; this.t = 0; this.acc = 0; this.late = 0; this.score = 0; this.floor = 0; this.streak = 0; this.best = 0; this.exact = 0; this.over = false; this.fell = false; this.events = []; this.boxes = [{ x: W / 2, w: this.lv.w, k: 0 }]; this.count = 1; this.clockAt = CLOCK[0]; this.calm = 0; /* calm: 천천히 움직이는 남은 초 */
      this.rice = 0; this.fevers = 0; this.fever = 0; this.hot = 0; /* rice: 모은 찰떡, fever: 남은 초, hot: 찰떡 타임에 쌓은 층(가장 많이) */ this.hotNow = 0; this.wind = null; this.help = false; this.turn = 0; this.trickAt = this.rnd() < .5 ? 1 : 0; this.last = ""; this.nextAt = 3; this.place = 0; this.rush = false; this.seen = {};
      this.side = seed % 2 ? 1 : -1; this.deal();
    }
    get top() { return this.boxes[this.boxes.length - 1]; }
    get speed() { const [a, b, c] = this.lv.v; return (a + b * this.floor + c * Math.max(0, this.floor - 20)) * (this.calm > 0 ? CALM : 1); }
    /* 처음보다 몇 배 빨라졌나 */
    get gear() { return this.speed / this.lv.v[0]; }
    /* 밧줄이 끊어질 때까지 남은 초 */
    get rope() { return HOLD - (this.t - this.cur.at); }
    get need() { return this.lv.need[Math.min(this.fevers, this.lv.need.length - 1)]; }
    /* 지금 도시락의 빠르기: 바람을 타면 빠르고, 거스르면 느리다 */
    pace(c = this.cur) { return this.speed * (c.windy ? c.dir === this.wind?.dir ? 1.24 : .84 : 1); }
    /* 탑이 흔들리는 만큼(어려움): 다섯 층부터 조금씩 */
    get sway() { return this.swayAt(this.t); }
    swayAt(t) { return this.lv.sway ? this.lv.sway * Math.min(1, Math.max(0, this.floor - 4) / 11) * Math.sin(t * 2.1) : 0; }
    tell(k, d) { this.events.push({ k, ...d }); }
    /* 다음에 올 특별한 것: 반가운 것과 까다로운 것이 번갈아 온다. 쉬움은 반가운 것만 */
    pick() {
      const w = this.top.w / this.lv.w, trick = this.lv.trick && this.turn % 2 === 1; this.turn++;
      if (trick) return ++this.trickAt % 2 ? "wind" : "soup";
      if (w < .42 && this.lv.help) return "king"; const L = ["gold", "twin", ...(w < .85 ? ["king"] : [])].filter(k => k !== this.last); return L[Math.floor(this.rnd() * L.length)];
    }
    deal() {
      this.side = -this.side; let kind = "", windy = false; const hot = this.fever > 0, w = this.top.w;
      if (this.help) { kind = "king"; this.help = false; }
      else if (this.wind) { if (this.wind.warn) { this.wind.warn = false; this.tell("gust"); } windy = true; }
      else if (!hot && this.t >= this.clockAt) { this.clockAt = this.t + CLOCK[1]; kind = "clock"; }
      else if (!hot && this.floor >= this.nextAt) { const k = this.pick(); this.last = k; if (k === "wind") { this.wind = { dir: this.rnd() < .5 ? 1 : -1, n: 3, warn: true, ok: true }; this.tell("wind", { dir: this.wind.dir }); } else kind = k; }
      if (kind) { this.tell(kind, { first: !this.seen[kind] }); this.seen[kind] = (this.seen[kind] || 0) + 1; if (kind !== "clock") this.nextAt = this.floor + 4 + Math.floor(this.rnd() * 3); }
      const span = hot ? NEAR : SPAN, mid = this.top.x, b = mid + span * this.side; this.cur = { x: b, b, mid, span, /* 탑이 옆으로 쏠려도 양쪽에서 똑같은 거리를 온다 */ w: kind === "king" ? Math.min(this.lv.w, Math.max(w + this.lv.king[0], this.lv.w * this.lv.king[1])) : w, dir: -this.side, k: this.count++, kind, windy, at: this.t };
    }
    /* 출렁이는 것까지 더한 자리 */
    wave(c, t) { c.x = c.b + (c.kind === "soup" ? (this.lv.sway ? 11 : 8) * Math.sin((t - c.at) * 7) : c.windy && this.lv.sway ? 4 * Math.sin(t * 6) : 0); } /* 국물은 출렁출렁 */
    /* 손이 닿은 순간 눈에 보이던 자리로 되감는다. 느린 휴대폰은 보이는 그림이 규칙보다 늦어서, 되감지 않으면 늘 지나쳐서 떨어진다. 방금 나온 도시락은 그 전으로 가지 않는다 */
    back(sec) {
      const c = this.cur; let n = Math.floor(Math.min(sec, .2, this.t - c.at - .15) / DT); if (this.over || !(n > 0)) return; this.late = n * DT; const R = c.mid + c.span, L = c.mid - c.span;
      while (n--) { c.b -= c.dir * this.pace(c) * DT; if (c.b > R) { c.b = 2 * R - c.b; c.dir = 1; } else if (c.b < L) { c.b = 2 * L - c.b; c.dir = -1; } }
      this.wave(c, this.t - this.late);
    }
    step() {
      if (this.over) return; this.t = ++this.n / 120; const c = this.cur, R = c.mid + c.span, L = c.mid - c.span; c.b += c.dir * this.pace(c) * DT; if (c.b > R) { c.b = 2 * R - c.b; c.dir = -1; } else if (c.b < L) { c.b = 2 * L - c.b; c.dir = 1; }
      this.wave(c, this.t);
      if (this.fever > 0 && (this.fever -= DT) <= 0) { this.fever = 0; this.rice = 0; this.nextAt = Math.max(this.nextAt, this.floor + 2); this.tell("cool", { n: this.hotNow }); }
      if (this.calm > 0 && (this.calm -= DT) <= 0) { this.calm = 0; this.tell("again"); }
    }
    /* 그릴 때만: 1/120초로 나누고 남은 자투리만큼 앞으로 옮겨 놓고, 돌려놓는 함수를 준다(화면이 120번보다 잦거나 어긋나도 떨려 보이지 않게) */
    lead() {
      const s = this.acc, c = this.cur; if (this.over || !c || !(s > 0)) return () => {}; const t = this.t, b = c.b, x = c.x, R = c.mid + c.span, L = c.mid - c.span; c.b += c.dir * this.pace(c) * s; if (c.b > R) c.b = 2 * R - c.b; else if (c.b < L) c.b = 2 * L - c.b; this.t = t + s; this.wave(c, this.t);
      return () => { this.t = t; c.b = b; c.x = x; };
    }
    run(sec) { this.acc += Math.min(.1, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(); this.acc -= DT; } }
    /* 한 층(1+1 은 두 층) 올리기 */
    put(x, w, c) { const n = c.kind === "twin" ? 2 : 1; for (let i = 0; i < n; i++) { this.boxes.push({ x, w, k: c.k + i * 7, kind: c.kind, hot: this.fever > 0 }); this.floor++; } if (c.kind === "clock") { this.calm = EASE; this.top.w = Math.max(this.top.w, Math.min(this.lv.w, this.top.w + WIDER)); } if (this.fever > 0) { this.hotNow += n; this.hot = Math.max(this.hot, this.hotNow); } const p = placeOf(this.floor); if (p > this.place) { this.place = p; const got = BONUS * (this.rush ? 2 : 1); this.score += got; this.tell("place", { i: p, got }); } else if (Math.floor(this.floor / 10) > Math.floor((this.floor - n) / 10)) { const got = BONUS * (this.rush ? 2 : 1); this.score += got; this.tell("ten", { n: Math.floor(this.floor / 10) * 10, got }); } const x2 = this.floor >= RUSH && this.floor % RUSH < 10; if (x2 !== this.rush) { this.rush = x2; this.tell(x2 ? "rush" : "calmed"); } return n; }
    gust(ok) { const w = this.wind; if (!w || w.warn) return; w.ok = w.ok && ok; if (ok && --w.n > 0) return; this.wind = null; this.nextAt = this.floor + 4 + Math.floor(this.rnd() * 3); const got = w.ok ? this.rush ? 50 : 25 : 0; this.score += got; this.tell("calm", { got }); }
    drop() {
      if (this.over || this.t - this.cur.at < .15) return null; /* 방금 나온 도시락은 연타에 떨어지지 않는다 */
      const c = this.cur, top = this.top, lv = this.lv, d = c.x - (top.x + this.swayAt(this.t - this.late)), a = Math.abs(d), more = (c.w - top.w) / 2, left = (c.w + top.w) / 2 - a, hot = this.fever > 0, kind = c.kind, X = this.rush ? 2 : 1; this.late = 0;
      let tol = lv.tol * (this.floor < 3 ? lv.soft : 1) * (kind === "gold" ? 1.3 : kind === "soup" ? 1.5 : 1); if (hot) tol = Math.max(tol, Math.min(lv.tol * 2.8, c.w * .6)); if (kind === "king") tol = more + lv.tol * 1.5;
      if (left < MIN && this.t - c.at < .35) return null; /* 막 나와서 아직 멀리 있는 도시락은 실수로 두 번 누른 것으로 본다 */
      if (a <= tol) {
        this.streak++; this.exact++; this.best = Math.max(this.best, this.streak); const wide = lv.grow[0] + (this.streak % 3 ? 0 : lv.grow[1]) + (kind === "gold" ? lv.gold : 0), w = Math.min(lv.w, c.w + wide), n = kind === "twin" ? 2 : 1, got = (lv.pt[Math.min(this.streak, 3)] * n + (hot ? 3 : 0) + (kind === "gold" ? 30 : kind === "soup" ? 20 : 0)) * X;
        this.score += got; this.put(top.x, w, c); this.gust(true); let start = false; if (!hot && ++this.rice >= this.need) { start = true; this.fevers++; this.fever = FEVER; this.hotNow = 0; this.wind = null; this.tell("fever"); }
        this.deal(); return { k: "exact", got, streak: this.streak, wide: w > top.w, near: a > lv.tol, kind, n, fever: hot, start, from: top.w };
      }
      this.streak = 0; this.rice = 0;
      if (left < MIN) { this.over = this.fell = true; return { k: "fall", d, kind }; }
      const got = lv.pt[0] * (kind === "twin" ? 2 : 1) * X, s = Math.sign(d), x = top.x + (d - s * more) / 2, cut = { x: x + s * (left / 2 + (c.w - left) / 2), w: c.w - left, side: s }; this.score += got; const n = this.put(x, left, c); this.gust(true);
      if (lv.help && left < lv.w * .3 && this.floor >= (this.helpAt || 0)) { this.help = true; this.helpAt = this.floor + 9; } /* 너무 좁아지면 왕 도시락이 구하러 온다 */
      this.deal(); return { k: "cut", got, cut, left, kind, n, fever: hot };
    }
  }
  root.LUNCH = { HOLD, CLOCK, EASE, W, HIGH, SPAN, NEAR, MIN, FEVER, RUSH, LEVELS, PLACES, placeOf, Game };
})(typeof window !== "undefined" ? window : globalThis);
