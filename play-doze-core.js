/* 졸지 마!(회의 시간에 조는 얼굴 깨우기): 화면과 상관없는 규칙. 브라우저와 node 시험에서 같이 씁니다.
   45초 동안 회의가 네 번 바뀌고, 사건 셋(간식, 불 끄기, 하품 옮기)이 판마다 다른 차례로 한 번씩 온다.
   깨울 때마다 커피가 한 칸 차고, 가득 차면 5초 동안 각성 타임. 각성 타임과 사건은 겹치지 않는다. */
(root => {
  const N = 9, COLS = 3, TIME = 45, PART = TIME / 4, HOT = 5, LAST = 10, SPILL = 3, KID = ["dia", "koni", "ru"], CLOCK = [11, 25], MORE = 5; /* CLOCK: 시계를 안고 조는 친구가 나오는 때. 깨우면 MORE 초를 번다 */
  /* gap: 조는 사람이 나오는 사이(처음 → 끝, 초). nap: 깨울 수 있는 시간. most: 한꺼번에 조는 수. open: 눈 뜨고 자는 비율. fake: 하품만 하고 마는 비율. yawn: 하품하는 시간. life: 놓쳐도 되는 횟수
     fine: 틀리거나 들키면 줄어드는 시간(초). cup: 커피가 차는 데 몇 명. chain: 하품이 옮는 사람 수. dark: 불을 끄는 시간. link: 옮은 하품을 다 깨우면 덤 */
  const LEVELS = {
    easy: { gap: [1.25, 1], nap: [3, 2.5], most: 2, open: 0, fake: 0, yawn: .9, life: 6, loss: 5, fine: 1, cup: 12, chain: 3, dark: 4.2, link: 15 },
    normal: { gap: [1, .76], nap: [2.2, 1.75], most: 3, open: .1, fake: .1, yawn: .75, life: 5, loss: 10, fine: 2, cup: 14, chain: 4, dark: 5, link: 20 },
    hard: { gap: [.78, .56], nap: [1.75, 1.3], most: 4, open: .22, fake: .2, yawn: .6, life: 4, loss: 15, fine: 3, cup: 16, chain: 5, dark: 5.4, link: 25 }
  };
  /* SPILL: 틀리거나 놓치면 쏟는 커피 */
  /* 배점. base: 깨우면, quick: 막 잠들었을 때 깨울수록, run: 연속 보너스의 끝, hot: 각성 타임에는 몇 배, last: 막판 10초 덤, yum: 간식 냄새에 깬 사람 */
  const PAY = { base: 8, quick: 6, run: 6, hot: 1.4, last: 4, yum: 6 };
  const WAY = [0, 1, 2, 5, 4, 3, 6, 7, 8]; /* 간식 접시가 도는 차례: 첫 줄은 오른쪽으로, 둘째 줄은 왼쪽으로, 셋째 줄은 다시 오른쪽으로 */
  const DISH = { wait: 1, each: .3 }; /* 접시가 첫 자리에 닿기까지, 한 자리 가는 데 걸리는 시간 */
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const near = i => [i % COLS ? i - 1 : -1, i % COLS < COLS - 1 ? i + 1 : -1, i - COLS, i + COLS].filter(j => j >= 0 && j < N);
  /* 자리의 상태. awake: 멀쩡, yawn: 하품, nap: 자는 중, woke: 방금 깸, sulk: 안 졸았는데 눌려서 삐짐, busted: 깨우지 못해 들킴 */
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.t = 0; this.cut = 0; this.gain = 0; this.clocks = [...CLOCK]; this.score = 0; this.streak = 0; this.best = 0; this.woke = 0; this.wrong = 0; this.missed = 0; this.life = this.lv.life; this.over = false; this.next = .6; this.last = -1; this.events = [];
      this.cup = 0; this.hot = 0; this.hots = 0; this.ev = null; this.part = 0; this.quick = 99; this.sum = 0; this.cnt = 0; this.rest = 0; /* cup: 커피, hot: 각성 타임이 끝나는 때, part: 몇 번째 회의, quick: 가장 빨리 깨운 시간, sum/cnt: 집중도 평균 */
      const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
      this.seats = mix([0, 1, 2, 0, 1, 2, 0, 1, 2]).map(k => ({ kid: KID[k], state: "awake", look: "미소", until: 1 + this.rnd() * 5, open: false, from: 0, link: false }));
      const at = [6.5 + this.rnd() * 3, 16 + this.rnd() * 3, 25.5 + this.rnd() * 3.5]; this.plan = mix(["snack", "dark", "yawn"]).map((k, i) => ({ k, at: at[i] }));
    }
    get left() { return Math.max(0, TIME + this.gain - this.t - this.cut); }
    lose() { const f = Math.max(0, Math.min(this.lv.fine, this.left - 1)); this.cut += f; return f; } /* 그 한 번으로 판이 끝나지는 않게 1초는 남긴다 */
    get pace() { return Math.min(1, this.t / 38); }
    at(p) { return p[0] + (p[1] - p[0]) * this.pace; }
    get clear() { return this.over && this.life > 0; }
    get mode() { return this.hot ? "hot" : this.ev ? this.ev.k : ""; }
    get focus() { return this.hot ? 100 : Math.max(4, 100 - this.seats.reduce((a, s) => a + ({ nap: 21, yawn: 7, busted: 15 }[s.state] || 0), 0)); } /* 지금 회의실 집중도 */
    get steady() { return Math.round(this.cnt ? this.sum / this.cnt : 100); }
    set(s, state, sec) { if (s.clock && state !== "yawn" && state !== "nap") { s.clock = false; if (state === "woke" || state === "awake") this.clocks.unshift(this.t + 1); /* 간식이나 각성 타임에 저절로 깨면 시계는 다음 친구에게 */ } s.state = state; s.from = this.t; s.until = this.t + sec; }
    awake(s, sec) { this.set(s, "awake", sec); s.link = false; s.look = ["미소", "집중", "콧노래"][Math.floor(this.rnd() * 3)]; }
    calm() { return this.seats.map((s, i) => i).filter(i => this.seats[i].state === "awake" && i !== this.last); }
    step(dt) {
      if (this.over) return; const g = this, v = g.lv; g.t += dt; g.sum += g.focus * dt; g.cnt += dt;
      g.seats.forEach((s, i) => {
        if (g.t < s.until) return;
        if (s.state === "yawn") { if (s.fake) { g.set(s, "awake", 1 + g.rnd() * 3); s.look = "집중"; } else g.set(s, "nap", g.at(v.nap) + (s.more || 0)); }
        else if (s.state === "nap") { if (g.hot) { g.awake(s, 1); return; } g.life--; g.missed++; g.streak = 0; g.cup = Math.max(0, g.cup - SPILL); if (s.link && g.ev) g.ev.lost++; g.set(s, "busted", 1.1); g.events.push({ k: "busted", i, fine: g.life > 0 ? g.lose() : 0 }); if (g.life <= 0) g.over = true; }
        else g.awake(s, 1.5 + g.rnd() * 4);
      });
      if (g.over) return; g.guide(); if (g.t >= g.next) g.drowse(); if (g.left <= 0) g.over = true;
    }
    /* 누가 졸기 시작할까 */
    drowse() {
      const g = this, v = g.lv, k = g.mode; if (k === "snack" || k === "yawn" || g.t < g.rest) { g.next = g.t + .1; return; }
      /* 각성 타임: 하품 없이 바로 꾸벅. 놓쳐도 들키지 않으니 마구 콕콕 */
      if (k === "hot") { const F = g.calm(), n = g.seats.filter(s => s.state === "nap").length; if (F.length && n < 5) { const i = F[Math.floor(g.rnd() * F.length)], s = g.seats[i]; s.open = s.fake = false; g.last = i; g.set(s, "nap", 9); } g.next = g.t + .34; return; }
      const busy = g.seats.filter(s => s.state === "yawn" || s.state === "nap").length, free = g.calm(), dark = k === "dark";
      if (busy < v.most && free.length) { const i = free[Math.floor(g.rnd() * free.length)], s = g.seats[i]; s.fake = g.rnd() < v.fake && !dark; s.open = g.rnd() < v.open && !dark; s.more = dark ? .35 : 0; if (!dark && g.t >= g.clocks[0]) { g.clocks.shift(); s.clock = true; s.fake = s.open = false; g.events.push({ k: "clock", i }); } g.last = i; g.set(s, "yawn", v.yawn); }
      g.next = g.t + g.at(v.gap) * (.75 + g.rnd() * .5);
    }
    /* 회의, 사건, 각성 타임의 차례 */
    guide() {
      const g = this, e = g.ev, S = g.seats;
      if (g.hot) { if (g.t >= g.hot) { g.hot = 0; g.rest = g.t + .5; S.forEach(s => { if (s.state === "nap" || s.state === "yawn") g.awake(s, .8 + g.rnd() * 2); }); g.events.push({ k: "cool" }); } }
      else if (e) {
        if (e.k === "snack") while (e.n < N && g.t >= e.t0 + DISH.wait + e.n * DISH.each) { const i = WAY[e.n++], s = S[i], was = s.state === "nap" || s.state === "yawn"; if (was) { g.score += PAY.yum; e.got += PAY.yum; e.up++; g.woke++; g.set(s, "woke", 1.2); s.link = false; } else if (s.state === "awake") { s.look = "콧노래"; s.until = Math.max(s.until, g.t + 1.4); } g.events.push({ k: "yum", i, got: was ? PAY.yum : 0 }); }
        if (e.k === "yawn") { while (e.n < e.L.length && g.t >= e.t0 + .9 + e.n * .3) { const i = e.L[e.n], s = S[i]; s.fake = s.open = false; s.link = true; s.more = .7 + e.n * .22; g.set(s, "yawn", .55); g.events.push({ k: "catch", i, from: e.n ? e.L[e.n - 1] : -1 }); e.n++; }
          if (e.ok + e.lost >= e.L.length) { if (!e.lost) { g.score += g.lv.link; g.events.push({ k: "link", got: g.lv.link, i: e.at }); } e.end = 0; } }
        if (g.t >= e.end) { g.ev = null; g.rest = g.t + .35; g.events.push({ k: "done", ev: e.k }); }
      } else if (g.cup >= g.lv.cup) { g.cup = 0; g.hots++; g.hot = Math.min(TIME + g.gain, g.t + HOT); g.next = g.t + .45; S.forEach(s => { if (s.state === "nap" || s.state === "yawn") { g.set(s, "woke", .5); s.link = false; } }); g.events.push({ k: "hot" }); }
      else if (g.plan.length && g.t >= g.plan[0].at && g.left > LAST + 4) g.happen(g.plan.shift().k);
      const p = Math.min(TIME / PART - 1, Math.floor(g.t / PART)); if (p !== g.part && !g.hot && !g.ev) { g.part = p; g.events.push({ k: "part", part: p }); }
    }
    happen(k) {
      const g = this, S = g.seats, e = { k, t0: g.t, end: g.t + 9, n: 0, got: 0, up: 0 };
      if (k === "dark") { e.end = g.t + .5 + g.lv.dark; S.forEach(s => { s.open = false; if (s.state === "nap" || s.state === "yawn") s.until += .5; }); }
      /* 간식: 접시가 오기 전에 몇 명이 더 꾸벅. 접시가 도는 동안은 아무도 들키지 않는다 */
      if (k === "snack") { e.end = g.t + DISH.wait + N * DISH.each + .5; let n = g.level === "easy" ? 2 : 3; for (const i of WAY.slice(1)) if (n && S[i].state === "awake" && g.rnd() < .55) { n--; S[i].open = S[i].fake = false; g.set(S[i], "nap", 9); } S.forEach(s => { if (s.state === "nap" || s.state === "yawn") { s.fake = false; s.until = g.t + 9; } }); }
      if (k === "yawn") {
        const F = S.map((s, i) => i).filter(i => S[i].state === "awake" || S[i].state === "woke"); let best = [];
        for (let q = 0; q < 14 && best.length < g.lv.chain; q++) { const L = [F[Math.floor(g.rnd() * F.length)]]; while (L.length < g.lv.chain) { const O = near(L[L.length - 1]).filter(j => F.includes(j) && !L.includes(j)); if (!O.length) break; L.push(O[Math.floor(g.rnd() * O.length)]); } if (L.length > best.length) best = L; }
        if (best.length < 2) { g.plan.unshift({ k, at: g.t + 1 }); return; } Object.assign(e, { L: best, ok: 0, lost: 0, at: best[0] });
      }
      g.ev = e; g.events.push({ k, ev: e });
    }
    /* 자리를 누른다. 자고 있으면 {got}, 헛손질이면 {wrong}, 각성 타임에 깨어 있는 친구면 {free}, 셈에 안 넣으면 null */
    tap(i) {
      const g = this, s = g.seats[i]; if (g.over || !s || s.state === "woke" || s.state === "busted" || s.state === "sulk" && g.t - s.from < .35) return null; /* 두 번 눌린 것은 한 번으로 */
      if (s.state === "nap") {
        const wait = g.t - s.from, q = g.hot ? 1 : Math.max(0, Math.min(1, (s.until - g.t) / (s.until - s.from))); g.streak++; g.best = Math.max(g.best, g.streak); g.woke++; if (!g.hot) { g.cup++; g.quick = Math.min(g.quick, wait); }
        const late = g.left <= LAST, got = Math.round((PAY.base + PAY.quick * q + Math.min(g.streak - 1, PAY.run)) * (g.hot ? PAY.hot : 1)) + (late ? PAY.last : 0); g.score += got; if (s.link && g.ev && g.ev.k === "yawn") { g.ev.ok++; g.ev.at = i; } s.link = false; const plus = s.clock ? MORE : 0; g.gain += plus; s.clock = false; g.set(s, "woke", g.hot ? .5 : 1.1); return { got, streak: g.streak, open: s.open, hot: !!g.hot, wait, plus };
      }
      if (g.hot) return { free: true };
      const was = s.state; g.wrong++; g.streak = 0; if (was !== "yawn") g.cup = Math.max(0, g.cup - SPILL); /* 하품을 누른 것은 커피까지 쏟지 않는다 */ g.score = Math.max(0, g.score - g.lv.loss);
      if (s.link && g.ev && g.ev.k === "yawn") { g.ev.lost++; s.link = false; } /* 옮은 하품을 미리 눌러도 하품 사건이 제때 끝나게 */ g.set(s, "sulk", 1); return { wrong: true, was, fine: g.lose() };
    }
  }
  root.DOZE = { CLOCK, MORE, N, COLS, TIME, PART, HOT, LAST, SPILL, LEVELS, PAY, WAY, DISH, Game };
})(typeof window !== "undefined" ? window : globalThis);
