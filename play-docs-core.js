/* 결재해주세요!(더해서 10이 되게 묶기): 화면과 상관없는 규칙. 브라우저와 node 시험에서 같이 씁니다. */
(root => {
  const TIME = 90000, HOLD = 99; /* HOLD: 보류 서류. 어떤 합과도 10이 안 되니 네모에 들어가면 저절로 안 묶인다 */
  /* cols, rows: 판 크기. 쉬울수록 장수가 적어서 종이가 크게 보인다. 판의 장수로 가로 칸 수를 알 수 있게 셋의 장수는 서로 다르다.
     keep: 이 안에 또 묶으면 연속(ms). hint: 이만큼 막히면 알려 준다(0은 안 알려 줌). kind: 틀려도 연속이 안 끊긴다.
     miss: 틀리면 줄어드는 시간(ms). pair: 옆에 짝을 심어 두는 정도. hold: 보류 서류 수. most: 처음에 붙어 있는 두 장 짝이 이보다 많으면 다시 만든다. least: 처음에 묶을 곳이 적어도 이만큼. low: 묶을 곳이 이보다 적으면 새 서류로 바꾼다(판 뒤쪽만 갑자기 어려워지지 않게) */
  const LEVELS = {
    easy: { cols: 6, rows: 8, low: 8, keep: 7000, hint: 4000, kind: false, miss: 1000, pair: .25, hold: 0, most: 999, least: 20 },
    normal: { cols: 7, rows: 10, low: 10, keep: 3500, hint: 7000, kind: false, miss: 1000, pair: 0, hold: 0, most: 999, least: 24 },
    hard: { cols: 8, rows: 12, low: 6, keep: 2500, hint: 0, kind: false, miss: 1000, pair: 0, hold: 10, most: 14, least: 16 }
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
  const gain = (count, streak) => count * 10 + Math.min(streak - 1, 5) * 5;
  /* 한 판 */
  class Game {
    constructor(seed, level = "normal") { this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.board = board(this.rnd, this.lv); this.score = 0; this.sheets = 0; this.stamps = 0; this.boards = 1; this.streak = 0; this.bestStreak = 0; this.last = -Infinity; }
    /* now: 판이 시작된 뒤 흐른 시간. 합이 10이면 치우고 {got, cells, streak, fresh} */
    take(r, now) {
      const cells = inside(this.board, r); if (!cells.length) return null;
      if (cells.reduce((s, i) => s + this.board[i], 0) !== 10) { if (!this.lv.kind) this.last = -Infinity; return null; } /* 틀리면 연속이 끊긴다: 마구 긋는 것이 이득이 되지 않게 */
      this.streak = now - this.last <= this.lv.keep ? this.streak + 1 : 1; this.last = now; this.bestStreak = Math.max(this.bestStreak, this.streak);
      const got = gain(cells.length, this.streak), was = cells.map(i => this.board[i]); cells.forEach(i => { this.board[i] = 0; });
      this.score += got; this.sheets += cells.length; this.stamps++;
      let fresh = false; if (moves(this.board, this.lv.low).length < this.lv.low) { this.board = board(this.rnd, this.lv); this.boards++; fresh = true; }
      return { got, cells, was, streak: this.streak, fresh };
    }
  }
  root.DOCS = { TIME, HOLD, LEVELS, rng, wide, norm, inside, bound, sum, moves, easy, pairs, board, gain, Game };
})(typeof window !== "undefined" ? window : globalThis);
