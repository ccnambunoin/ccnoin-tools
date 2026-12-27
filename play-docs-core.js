/* 결재해주세요!(더해서 10이 되게 묶기): 화면과 상관없는 규칙. 브라우저와 node 시험에서 같이 씁니다. */
(root => {
  const TIME = 90000, HOLD = 99, FINAL = 8000, COFFEE = 3000; /* FINAL: 이만큼 남으면 끝까지 도장 폭풍. COFFEE: 커피 서류가 벌어 주는 시간 */ /* HOLD: 보류 서류. 어떤 합과도 10이 안 되니 네모에 들어가면 저절로 안 묶인다 */
  /* cols, rows: 판 크기. 쉬울수록 장수가 적어서 종이가 크게 보인다. 판의 장수로 가로 칸 수를 알 수 있게 셋의 장수는 서로 다르다.
     keep: 이 안에 또 묶으면 연속(ms). hint: 이만큼 막히면 알려 준다(0은 안 알려 줌). kind: 틀려도 연속이 안 끊긴다.
     miss: 틀리면 줄어드는 시간(ms). pair: 옆에 짝을 심어 두는 정도. hold: 보류 서류 수. most: 처음에 붙어 있는 두 장 짝이 이보다 많으면 다시 만든다. least: 처음에 묶을 곳이 적어도 이만큼. low: 묶을 곳이 이보다 적으면 새 서류로 바꾼다(판 뒤쪽만 갑자기 어려워지지 않게)
     need: 안 틀리고 이만큼 묶으면 도장 폭풍(틀리면 두 칸 깎인다). storm: 폭풍의 길이(ms). prize: 황금 서류와 급한 서류의 덤. wait: 급한 서류가 기다려 주는 시간. step: 연속 한 번마다 더하기(다섯 번까지). glow: 폭풍 동안 이만큼 지나면 묶을 자리가 빛난다 */
  const LEVELS = {
    easy: { cols: 6, rows: 8, low: 8, keep: 7000, hint: 4000, kind: false, miss: 1000, pair: .25, hold: 0, most: 999, least: 20, need: 6, storm: 6000, prize: [50, 40], wait: 16000, step: 3, glow: 500 },
    normal: { cols: 7, rows: 10, low: 10, keep: 3500, hint: 7000, kind: false, miss: 2000, pair: 0, hold: 0, most: 999, least: 24, need: 6, storm: 5000, prize: [50, 40], wait: 12000, step: 3, glow: 800 },
    hard: { cols: 8, rows: 12, low: 6, keep: 2500, hint: 0, kind: false, miss: 3000, pair: 0, hold: 10, most: 14, least: 16, need: 6, storm: 4500, prize: [30, 30], wait: 12000, step: 3, glow: 1300 }
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const wide = b => (Object.values(LEVELS).find(l => l.cols * l.rows === b.length) || LEVELS.hard).cols;
  const norm = (a, b) => ({ x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) });
  const inside = (b, r) => { const L = [], COLS = wide(b); for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (b[y * COLS + x]) L.push(y * COLS + x); return L; };
  const sum = (b, r) => inside(b, r).reduce((s, i) => s + b[i], 0);
  /* 서류들을 꼭 맞게 두르는 네모(빈 자리는 빼고) */
  const bound = (cells, COLS) => { const X = cells.map(i => i % COLS), Y = cells.map(i => i / COLS | 0); return { x0: Math.min(...X), y0: Math.min(...Y), x1: Math.max(...X), y1: Math.max(...Y) }; };
  /* 묶을 수 있는 네모를 모두 찾는다(같은 종이 묶음은 한 번만, 꼭 맞는 네모로). limit 개를 찾으면 멈춘다 */
  const moves = (b, limit = Infinity) => {
    const L = [], seen = new Set(), COLS = wide(b), ROWS = b.length / COLS;
    for (let y0 = 0; y0 < ROWS; y0++) for (let x0 = 0; x0 < COLS; x0++) {
      const col = new Array(COLS).fill(0);
      for (let y1 = y0; y1 < ROWS; y1++) {
        let s = 0; for (let x = x0; x < COLS; x++) col[x] += b[y1 * COLS + x];
        for (let x1 = x0; x1 < COLS; x1++) {
          s += col[x1]; if (s > 10) break; if (s < 10) continue;
          const c = inside(b, { x0, y0, x1, y1 }), k = c.join(); if (seen.has(k)) continue; seen.add(k); L.push(bound(c, COLS)); if (L.length >= limit) return L;
        }
      }
    }
    return L;
  };
  /* 눈에 잘 띄는 것부터: 장수가 적고 좁은 네모가 먼저 */
  const easy = b => { const area = r => (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1); return moves(b).map(r => ({ r, n: inside(b, r).length })).sort((p, q) => p.n - q.n || area(p.r) - area(q.r)).map(p => p.r); };
  /* 바로 붙어 있는 두 장 짝의 수 */
  const pairs = b => { const N = b.length, COLS = wide(b); let n = 0; for (let i = 0; i < N; i++) { if (i % COLS < COLS - 1 && b[i] + b[i + 1] === 10) n++; if (i + COLS < N && b[i] + b[i + COLS] === 10) n++; } return n; };
  /* 합이 10의 배수이고 처음부터 묶을 곳이 넉넉한 판 */
  const board = (rnd, lv = LEVELS.normal) => {
    const COLS = lv.cols, N = COLS * lv.rows;
    for (;;) {
      const b = Array.from({ length: N }, () => 1 + Math.floor(rnd() * 9));
      if (lv.pair) for (let i = 0; i < N; i++) if (rnd() < lv.pair) { const j = rnd() < .5 ? (i % COLS < COLS - 1 ? i + 1 : i - 1) : (i + COLS < N ? i + COLS : i - COLS); b[j] = 10 - b[i]; }
      for (let k = 0; k < lv.hold;) { const i = Math.floor(rnd() * N); if (b[i] !== HOLD) { b[i] = HOLD; k++; } }
      let over = b.reduce((s, v) => s + (v === HOLD ? 0 : v), 0) % 10;
      while (over) { const i = Math.floor(rnd() * N); if (b[i] > 1 && b[i] !== HOLD) { b[i]--; over--; } }
      if (pairs(b) <= lv.most && moves(b, lv.least).length >= lv.least) return b;
    }
  };
  /* 배점: 한 장에 PAGE 점, 폭풍 동안은 한 장에 MORE 점 더. 한꺼번에 많이 묶으면 덤 */
  const PAGE = 7, MORE = 3, big = n => n > 5 ? 40 : n > 4 ? 20 : n > 3 ? 10 : 0;
  const gain = (count, streak, lv = LEVELS.normal, hot = false) => count * (PAGE + (hot ? MORE : 0)) + big(count) + Math.min(streak - 1, 5) * lv.step;
  const mix = (L, r) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  /* 한 판. 시각(now)은 모두 판이 시작된 뒤 흐른 시간(ms). 멈춘 동안은 안 흐른다 */
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.luck = rng(seed ^ 0x5bd1e995); this.board = board(this.rnd, this.lv); this.score = 0; this.sheets = 0; this.stamps = 0; this.boards = 1; this.streak = 0; this.bestStreak = 0; this.last = -Infinity;
      this.lost = 0; this.slips = 0; this.heat = 0; this.stormTo = 0; this.storms = 0; this.final = false; this.top = 0; this.topWas = []; this.events = []; /* top: 가장 크게 묶은 장수, events: 화면이 꺼내 가는 소식 */
      this.ev = null; this.bag = []; this.nextEv = 9000 + this.luck() * 6000; this.seen = { gold: 0, coffee: 0, rush: 0 }; this.done = { gold: 0, coffee: 0, rush: 0 };
    }
    left(now) { return Math.max(0, TIME - now - this.lost); }
    hot(now) { return this.final || now < this.stormTo; }
    /* 사건이 붙을 서류: 지금 두세 장으로 묶을 수 있는 것 */
    spot() { const L = easy(this.board).slice(0, 14).filter((r, i) => i < 3 || inside(this.board, r).length < 4); if (!L.length) return -1; const c = inside(this.board, L[Math.floor(this.luck() * L.length)]); return c[Math.floor(this.luck() * c.length)]; }
    /* 시간이 흐르며 저절로 생기는 일: 마감 폭풍, 폭풍이 끝남, 사건이 나오고 사라짐(한 번에 하나씩) */
    tick(now) {
      const left = this.left(now); if (left <= 0) return;
      if (!this.final && left <= FINAL) { this.final = true; this.stormTo = 0; this.events.push({ k: "final" }); }
      if (this.stormTo && now >= this.stormTo) { this.stormTo = 0; this.heat = 0; this.events.push({ k: "calm" }); }
      if (this.ev && now >= this.ev.to) { this.events.push({ k: "gone", ev: this.ev }); this.ev = null; this.nextEv = now + this.gap(); }
      if (!this.ev && now >= this.nextEv && left > 14000 && !this.hot(now)) {
        if (!this.bag.length) this.bag = mix(this.seen.coffee > 1 ? ["gold", "rush"] : ["gold", "rush", "coffee"], this.luck); const i = this.spot(), k = this.bag.pop(); if (i < 0) return;
        const ms = k === "rush" ? this.lv.wait : 12000; this.ev = { k, i, at: now, to: now + ms, ms }; this.seen[k]++; this.events.push({ k: "come", ev: this.ev });
      }
    }
    gap() { return 6000 + this.luck() * 5000; }
    /* 합이 10이면 치우고 {got, cells, was, streak, fresh, big, hot, storm, ev} */
    take(r, now) {
      this.tick(now); const cells = inside(this.board, r); if (!cells.length) return null;
      if (cells.reduce((s, i) => s + this.board[i], 0) !== 10) { this.slips++; this.heat = Math.max(0, this.heat - 2); this.lost += Math.max(0, Math.min(this.lv.miss, this.left(now) - 1000)); /* 그 한 번으로 판이 끝나지 않게 1초는 남긴다 */ if (!this.lv.kind) this.last = -Infinity; return null; } /* 틀리면 연속이 끊긴다: 마구 긋는 것이 이득이 되지 않게 */
      this.streak = now - this.last <= this.lv.keep ? this.streak + 1 : 1; this.last = now; this.bestStreak = Math.max(this.bestStreak, this.streak);
      const n = cells.length, hot = this.hot(now), was = cells.map(i => this.board[i]), ev = this.ev && cells.includes(this.ev.i) ? this.ev : null; let got = gain(n, this.streak, this.lv, hot), storm = false;
      if (ev) { this.done[ev.k]++; if (ev.k === "coffee") this.lost -= COFFEE; else { ev.got = this.lv.prize[ev.k === "gold" ? 0 : 1]; got += ev.got; } this.ev = null; this.nextEv = now + this.gap(); }
      cells.forEach(i => { this.board[i] = 0; }); this.score += got; this.sheets += n; this.stamps++; if (n > this.top) { this.top = n; this.topWas = was; }
      if (!hot && ++this.heat >= this.lv.need) { storm = true; this.storms++; this.stormTo = now + this.lv.storm; }
      let fresh = false; if (moves(this.board, this.lv.low).length < this.lv.low) { this.board = board(this.rnd, this.lv); this.boards++; fresh = true; }
      /* 사건이 붙은 서류를 더는 묶을 수 없으면 묶을 수 있는 서류로 옮겨 붙는다 */
      if (this.ev && (fresh || !moves(this.board).some(q => inside(this.board, q).includes(this.ev.i)))) { const i = this.spot(); if (i < 0) this.ev = null; else { this.events.push({ k: "hop", from: this.ev.i, i }); this.ev.i = i; } }
      return { got, cells, was, streak: this.streak, fresh, big: n > 3 ? n : 0, hot, storm, ev };
    }
  }
  root.DOCS = { TIME, HOLD, FINAL, COFFEE, PAGE, MORE, LEVELS, rng, wide, norm, inside, bound, sum, moves, easy, pairs, board, gain, Game };
})(typeof window !== "undefined" ? window : globalThis);
