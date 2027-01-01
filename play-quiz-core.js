/*
  저요! 저요!의 규칙. 차례는 play-party-core.js 가 맞추고 문제는 play-quiz-items.js 에 있다.
  방장이 문제 범위(종목 몇 개만)를 정할 수 있다. 판 번호(seed)를 1024로 나눈 나머지가 고른 종목이고 0이면 전체다(play-battle-core.js 의 course).
  열 문제. 한 문제는 종목 고르기(pick) → 문제(ask) → 정답(show). 종목은 지금 점수가 제일 낮은 사람이 셋 중에서 고른다.
  맞히면 100점, 빠를수록 50점까지 더. 세 번 이어서 맞히면 20점 덤. 틀리면 다음 문제는 2초 늦게 고른다. 마지막 문제는 두 배.
  빠르기는 저마다 자기 기기에서 문제가 보인 때부터 잰다. 인터넷이 느려도 손해 보지 않는다.
*/
(root => {
  const { Party, make, mix, int } = root.PARTY, hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  /* 문제 한 줄을 읽는다. 난이도 뒤의 글자는 모양: 초(초성), 이(이모지), O(O X), 둘(둘 중 하나), 아(아닌 것). 문제는 글 그대로 주고받아서 기기마다 문제 파일이 조금 달라도 같은 문제가 나온다 */
  const TYPE = /^([123])([초이O둘아]?)$/, parse = s => { if (typeof s !== "string" || s.length > 220) return null; const a = s.split("|"), m = TYPE.exec(a[0]), o = a.slice(2, 6).filter(Boolean); return m && a.length > 6 && a.length < 9 && a[1] && a[1].length < 60 && o.length > 1 && o.every(v => v.length < 20) ? { lv: +m[1], t: m[2], q: a[1], o, s: a[6], till: a[7] || "", raw: s, h: hash(a[1]), id: hash(a[1]).toString(36) } : null; };
  const K = root.QUIZ_ITEMS.map(c => ({ k: c.k, name: c.name, L: c.L.map(parse).filter(Boolean) })), FULL = 1024, CARE = K.map((c, i) => ["nambu", "policy"].includes(c.k) ? i : -1).filter(i => i >= 0) /* 한 판에 적어도 하나는 나오게 할 종목 */;
  const ROUNDS = 10, MS = { pick: 7000, show: 7500 }, LATE = 2000, GRACE = 700 /* 마지막 순간에 낸 답이 오는 시간 */, BONUS = 20, RUN = 3, BASE = 100, FAST = 50;
  /* 쉬움은 보기 셋. 셋째 오답을 뺀다. mix: 문제 난이도(쉬운, 보통, 어려운)가 나올 몫 */
  const LV = { easy: { sec: 20, n: 3, mix: [7, 3, 0] }, normal: { sec: 15, n: 4, mix: [3, 5, 2] }, hard: { sec: 10, n: 4, mix: [0, 5, 5] } };
  const read = q => Math.min(2600, 900 + [...q.q].length * 42); /* 문제만 먼저 보여 주는 시간 */
  const today = () => { const d = new Date(Date.now() + 9 * 36e5); return d.toISOString().slice(0, 10); };
  const scope = seed => { const all = K.map((c, i) => c.L.length ? i : -1).filter(i => i >= 0), my = all.filter(i => (seed >>> 0) % FULL >> i & 1); return my.length ? my : all; };
  class Quiz extends Party {
    /* seen: 이 기기에서 이미 본 문제의 이름표. 차례를 넘기는 사람의 것을 써서 되도록 새 문제를 낸다 */
    constructor(o) { super(o); this.KINDS = ["pick", "ask", "show", "over"]; this.seen = o.seen || new Set(); this.day = o.day || today(); this.L = LV[this.lv] || LV.normal; this.told = ""; this.used = new Set(); this.SC = scope(o.seed); /* 나올 종목 */ this.st = { hit: 0, run: 0, best: 0, fast: 0, cats: {} }; }
    get q() { const d = this.d; if (!d.q) return null; if (!this.q0 || this.q0.raw !== d.q[1]) this.q0 = parse(d.q[1]); return this.q0; }
    get free() { return this.SC.length > 1; } /* 종목을 고르는 판인지 */
    same(d) { return String(d.q) === String(this.d.q) && d.w === this.d.w && String(d.c) === String(this.d.c); }
    get cat() { return K[this.d.q[0]]; }
    get last() { return this.d.r === ROUNDS - 1; }
    /* 보기: 기기마다 같은 차례로 섞는다. 글과 맞는지를 준다 */
    opts() { const q = this.q, L = q.o.slice(0, this.L.n).map((s, i) => ({ s, ok: i === 0 })); return q.t === "O" ? L.sort((a, b) => a.s === "O" ? -1 : 1) : mix(L, make(this.seed ^ (this.d.r + 1) * 7919 ^ q.h)); }
    get right() { return this.opts().findIndex(o => o.ok); }
    get wait() { return read(this.q); } /* 문제만 보이는 동안 */
    lag(i = this.me.i) { return this.d.Z && this.d.Z[i] ? LATE : 0; }
    get full0() { return this.L.sec * 1000; }
    /* 문제가 보인 뒤 답할 수 있게 되기까지 남은 시간, 답하는 데 남은 시간 */
    openIn(t = this.t, i) { return Math.max(0, this.since + this.wait + this.lag(i) - t); }
    rest(t = this.t) { return Math.max(0, Math.min(this.k === "pick" ? MS.pick : this.full0, this.end - GRACE - t)); }
    /* 종목 셋: 아직 안 나온 종목부터. 복지 종목이 한 번도 안 나왔으면 셋 가운데 하나는 복지 */
    three(r, had) { const g = make(this.seed ^ (r + 3) * 65537), n = i => had.filter(c => c === i).length, L = mix(this.SC, g).sort((a, b) => n(a) - n(b)), c = L.find(i => CARE.includes(i)); if (c !== undefined && !had.some(i => CARE.includes(i)) && L.indexOf(c) > 2) { L.splice(L.indexOf(c), 1); L.splice(Math.floor(g() * 3), 0, c); } return L.slice(0, 3); }
    /* 고르는 사람: 점수가 제일 낮은 사람. 같으면 덜 골라 본 사람 */
    picker(r, W) { const g = make(this.seed ^ (r + 11) * 30011), c = i => W.filter(w => w === i).length, L = mix(this.here, g).sort((a, b) => a.pt - b.pt || c(a.i) - c(b.i)); return L[0].i; }
    draw(c, r) {
      const g = make(this.seed ^ (r + 7) * 15485863 ^ c), all = K[c].L.map(q => ({ q })).filter(o => !o.q.till || o.q.till >= this.day), fresh = all.filter(o => !this.used.has(o.q.id)), M = this.L.mix; let x = g() * (M[0] + M[1] + M[2]), lv = 1; while (lv < 3 && (x -= M[lv - 1]) >= 0) lv++;
      const can = o => M[o.q.lv - 1] > 0, hint = o => o.q.t !== "O" && this.told.includes(o.q.o[0]) /* 앞 문제가 답을 말해 버린 것은 뒤로 */, now = fresh.filter(o => !this.seen.has(o.q.id) && !hint(o)); for (const P of [now.filter(o => o.q.lv === lv), now.filter(can), fresh.filter(o => o.q.lv === lv), fresh.filter(can), fresh, all, K[c].L.map(q => ({ q }))]) if (P.length) return [c, P[Math.floor(g() * P.length)].q.raw];
    }
    fit(k, d) {
      if (k === "over") return true; const L = (a, x, y) => Array.isArray(a) && a.length === this.N && a.every(v => int(v, x, y)), n = K.length, W = a => Array.isArray(a) && a.length <= ROUNDS && a.every(v => int(v, 0, 99));
      if (!int(d.r, 0, ROUNDS - 1) || !L(d.S, 0, ROUNDS) || !L(d.Z, 0, 1) || !W(d.W) || !W(d.H)) return false;
      if (k === "pick") return int(d.w, 0, this.N - 1) && Array.isArray(d.c) && d.c.length > 1 && d.c.length < 4 && d.c.every(v => int(v, 0, n - 1));
      if (!Array.isArray(d.q) || !int(d.q[0], 0, n - 1) || d.q.length !== 2 || !parse(d.q[1])) return false; return int(d.by === undefined ? 0 : d.by, 0, this.N) && (k === "ask" || L(d.A, -1, 3) && L(d.M, 0, 60000) && L(d.g, 0, 999));
    }
    ok(i, v) { const k = this.k, d = this.d; if (this.P[i].gone) return false; if (k === "show") return v === 1; if (this.IN.has(i)) return false; if (k === "pick") return i === d.w && int(v, 0, d.c.length - 1); if (k === "ask") return Array.isArray(v) && v.length === 3 && int(v[0], 0, Math.min(this.L.n, this.q.o.length) - 1) && int(v[1], 0, this.full0) && v[2] === this.q.h; return false; } /* 답에는 문제의 이름표를 붙인다. 다른 문제에 낸 답은 버린다 */
    choose(c, t) { this.t = Math.max(this.t, t); return this.k === "pick" && this.rest(t) > 0 && this.put(c); }
    /* 내 답. 낸 때까지 걸린 시간을 붙인다 */
    answer(c, t) { this.t = Math.max(this.t, t); if (this.k !== "ask" || this.openIn(t) > 0 || this.rest(t) <= 0) return false; return this.put([c, Math.round(Math.max(0, Math.min(this.full0, t - this.since - this.wait))), this.q.h]); }
    done() { const k = this.k; return k === "pick" ? this.IN.has(this.d.w) || this.P[this.d.w].gone : this.all(); }
    gain(ms, S, r) { return (BASE + Math.round(FAST * (1 - ms / this.full0)) + (S >= RUN ? BONUS : 0)) * (r === ROUNDS - 1 ? 2 : 1); }
    step() {
      const d = this.d, k = this.k, zero = () => this.P.map(() => 0); if (this.here.length < 2 && k !== "ask") { /* 풀던 문제는 점수까지 매긴다. 정답을 보는 동안 돌아오면 이어서 한다 */ this.move("over", 1, {}); return; } const base = { r: d.r, S: d.S, Z: d.Z, W: d.W, H: d.H };
      if (!k) this.next({ r: 0, S: zero(), Z: zero(), W: [], H: [] });
      else if (k === "pick") { const v = this.IN.get(d.w), c = d.c[v === undefined ? Math.floor(make(this.seed ^ d.r * 977)() * d.c.length) : v]; this.ask({ ...base, W: [...d.W, d.w], H: [...d.H, c] }, c, v === undefined ? -1 : d.w); }
      else if (k === "ask") {
        const a = this.right, A = this.P.map(p => this.IN.has(p.i) ? this.IN.get(p.i)[0] : -1), M = this.P.map(p => this.IN.has(p.i) ? this.IN.get(p.i)[1] : 0), S = this.P.map(p => A[p.i] === a ? Math.min(ROUNDS, d.S[p.i] + 1) : 0), g = this.P.map(p => !p.gone && A[p.i] === a ? this.gain(M[p.i], S[p.i], d.r) : 0);
        this.P.forEach((p, i) => { p.pt += g[i]; }); this.move("show", MS.show, { ...base, q: d.q, S, Z: A.map(v => v >= 0 && v !== a ? 1 : 0), A, M, g });
      } else if (k === "show") { if (d.r + 1 < ROUNDS) this.next({ ...base, r: d.r + 1 }); else this.move("over", 1, {}); }
    }
    /* 마지막 문제는 고르지 않는다. 제일 적게 나온 종목에서, 복지 종목이 아직이면 복지에서. 범위가 한 종목뿐이면 늘 안 고른다 */
    next(b) { if (b.r === ROUNDS - 1 || !this.free) { const L = this.three(b.r, b.H), c = b.H.some(i => CARE.includes(i)) ? L[0] : L.find(i => CARE.includes(i)) ?? L[0]; this.ask({ ...b, H: [...b.H, c] }, c, -1); return; } this.move("pick", MS.pick + GRACE, { ...b, w: this.picker(b.r, b.W), c: this.three(b.r, b.H) }); }
    ask(b, c, by) { const q = this.draw(c, b.r), o = parse(q[1]); this.move("ask", read(o) + this.full0 + GRACE, { ...b, q, by: by + 1 }); }
    enter(keep) {
      const d = this.d, i = this.me.i; if (!keep) this.since = this.from; /* 내 기기에서 문제가 보인 때 */ if (d.q) { const q = this.q, id = q.id; if (!this.used.has(id)) this.told += ["", q.q, ...q.o, q.s].join("|"); this.used.add(id); this.seen.delete(id); this.seen.add(id); }
      if (this.k !== "show" || keep) return; const a = this.right, n = this.P.filter(p => d.A[p.i] === a); let quick = null; n.forEach(p => { if (!quick || d.M[p.i] < d.M[quick.i]) quick = p; }); /* 시상대의 칭호 */
      this.P.forEach((p, j) => { if (d.A[j] === a) { p.hits = (p.hits || 0) + 1; p.long = Math.max(p.long || 0, d.S[j]); if (n.length === 1 && this.N > 2) p.solo = (p.solo || 0) + 1; } else if (d.A[j] >= 0) p.miss = (p.miss || 0) + 1; }); if (quick) quick.quick = (quick.quick || 0) + 1;
      if (d.A[i] === a) { const s = this.st; s.hit++; s.best = Math.max(s.best, d.S[i]); s.fast = s.fast ? Math.min(s.fast, d.M[i]) : d.M[i]; s.cats[d.q[0]] = (s.cats[d.q[0]] || 0) + 1; }
    }
  }
  root.QUIZ = { Quiz, K, FULL, parse, scope, LV, MS, ROUNDS, LATE, RUN, BASE, FAST, read };
})(typeof window !== "undefined" ? window : globalThis);
