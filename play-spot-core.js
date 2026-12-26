/* 틀린그림찾기: 화면과 상관없는 규칙. 그림마다 다른 곳을 열네 군데쯤 만들어 두고, 할 때마다 몇 곳을 뽑아 두 장에 섞어 넣는다 */
(root => {
  const PICS = 3;
  /* count: 그림마다 숨길 곳. time: 한 그림 시간. loss, late: 잘못 누르면 깎이는 점수와 시간(ms). 멈추거나 다음 그림으로 넘기지는 않는다.
     heavy: 차례마다 어려운 정도(v 1~3)별로 덜 뽑히는 값. apart: 덜 나온 곳을 같은 어려움끼리만 견준다(한쪽으로 치우친 난이도에서, 안 나온 어려운 곳이 쌓였다가 쉬운 판에 튀어나오지 않게). again: 한 그림만 할 때 이번 판에 나온 곳을 미루는 정도 */
  const LEVELS = {
    easy: { count: [5, 5, 5], time: 75000, loss: 10, late: 1000, apart: true, again: 1, heavy: [1, 2, 3].map(() => ({ 1: 0, 2: .5, 3: 9 })) },
    normal: { most: 3, count: [7, 7, 7], time: 60000, loss: 20, late: 2000, apart: true, again: 1.2, heavy: [1, 2, 3].map(() => ({ 1: .2, 2: .1, 3: .7 })) },
    hard: { count: [9, 9, 9], time: 50000, loss: 30, late: 3000, apart: true, again: 1.8, heavy: [1, 2, 3].map(() => ({ 1: 1.5, 2: .5, 3: 0 })) }
  };
  /* used: 자리마다 나온 횟수. 덜 나온 곳을 앞세우되 많이 흔든다(너무 고르게 하면 두 판마다 같은 묶음이 돌아온다). now: 이번 판에 나온 횟수(한 그림만 할 때), 두 번까지만. last: 지난번 같은 차례에 나온 자리들, 되도록 피한다. side: 바뀐 모습이 들어갈 그림(0, 1) */
  const pick = (p, n, heavy, used, rnd, now = [], last = [], { apart, again, most = 99 } = LEVELS.normal) => { /* most: 아주 찾기 어려운 곳은 많아야 이만큼 */
    const low = v => Math.min(...p.spots.map((s, i) => apart && s.v !== v ? Infinity : used[i] || 0));
    return p.spots.map((s, i) => ({ i, s, k: ((used[i] || 0) - low(s.v)) * .25 + rnd() * 1.6 + heavy[s.v] + (now[i] > 1 ? 99 : (now[i] || 0) * again) + (last.includes(i) ? .8 : 0) })).sort((a, b) => a.k - b.k).filter(o => o.s.v < 3 || most-- > 0).slice(0, n).map(({ i, s }) => ({ ...s, i, side: rnd() < .5 ? 0 : 1 }));
  };
  /* 바탕 그림 a 위에, 이쪽(side)에서 바뀔 자리만 b 에서 오려 붙인다. 그림을 잴 때 자리마다 둘레를 띄워 두어서 서로 섞이지 않는다. cut: 누르는 자리와 오릴 자리가 다를 때 */
  const mix = (a, b, spots, side) => {
    const W = a.naturalWidth, H = a.naturalHeight, cv = document.createElement("canvas"), g = cv.getContext("2d"), pad = W / 206; cv.width = W; cv.height = H; g.drawImage(a, 0, 0);
    spots.forEach(t => { if (t.side !== side) return; const s = t.cut || t, x = Math.max(0, Math.floor((s.x - s.w / 2) * W / 100 - pad)), y = Math.max(0, Math.floor((s.y - s.h / 2) * H / 100 - pad)), w = Math.min(W, Math.ceil((s.x + s.w / 2) * W / 100 + pad)) - x, h = Math.min(H, Math.ceil((s.y + s.h / 2) * H / 100 + pad)) - y; g.drawImage(b, x, y, w, h, x, y, w, h); });
    return cv;
  };
  /* 섞은 그림을 화면 크기에 맞게 옮긴다 */
  const lay = (cv, from) => { const w = Math.min(from.width, Math.max(1, Math.round(cv.clientWidth * (devicePixelRatio || 1)))), h = Math.round(w * from.height / from.width); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(from, 0, 0, w, h); };
  const files = id => [`play/spot/${id}-a.webp?v=7`, `play/spot/${id}-b.webp?v=7`];
  /* 누르는 자리: 달라진 곳보다 조금 넉넉하게, 적어도 지름 44px */
  const radius = (s, w, h) => ({ x: Math.max(22, s.w * w / 200 + 9), y: Math.max(22, s.h * h / 200 + 9) });
  /* 누른 곳에서 가장 가까운 다른 곳. 없으면 -1. 동그라미 안이거나, 달라진 네모에서 9px 안이면 맞다(네모의 모서리에 있는 것도 놓치지 않게) */
  const find = (spots, x, y, w, h) => {
    let best = -1, d0 = 1; spots.forEach((s, i) => {
      const r = radius(s, w, h), dx = Math.abs(x - s.x) * w / 100, dy = Math.abs(y - s.y) * h / 100, d = Math.min((dx / r.x) ** 2 + (dy / r.y) ** 2, (Math.max(0, dx - s.w * w / 200) ** 2 + Math.max(0, dy - s.h * h / 200) ** 2) / 81);
      if (d <= d0) { d0 = d; best = i; }
    }); return best;
  };
  class Game {
    /* seen: { 그림: { n: 본 횟수, u: [자리마다 나온 횟수], l: [차례마다 지난번에 나온 자리들] } }. only: 이 그림 하나로만 */
    constructor(list, seen, rnd, only = "", level = "normal") {
      this.level = LEVELS[level] ? level : "normal"; this.lv = LEVELS[this.level]; const COUNT = this.lv.count; this.hidden = COUNT.reduce((a, b) => a + b, 0); this.seen = {}; list.forEach(p => { const o = seen && seen[p.id], u = o && Array.isArray(o.u) ? o.u : [], l = o && Array.isArray(o.l) ? o.l : []; this.seen[p.id] = { n: Number(o && o.n) || 0, u: p.spots.map((_, i) => Number(u[i]) || 0), l: COUNT.map((_, k) => Array.isArray(l[k]) ? l[k] : []) }; });
      const one = list.find(p => p.id === only); this.only = one ? one.id : "";
      const L = one ? COUNT.map(() => one) : list.map(p => [this.seen[p.id].n + rnd() * .9, p]).sort((a, b) => a[0] - b[0]).slice(0, PICS).map(a => a[1]), now = {};
      this.order = L.map((p, step) => { const c = now[p.id] = now[p.id] || p.spots.map(() => 0), o = this.seen[p.id], spots = pick(p, COUNT[step], this.lv.heavy[step], o.u, rnd, c, o.l[step], this.lv); spots.forEach(s => { c[s.i]++; }); return { id: p.id, title: p.title, spots }; });
      this.at = 0; this.score = 0; this.total = 0; this.wrongs = 0; this.log = []; this.open();
    }
    open() { this.pic = this.order[this.at]; this.found = new Set(); this.wrong = 0; this.done = this.looked = false; }
    get size() { return this.pic.spots.length; }
    get left() { return this.size - this.found.size; }
    /* 그림이 화면에 나온 뒤에만 본 것으로 센다 */
    look() { if (!this.looked) { this.looked = true; const o = this.seen[this.pic.id]; o.n++; o.l[this.at] = this.pic.spots.map(s => s.i); this.pic.spots.forEach(s => { o.u[s.i]++; }); } return this.seen; }
    all() { return [...new Set(this.order.flatMap(p => files(p.id)))]; }
    tap(x, y, w, h) {
      if (this.done) return "again"; const i = find(this.pic.spots, x, y, w, h); if (i < 0) { this.wrong++; this.wrongs++; this.score = Math.max(0, this.score - this.lv.loss); return "miss"; }
      if (this.found.has(i)) return "again"; this.found.add(i); this.total++; this.score += 100; return "hit";
    }
    close(left) { if (this.done) return; this.done = true; const bonus = this.left ? 0 : Math.floor(left / 200); this.score += bonus; this.last = { id: this.pic.id, size: this.size, found: this.found.size, wrong: this.wrong, bonus }; this.log.push(this.last); }
    next() { if (this.at + 1 >= this.order.length) return false; this.at++; this.open(); return true; }
  }
  root.SPOT = { LEVELS, PICS, pick, mix, lay, files, radius, find, Game };
})(typeof window !== "undefined" ? window : globalThis);
