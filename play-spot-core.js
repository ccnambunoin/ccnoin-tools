/* 틀린그림찾기: 화면과 상관없는 규칙. 그림마다 다른 곳을 열네 군데쯤 만들어 두고, 할 때마다 몇 곳을 뽑아 두 장에 섞어 넣는다 */
(root => {
  const PICS = 3;
  /* count: 그림마다 숨길 곳. time: 한 그림 시간. loss, late: 잘못 누르면 깎이는 점수와 시간(ms). 멈추거나 다음 그림으로 넘기지는 않는다.
     pt: 한 곳 찾은 점수. hawk: 매의 눈일 때 얹는 덤. star: 보너스 자리 덤. snap: 찰칵 찬스 덤. per: 다 찾고 남은 시간을 이만큼(ms)마다 1점으로. quick: 이보다 빨리 이어 찾아야 연속(ms). aids: 돋보기 수. stuck: 이만큼 못 찾으면 돋보기가 흔들린다(ms). acts: 섞어서 그림마다 하나씩 넣는 깜짝 일
     heavy: 차례마다 어려운 정도(v 1~3)별로 덜 뽑히는 값. 쉬움은 쉬운 곳이 모자라도 아주 어려운 곳을 부르지 않게 now 벌점(99)보다 훨씬 크게. apart: 덜 나온 곳을 같은 어려움끼리만 견준다(한쪽으로 치우친 난이도에서, 안 나온 어려운 곳이 쌓였다가 쉬운 판에 튀어나오지 않게). again: 한 그림만 할 때 이번 판에 나온 곳을 미루는 정도 */
  const LEVELS = {
    easy: { count: [5, 5, 5], time: 50000, loss: 10, late: 1000, pt: 80, hawk: 40, star: 50, snap: 50, per: 200, quick: 8000, aids: 2, stuck: 11000, acts: ["snap", "snap", ""], apart: true, again: 1, heavy: [1, 2, 3].map(() => ({ 1: 0, 2: .5, 3: 999 })) },
    normal: { most: 3, count: [7, 7, 7], time: 50000, loss: 20, late: 2000, pt: 80, hawk: 40, star: 50, snap: 50, per: 200, quick: 6000, aids: 2, stuck: 12000, acts: ["snap", "snap", "swap"], apart: true, again: 1.2, heavy: [1, 2, 3].map(() => ({ 1: .2, 2: .1, 3: .7 })) },
    hard: { count: [9, 9, 9], time: 50000, loss: 30, late: 3000, pt: 80, hawk: 30, star: 50, snap: 50, per: 300, quick: 6000, aids: 1, stuck: 13000, acts: ["snap", "swap", "tilt"], apart: true, again: 1.8, heavy: [1, 2, 3].map(() => ({ 1: 1.5, 2: .5, 3: 0 })) }
  };
  /* 매의 눈: 셋을 잇달아 빨리 찾으면 HAWK 동안 덤. 마지막 그림의 마지막 LAST 는 저절로 켜진다. 깜짝 일은 ACT 동안 */
  const NEED = 3, HAWK = 6000, LAST = 10000, ACT = { snap: 8000, swap: 1500, tilt: 6000 };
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
  const files = id => [`play/spot/${id}-a.webp?v=8`, `play/spot/${id}-b.webp?v=8`];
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
      /* 새로 들어온 그림은 본 횟수가 0이라 옛 그림이 오래 안 나온다. 이미 본 그림들의 가장 적은 횟수보다 하나 적은 데서 시작한다(기록이 없는 사람은 모두 0) */
      const been = list.map(p => this.seen[p.id].n).filter(n => n > 0), floor = been.length ? Math.max(0, Math.min(...been) - 1) : 0; list.forEach(p => { const o = this.seen[p.id]; o.n = Math.max(o.n, floor); });
      const one = list.find(p => p.id === only); this.only = one ? one.id : "";
      const L = one ? COUNT.map(() => one) : list.map(p => [this.seen[p.id].n + rnd() * .9 + (this.level === "easy" && p.spots.filter(s => s.v === 1).length < 4 ? .7 : 0), p])/* 쉬움은 쉬운 곳이 많은 그림부터 */.sort((a, b) => a[0] - b[0]).slice(0, PICS).map(a => a[1]), now = {};
      this.order = L.map((p, step) => { const c = now[p.id] = now[p.id] || p.spots.map(() => 0), o = this.seen[p.id], spots = pick(p, COUNT[step], this.lv.heavy[step], o.u, rnd, c, o.l[step], this.lv); spots.forEach(s => { c[s.i]++; }); return { id: p.id, title: p.title, spots }; });
      /* 별 든 자리는 너무 어려운 곳을 피해서, 깜짝 일은 차례와 때를 섞어서 */
      const mixed = [...this.lv.acts].map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]); this.order.forEach((p, i) => { const L = p.spots.map((s, k) => k).filter(k => p.spots[k].v < 3); p.star = L.length ? L[Math.floor(rnd() * L.length)] : 0; p.act = { kind: mixed[i % mixed.length][1], found: 1 + Math.floor(rnd() * 3), at: 8000 + rnd() * 8000 }; });
      this.at = 0; this.score = 0; this.total = 0; this.wrongs = 0; this.log = []; this.finds = []; this.hawks = 0; this.aids = this.lv.aids; this.open();
    }
    open() { this.pic = this.order[this.at]; this.found = new Set(); this.wrong = 0; this.done = this.looked = false; this.t = this.lastAt = this.chain = 0; this.hawk = this.hawkMs = 0; this.aid = -1; this.aided = new Set(); this.act = null; this.acted = false; }
    get hot() { return this.hawk > this.t; }
    get size() { return this.pic.spots.length; }
    get left() { return this.size - this.found.size; }
    /* 그림이 화면에 나온 뒤에만 본 것으로 센다 */
    look() { if (!this.looked) { this.looked = true; const o = this.seen[this.pic.id]; o.n++; o.l[this.at] = this.pic.spots.map(s => s.i); this.pic.spots.forEach(s => { o.u[s.i]++; }); } return this.seen; }
    all() { return [...new Set(this.order.flatMap(p => files(p.id)))]; }
    /* t: 이 그림을 실제로 본 시간(ms, 멈춘 동안과 깎인 시간은 빼고). left: 남은 시간. 새로 벌어진 일의 이름들을 돌려준다 */
    tick(t, left = 1e9) {
      const L = [], was = this.hot; if (this.done) return L; this.t = Math.max(this.t, t); if (was && !this.hot) { this.chain = 0; L.push("cool"); }
      if (this.act && this.t >= this.act.until) { const k = this.act.kind; this.act = null; L.push(k + "End"); }
      if (this.at === this.order.length - 1 && left <= LAST && left > 0 && !this.final && !this.co) { this.final = true; this.light(left); L.push("final"); }
      const a = this.pic.act; if (!this.acted && a.kind && !(this.co && a.kind === "snap") && !this.hot && !this.act && this.aid < 0 && this.left > 1 && left > LAST + 3000 && this.t > 4000 && (this.found.size >= a.found && this.t - this.lastAt > 700 || this.t >= a.at)) { this.acted = true; this.act = { kind: a.kind, from: this.t, until: this.t + ACT[a.kind] }; L.push(a.kind); }
      return L;
    }
    light(ms) { if (!this.hot) this.hawks++; this.hawk = this.t + ms; this.hawkMs = ms; }
    /* 돋보기: 남은 곳 하나를 알려 준다. 쉬운 것부터. 그곳은 덤이 없고 연속에도 안 든다 */
    help() { if (this.done || !this.aids || this.aid >= 0 || !this.left) return -1; const L = this.pic.spots.map((s, i) => i).filter(i => !this.found.has(i)).sort((a, b) => this.pic.spots[a].v - this.pic.spots[b].v); this.aids--; this.aid = L[0]; this.aided.add(L[0]); return this.aid; }
    /* 팀이 함께 찾기(배틀 팀전). 덤 없이 한 곳에 pt, 남은 시간 점수는 팀원 수(crew)로 나눈다. 둘이 거의 같이 찾았으면 한 사람만 점수 */
    team(crew) { this.co = true; this.crew = Math.max(1, crew); this.aids = 1; this.mine = this.order.map(() => new Set()); this.kept = this.order.map(() => 0); this.order.forEach(p => { p.star = -1; }); }
    get mask() { let m = 0; this.found.forEach(i => { m += 2 ** i; }); return m; }
    /* 팀원의 소식: 새로 채워진 자리들을 돌려준다 */
    mate(o) {
      if (o.k === "hit" && o.first && this.mine[o.n] && this.mine[o.n].delete(o.i)) { this.score = Math.max(0, this.score - this.lv.pt); } if (o.n > this.at) { this.kept[o.n] |= o.f; return []; } if (o.n < this.at || this.done) return [];
      return this.fill(o.f);
    }
    /* 내가 찾은 곳(그림마다 하나의 수). 팀원의 것 all 을 받으면 빠진 곳을 채우고, 둘 다 점수를 받은 곳은 한 사람 것만 남긴다 */
    get mineAll() { return this.mine.map(S => [...S].reduce((a, i) => a + 2 ** i, 0)); }
    all0(f, first) { f.forEach((m, n) => { if (!this.mine[n]) return; this.kept[n] |= m; if (first) [...this.mine[n]].forEach(i => { if (m & 2 ** i) { this.mine[n].delete(i); this.score = Math.max(0, this.score - this.lv.pt); } }); }); return this.done ? [] : this.fill(this.kept[this.at]); }
    fill(f) { const L = []; for (let i = 0; i < this.size; i++) if (f & 2 ** i && !this.found.has(i)) { this.found.add(i); this.total++; if (this.aid === i) this.aid = -1; this.lastAt = this.t; L.push(i); } return L; }
    tap(x, y, w, h, t = this.t) {
      this.t = Math.max(this.t, t); this.gain = null; if (this.done) return "again"; const i = find(this.pic.spots, x, y, w, h); if (i < 0) { this.wrong++; this.wrongs++; this.chain = 0; this.score = Math.max(0, this.score - this.lv.loss); return "miss"; }
      if (this.found.has(i)) return "again"; this.found.add(i); this.total++; const v = this.lv, plain = this.aided.has(i), gap = this.t - this.lastAt, g = this.gain = { i, plain, gap, pt: v.pt, hawk: 0, star: 0, snap: 0, lit: false };
      if (this.aid === i) this.aid = -1;
      if (this.co) this.mine[this.at].add(i); else if (!plain) {
        if (this.hot) g.hawk = v.hawk; if (i === this.pic.star) g.star = v.star; if (this.act && this.act.kind === "snap") { g.snap = v.snap; this.act = null; }
        this.chain = gap <= v.quick ? this.chain + 1 : 1; if (!this.hot && this.chain >= NEED && this.left) { this.light(HAWK); g.lit = true; }
        this.finds.push({ n: this.pic.spots[i].n || "", gap });
      }
      this.lastAt = this.t; g.sum = g.pt + g.hawk + g.star + g.snap; this.score += g.sum; return "hit";
    }
    /* 이번 판에 가장 빨리, 가장 늦게 찾은 곳 */
    get ends() { const L = [...this.finds].sort((a, b) => a.gap - b.gap); return L.length > 1 ? { fast: L[0], slow: L[L.length - 1] } : null; }
    close(left) { if (this.done) return; this.done = true; this.act = null; this.hawk = 0; const bonus = this.left ? 0 : Math.floor(left / this.lv.per / (this.crew || 1)); this.score += bonus; this.last = { id: this.pic.id, size: this.size, found: this.found.size, wrong: this.wrong, bonus }; this.log.push(this.last); }
    next() { if (this.at + 1 >= this.order.length) return false; this.at++; this.open(); return true; }
  }
  root.SPOT = { LEVELS, PICS, NEED, HAWK, LAST, ACT, pick, mix, lay, files, radius, find, Game };
})(typeof window !== "undefined" ? window : globalThis);
