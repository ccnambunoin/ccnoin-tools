/* 졸지 마!(회의 시간에 조는 얼굴 깨우기): 화면과 상관없는 규칙. 브라우저와 node 시험에서 같이 씁니다. */
(root => {
  const N = 9, TIME = 60, KID = ["dia", "koni", "ru"];
  /* gap: 조는 사람이 나오는 사이(처음 → 끝, 초). nap: 깨울 수 있는 시간. most: 한꺼번에 조는 수. open: 눈 뜨고 자는 비율. fake: 하품만 하고 마는 비율. yawn: 하품하는 시간. life: 놓쳐도 되는 횟수 */
  const LEVELS = {
    easy: { gap: [1.1, .52], nap: [2.3, 1.35], most: 3, open: .1, fake: .1, yawn: .75, life: 5, loss: 10 },
    normal: { gap: [.82, .37], nap: [1.75, .98], most: 4, open: .25, fake: .22, yawn: .6, life: 4, loss: 15 },
    hard: { gap: [.68, .3], nap: [1.4, .78], most: 5, open: .4, fake: .34, yawn: .45, life: 3, loss: 20 }
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* 자리의 상태. awake: 멀쩡, yawn: 하품, nap: 자는 중, woke: 방금 깸, sulk: 안 졸았는데 눌려서 삐짐, busted: 깨우지 못해 들킴 */
  class Game {
    constructor(seed, level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; this.rnd = rng(seed); this.t = 0; this.score = 0; this.streak = 0; this.best = 0; this.woke = 0; this.wrong = 0; this.missed = 0; this.life = this.lv.life; this.over = false; this.next = .6; this.last = -1; this.events = [];
      const L = [0, 1, 2, 0, 1, 2, 0, 1, 2]; for (let i = 8; i; i--) { const j = Math.floor(this.rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
      this.seats = L.map(k => ({ kid: KID[k], state: "awake", look: "미소", until: 1 + this.rnd() * 5, open: false, from: 0 }));
    }
    get pace() { return Math.min(1, this.t / 50); }
    at(p) { return p[0] + (p[1] - p[0]) * this.pace; }
    get clear() { return this.over && this.life > 0; }
    set(s, state, sec) { s.state = state; s.from = this.t; s.until = this.t + sec; }
    step(dt) {
      if (this.over) return; const g = this, v = g.lv; g.t += dt;
      g.seats.forEach((s, i) => {
        if (g.t < s.until) return;
        if (s.state === "yawn") { if (s.fake) { g.set(s, "awake", 1 + g.rnd() * 3); s.look = "집중"; } else g.set(s, "nap", g.at(v.nap)); }
        else if (s.state === "nap") { g.life--; g.missed++; g.streak = 0; g.set(s, "busted", 1.1); g.events.push({ k: "busted", i }); if (g.life <= 0) g.over = true; }
        else { g.set(s, "awake", 1.5 + g.rnd() * 4); s.look = ["미소", "집중", "콧노래"][Math.floor(g.rnd() * 3)]; }
      });
      if (g.over) return;
      if (g.t >= g.next) {
        const busy = g.seats.filter(s => s.state === "yawn" || s.state === "nap").length, free = g.seats.map((s, i) => i).filter(i => g.seats[i].state === "awake" && i !== g.last);
        if (busy < v.most && free.length) { const i = free[Math.floor(g.rnd() * free.length)], s = g.seats[i]; s.fake = g.rnd() < v.fake; s.open = g.rnd() < v.open; g.last = i; g.set(s, "yawn", v.yawn); }
        g.next = g.t + g.at(v.gap) * (.75 + g.rnd() * .5);
      }
      if (g.t >= TIME) { g.t = TIME; g.over = true; }
    }
    /* 자리를 누른다. 자고 있으면 {got}, 헛손질이면 {wrong}, 셈에 안 넣으면 null */
    tap(i) {
      const g = this, s = g.seats[i]; if (g.over || !s || s.state === "woke" || s.state === "busted" || s.state === "sulk" && g.t - s.from < .35) return null; /* 두 번 눌린 것은 한 번으로 */
      if (s.state === "nap") { const q = Math.max(0, (s.until - g.t) / (s.until - s.from)); g.streak++; g.best = Math.max(g.best, g.streak); g.woke++; const got = 10 + Math.round(10 * q) + Math.min(g.streak - 1, 10); g.score += got; g.set(s, "woke", 1.1); return { got, streak: g.streak, open: s.open }; }
      g.wrong++; g.streak = 0; g.score = Math.max(0, g.score - g.lv.loss); const was = s.state; g.set(s, "sulk", 1); return { wrong: true, was };
    }
  }
  root.DOZE = { N, TIME, LEVELS, Game };
})(typeof window !== "undefined" ? window : globalThis);
