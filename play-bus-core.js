/* 송영차 나갑니다!: 화면과 상관없는 규칙. 차마다 나갈 방향이 있고, 앞이 트인 차만 빠져나간다 */
(root => {
  const TIME = 60, DT = 1 / 60, TOP = 5900, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], CLOCK = [9, 26], MORE = 5; /* CLOCK: 시계 실은 차가 생기는 때. 그 차를 빼면 MORE 초를 번다 */ /* DIR: 위, 오른쪽, 아래, 왼쪽 */
  /* size: 주차장 칸 수(짧은 쪽, 긴 쪽). thin: 휴대폰을 가로로 든 화면에서 쓰는 납작한 주차장(칸 수는 비슷하고 차는 크게)
     fill: 처음과 나중에 채우는 비율. open: 처음부터 나갈 수 있는 차의 비율(처음, 나중). len: 한 칸·두 칸·세 칸 차가 나올 무게
     van: 송영차 수. need: 송영차를 꺼내려면 먼저 빼야 하는 차 수. hurry: 정시 출발 시간(기본, 앞차 하나마다 더하는 초)
     cat: 고양이가 낮잠 자는 차(몇 번째 주차장부터). fine: 콩 부딪히면 잃는 초. hint: 이만큼(초) 못 빼면 뺄 차 한 대가 들썩인다(0은 없음). show: 초록불 타임에 뺄 차를 몇 대나 알려 주나
     pt: 점수(한 대, 긴 차, 송영차, 정시 출발 덤, 싹 비움, 한 번도 안 콩) */
  const LEVELS = {
    easy: { size: [5, 6], thin: [4, 7], fill: [.62, .8], open: [.55, .42], len: [0, 10, 1], van: 1, need: [1, 3], hurry: [6, 2], cat: 3, fine: 1, hint: 8, show: 1, pt: { car: 8, long: 10, van: 15, on: 10, clear: 5, neat: 5 } },
    normal: { size: [7, 9], thin: [5, 12], fill: [.8, .93], open: [.38, .28], len: [2, 9, 3], van: 1, need: [2, 6], hurry: [5, 1.5], cat: 2, fine: 2, hint: 20, show: 0, pt: { car: 9, long: 11, van: 18, on: 14, clear: 18, neat: 8 } },
    hard: { size: [8, 11], thin: [6, 14], fill: [.88, .97], open: [.26, .17], len: [3, 8, 5], van: 2, need: [3, 9], hurry: [5, 1.3], cat: 1, fine: 3, hint: 0, show: 0, pt: { car: 10, long: 13, van: 18, on: 14, clear: 40, neat: 10 } }
  };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cells = c => Array.from({ length: c.len }, (_, i) => [c.x - DIR[c.d][0] * i, c.y - DIR[c.d][1] * i]); /* x, y: 차 머리가 있는 칸 */

  /* 주차장 하나. 나중에 나갈 차부터 거꾸로 채운다: 새로 넣는 차는 그때 앞이 트여 있어야 하므로, 넣은 순서를 거꾸로 하면 반드시 다 빠진다 */
  const fillUp = (R, W, H, want, open, len) => {
    const G = new Int16Array(W * H).fill(-1), cars = []; let used = 0; const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && G[y * W + x] < 0;
    const clear = (x, y, d) => { const [a, b] = DIR[d]; for (x += a, y += b; x >= 0 && y >= 0 && x < W && y < H; x += a, y += b) if (G[y * W + x] >= 0) return false; return true; };
    const openNow = () => cars.filter(c => clear(c.x, c.y, c.d)).length;
    while (used < W * H * want) {
      const at = [[], [], []]; const lanes = new Int16Array(W * H); /* lanes: 지금 나갈 수 있는 차들이 지나갈 칸. 여기를 막으면 그 차가 갇힌다 */
      for (const c of cars) if (clear(c.x, c.y, c.d)) { const [a, b] = DIR[c.d]; for (let x = c.x + a, y = c.y + b; x >= 0 && y >= 0 && x < W && y < H; x += a, y += b) lanes[y * W + x]++; }
      const many = openNow() / Math.max(1, cars.length) > open;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let d = 0; d < 4; d++) {
        if (!free(x, y) || !clear(x, y, d)) continue; let hold = 0; const go = [y, W - 1 - x, H - 1 - y, x][d]; /* go: 앞으로 달릴 칸. 가장자리에서 바로 밖을 보는 차는 아무도 못 막으니 드물게 */
        for (let n = 1; n <= 3; n++) { const X = x - DIR[d][0] * (n - 1), Y = y - DIR[d][1] * (n - 1); if (!free(X, Y)) break; hold += lanes[Y * W + X]; at[n - 1].push([(.12 + go) * (many ? hold ? 3 + hold * 4 : .25 : 1 / (1 + hold * 3)), { x, y, d, len: n }]); }
      }
      const W3 = len.map((w, i) => at[i].length ? w : 0), sum = W3[0] + W3[1] + W3[2]; let L; if (sum) { let r = R() * sum; L = at[W3.findIndex(w => (r -= w) < 0)]; } else L = len[0] ? at[0] : null; if (!L || !L.length) break;
      let r = R() * L.reduce((s, a) => s + a[0], 0), c = L[L.length - 1][1]; for (const [w, k] of L) if ((r -= w) < 0) { c = k; break; }
      cells(c).forEach(([x, y]) => { G[y * W + x] = cars.length; }); cars.push(c); used += c.len;
    }
    return { cars, open: openNow() / Math.max(1, cars.length), fill: used / (W * H) };
  };
  const lot = (R, lv, no, thin) => {
    const [W, H] = thin ? lv.thin : lv.size, q = Math.min(1, no / 6), mix = ([a, b]) => a + (b - a) * q, want = mix(lv.fill), open = mix(lv.open); let best = null, low = 1e9;
    for (let i = 0; i < 14; i++) { const t = fillUp(R, W, H, want, open, lv.len), bad = Math.abs(t.open - open) * 2 + Math.max(0, want - t.fill) * 1.5; if (bad < low) { low = bad; best = t; } }
    const hue = Math.floor(R() * 60), cars = best.cars.map((c, id) => ({ ...c, id, tint: hue + id, van: false, cat: false }));
    /* 송영차 고르기: 두 칸짜리 가운데 앞에 막은 차가 알맞게 있는 것 */
    const need = needs(cars, W, H), twos = cars.filter(c => c.len === 2), fit = c => { const n = need[c.id]; return n < lv.need[0] ? lv.need[0] - n : n > lv.need[1] ? n - lv.need[1] : 0; };
    twos.map(c => [fit(c) + R() * .9, c]).sort((a, b) => a[0] - b[0]).slice(0, lv.van).forEach(([, c]) => { c.van = true; c.need = need[c.id]; c.limit = lv.hurry[0] + lv.hurry[1] * need[c.id]; });
    if (no + 1 >= lv.cat && R() < .75) { const L = cars.filter(c => !c.van && c.len > 1); if (L.length) L[Math.floor(R() * L.length)].cat = true; }
    return { W, H, cars };
  };
  /* 차마다 먼저 빼야 하는 차가 모두 몇 대인지 */
  const needs = (cars, W, H) => {
    const G = new Map(); cars.forEach(c => cells(c).forEach(([x, y]) => G.set(y * W + x, c.id))); const by = {};
    cars.forEach(c => { const [a, b] = DIR[c.d], s = new Set(); for (let x = c.x + a, y = c.y + b; x >= 0 && y >= 0 && x < W && y < H; x += a, y += b) if (G.has(y * W + x)) s.add(G.get(y * W + x)); by[c.id] = [...s]; });
    const out = {}; cars.forEach(c => { const seen = new Set(), go = [...by[c.id]]; while (go.length) { const i = go.pop(); if (seen.has(i)) continue; seen.add(i); go.push(...by[i]); } out[c.id] = seen.size; }); return out;
  };

  class Game {
    constructor(seed, level = "normal", thin = false) { this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.R = rng(seed >>> 0); this.thin = thin; this.n = 0; this.t = 0; this.acc = 0; this.lost = 0; this.gain = 0; this.clocks = [...CLOCK]; this.luck = rng(seed ^ 0x5bd1e995); this.score = 0; this.out = 0; this.vans = 0; this.ontime = 0; this.cleared = 0; this.neat = 0; this.bumps = 0; this.streak = 0; this.best = 0; this.green = -1; this.over = false; this.no = -1; this.events = []; this.deal(); }
    deal() { this.no++; const l = lot(this.R, this.lv, this.no, this.thin); this.W = l.W; this.H = l.H; this.cars = l.cars; this.total = l.cars.length; this.from = this.t; this.hits = 0; this.map(); }
    map() { this.grid = new Array(this.W * this.H).fill(null); this.cars.forEach(c => cells(c).forEach(([x, y]) => { this.grid[y * this.W + x] = c; })); }
    get left() { return Math.max(0, TIME + this.gain - this.t - this.lost); }
    get lit() { return this.t < this.green; } /* 초록불 타임 */
    at(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H ? this.grid[y * this.W + x] : null; }
    /* 앞으로 몇 칸 비었는지, 누가 막는지 */
    ahead(c) { const [a, b] = DIR[c.d]; let n = 0; for (let x = c.x + a, y = c.y + b; x >= 0 && y >= 0 && x < this.W && y < this.H; x += a, y += b, n++) { const o = this.grid[y * this.W + x]; if (o) return { n, by: o }; } return { n, by: null }; }
    late(c) { return c.van ? Math.max(0, 1 - (this.t - this.from) / c.limit) : 0; } /* 정시 출발까지 남은 만큼 1~0 */
    step() { if (this.over) return; this.t = ++this.n * DT; if (this.t >= this.clocks[0] && this.left > 0) this.load(); if (this.left <= 0) { this.over = true; this.events.push({ k: "go" }); } }
    /* 시계는 앞차 몇 대만 빼면 나갈 수 있는 차에 싣는다. 실을 차가 없으면 다음 주차장에서 */
    load() { const L = this.cars.filter(c => !c.van && !c.cat && !c.clock && c.len > 1); if (!L.length) return; const need = needs(this.cars, this.W, this.H), low = L.filter(c => need[c.id] > 0 && need[c.id] < 4), P = low.length ? low : L.sort((a, b) => need[a.id] - need[b.id]).slice(0, 2), c = P[Math.floor(this.luck() * P.length)]; c.clock = true; this.clocks.shift(); this.events.push({ k: "clock", car: c }); }
    run(sec) { this.acc += Math.min(.5, Math.max(0, sec)); while (this.acc >= DT && !this.over) { this.step(); this.acc -= DT; } }
    add(n) { const was = this.score; this.score = Math.min(TOP, this.score + n); return this.score - was; }
    tap(c) {
      if (this.over || !c || this.at(c.x, c.y) !== c) return null; const P = this.lv.pt;
      if (c.cat) { c.cat = false; return { k: "cat", car: c, got: this.add(5) }; } /* 자는 고양이를 깨운다. 벌은 없다 */
      const { n, by } = this.ahead(c); if (by) { this.bumps++; this.hits++; const was = this.streak; this.streak = 0; const f = Math.max(0, Math.min(this.lv.fine, this.left - 1)); this.lost += f; return { k: "bump", car: c, by, n, was, fine: f }; }
      const on = this.late(c) > 0, lit = this.lit; this.streak++; this.best = Math.max(this.best, this.streak); this.out++;
      let got = (c.van ? P.van : c.len > 2 ? P.long : P.car) + (on ? P.on : 0) + (this.streak >= 20 ? 3 : this.streak >= 10 ? 2 : this.streak >= 5 ? 1 : 0) + (lit ? 3 : 0); if (c.van) { this.vans++; if (on) this.ontime++; }
      got = this.add(got); this.cars = this.cars.filter(o => o !== c); cells(c).forEach(([x, y]) => { this.grid[y * this.W + x] = null; }); const green = this.streak % 10 === 0; if (green) this.green = this.t + 4;
      const r = { k: "out", car: c, n, got, on, streak: this.streak, green, clear: null, plus: c.clock ? MORE : 0 }; this.gain += r.plus; if (!this.cars.length) { const neat = !this.hits; this.cleared++; if (neat) this.neat++; r.clear = { neat, got: this.add(P.clear + (neat ? P.neat : 0)) }; this.deal(); } return r;
    }
  }
  root.BUS = { TIME, CLOCK, MORE, DT, TOP, DIR, LEVELS, Game, cells, needs, rng, lot };
})(typeof window !== "undefined" ? window : globalThis);
